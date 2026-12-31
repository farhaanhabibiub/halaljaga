import { z } from "zod";

// Bentuk jawaban yang wajib diikuti model saat membaca foto label.
export const skemaHasilBacaLabel = z.object({
  namaProduk: z.string().nullable(),
  merek: z.string().nullable(),
  produsen: z.string().nullable().describe("Nama lengkap perusahaan, misalnya 'PT Contoh Pangan Tbk', bukan nama logonya"),
  // Hanya petunjuk untuk pemilik. Logo sering berupa nama grup, bukan nama perusahaan yang memproduksi.
  perusahaanDiLogo: z.string().nullable().describe("Nama perusahaan yang hanya tampak sebagai logo, jika produsen null. Bukan merek produk"),
  nomorSertifikat: z.string().nullable().describe("Hanya jika tertulis jelas. Jangan menebak."),
  komposisi: z.array(
    z.object({
      teks: z.string().describe("Satu bahan beserta nama kelompoknya jika berasal dari dalam kurung"),
      terbaca: z.boolean().describe("false jika ada huruf yang tidak jelas"),
      rincianDari: z.string().nullable().describe("Jika bahan ini berasal dari dalam kurung, tulis nama bahan di luar kurungnya. Selain itu null"),
    }),
  ),
});
export type HasilBacaLabel = z.infer<typeof skemaHasilBacaLabel>;
