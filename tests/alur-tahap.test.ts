import { describe, expect, it } from "vitest";
import { alurTahap } from "@/domain/alur-tahap";

const keadaan = (t: Parameters<typeof alurTahap>[0]) => alurTahap(t).map((x) => x.keadaan);

describe("alur lima tahap", () => {
  it("tidak pernah melompati tahap", () => {
    for (const t of ["konfirmasi_data", "diperiksa", "menunggu_bukti", "menunggu_keputusan", "draf_laporan", "selesai"] as const) {
      const urut = keadaan(t).map((k) => ["selesai", "sekarang", "belum"].indexOf(k));
      expect(urut).toEqual([...urut].sort());
    }
  });
  it("permintaan bukti yang belum disetujui tetap di tahap ketiga", () =>
    expect(keadaan("menunggu_bukti")).toEqual(["selesai", "selesai", "sekarang", "belum", "belum"]));
  it("bukti yang tidak pernah diminta ditulis dilewati, bukan selesai", () => {
    expect(alurTahap("draf_laporan", false)[2]).toEqual({ nama: "Bukti diminta", keadaan: "dilewati" });
    expect(alurTahap("draf_laporan", true)[2].keadaan).toBe("selesai");
  });
  it("laporan final: semua selesai", () => expect(new Set(keadaan("selesai"))).toEqual(new Set(["selesai"])));
});
