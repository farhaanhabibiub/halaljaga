import { describe, expect, it } from "vitest";
import { statusProduk, tentukanStatus, type BahanDiperiksa, type ReferensiBahan } from "@/domain/aturan-status";

const HARI_INI = "2026-12-30";

const referensi = (ubah: Partial<ReferensiBahan> = {}): ReferensiBahan => ({
  nama: "contoh",
  kelompok: "titik_kritis",
  alasan: "Alasan contoh",
  sumber: { judul: "Sumber contoh", tautan: "https://example.com/sumber" },
  ...ubah,
});

const bahan = (ubah: Partial<BahanDiperiksa> = {}): BahanDiperiksa => ({
  namaTertulis: "contoh",
  terbaca: true,
  merek: "Merek A",
  produsen: "PT Fiktif A",
  referensi: null,
  sertifikat: null,
  ...ubah,
});

const sertifikat = { nomor: "FIKTIF-001", merek: "Merek A", produsen: "PT Fiktif A", berlakuSampai: "2027-12-31" };
const status = (ubah: Partial<BahanDiperiksa>) => tentukanStatus(bahan(ubah), HARI_INI).status;

describe("terindikasi haram", () => {
  const haram = referensi({ kelompok: "diharamkan" });
  it("bahan yang diharamkan", () => expect(status({ referensi: haram })).toBe("terindikasi_haram"));
  it("sertifikat tidak mengalahkan bahan yang diharamkan", () =>
    expect(status({ referensi: haram, sertifikat })).toBe("terindikasi_haram"));
});

describe("tidak ada masalah ditemukan", () => {
  it("bahan dikecualikan", () =>
    expect(status({ referensi: referensi({ kelompok: "dikecualikan" }) })).toBe("tidak_ada_masalah"));
  it("sertifikat cocok dan masih berlaku", () =>
    expect(status({ referensi: referensi(), sertifikat })).toBe("tidak_ada_masalah"));
  it("beda huruf besar dan spasi di tepi tetap dianggap cocok", () =>
    expect(status({ merek: " merek a ", sertifikat })).toBe("tidak_ada_masalah"));
  it("sertifikat masih berlaku pada hari terakhirnya", () =>
    expect(status({ sertifikat: { ...sertifikat, berlakuSampai: HARI_INI } })).toBe("tidak_ada_masalah"));
  it("sertifikat tanpa tanggal akhir", () =>
    expect(status({ sertifikat: { ...sertifikat, berlakuSampai: null } })).toBe("tidak_ada_masalah"));
});

describe("perlu bukti", () => {
  it("bahan tidak ada di tabel", () => expect(status({})).toBe("perlu_bukti"));
  it("titik kritis tanpa sertifikat, misalnya E471", () =>
    expect(status({ namaTertulis: "E471", referensi: referensi() })).toBe("perlu_bukti"));
  it("tulisan tidak terbaca, walaupun tebakannya cocok", () =>
    expect(status({ terbaca: false, referensi: referensi({ kelompok: "dikecualikan" }) })).toBe("perlu_bukti"));
  it("tulisan tidak terbaca, walaupun sertifikatnya cocok", () =>
    expect(status({ terbaca: false, sertifikat })).toBe("perlu_bukti"));
  it("sertifikat sudah lewat", () =>
    expect(status({ sertifikat: { ...sertifikat, berlakuSampai: "2026-12-29" } })).toBe("perlu_bukti"));
  it("merek berbeda", () => expect(status({ merek: "Merek B", sertifikat })).toBe("perlu_bukti"));
  it("produsen berbeda", () => expect(status({ produsen: "PT Lain", sertifikat })).toBe("perlu_bukti"));
  it("merek di label tidak diketahui", () => expect(status({ merek: null, sertifikat })).toBe("perlu_bukti"));
});

describe("penjelasan", () => {
  it.each([
    ["tanpa referensi", bahan()],
    ["bersertifikat", bahan({ sertifikat })],
    ["diharamkan", bahan({ referensi: referensi({ kelompok: "diharamkan" }) })],
  ])("selalu ada alasan dan sumber: %s", (_nama, contoh) => {
    const hasil = tentukanStatus(contoh, HARI_INI);
    expect(hasil.alasan.trim()).not.toBe("");
    expect(hasil.sumber.judul.trim()).not.toBe("");
  });
});

describe("status produk", () => {
  it("satu bahan terindikasi haram menentukan produk", () =>
    expect(statusProduk(["tidak_ada_masalah", "terindikasi_haram", "perlu_bukti"])).toBe("terindikasi_haram"));
  it("perlu bukti mengalahkan tidak ada masalah", () =>
    expect(statusProduk(["tidak_ada_masalah", "perlu_bukti"])).toBe("perlu_bukti"));
  it("semua bahan tanpa masalah", () =>
    expect(statusProduk(["tidak_ada_masalah", "tidak_ada_masalah"])).toBe("tidak_ada_masalah"));
  it("produk tanpa bahan belum bisa dinilai", () => expect(statusProduk([])).toBe("perlu_bukti"));
});
