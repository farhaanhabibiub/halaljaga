import referensi from "../../../data/referensi-bahan.json";
import type { Usulan } from "@/components/isi-usulan";
import { golongkan, statusProduk, tentukanStatus, type ReferensiBahan, type Sertifikat } from "@/domain/aturan-status";
import { cariBahanHaram, cocokPersis } from "@/domain/komponen";
import { PERINGATAN, type IsiLaporan, type IsiUsulan } from "@/domain/usulan";
import type { MasukanBahan } from "@/layanan/kasus";

// Semua nama, merek, dan sertifikat di sini fiktif. Statusnya tidak ditulis tangan: dihitung dengan
// data dan kode aturan yang sama dengan pemeriksaan asli, jadi tutorial tidak bisa berbeda dari aplikasi.
const HARI = "2026-12-31";
export const WAKTU = new Date("2026-12-31T02:00:00Z");

type Contoh = { nama: string; merek: string; produsen: string; baris: { teks: string; rujukan?: string }[] };

export const marshmallow: Contoh = {
  nama: "Marshmallow Vanila", merek: "Awan Ceria", produsen: "PT Contoh Awan Ceria",
  baris: [{ teks: "sirup glukosa", rujukan: "sirup glukosa" }, { teks: "gula" }, { teks: "air" }, { teks: "gelatin babi" }, { teks: "pati jagung" }, { teks: "perisa vanila", rujukan: "perisa" }],
};
export const margarin: Contoh = {
  nama: "Margarin Serbaguna", merek: "Lembayung", produsen: "PT Contoh Lemak Lembayung",
  baris: [
    { teks: "minyak nabati kelapa sawit" }, { teks: "air" }, { teks: "garam" }, { teks: "pengemulsi mono- dan digliserida E471", rujukan: "mono- dan digliserida" },
    { teks: "perisa mentega", rujukan: "perisa" }, { teks: "pewarna beta karoten", rujukan: "beta karoten" },
  ],
};

export const keMasukan = (b: Contoh): MasukanBahan => ({
  nama: b.nama, merek: b.merek, produsen: b.produsen, komposisi: b.baris.map(({ teks }) => ({ teks, terbaca: true })), tanpaTambahan: false, sertifikat: null,
});

const diharamkan = referensi.filter((r) => r.kelompok === "diharamkan");

/** `rujukan` menggantikan pilihan Agen Bahan. Selebihnya sama dengan layanan/periksa-bahan.ts. */
export function periksaContoh(b: Contoh, sertifikat: Sertifikat | null = null): IsiLaporan["bahan"][number] & { id: string } {
  const rincian = b.baris.map(({ teks, rujukan }) => {
    const r = cariBahanHaram(teks, diharamkan) ?? referensi.find((x) => (rujukan ? x.nama === rujukan : cocokPersis(teks, x)));
    const acuan = r ? ({ ...r, sumber: { judul: r.judulSumber, tautan: r.tautanSumber } } as ReferensiBahan) : null;
    const s = tentukanStatus({ namaTertulis: teks, terbaca: true, merek: b.merek, produsen: b.produsen, referensi: acuan, sertifikat }, HARI);
    return { teks, status: s.status, golongan: golongkan(s.status, acuan?.kelompok ?? null, s.alasan), alasan: s.alasan, judulSumber: s.sumber.judul, tautanSumber: s.sumber.tautan };
  });
  return { id: b.nama, nama: b.nama, merek: b.merek, produsen: b.produsen, status: statusProduk(rincian.map((r) => r.status)), rincian };
}

export const hasilMarshmallow = periksaContoh(marshmallow);
export const hasilMargarin = periksaContoh(margarin);
export const margarinBersertifikat = periksaContoh(margarin, { nomor: "FIKTIF-TUTORIAL", merek: margarin.merek, produsen: margarin.produsen, berlakuSampai: null });

export const PRODUK = "Brownies marshmallow";
export const JUDUL_GANTI = "Ganti Margarin";
export const LAMA = "Margarin Fiktif Lembut";
export const BARU = "Margarin Serbaguna Lembayung";

const usulan = (id: string, jenis: Usulan["jenis"], isi: IsiUsulan): Usulan => ({ id, kasusId: "contoh", jenis, isi, sidikIsi: id, status: "menunggu_izin", dibuatPada: WAKTU });

export const usulanLaporan = usulan("laporan", "finalkan_laporan", {
  produk: PRODUK, tanggal: HARI, status: hasilMarshmallow.status, bahan: [hasilMarshmallow], peringatan: PERINGATAN,
  ringkasan: "Marshmallow Vanila terindikasi haram karena labelnya mencantumkan gelatin babi. Sebaiknya cari marshmallow lain yang punya sertifikat halal, lalu periksa lagi produknya.",
});

export const menuTerdampak = [
  { nama: "Bolu cokelat", hasil: "Tetap dijual dengan stok lama", alasan: "Sisa margarin lama cukup untuk satu adonan." },
  { nama: "Brownies marshmallow", hasil: "Diusulkan dijeda", alasan: "Stok lama habis dan margarin baru belum punya bukti." },
  { nama: "Kue kering mentega", hasil: "Diusulkan dijeda", alasan: "Stok lama habis dan margarin baru belum punya bukti." },
];

export const PESAN = `Halo, kami memakai ${BARU}. Boleh kirim sertifikat halal yang masih berlaku, serta sumber bahan pengemulsi E471 dan perisa menteganya? Terima kasih.`;
export const usulanBukti = usulan("bukti", "kirim_permintaan_bukti", { bahanId: hasilMargarin.id, namaBahan: BARU, pesan: PESAN });
export const usulanGanti = [
  usulanBukti,
  ...menuTerdampak.slice(1).map((m) => usulan(m.nama, "jeda_menu", { produkId: m.nama, namaMenu: m.nama, alasan: m.alasan })),
];
export const usulanResep = usulan("resep", "ganti_bahan", {
  dari: LAMA, menjadi: BARU, bahanBaruId: hasilMargarin.id, resep: menuTerdampak.map((m) => ({ produkId: m.nama, namaMenu: m.nama, bahanLamaId: "lama" })),
});
