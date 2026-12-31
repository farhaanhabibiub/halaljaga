/**
 * Apa yang ditunggu sebuah kasus:
 * - berjalan: agen sedang bekerja
 * - putuskan: ada usulan yang menunggu keputusan pemilik
 * - pemasok: permintaan bukti sudah dikirim tetapi belum dijawab
 * - lanjut: tidak ada yang ditunggu lagi, jadi agen bisa meneruskan
 * - pilih: pemilik menolak usulan terakhir dan perlu memilih langkahnya sendiri
 */
export type Arahan = "berjalan" | "putuskan" | "pemasok" | "lanjut" | "pilih";

export type KeadaanKasus = {
  tahap: "konfirmasi_data" | "diperiksa" | "menunggu_bukti" | "menunggu_keputusan" | "draf_laporan" | "selesai" | "dibatalkan";
  berjalan: boolean;
  usulanMenunggu: number;
  pesanBelumDijawab: number;
  pesanDijawab: number;
};

export function tentukanArahan(k: KeadaanKasus): Arahan | null {
  if (k.tahap === "selesai" || k.tahap === "dibatalkan") return null;
  if (k.berjalan) return "berjalan";
  if (k.usulanMenunggu > 0) return "putuskan";
  if (k.pesanBelumDijawab > 0) return "pemasok";
  if (k.tahap === "draf_laporan") return "pilih"; // laporannya ditolak
  if (k.tahap === "menunggu_bukti" && k.pesanDijawab === 0) return "pilih"; // permintaan buktinya ditolak
  return "lanjut";
}
