import { createHash } from "node:crypto";
import { z } from "zod";

const status = z.enum(["tidak_ada_masalah", "perlu_bukti", "terindikasi_haram"]);

export const skemaIsiLaporan = z.object({
  produk: z.string(),
  tanggal: z.string(),
  status,
  ringkasan: z.string().trim().min(1).max(2000),
  bahan: z.array(
    z.object({
      nama: z.string(),
      merek: z.string().nullable(),
      produsen: z.string().nullable().optional(), // laporan lama belum menyimpannya
      tanpaBukti: z.boolean().optional(), // pemasok menjawab tidak punya bukti
      status,
      rincian: z.array(
        z.object({
          teks: z.string(),
          status,
          // Opsional, karena laporan lama belum menyimpannya.
          golongan: z.enum(["titik_kritis", "perlu_dipastikan", "belum_ada_data"]).nullable().optional(),
          alasan: z.string(),
          judulSumber: z.string(),
          tautanSumber: z.string().nullable(),
        }),
      ),
    }),
  ),
  peringatan: z.string(),
  // Hanya ada pada laporan penggantian bahan.
  perubahan: z
    .object({
      dari: z.string(),
      menjadi: z.string(),
      menu: z.array(z.object({ nama: z.string(), hasil: z.string(), alasan: z.string() })),
    })
    .optional(),
});
export type IsiLaporan = z.infer<typeof skemaIsiLaporan>;

export const skemaIsiPermintaan = z.object({
  bahanId: z.uuid(),
  namaBahan: z.string(),
  pesan: z.string().trim().min(1).max(2000),
});
export type IsiPermintaan = z.infer<typeof skemaIsiPermintaan>;

export const skemaIsiJeda = z.object({ produkId: z.uuid(), namaMenu: z.string(), alasan: z.string() });
export type IsiJeda = z.infer<typeof skemaIsiJeda>;

export const skemaIsiGanti = z.object({
  dari: z.string(),
  menjadi: z.string(),
  bahanBaruId: z.uuid(),
  resep: z.array(z.object({ produkId: z.uuid(), namaMenu: z.string(), bahanLamaId: z.uuid() })).min(1),
});
export type IsiGanti = z.infer<typeof skemaIsiGanti>;

export type IsiUsulan = IsiLaporan | IsiPermintaan | IsiJeda | IsiGanti;

/** Sertifikat dari simulator dan toko contoh selalu bernomor FIKTIF. */
export const sumberSimulasi = (judulSumber: string) => judulSumber.startsWith("Sertifikat FIKTIF");
export const memuatSimulasi = (isi: Pick<IsiLaporan, "bahan">) => isi.bahan.some((b) => b.tanpaBukti || b.rincian.some((r) => sumberSimulasi(r.judulSumber)));

/** Kalimat untuk riwayat persetujuan di laporan. */
export function sebutkanUsulan(isi: IsiUsulan) {
  if ("pesan" in isi) return `Meminta bukti untuk ${isi.namaBahan}`;
  if ("alasan" in isi) return `Menjeda menu ${isi.namaMenu}`;
  if ("resep" in isi) return `Mengganti ${isi.dari} dengan ${isi.menjadi} di ${isi.resep.length} menu`;
  return "Memfinalkan laporan";
}

export const PERINGATAN = "Laporan ini adalah pemeriksaan awal, bukan penetapan halal.";

// Kunci objek diurutkan dulu, karena PostgreSQL jsonb tidak menjaga urutannya.
function urutkan(nilai: unknown): unknown {
  if (Array.isArray(nilai)) return nilai.map(urutkan);
  if (nilai !== null && typeof nilai === "object") {
    return Object.fromEntries(
      Object.entries(nilai).sort(([a], [b]) => (a < b ? -1 : 1)).map(([kunci, isi]) => [kunci, urutkan(isi)]),
    );
  }
  return nilai;
}

/** Sidik isi: berubah satu huruf saja, sidiknya ikut berubah. */
export function hitungSidik(isi: IsiUsulan) {
  return createHash("sha256").update(JSON.stringify(urutkan(isi))).digest("hex");
}

/** Gerbang izin. Mengembalikan alasan penolakan, atau null jika boleh diproses. */
export function alasanDitolakGerbang(usulan: { status: string; isi: IsiUsulan; sidikIsi: string }, sidikDilihat: string) {
  if (usulan.status !== "menunggu_izin") return "Usulan ini sudah diproses.";
  if (hitungSidik(usulan.isi) !== usulan.sidikIsi) return "Isi usulan berubah setelah dibuat.";
  if (usulan.sidikIsi !== sidikDilihat) return "Isi usulan berbeda dari yang kamu lihat. Muat ulang halaman.";
  return null;
}

export type PerluDiganti = { nama: string; merek: string | null; sebab: "terindikasi_haram" | "tanpa_bukti"; penyebab: string[] };

/** Bahan yang sebaiknya diganti: terindikasi haram, atau pemasoknya menjawab tidak punya bukti. */
export function bahanUntukDiganti(bahan: IsiLaporan["bahan"]): PerluDiganti[] {
  return bahan.flatMap(({ nama, merek, status, tanpaBukti, rincian }): PerluDiganti[] => {
    const penyebab = rincian.filter((r) => r.status === "terindikasi_haram").map((r) => r.teks);
    if (penyebab.length > 0) return [{ nama, merek, sebab: "terindikasi_haram", penyebab }];
    return tanpaBukti && status === "perlu_bukti" ? [{ nama, merek, sebab: "tanpa_bukti", penyebab }] : [];
  });
}

/** AI tidak boleh menetapkan halal atau haram, walaupun hanya dalam ringkasan. "Terindikasi haram" tetap boleh. */
export function menetapkanHukum(teks: string) {
  return /\b(dinyatakan|dipastikan|terbukti|terjamin|pasti|sudah|adalah|hukumnya|100\s*%)\s+(halal|haram)\b/i.test(teks);
}
