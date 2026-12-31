import { expect, it } from "vitest";
import { tentukanArahan, type KeadaanKasus } from "@/domain/arahan";

const dasar: KeadaanKasus = { tahap: "menunggu_bukti", berjalan: false, usulanMenunggu: 0, pesanBelumDijawab: 0, pesanDijawab: 0 };
it.each<[string, Partial<KeadaanKasus>, string | null]>([
  ["agen bekerja", { berjalan: true, usulanMenunggu: 1 }, "berjalan"],
  ["usulan didahulukan daripada pemasok", { usulanMenunggu: 1, pesanBelumDijawab: 1 }, "putuskan"],
  ["menunggu pemasok", { pesanBelumDijawab: 1, pesanDijawab: 1 }, "pemasok"],
  ["semua pemasok menjawab", { pesanDijawab: 2 }, "lanjut"],
  ["permintaan bukti ditolak", {}, "pilih"],
  ["laporan ditolak", { tahap: "draf_laporan" }, "pilih"],
  ["semua usulan menu diputuskan", { tahap: "menunggu_keputusan" }, "lanjut"],
  ["agen gagal", { tahap: "diperiksa" }, "lanjut"],
  ["selesai", { tahap: "selesai" }, null],
])("%s", (_, ubah, hasil) => expect(tentukanArahan({ ...dasar, ...ubah })).toBe(hasil));
