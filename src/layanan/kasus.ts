import { and, asc, desc, eq, inArray, isNull, lt, ne, or } from "drizzle-orm";
import { z } from "zod";
import { jalankanKoordinator, type HasilKoordinator } from "@/agents/koordinator";
import { ambilDb } from "@/db";
import { bahan, dokumenBahan, jejakAudit, kasus, persetujuan, pesanPemasok, produk, produkBahan, usulanAksi } from "@/db/schema";
import { gabungkanKembar } from "@/domain/komponen";
import { GalatPengguna } from "@/lib/galat";
import { bandingkan } from "@/tools/perubahan";
import { catat } from "./audit";
import { namaLengkap } from "@/domain/nama";
import { mulaiPemakaian, tambahToken } from "./pemakaian";
import { gantikanUsulanLama } from "./usulan";

const teks = (nama: string, maks: number) =>
  z.string().trim().min(1, `${nama} belum diisi.`).max(maks, `${nama} terlalu panjang, maksimal ${maks} huruf.`);
const opsional = (nama: string) =>
  z.string().trim().max(120, `${nama} terlalu panjang, maksimal 120 huruf.`).transform((t) => t || null);

const MAKS_KOMPOSISI = 100; // per bahan, setelah baris kembar digabung
const MAKS_TOTAL = 200; // per pemeriksaan, supaya biaya dan waktu agen tetap wajar

const skemaBahan = z
  .object({
    nama: teks("Nama bahan", 120),
    merek: opsional("Merek"),
    produsen: opsional("Produsen"),
    komposisi: z
      .array(z.object({ teks: teks("Satu baris komposisi", 200), terbaca: z.boolean() }))
      .transform(gabungkanKembar)
      .refine((k) => k.length <= MAKS_KOMPOSISI, `Komposisi terlalu panjang, maksimal ${MAKS_KOMPOSISI} baris.`),
    tanpaTambahan: z.boolean(),
    sertifikat: z.object({ nomor: teks("Nomor sertifikat", 80), berlakuSampai: z.iso.date().nullable() }).nullable(),
  })
  .refine((b) => !b.sertifikat || (b.merek && b.produsen), "Bahan bersertifikat perlu merek dan produsen supaya bisa dicocokkan.");
export type MasukanBahan = z.input<typeof skemaBahan>;

const skemaPemeriksaan = z.object({
  produkId: z.uuid().nullable(),
  namaProduk: teks("Nama produk", 120),
  bahan: z
    .array(skemaBahan)
    .min(1, "Tambahkan minimal satu bahan.")
    .max(15, "Maksimal 15 bahan dalam satu pemeriksaan.")
    .refine(
      (daftar) => new Set(daftar.map((b) => [b.nama, b.merek, b.produsen].join("|").toLowerCase())).size === daftar.length,
      "Ada bahan yang ditulis dua kali.",
    )
    .refine(
      (daftar) => daftar.reduce((n, b) => n + Math.max(1, b.komposisi.length), 0) <= MAKS_TOTAL,
      `Seluruh komposisi melebihi ${MAKS_TOTAL} baris. Bagi menjadi beberapa pemeriksaan.`,
    ),
});
export type MasukanPemeriksaan = z.input<typeof skemaPemeriksaan>;

const skemaPenggantian = z.object({ bahanLamaId: z.uuid(), stokLama: z.number().int().min(0, "Sisa stok tidak boleh negatif.").max(999, "Sisa stok maksimal 999 adonan."), bahanBaru: skemaBahan });
export type MasukanPenggantian = z.input<typeof skemaPenggantian>;

function periksaMasukan<T>(skema: z.ZodType<T>, masukan: unknown): T {
  const hasil = skema.safeParse(masukan);
  if (hasil.success) return hasil.data;
  // Ketiga jenis ini selalu punya pesan yang kita tulis sendiri di skema.
  const masalah = hasil.error.issues.find((i) => i.code === "custom" || i.code === "too_small" || i.code === "too_big");
  if (!masalah) throw new GalatPengguna("Data tidak lengkap. Muat ulang halaman, lalu coba lagi.");
  const [kolom, nomor] = masalah.path;
  const letak = kolom === "bahan" && typeof nomor === "number" ? `Bahan ${nomor + 1}: ` : "";
  throw new GalatPengguna(letak + masalah.message);
}

type Tx = Parameters<Parameters<ReturnType<typeof ambilDb>["transaction"]>[0]>[0];

export async function simpanBahan(tx: Tx, tokoId: string, b: z.output<typeof skemaBahan>) {
  const [baru] = await tx
    .insert(bahan)
    .values({ tokoId, nama: b.nama, merek: b.merek, produsen: b.produsen, komposisi: b.komposisi, tanpaTambahan: b.tanpaTambahan || null })
    .returning();
  if (b.sertifikat) {
    await tx.insert(dokumenBahan).values({
      bahanId: baru.id, nomorSertifikat: b.sertifikat.nomor, berlakuSampai: b.sertifikat.berlakuSampai, merek: b.merek!, produsen: b.produsen!,
    });
  }
  return baru;
}

export async function ambilKasus(kasusId: string, tokoId: string) {
  if (!z.uuid().safeParse(kasusId).success) return null;
  const [baris] = await ambilDb().select().from(kasus).where(and(eq(kasus.id, kasusId), eq(kasus.tokoId, tokoId)));
  return baris ?? null;
}

async function ambilProduk(produkId: string, tokoId: string) {
  if (!z.uuid().safeParse(produkId).success) return null;
  const [baris] = await ambilDb().select().from(produk).where(and(eq(produk.id, produkId), eq(produk.tokoId, tokoId)));
  return baris ?? null;
}

/** Menyimpan data yang sudah dikonfirmasi pemilik. Dengan produkId, produk yang sudah ada diperiksa ulang. */
export async function buatKasus(tokoId: string, masukan: unknown) {
  const data = periksaMasukan(skemaPemeriksaan, masukan);
  if (data.produkId && !(await ambilProduk(data.produkId, tokoId))) throw new GalatPengguna("Produk tidak ditemukan.");

  return ambilDb().transaction(async (tx) => {
    let produkId = data.produkId;
    if (produkId) {
      await tx.update(produk).set({ nama: data.namaProduk }).where(eq(produk.id, produkId));
      await tx.update(kasus).set({ tahap: "dibatalkan" }).where(and(eq(kasus.produkId, produkId), ne(kasus.tahap, "selesai")));
      await tx.delete(produkBahan).where(eq(produkBahan.produkId, produkId));
    } else {
      [{ id: produkId }] = await tx.insert(produk).values({ tokoId, nama: data.namaProduk }).returning({ id: produk.id });
    }
    for (const b of data.bahan) {
      const { id: bahanId } = await simpanBahan(tx, tokoId, b);
      await tx.insert(produkBahan).values({ produkId, bahanId });
    }
    const [baru] = await tx.insert(kasus).values({ tokoId, judul: data.namaProduk, produkId, jenis: "cek_bahan" }).returning({ id: kasus.id });
    await tx.insert(jejakAudit).values({ kasusId: baru.id, pelaku: "Pemilik", kejadian: `Mengonfirmasi data ${data.bahan.length} bahan` });
    return baru.id;
  });
}

/** Memulai penggantian bahan. Resep belum berubah sampai pemilik menyetujui usulannya. */
export async function buatKasusGanti(tokoId: string, masukan: unknown) {
  const data = periksaMasukan(skemaPenggantian, masukan);
  const [lama] = await ambilDb().select().from(bahan).where(and(eq(bahan.id, data.bahanLamaId), eq(bahan.tokoId, tokoId)));
  if (!lama) throw new GalatPengguna("Bahan lama tidak ditemukan.");

  return ambilDb().transaction(async (tx) => {
    await tx.update(bahan).set({ stok: data.stokLama }).where(eq(bahan.id, lama.id));
    const baru = await simpanBahan(tx, tokoId, data.bahanBaru);
    const [{ id }] = await tx
      .insert(kasus)
      .values({ tokoId, judul: `Ganti ${namaLengkap(lama)} ke ${namaLengkap(baru)}`, jenis: "ganti_bahan", bahanLamaId: lama.id, bahanBaruId: baru.id })
      .returning({ id: kasus.id });
    await tx.insert(jejakAudit).values({ kasusId: id, pelaku: "Pemilik", kejadian: "Mengajukan penggantian bahan" });
    return id;
  });
}

const bahanProduk = (produkId: string) =>
  ambilDb().select({ bahan }).from(produkBahan).innerJoin(bahan, eq(produkBahan.bahanId, bahan.id)).where(eq(produkBahan.produkId, produkId)).orderBy(asc(bahan.nama));

/** Data awal formulir saat produk yang sudah ada diperiksa ulang. */
export async function ambilIsianProduk(produkId: string, tokoId: string): Promise<MasukanPemeriksaan | null> {
  const data = await ambilProduk(produkId, tokoId);
  if (!data) return null;
  const daftar = (await bahanProduk(produkId)).map((b) => b.bahan);
  const dokumen = daftar.length ? await ambilDb().select().from(dokumenBahan).where(inArray(dokumenBahan.bahanId, daftar.map((b) => b.id))) : [];
  return {
    produkId,
    namaProduk: data.nama,
    bahan: daftar.map((b) => {
      const d = dokumen.find((x) => x.bahanId === b.id);
      return {
        nama: b.nama,
        merek: b.merek ?? "",
        produsen: b.produsen ?? "",
        komposisi: b.komposisi,
        tanpaTambahan: b.tanpaTambahan === true,
        sertifikat: d ? { nomor: d.nomorSertifikat, berlakuSampai: d.berlakuSampai } : null,
      };
    }),
  };
}

/** Bahan yang sedang dipakai, untuk pilihan di halaman Ganti Bahan. Catatan bahan yang sama digabung. */
export async function daftarBahanDipakai(tokoId: string) {
  const baris = await ambilDb()
    .select({ id: bahan.id, nama: bahan.nama, merek: bahan.merek, produsen: bahan.produsen, stok: bahan.stok })
    .from(produkBahan)
    .innerJoin(bahan, eq(produkBahan.bahanId, bahan.id))
    .where(eq(bahan.tokoId, tokoId))
    .orderBy(asc(bahan.nama));
  const kunci = (b: (typeof baris)[number]) => [b.nama, b.merek, b.produsen].map((t) => (t ?? "").trim().toLowerCase()).join("|");
  return [...new Map(baris.map((b) => [kunci(b), { id: b.id, nama: namaLengkap(b), stok: b.stok }])).values()];
}

const LAMA_KUNCI_MS = 4 * 60_000; // lebih lama dari batas waktu agen, supaya kunci tidak lepas saat agen masih bekerja

export const masihBerjalan = (sejak: Date | null) => sejak !== null && Date.now() - sejak.getTime() < LAMA_KUNCI_MS;

const tahapSetelah = { bukti: "menunggu_bukti", keputusan: "menunggu_keputusan", laporan: "draf_laporan" } as const satisfies Record<HasilKoordinator, string>;

/** Bahan yang diperiksa: seluruh resep untuk cek_bahan, atau hanya bahan pengganti untuk ganti_bahan. */
export async function bahanKasus(data: typeof kasus.$inferSelect) {
  if (data.jenis === "cek_bahan") {
    return { bahan: (await bahanProduk(data.produkId!)).map((b) => b.bahan), perubahan: null };
  }
  const { lama, baru } = await bandingkan(data.bahanLamaId!, data.bahanBaruId!);
  return { bahan: [baru], perubahan: { dari: namaLengkap(lama), menjadi: namaLengkap(baru), bahanLamaId: lama.id, bahanBaruId: baru.id } };
}

/** Menjalankan agen untuk satu kasus. Kalau gagal, kasus tetap tersimpan dan bisa dicoba lagi. */
export async function jalankanKasus(kasusId: string, tokoId: string, lanjutTanpaBukti: boolean) {
  const db = ambilDb();
  const data = await ambilKasus(kasusId, tokoId);
  if (!data) throw new GalatPengguna("Pemeriksaan tidak ditemukan.");
  if (data.tahap === "selesai" || data.tahap === "dibatalkan") throw new GalatPengguna("Pemeriksaan ini sudah ditutup.");
  if (data.tahap === "menunggu_bukti" && !lanjutTanpaBukti) {
    const [menunggu] = await db.select({ id: pesanPemasok.id }).from(pesanPemasok)
      .where(and(eq(pesanPemasok.kasusId, kasusId), isNull(pesanPemasok.jawaban))).limit(1);
    if (menunggu) throw new GalatPengguna("Masih ada pemasok yang belum menjawab.");
  }
  const [menuBelumDiputuskan] = await db.select({ id: usulanAksi.id }).from(usulanAksi)
    .where(and(eq(usulanAksi.kasusId, kasusId), eq(usulanAksi.status, "menunggu_izin"), inArray(usulanAksi.jenis, ["jeda_menu", "ganti_bahan"]))).limit(1);
  if (menuBelumDiputuskan) throw new GalatPengguna("Putuskan dulu usulan untuk menu di halaman Persetujuan.");

  // Kunci diambil dengan satu perintah UPDATE, jadi hanya satu permintaan yang bisa menang.
  const [terkunci] = await db
    .update(kasus)
    .set({ berjalanSejak: new Date(), galatTerakhir: null })
    .where(and(eq(kasus.id, kasusId), or(isNull(kasus.berjalanSejak), lt(kasus.berjalanSejak, new Date(Date.now() - LAMA_KUNCI_MS)))))
    .returning({ id: kasus.id });
  if (!terkunci) throw new GalatPengguna("Agen masih bekerja.");

  let galatTerakhir: string | null = null;
  try {
    const pemakaianId = await mulaiPemakaian(tokoId, "jalankan_agen");
    // Selisih catatan ini dengan langkah berikutnya menunjukkan lama model berpikir, bukan lama halaman dimuat.
    await catat(kasusId, "Sistem", "Agen mulai bekerja");
    await gantikanUsulanLama(kasusId);
    await db.update(kasus).set({ tahap: "diperiksa" }).where(eq(kasus.id, kasusId));
    const { selesai, token } = await jalankanKoordinator({ id: kasusId, judul: data.judul, lanjutTanpaBukti, ...(await bahanKasus(data)) });
    await tambahToken(pemakaianId, token);
    if (!selesai) throw new GalatPengguna("Agen berhenti sebelum membuat usulan. Coba jalankan lagi.");
    await db.update(kasus).set({ tahap: tahapSetelah[selesai] }).where(and(eq(kasus.id, kasusId), eq(kasus.tahap, "diperiksa")));
  } catch (galat) {
    galatTerakhir = galat instanceof GalatPengguna ? galat.message : "Agen gagal menyelesaikan pemeriksaan. Datamu tersimpan, coba jalankan lagi.";
    if (!(galat instanceof GalatPengguna)) console.error("Agen gagal", galat);
    await catat(kasusId, "Sistem", galatTerakhir);
    throw new GalatPengguna(galatTerakhir);
  } finally {
    await db.update(kasus).set({ berjalanSejak: null, galatTerakhir }).where(eq(kasus.id, kasusId));
  }
}

/** Satu baris per produk, dengan pemeriksaan terbarunya jika ada. */
export function daftarProduk(tokoId: string) {
  return ambilDb()
    .selectDistinctOn([produk.nama, produk.id], { id: produk.id, nama: produk.nama, status: produk.status, kasusId: kasus.id, tahap: kasus.tahap })
    .from(produk)
    .leftJoin(kasus, eq(kasus.produkId, produk.id))
    .where(eq(produk.tokoId, tokoId))
    .orderBy(produk.nama, produk.id, desc(kasus.dibuatPada));
}

export function daftarPenggantian(tokoId: string) {
  return ambilDb().select({ id: kasus.id, judul: kasus.judul, tahap: kasus.tahap, dibuatPada: kasus.dibuatPada }).from(kasus)
    .where(and(eq(kasus.tokoId, tokoId), eq(kasus.jenis, "ganti_bahan"))).orderBy(desc(kasus.dibuatPada));
}

export function daftarUsulan(tokoId: string) {
  return ambilDb()
    .select({ usulan: usulanAksi, judul: kasus.judul })
    .from(usulanAksi)
    .innerJoin(kasus, eq(usulanAksi.kasusId, kasus.id))
    .where(and(eq(kasus.tokoId, tokoId), eq(usulanAksi.status, "menunggu_izin"), ne(kasus.tahap, "dibatalkan")))
    .orderBy(asc(usulanAksi.dibuatPada));
}

/** Usulan yang sudah disetujui atau ditolak, terbaru di atas. */
export function daftarPutusan(tokoId: string) {
  return ambilDb()
    .select({ usulan: usulanAksi, judul: kasus.judul, keputusan: persetujuan.keputusan, waktu: persetujuan.dibuatPada })
    .from(persetujuan)
    .innerJoin(usulanAksi, eq(persetujuan.usulanId, usulanAksi.id))
    .innerJoin(kasus, eq(usulanAksi.kasusId, kasus.id))
    .where(eq(kasus.tokoId, tokoId))
    .orderBy(desc(persetujuan.dibuatPada))
    .limit(10);
}

export function ambilJejak(kasusId: string) {
  return ambilDb().select().from(jejakAudit).where(eq(jejakAudit.kasusId, kasusId)).orderBy(asc(jejakAudit.dibuatPada));
}
