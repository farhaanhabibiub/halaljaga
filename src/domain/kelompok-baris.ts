import type { IsiLaporan } from "./usulan";

export type Baris = IsiLaporan["bahan"][number]["rincian"][number];
export type IdKelompok = "haram" | "kritis" | "pastikan" | "belum" | "bersih";

export const ARTI_PERLU_BUKTI = "\"Perlu bukti\" belum tentu bermasalah. Artinya, label saja belum cukup untuk memastikan asal bahannya.";

/** Urutan ini juga urutan pengerjaan: yang paling perlu perhatian tampil lebih dulu. */
export const KELOMPOK: { id: IdKelompok; nama: string }[] = [
  { id: "haram", nama: "Terindikasi haram" },
  { id: "kritis", nama: "Titik kritis" },
  { id: "pastikan", nama: "Perlu dipastikan" },
  { id: "belum", nama: "Belum ada di data kami" },
  { id: "bersih", nama: "Tidak ada masalah ditemukan" },
];

export function kelompokBaris(b: Pick<Baris, "status" | "golongan">): IdKelompok {
  if (b.status === "terindikasi_haram") return "haram";
  if (b.status === "tidak_ada_masalah") return "bersih";
  if (b.golongan === "titik_kritis") return "kritis";
  return b.golongan === "belum_ada_data" ? "belum" : "pastikan";
}

const urutan = (b: Baris) => KELOMPOK.findIndex((k) => k.id === kelompokBaris(b));
export const urutkanBaris = (baris: Baris[]) => [...baris].sort((a, b) => urutan(a) - urutan(b));

/** Jumlah baris tiap kelompok yang ada isinya, untuk bilah dan tombol saring. */
export function hitungKelompok(baris: Baris[]) {
  return KELOMPOK.map((k) => ({ ...k, jumlah: baris.filter((b) => kelompokBaris(b) === k.id).length })).filter((k) => k.jumlah > 0);
}
