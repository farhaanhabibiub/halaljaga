import { produsenSama, produsenTertulis } from "./produsen";

// Folder domain/ tidak boleh memanggil model AI, basis data, atau jaringan.

export type StatusBahan = "tidak_ada_masalah" | "perlu_bukti" | "terindikasi_haram";

export type Sumber = { judul: string; tautan: string | null };

export type ReferensiBahan = {
  nama: string;
  kelompok: "diharamkan" | "dikecualikan" | "titik_kritis";
  alasan: string;
  sumber: Sumber;
};

export type Sertifikat = {
  nomor: string;
  merek: string;
  produsen: string;
  berlakuSampai: string | null; // "2027-01-31", atau null jika tanpa tanggal akhir
};

export type BahanDiperiksa = {
  namaTertulis: string;
  terbaca: boolean;
  merek: string | null;
  produsen: string | null;
  referensi: ReferensiBahan | null; // null = tidak ada di tabel tim
  sertifikat: Sertifikat | null;
};

/** Menjelaskan mengapa sebuah baris perlu bukti, supaya pemilik tahu mana yang diurus dulu. */
export type Golongan = "titik_kritis" | "perlu_dipastikan" | "belum_ada_data";

export type HasilStatus = { status: StatusBahan; alasan: string; sumber: Sumber };

export const ALASAN_BELUM_ADA = "Bahan ini belum ada di tabel referensi.";
const ATURAN_KAMI: Sumber = { judul: "Aturan HalalJaga", tautan: null };

function sama(kiri: string | null, kanan: string) {
  return kiri !== null && kiri.trim().toLowerCase() === kanan.trim().toLowerCase();
}

function sertifikatBerlaku(bahan: BahanDiperiksa, hariIni: string) {
  const s = bahan.sertifikat;
  if (!s) return false;
  const belumLewat = s.berlakuSampai === null || s.berlakuSampai >= hariIni;
  return belumLewat && sama(bahan.merek, s.merek) && produsenTertulis(bahan.produsen) && produsenSama(bahan.produsen, s.produsen);
}

/**
 * Menentukan status satu bahan. Aturan pertama yang cocok langsung dipakai, jadi urutannya penting.
 * Bahan yang dikecualikan langsung lolos. Bahan tambahan di label punya baris sendiri, jadi dinilai terpisah.
 * `hariIni` dikirim dari luar ("2026-12-30") supaya tes selalu memberi hasil yang sama.
 */
export function tentukanStatus(bahan: BahanDiperiksa, hariIni: string): HasilStatus {
  const { referensi, sertifikat } = bahan;

  if (!bahan.terbaca) {
    return { status: "perlu_bukti", alasan: "Tulisan pada label tidak terbaca.", sumber: ATURAN_KAMI };
  }
  if (referensi?.kelompok === "diharamkan") {
    return { status: "terindikasi_haram", alasan: referensi.alasan, sumber: referensi.sumber };
  }
  if (referensi?.kelompok === "dikecualikan") {
    return { status: "tidak_ada_masalah", alasan: referensi.alasan, sumber: referensi.sumber };
  }
  if (sertifikat && sertifikatBerlaku(bahan, hariIni)) {
    return {
      status: "tidak_ada_masalah",
      alasan: "Merek dan produsennya cocok dengan sertifikat yang masih berlaku.",
      sumber: { judul: `Sertifikat ${sertifikat.nomor}`, tautan: null },
    };
  }
  // Status bawaan. Yang tidak diketahui tidak pernah dianggap aman.
  if (sertifikat) {
    return { status: "perlu_bukti", alasan: "Sertifikat tidak cocok atau sudah lewat masa berlakunya.", sumber: ATURAN_KAMI };
  }
  if (referensi) return { status: "perlu_bukti", alasan: referensi.alasan, sumber: referensi.sumber };
  return { status: "perlu_bukti", alasan: ALASAN_BELUM_ADA, sumber: ATURAN_KAMI };
}

/** Hanya untuk urutan tampilan. Statusnya tidak berubah. */
export function golongkan(status: StatusBahan, kelompok: ReferensiBahan["kelompok"] | null, alasan: string): Golongan | null {
  if (status !== "perlu_bukti") return null;
  if (kelompok === "titik_kritis") return "titik_kritis";
  return kelompok === null && alasan === ALASAN_BELUM_ADA ? "belum_ada_data" : "perlu_dipastikan";
}

/** Produk mengikuti status bahan yang paling berat. */
export function statusProduk(daftar: StatusBahan[]): StatusBahan {
  if (daftar.includes("terindikasi_haram")) return "terindikasi_haram";
  if (daftar.length === 0 || daftar.includes("perlu_bukti")) return "perlu_bukti";
  return "tidak_ada_masalah";
}
