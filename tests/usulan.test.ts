import { describe, expect, it } from "vitest";
import { cariBahanHaram, memuatKata, pecahKomponen } from "@/domain/komponen";
import { alasanDitolakGerbang, hitungSidik, menetapkanHukum } from "@/domain/usulan";

const isi = { bahanId: "a", namaBahan: "Margarin", pesan: "Mohon sertifikatnya" };
const usulan = { status: "menunggu_izin", isi, sidikIsi: hitungSidik(isi) };

describe("gerbang izin", () => {
  it("meloloskan isi yang sama", () => expect(alasanDitolakGerbang(usulan, usulan.sidikIsi)).toBeNull());
  it("urutan kunci tidak mengubah sidik", () =>
    expect(hitungSidik({ pesan: isi.pesan, namaBahan: isi.namaBahan, bahanId: "a" })).toBe(usulan.sidikIsi));
  it("menolak isi yang diubah diam-diam", () =>
    expect(alasanDitolakGerbang({ ...usulan, isi: { ...isi, pesan: "lain" } }, usulan.sidikIsi)).toMatch(/berubah/));
  it("menolak jika pemilik melihat versi lain", () => expect(alasanDitolakGerbang(usulan, "lama")).toMatch(/berbeda/));
  it("menolak usulan yang sudah dijalankan", () =>
    expect(alasanDitolakGerbang({ ...usulan, status: "dijalankan" }, usulan.sidikIsi)).toMatch(/sudah diproses/));
});

describe("kata haram", () => {
  const daftar = [{ nama: "babi", sinonim: ["lard", "gelatin babi"] }, { nama: "khamar", sinonim: ["rum"] }];
  it.each(["Gelatin Babi", "lard", "gelatin (babi)", "perisa rum"])("menemukan: %s", (t) =>
    expect(cariBahanHaram(t, daftar)).not.toBeNull());
  it.each(["rumput laut", "gelatin sapi", "tanpa babi"])("tidak salah tangkap: %s", (t) =>
    expect(cariBahanHaram(t, daftar)).toBeNull());
  it("mencari kata utuh", () => expect(memuatKata("E4710", "E471")).toBe(false));
  it("nama bahan ikut diperiksa jika memuat kata haram", () =>
    expect(pecahKomponen("Bakso babi", [{ teks: "garam", terbaca: true }], (t) => t.includes("babi"))).toHaveLength(2));
});

it.each([
  ["Produk ini sudah halal.", true],
  ["Produk dinyatakan halal", true],
  ["Dua bahan masih perlu bukti. Ini bukan penetapan halal.", false],
  ["Minta sertifikat halal kepada pemasok.", false],
  ["Marshmallow ini hukumnya haram.", true],
  ["Marshmallow terindikasi haram, sebaiknya diganti.", false],
])("klaim halal: %s", (teks, hasil) => expect(menetapkanHukum(teks)).toBe(hasil));
