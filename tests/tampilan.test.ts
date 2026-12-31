import { expect, it } from "vitest";
import { hitungKelompok, urutkanBaris, type Baris } from "@/domain/kelompok-baris";
import { tugasAgen } from "@/domain/tugas-agen";

const baris = (teks: string, status: Baris["status"], golongan: Baris["golongan"] = null): Baris => ({ teks, status, golongan, alasan: "", judulSumber: "", tautanSumber: null });

it("baris yang paling perlu perhatian tampil lebih dulu, dan tidak ada yang hilang", () => {
  const isi = [baris("garam", "tidak_ada_masalah"), baris("x", "perlu_bukti", "belum_ada_data"), baris("lama", "perlu_bukti"), baris("gula", "perlu_bukti", "titik_kritis"), baris("babi", "terindikasi_haram")];
  expect(urutkanBaris(isi).map((b) => b.teks)).toEqual(["babi", "gula", "lama", "x", "garam"]);
  expect(hitungKelompok(isi).map((k) => [k.id, k.jumlah])).toEqual([["haram", 1], ["kritis", 1], ["pastikan", 1], ["belum", 1], ["bersih", 1]]);
});

const j = (pelaku: string, kejadian: string) => ({ pelaku, kejadian });
const keadaan = (jejak: { pelaku: string; kejadian: string }[], ganti = false) => Object.fromEntries(tugasAgen(jejak, ganti).map((t) => [t.pelaku, t.keadaan]));

it("kartu agen mengikuti jejak audit", () => {
  const mulai = [j("Agen Bahan", "Mencocokkan lama"), j("Sistem", "Agen mulai bekerja")];
  expect(keadaan(mulai)).toEqual({ Koordinator: "Sedang bekerja", "Agen Bahan": "Menunggu", "Kode aturan": "Menunggu", "Agen Laporan": "Menunggu" });
  const bahan = [...mulai, j("Koordinator", "Memanggil periksa_bahan")];
  expect(keadaan(bahan)["Agen Bahan"]).toBe("Sedang bekerja");
  const laporan = [...bahan, j("Agen Bahan", "Mencocokkan 6 baris"), j("Kode aturan", "Menentukan status setiap baris"), j("Koordinator", "Memanggil siapkan_laporan")];
  expect(keadaan(laporan)).toEqual({ Koordinator: "Selesai", "Agen Bahan": "Selesai", "Kode aturan": "Selesai", "Agen Laporan": "Sedang bekerja" });
  expect(keadaan([...bahan, j("Agen Bahan", "x"), j("Kode aturan", "Melanjutkan ke nilai_dampak karena Koordinator berhenti")], true)["Agen Perubahan"]).toBe("Sedang bekerja");
});
