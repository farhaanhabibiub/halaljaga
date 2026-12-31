import { expect, it } from "vitest";
import { tentukanStatus } from "@/domain/aturan-status";
import { bandingkanBahan } from "@/domain/perubahan";
import { produsenSama } from "@/domain/produsen";

it.each([
  ["PT Contoh Pangan Tbk.", "PT. CONTOH PANGAN, Tbk", true],
  ["Contoh  Pangan", "PT Contoh Pangan", true],
  ["Contoh", "PT Contoh Pangan Tbk", false],
  ["PT Contoh Pangan", "CV Contoh Pangan", false],
  [null, "PT Contoh Pangan", false],
  [null, null, true],
])("%s dan %s: %s", (kiri, kanan, hasil) => {
  expect(produsenSama(kiri, kanan)).toBe(hasil);
});

const status = (produsen: string | null, produsenSertifikat = "PT CONTOH PANGAN Tbk.") =>
  tentukanStatus(
    {
      namaTertulis: "biskuit", terbaca: true, merek: "Merek A", produsen, referensi: null,
      sertifikat: { nomor: "FIKTIF-001", merek: "Merek A", produsen: produsenSertifikat, berlakuSampai: null },
    },
    "2026-12-30",
  ).status;

it("sertifikat tetap cocok walaupun penulisan PT dan Tbk berbeda", () => {
  expect(status("Contoh Pangan")).toBe("tidak_ada_masalah");
});

it("nama produsen yang hanya sebagian atau kosong tidak mencocokkan sertifikat", () => {
  expect(status("Contoh")).toBe("perlu_bukti");
  expect(status(null)).toBe("perlu_bukti");
  expect(status(null, "")).toBe("perlu_bukti");
  expect(status("PT", "PT")).toBe("perlu_bukti");
});

it("beda penulisan produsen bukan perubahan bahan", () => {
  const isi = { merek: "Merek A", komposisi: [] };
  const lama = { ...isi, produsen: "PT Contoh Pangan Tbk." };
  expect(bandingkanBahan(lama as never, { ...isi, produsen: "Contoh Pangan" } as never).produsenBerubah).toBe(false);
});
