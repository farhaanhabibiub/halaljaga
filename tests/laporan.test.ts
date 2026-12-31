import { expect, it } from "vitest";
import { memuatSimulasi, sebutkanUsulan } from "@/domain/usulan";
import { tanggalIndonesia, waktuWib } from "@/lib/tanggal";

it("tanggal ditulis dalam format Indonesia dan WIB", () => {
  expect(tanggalIndonesia("2026-12-31")).toBe("31 Desember 2026");
  expect(waktuWib(new Date("2026-12-30T19:10:00Z"))).toMatch(/^31 Desember 2026 .*02\.10 WIB$/);
});

it("sertifikat simulator dikenali, sertifikat biasa tidak", () => {
  const isi = (judulSumber: string) => ({
    bahan: [{ nama: "A", merek: null, status: "tidak_ada_masalah" as const, rincian: [{ teks: "a", status: "tidak_ada_masalah" as const, alasan: "x", judulSumber, tautanSumber: null }] }],
  });
  expect(memuatSimulasi(isi("Sertifikat FIKTIF-011E5050"))).toBe(true);
  expect(memuatSimulasi(isi("Sertifikat ID123"))).toBe(false);
});

it("riwayat menyebut aksi yang diputuskan", () => {
  expect(sebutkanUsulan({ produkId: "x", namaMenu: "Bolu", alasan: "y" })).toBe("Menjeda menu Bolu");
});
