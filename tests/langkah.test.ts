import { describe, expect, it } from "vitest";
import { buangIndukGanda } from "@/domain/komponen";
import { langkahBerikutnya, type Keadaan } from "@/domain/langkah";

const keadaan = (ubah: Partial<Keadaan>): Keadaan => ({
  gantiBahan: false, sudahDiperiksa: true, dampakTerkini: false, menungguPemilik: false, adaYangBelumDiminta: false, lanjutTanpaBukti: false, ...ubah,
});

it.each<[string, Partial<Keadaan>, string | null]>([
  ["belum diperiksa", { sudahDiperiksa: false }, "periksa_bahan"],
  ["ada bukti yang kurang", { adaYangBelumDiminta: true }, "siapkan_permintaan_bukti"],
  ["pemilik lanjut tanpa bukti", { adaYangBelumDiminta: true, lanjutTanpaBukti: true }, "siapkan_laporan"],
  ["semua lengkap", {}, "siapkan_laporan"],
  ["ganti bahan: dampak belum dinilai", { gantiBahan: true, adaYangBelumDiminta: true }, "nilai_dampak"],
  ["ganti bahan: bukti diminta walaupun usulan menu menunggu", { gantiBahan: true, dampakTerkini: true, menungguPemilik: true, adaYangBelumDiminta: true }, "siapkan_permintaan_bukti"],
  ["ganti bahan: tinggal keputusan pemilik", { gantiBahan: true, dampakTerkini: true, menungguPemilik: true }, null],
])("%s", (_, ubah, hasil) => expect(langkahBerikutnya(keadaan(ubah))).toBe(hasil));

describe("bahan induk dan rinciannya", () => {
  const susun = (...baris: [string, string?][]) =>
    buangIndukGanda(baris.map(([teks, dari]) => ({ teks, terbaca: true, rincianDari: dari ?? null }))).map((k) => k.teks);

  it("induk dibuang jika rinciannya sudah memuat namanya", () => {
    expect(susun(["Minyak nabati"], ["Minyak nabati kelapa sawit", "Minyak nabati"])).toEqual(["Minyak nabati kelapa sawit"]);
    expect(susun(["Pengawet"], ["pengawet natrium benzoat", "Pengawet"], ["pengawet kalium sorbat", "Pengawet"])).toHaveLength(2);
  });
  it("induk tetap ada jika rinciannya bahan penyusun", () => {
    const kecap: [string, string?][] = [["Kecap manis"], ["kedelai", "Kecap manis"], ["gandum", "Kecap manis"]];
    expect(susun(...kecap)).toEqual(["Kecap manis", "kedelai", "gandum"]);
    expect(susun(["Minyak nabati"], ["Antioksidan BHA", "Minyak nabati"])).toHaveLength(2);
    expect(susun(["Premiks Vitamin"], ["vitamin B1", "Premiks Vitamin"])).toHaveLength(2);
  });
  it("bahan terpisah dengan nama mirip tidak digabung", () => {
    expect(susun(["gula"], ["gula merah"])).toEqual(["gula", "gula merah"]);
  });
  it("kelas fungsi dibuang walaupun model lupa mengisi rincianDari", () => {
    expect(susun(["pengemulsi"], ["pengemulsi mono- dan digliserida E471"])).toEqual(["pengemulsi mono- dan digliserida E471"]);
    expect(susun(["pengemulsi"], ["garam"])).toEqual(["pengemulsi", "garam"]);
  });
});
