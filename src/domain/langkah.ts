export type Langkah = "periksa_bahan" | "nilai_dampak" | "siapkan_permintaan_bukti" | "siapkan_laporan";

export type Keadaan = {
  gantiBahan: boolean;
  sudahDiperiksa: boolean;
  dampakTerkini: boolean; // dampak ke menu sudah dinilai untuk status bahan yang sekarang
  menungguPemilik: boolean; // ada usulan menu yang belum diputuskan
  adaYangBelumDiminta: boolean; // ada bahan perlu bukti yang belum pernah diminta buktinya
  lanjutTanpaBukti: boolean;
};

/**
 * Langkah yang boleh diambil Koordinator sekarang. Langkah yang sudah selesai tidak ditawarkan lagi,
 * jadi model tidak bisa berputar di tempat. null berarti tinggal menunggu keputusan pemilik.
 */
export function langkahBerikutnya(k: Keadaan): Langkah | null {
  if (!k.sudahDiperiksa) return "periksa_bahan";
  if (k.gantiBahan && !k.dampakTerkini) return "nilai_dampak";
  if (k.adaYangBelumDiminta && !k.lanjutTanpaBukti) return "siapkan_permintaan_bukti";
  if (k.menungguPemilik) return null;
  return "siapkan_laporan";
}
