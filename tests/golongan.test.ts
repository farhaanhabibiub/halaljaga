import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ALASAN_BELUM_ADA, golongkan } from "@/domain/aturan-status";
import { cariBahanHaram, cocokPersis } from "@/domain/komponen";
import { nilaiCocok } from "@/tools/cari-referensi";

const tabel: { nama: string; sinonim: string[]; kodeE: string | null; kelompok: string; wajibTanpaTambahan: boolean; tautanSumber: string; judulSumber: string; alasan: string }[] =
  JSON.parse(readFileSync("data/referensi-bahan.json", "utf8"));
const ref = (nama: string) => tabel.find((b) => b.nama === nama)!;

describe("golongan", () => {
  it("membedakan titik kritis dari bahan yang belum ada datanya", () => {
    expect(golongkan("perlu_bukti", "titik_kritis", "x")).toBe("titik_kritis");
    expect(golongkan("perlu_bukti", null, ALASAN_BELUM_ADA)).toBe("belum_ada_data");
    expect(golongkan("perlu_bukti", null, "Tulisan pada label tidak terbaca.")).toBe("perlu_dipastikan");
    expect(golongkan("perlu_bukti", "dikecualikan", "x")).toBe("perlu_dipastikan");
    expect(golongkan("tidak_ada_masalah", "titik_kritis", "x")).toBeNull();
  });
});

describe("cocok persis", () => {
  it.each([
    ["Antioksidan BHA", "BHA", true],
    ["pengawet natrium benzoat", "natrium benzoat", true],
    ["Garam (1,2%)", "garam", true],
    ["Pengembang natrium bikarbonat", "natrium bikarbonat", true],
    ["garam beryodium", "garam", false],
    ["bumbu garam", "garam", false],
    ["perisa BHA", "BHA", false],
    ["antioksidan", "BHA", false],
    ["Antikempal silikon dioksida E551", "silikon dioksida", true],
    ["E551", "silikon dioksida", true],
    ["silikon dioksida E552", "silikon dioksida", false],
    ["keripik kentang", "kentang", false],
  ])("%s dan %s: %s", (teks, nama, hasil) => expect(cocokPersis(teks, ref(nama))).toBe(hasil));
});

it("nama di tabel unik dan setiap baris punya sumber", () => {
  expect(new Set(tabel.map((b) => b.nama)).size).toBe(tabel.length);
  // Penilaian tim tidak boleh diberi tautan, dan yang lain wajib punya.
  expect(tabel.filter((b) => b.tautanSumber.startsWith("https://") === (b.judulSumber === "Penilaian tim HalalJaga"))).toEqual([]);
});

it("setiap nama, sinonim, dan kode E hanya menunjuk satu bahan", () => {
  const istilah = tabel.flatMap((b) => [b.nama, ...b.sinonim, ...(b.kodeE ? [b.kodeE] : [])]).map((i) => i.toLowerCase());
  expect(istilah.filter((i, n) => istilah.indexOf(i) !== n)).toEqual([]);
});

it("bahan yang punya jalur nyata ke sumber haram tidak ikut diloloskan", () => {
  const tertahan = ["daging", "daging sapi", "daging ayam", "gelatin", "kolagen", "enzim", "rennet", "perisa", "lesitin", "mono- dan digliserida", "gliserin", "keju", "ragi", "margarin", "shortening", "minyak ikan", "sirup glukosa", "maltodekstrin"];
  expect(tertahan.map((n) => [n, ref(n)?.kelompok])).toEqual(tertahan.map((n) => [n, "titik_kritis"]));
});

it("gula dan minyak nabati lolos dengan catatan LPPOM, turunannya yang berisiko tidak", () => {
  for (const [nama, teks] of [["gula", "Gula pasir"], ["minyak nabati", "Minyak nabati (kelapa sawit)"], ["minyak nabati", "Minyak nabati kelapa sawit"]]) {
    expect(ref(nama)).toMatchObject({ kelompok: "dikecualikan", judulSumber: "Aturan tim HalalJaga", alasan: expect.stringContaining("LPPOM") });
    expect(cocokPersis(teks, ref(nama))).toBe(true);
  }
  expect(cocokPersis("gula invert", ref("gula"))).toBe(false);
  expect(cocokPersis("lemak nabati terhidrogenasi", ref("minyak nabati"))).toBe(false);
});

it("aturan tim tidak menyamar sebagai sumber resmi", () => {
  const tim = tabel.filter((b) => b.alasan.includes(" tim "));
  expect(tim.length).toBeGreaterThan(5);
  expect(tim.every((b) => /^(Aturan|Penilaian) tim HalalJaga$/.test(b.judulSumber) || b.kelompok === "diharamkan")).toBe(true);
});

it("bahan yang lolos tidak memuat kata yang diharamkan", () => {
  const haram = tabel.filter((b) => b.kelompok === "diharamkan");
  const lolos = tabel.filter((b) => b.kelompok === "dikecualikan").flatMap((b) => [b.nama, ...b.sinonim]);
  expect(lolos.filter((n) => cariBahanHaram(n, haram))).toEqual([]);
});

it("pencarian menaruh nama yang sama persis di urutan pertama untuk semua bahan", () => {
  const istilah = tabel.map((b) => ({ nama: b.nama, daftar: [b.nama, ...b.sinonim, ...(b.kodeE ? [b.kodeE] : [])] }));
  const salah = tabel.filter(({ nama }) => {
    const nilai = istilah.map((b) => ({ nama: b.nama, n: Math.max(...b.daftar.map((i) => nilaiCocok(i, nama.toLowerCase()))) }));
    return nilai.sort((x, y) => y.n - x.n)[0].nama !== nama;
  });
  expect(salah).toEqual([]);
});
