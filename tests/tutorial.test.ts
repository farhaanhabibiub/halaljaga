import { describe, expect, it } from "vitest";
import { hasilMargarin, hasilMarshmallow, margarinBersertifikat } from "@/app/tutorial/contoh";
import { langkahGanti, langkahPeriksa } from "@/app/tutorial/langkah";
import { letakKartu } from "@/app/tutorial/tur";

const status = (b: typeof hasilMargarin, teks: string) => b.rincian.find((r) => r.teks.includes(teks))?.status;

describe("data contoh tutorial", () => {
  it("menunjukkan ketiga status yang diceritakan tutorial Periksa Produk", () => {
    expect(hasilMarshmallow.status).toBe("terindikasi_haram");
    expect(status(hasilMarshmallow, "gelatin babi")).toBe("terindikasi_haram");
    expect(status(hasilMarshmallow, "perisa")).toBe("perlu_bukti");
    expect(status(hasilMarshmallow, "gula")).toBe("tidak_ada_masalah");
  });
  it("membutuhkan bukti dulu, lalu lolos setelah sertifikatnya cocok", () => {
    expect(hasilMargarin.status).toBe("perlu_bukti");
    expect(status(hasilMargarin, "E471")).toBe("perlu_bukti");
    expect(margarinBersertifikat.status).toBe("tidak_ada_masalah");
  });
  it("tidak punya baris yang tidak ditemukan di data", () => {
    expect([...hasilMarshmallow.rincian, ...hasilMargarin.rincian].filter((r) => r.golongan === "belum_ada_data")).toEqual([]);
  });
});

describe("letak kartu tutorial", () => {
  const kartu = { w: 360, h: 220 };
  it.each([[{ w: 1440, h: 900 }], [{ w: 390, h: 844 }]])("selalu di dalam layar %o", (layar) => {
    const k = { ...kartu, w: Math.min(360, layar.w - 24) };
    for (const y of [0, 300, layar.h - 60]) for (const h of [40, 400]) {
      const p = letakKartu({ x: 10, y, w: 200, h }, k, layar);
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x + k.w).toBeLessThanOrEqual(layar.w);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y + k.h).toBeLessThanOrEqual(layar.h);
    }
  });
  it("tidak menutupi sorotan kecil", () => {
    const s = { x: 10, y: 800, w: 100, h: 40 };
    expect(letakKartu(s, kartu, { w: 390, h: 844 }).y + kartu.h).toBeLessThanOrEqual(s.y);
  });
});

it("judul langkah tidak kembar, karena dipakai sebagai key", () => {
  for (const daftar of [langkahPeriksa, langkahGanti]) expect(new Set(daftar.map((l) => l.judul)).size).toBe(daftar.length);
});
