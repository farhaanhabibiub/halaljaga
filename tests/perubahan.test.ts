import { describe, expect, it } from "vitest";
import { bandingkanBahan, batasiTindakan, type TindakanMenu } from "@/domain/perubahan";

const k = (...teks: string[]) => teks.map((t) => ({ teks: t, terbaca: true }));
const coba = (pilihan: (TindakanMenu | null)[], ...sisa: [Parameters<typeof batasiTindakan>[1], number]) =>
  batasiTindakan(pilihan.map((tindakan) => ({ tindakan })), ...sisa).map((m) => m.tindakan);

it("membandingkan komposisi, merek, dan produsen", () =>
  expect(
    bandingkanBahan(
      { merek: "A", produsen: "PT X", komposisi: k("Garam", "E471") },
      { merek: "B", produsen: " pt x ", komposisi: k("garam", "perisa") },
    ),
  ).toEqual({ merekBerubah: true, produsenBerubah: false, ditambahkan: ["perisa"], dihilangkan: ["E471"] }));

describe("batas tindakan", () => {
  it("bahan baru yang belum terbukti tidak pernah masuk resep", () =>
    expect(coba(["ganti", "ganti"], "perlu_bukti", 5)).toEqual(["jeda", "jeda"]));
  it("bahan terindikasi haram tidak pernah masuk resep", () => expect(coba(["ganti"], "terindikasi_haram", 5)).toEqual(["jeda"]));
  it("menu yang bertahan tidak melebihi stok lama", () =>
    expect(coba(["stok_lama", "stok_lama", "jeda"], "perlu_bukti", 1)).toEqual(["stok_lama", "jeda", "jeda"]));
  it("menu yang dilewatkan agen dijeda", () => expect(coba([null], "perlu_bukti", 3)).toEqual(["jeda"]));
  it("bahan baru tanpa masalah menggantikan yang lama", () =>
    expect(coba(["jeda", null], "tidak_ada_masalah", 0)).toEqual(["ganti", "ganti"]));
});
