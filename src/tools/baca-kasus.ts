import { asc, eq } from "drizzle-orm";
import { ambilDb } from "@/db";
import { bahan, dokumenBahan, hasilBahan, kasus, pesanPemasok, referensiBahan } from "@/db/schema";
import { bacaDampak } from "./perubahan";
import { golongkan, statusProduk, type Golongan, type StatusBahan } from "@/domain/aturan-status";

/** Hasil pemeriksaan satu kasus, dikelompokkan per bahan. Dipakai agen dan halaman. */
export async function bacaKasus(kasusId: string) {
  const db = ambilDb();
  const [[induk], baris, pesan, dampak] = await Promise.all([
    db
      .select({ judul: kasus.judul, jenis: kasus.jenis, tahap: kasus.tahap })
      .from(kasus)
      .where(eq(kasus.id, kasusId)),
    db
      .select({ hasil: hasilBahan, kelompok: referensiBahan.kelompok, bahan: { id: bahan.id, nama: bahan.nama, merek: bahan.merek, produsen: bahan.produsen } })
      .from(hasilBahan)
      .innerJoin(bahan, eq(hasilBahan.bahanId, bahan.id))
      .leftJoin(referensiBahan, eq(hasilBahan.referensiId, referensiBahan.id))
      .where(eq(hasilBahan.kasusId, kasusId))
      .orderBy(asc(hasilBahan.urutan)),
    db.select().from(pesanPemasok).where(eq(pesanPemasok.kasusId, kasusId)),
    bacaDampak(kasusId),
  ]);

  type Kelompok = (typeof baris)[number]["bahan"] & {
    status: StatusBahan;
    permintaanBukti: "belum" | "menunggu" | "sertifikat" | "tidak_ada";
    tanpaBukti: boolean; // pemasok menjawab tidak punya bukti
    rincian: { teks: string; status: StatusBahan; golongan: Golongan | null; alasan: string; judulSumber: string; tautanSumber: string | null }[];
  };
  const kelompok = new Map<string, Kelompok>();
  for (const { hasil, kelompok: kelompokReferensi, bahan: b } of baris) {
    if (!kelompok.has(b.id)) {
      const terkirim = pesan.find((p) => p.bahanId === b.id);
      kelompok.set(b.id, {
        ...b,
        status: "perlu_bukti",
        permintaanBukti: terkirim ? (terkirim.jawaban ?? "menunggu") : "belum",
        tanpaBukti: terkirim?.jawaban === "tidak_ada",
        rincian: [],
      });
    }
    kelompok.get(b.id)!.rincian.push({
      teks: hasil.namaTertulis,
      status: hasil.status,
      golongan: golongkan(hasil.status, kelompokReferensi, hasil.alasan),
      alasan: hasil.alasan,
      judulSumber: hasil.judulSumber,
      tautanSumber: hasil.tautanSumber,
    });
  }
  const daftar = [...kelompok.values()].map((k) => ({ ...k, status: statusProduk(k.rincian.map((r) => r.status)) }));
  return { ...induk, status: statusProduk(daftar.map((b) => b.status)), bahan: daftar, menuTerdampak: dampak };
}

export function cekDokumen(kasusId: string) {
  return ambilDb()
    .selectDistinct({
      bahan: bahan.nama,
      nomor: dokumenBahan.nomorSertifikat,
      merek: dokumenBahan.merek,
      produsen: dokumenBahan.produsen,
      berlakuSampai: dokumenBahan.berlakuSampai,
    })
    .from(hasilBahan)
    .innerJoin(bahan, eq(hasilBahan.bahanId, bahan.id))
    .innerJoin(dokumenBahan, eq(dokumenBahan.bahanId, bahan.id))
    .where(eq(hasilBahan.kasusId, kasusId));
}
