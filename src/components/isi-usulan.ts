import type { usulanAksi } from "@/db/schema";
import type { IsiUsulan } from "@/domain/usulan";
import type { NamaIkon } from "./ikon";
import { tampilanStatus } from "./lencana-status";

type Tampilan = { jenis: string; ikon: NamaIkon; judul: string; tombol: string; pelaku: string; alasan: string; akibat: string[]; teks: { label: string; isi: string } | null };
export type Usulan = typeof usulanAksi.$inferSelect;

/** Kata-kata untuk setiap jenis usulan. `akibat` harus sama dengan yang dikerjakan jalankanAksi di layanan/usulan.ts. */
export function tampilkanUsulan(isi: IsiUsulan, kasus: string): Tampilan {
  if ("pesan" in isi) {
    return {
      jenis: "Minta bukti ke pemasok", ikon: "kirim", judul: `Minta bukti untuk ${isi.namaBahan}`, tombol: "Setujui dan kirim", pelaku: "Agen Laporan",
      alasan: `Ada komposisi ${isi.namaBahan} yang belum bisa dipastikan dari labelnya.`,
      akibat: ["Pesan di bawah dikirim ke Simulator Pemasok.", "Pemeriksaan menunggu jawaban pemasok.", "Setelah pemasok menjawab, kode aturan menentukan status lagi."],
      teks: { label: "Pesan ke pemasok (bisa diubah)", isi: isi.pesan },
    };
  }
  if ("alasan" in isi) {
    return {
      jenis: "Jeda menu", ikon: "jeda", judul: `Jeda menu ${isi.namaMenu}`, tombol: "Setujui dan jeda", pelaku: "Agen Perubahan", alasan: isi.alasan,
      akibat: [`${isi.namaMenu} dijeda di Menu online (simulasi).`, "Resepnya tidak berubah.", "Kamu bisa membukanya lagi di halaman Ganti Bahan."],
      teks: null,
    };
  }
  if ("resep" in isi) {
    return {
      jenis: "Ganti resep", ikon: "ganti", judul: `Ganti ${isi.dari} dengan ${isi.menjadi}`, tombol: "Setujui dan ganti resep", pelaku: "Agen Perubahan",
      alasan: `Tidak ada masalah ditemukan pada bahan baru, dan ${isi.resep.length} menu memakai bahan lamanya.`,
      akibat: [`Resep ${isi.resep.map((r) => r.namaMenu).join(", ")} memakai bahan baru.`, "Menu itu dijual lagi kalau sedang dijeda (simulasi)."],
      teks: null,
    };
  }
  return {
    jenis: "Finalkan laporan", ikon: "laporan", judul: `Finalkan laporan ${kasus}`, tombol: "Setujui dan finalkan", pelaku: "Agen Laporan",
    alasan: "Semua baris label sudah dicocokkan, dan draf laporannya siap kamu baca.",
    akibat: ["Laporannya menjadi final dan bisa diunduh atau dicetak.", `Statusnya tetap ${tampilanStatus[isi.status].teks}.`, "Tidak ada pesan yang dikirim ke pemasok."],
    teks: { label: "Ringkasan laporan (bisa diubah)", isi: isi.ringkasan },
  };
}
