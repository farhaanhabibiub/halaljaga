import { produsenSama } from "./produsen";
import type { StatusBahan } from "./aturan-status";
import type { Komponen } from "./komponen";

export type TindakanMenu = "jeda" | "stok_lama" | "ganti";
type Bahan = { merek: string | null; produsen: string | null; komposisi: Komponen[] };

/** Hasil di laporan untuk menu yang ganti resepnya sudah disetujui pemilik. */
export const HASIL_DIGANTI = "Memakai bahan baru";
/** Penggantian baru berupa rencana selama belum ada satu pun resep yang berubah. */
export const masihRencana = (menu: { hasil: string }[]) => !menu.some((m) => m.hasil === HASIL_DIGANTI);

const rapikan = (teks: string | null) => (teks ?? "").trim().toLowerCase();

/** Perbedaan bahan lama dan baru, dihitung kode supaya agen tidak perlu menebak. */
export function bandingkanBahan(lama: Bahan, baru: Bahan) {
  const isiLama = new Set(lama.komposisi.map((k) => rapikan(k.teks)));
  const isiBaru = new Set(baru.komposisi.map((k) => rapikan(k.teks)));
  return {
    merekBerubah: rapikan(lama.merek) !== rapikan(baru.merek),
    produsenBerubah: !produsenSama(lama.produsen, baru.produsen),
    ditambahkan: baru.komposisi.filter((k) => !isiLama.has(rapikan(k.teks))).map((k) => k.teks),
    dihilangkan: lama.komposisi.filter((k) => !isiBaru.has(rapikan(k.teks))).map((k) => k.teks),
  };
}

/**
 * Batas untuk pilihan Agen Perubahan:
 * - bahan baru tanpa masalah: resep diganti;
 * - selain itu bahan baru tidak boleh dipakai. Menu dijeda, kecuali stok lama masih cukup.
 * Setiap menu yang bertahan menghabiskan satu adonan dari stok lama.
 */
export function batasiTindakan<T extends { tindakan: TindakanMenu | null }>(menu: T[], statusBaru: StatusBahan, stokLama: number) {
  let sisa = stokLama;
  return menu.map((m): T & { tindakan: TindakanMenu; dikoreksi: boolean } => {
    let tindakan: TindakanMenu = "jeda";
    if (statusBaru === "tidak_ada_masalah") tindakan = "ganti";
    else if (m.tindakan === "stok_lama" && sisa > 0) {
      sisa--;
      tindakan = "stok_lama";
    }
    return { ...m, tindakan, dikoreksi: tindakan !== m.tindakan };
  });
}
