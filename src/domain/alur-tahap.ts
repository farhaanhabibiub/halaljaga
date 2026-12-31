import type { KeadaanKasus } from "./arahan";

/** Lima tahap yang dilihat pemilik. Urutannya mengikuti langkah Koordinator di domain/langkah.ts. */
export const ALUR = ["Data dikonfirmasi", "Bahan diperiksa", "Bukti diminta", "Keputusan pemilik", "Laporan"] as const;
const BUKTI = ALUR.indexOf("Bukti diminta");

const posisi: Record<KeadaanKasus["tahap"], number> = {
  konfirmasi_data: 0,
  diperiksa: 1,
  menunggu_bukti: BUKTI, // termasuk saat pesannya sendiri masih menunggu izin
  menunggu_keputusan: 3,
  draf_laporan: 3,
  selesai: ALUR.length, // semuanya sudah lewat
  dibatalkan: 0,
};

/**
 * Semua sebelum posisi sekarang selesai, dan semua sesudahnya belum. Satu-satunya tahap yang bisa
 * dilewati adalah Bukti diminta, dan itu ditulis terang-terangan, bukan dianggap selesai.
 */
export function alurTahap(tahap: KeadaanKasus["tahap"], buktiDiminta = true) {
  const kini = posisi[tahap];
  return ALUR.map((nama, i) => {
    const keadaan = i > kini ? "belum" : i === kini ? "sekarang" : i === BUKTI && !buktiDiminta ? "dilewati" : "selesai";
    return { nama, keadaan } as { nama: string; keadaan: "belum" | "sekarang" | "dilewati" | "selesai" };
  });
}
