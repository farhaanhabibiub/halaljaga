import { and, eq, inArray, sql } from "drizzle-orm";
import { ambilDb } from "@/db";
import { hasilBahan, jejakAudit, kasus, laporan, persetujuan, pesanPemasok, produk, produkBahan, usulanAksi } from "@/db/schema";
import { statusProduk } from "@/domain/aturan-status";
import { alasanDitolakGerbang, hitungSidik, menetapkanHukum, skemaIsiGanti, skemaIsiJeda, skemaIsiLaporan, skemaIsiPermintaan, type IsiUsulan } from "@/domain/usulan";
import { GalatPengguna } from "@/lib/galat";

type Tx = Parameters<Parameters<ReturnType<typeof ambilDb>["transaction"]>[0]>[0];

export type JenisUsulan = "kirim_permintaan_bukti" | "finalkan_laporan" | "jeda_menu" | "ganti_bahan";

/** Agen berhenti di sini: membuat usulan, bukan menjalankannya. */
export async function buatUsulan(kasusId: string, jenis: JenisUsulan, daftarIsi: IsiUsulan[], tx: Tx | ReturnType<typeof ambilDb> = ambilDb()) {
  if (daftarIsi.length === 0) return [];
  const baris = await tx
    .insert(usulanAksi)
    .values(daftarIsi.map((isi) => ({ kasusId, jenis, isi, sidikIsi: hitungSidik(isi) })))
    .returning({ id: usulanAksi.id });
  return baris.map((b) => b.id);
}

/** Mengunci baris usulan sampai transaksi selesai, jadi klik kedua menunggu lalu ditolak. */
async function kunciUsulan(tx: Tx, usulanId: string, tokoId: string, sidikDilihat: string) {
  const [baris] = await tx
    .select({ usulan: usulanAksi, tahap: kasus.tahap })
    .from(usulanAksi)
    .innerJoin(kasus, eq(usulanAksi.kasusId, kasus.id))
    .where(and(eq(usulanAksi.id, usulanId), eq(kasus.tokoId, tokoId)))
    .for("update", { of: usulanAksi });
  if (!baris) throw new GalatPengguna("Usulan tidak ditemukan.");
  const penolakan = alasanDitolakGerbang(baris.usulan, sidikDilihat);
  if (penolakan) throw new GalatPengguna(penolakan);
  if (baris.tahap === "dibatalkan" || baris.tahap === "selesai") throw new GalatPengguna("Pemeriksaan ini sudah ditutup.");
  return baris.usulan;
}

/** Satu-satunya tempat aksi dijalankan. Selalu dipanggil dari dalam putuskanUsulan. */
async function jalankanAksi(tx: Tx, usulan: typeof usulanAksi.$inferSelect) {
  switch (usulan.jenis) {
    case "kirim_permintaan_bukti": {
      const isi = skemaIsiPermintaan.parse(usulan.isi);
      await tx.insert(pesanPemasok).values({ usulanId: usulan.id, kasusId: usulan.kasusId, bahanId: isi.bahanId, isi: isi.pesan });
      return "Mengirim permintaan bukti ke simulator pemasok";
    }
    case "finalkan_laporan": {
      const isi = skemaIsiLaporan.parse(usulan.isi);
      await tx.insert(laporan).values({ kasusId: usulan.kasusId, isi });
      await tx.update(kasus).set({ tahap: "selesai" }).where(eq(kasus.id, usulan.kasusId));
      return "Menyimpan laporan final";
    }
    case "jeda_menu": {
      const isi = skemaIsiJeda.parse(usulan.isi);
      await tx.update(produk).set({ status: "dijeda" }).where(eq(produk.id, isi.produkId));
      return `Menjeda menu ${isi.namaMenu} di simulator`;
    }
    case "ganti_bahan": {
      const isi = skemaIsiGanti.parse(usulan.isi);
      // Diperiksa lagi saat dijalankan: hanya bahan tanpa masalah yang boleh masuk resep.
      const hasil = await tx.select({ status: hasilBahan.status }).from(hasilBahan)
        .where(and(eq(hasilBahan.kasusId, usulan.kasusId), eq(hasilBahan.bahanId, isi.bahanBaruId)));
      if (statusProduk(hasil.map((h) => h.status)) !== "tidak_ada_masalah") throw new GalatPengguna("Bahan baru masih perlu diperiksa.");
      for (const r of isi.resep) {
        const lama = await tx.delete(produkBahan)
          .where(and(eq(produkBahan.produkId, r.produkId), eq(produkBahan.bahanId, r.bahanLamaId))).returning();
        if (lama.length === 0) throw new GalatPengguna(`Resep ${r.namaMenu} sudah berubah. Tolak usulan ini dan mulai lagi.`);
        await tx.insert(produkBahan).values({ produkId: r.produkId, bahanId: isi.bahanBaruId });
      }
      await tx.update(produk).set({ status: "aktif" }).where(inArray(produk.id, isi.resep.map((r) => r.produkId)));
      return `Mengganti bahan di ${isi.resep.length} menu dan membuka menu yang dijeda`;
    }
    default:
      throw new Error(`Aksi ${usulan.jenis} belum didukung`);
  }
}

type Keputusan = { usulanId: string; tokoId: string; penggunaId: string; sidikDilihat: string; keputusan: "setuju" | "tolak" };

/** Keputusan, aksi, dan catatannya masuk dalam satu transaksi: berhasil semua atau batal semua. */
export async function putuskanUsulan({ usulanId, tokoId, penggunaId, sidikDilihat, keputusan }: Keputusan) {
  return ambilDb().transaction(async (tx) => {
    const usulan = await kunciUsulan(tx, usulanId, tokoId, sidikDilihat);
    await tx.insert(persetujuan).values({ usulanId, penggunaId, keputusan, sidikIsi: sidikDilihat });
    const kejadian = keputusan === "setuju" ? await jalankanAksi(tx, usulan) : "Menolak usulan";
    await tx
      .update(usulanAksi)
      .set({ status: keputusan === "setuju" ? "dijalankan" : "ditolak" })
      .where(eq(usulanAksi.id, usulanId));
    await tx.insert(jejakAudit).values({ kasusId: usulan.kasusId, pelaku: "Pemilik", kejadian, rincian: { usulanId, jenis: usulan.jenis } });
    return usulan.kasusId;
  });
}

/** Mengubah teks tidak menimpa usulan lama. Usulan baru dibuat dan harus disetujui lagi. */
export async function ubahUsulan(data: { usulanId: string; tokoId: string; sidikDilihat: string; teks: string }) {
  const teks = data.teks.trim();
  if (!teks || teks.length > 2000) throw new GalatPengguna("Isi 1 sampai 2.000 huruf.");
  return ambilDb().transaction(async (tx) => {
    const usulan = await kunciUsulan(tx, data.usulanId, data.tokoId, data.sidikDilihat);
    let isi: IsiUsulan;
    if ("pesan" in usulan.isi) isi = { ...usulan.isi, pesan: teks };
    else if ("ringkasan" in usulan.isi) isi = { ...usulan.isi, ringkasan: teks };
    else throw new GalatPengguna("Usulan ini hanya bisa disetujui atau ditolak.");
    if ("ringkasan" in isi && menetapkanHukum(teks)) throw new GalatPengguna("Ringkasan tidak boleh menetapkan halal atau haram.");
    await tx.update(usulanAksi).set({ status: "diganti" }).where(eq(usulanAksi.id, usulan.id));
    const [idBaru] = await buatUsulan(usulan.kasusId, usulan.jenis as JenisUsulan, [isi], tx);
    await tx.insert(jejakAudit).values({ kasusId: usulan.kasusId, pelaku: "Pemilik", kejadian: "Mengubah isi usulan", rincian: { usulanId: usulan.id } });
    return idBaru;
  });
}

export function gantikanUsulanLama(kasusId: string) {
  return ambilDb()
    .update(usulanAksi)
    .set({ status: sql`'diganti'` })
    .where(and(eq(usulanAksi.kasusId, kasusId), eq(usulanAksi.status, "menunggu_izin")));
}
