import { sql } from "drizzle-orm";
import type { IsiLaporan, IsiUsulan } from "@/domain/usulan";
import type { Komponen } from "@/domain/komponen";
import type { HasilBacaLabel } from "@/domain/label";
import {
  boolean, date, integer, jsonb, pgEnum, pgTable, primaryKey, text, timestamp, uuid,
} from "drizzle-orm/pg-core";

export const peran = pgEnum("peran", ["pemilik", "pendamping"]);
export const kelompokAturan = pgEnum("kelompok_aturan", ["diharamkan", "dikecualikan", "titik_kritis"]);
export const statusBahan = pgEnum("status_bahan", ["tidak_ada_masalah", "perlu_bukti", "terindikasi_haram"]);
export const statusMenu = pgEnum("status_menu", ["aktif", "dijeda"]);
export const jenisKasus = pgEnum("jenis_kasus", ["cek_bahan", "ganti_bahan"]);
export const tahapKasus = pgEnum("tahap_kasus", [
  "konfirmasi_data", "diperiksa", "menunggu_bukti", "menunggu_keputusan", "draf_laporan", "selesai", "dibatalkan",
]);
export const jenisUsulan = pgEnum("jenis_usulan", [
  "kirim_permintaan_bukti", "finalkan_laporan", "ganti_bahan", "jeda_menu", "buka_menu",
]);
export const tindakanMenu = pgEnum("tindakan_menu", ["jeda", "stok_lama", "ganti"]);
export const statusUsulan = pgEnum("status_usulan", ["menunggu_izin", "dijalankan", "ditolak", "diganti"]);
export const jawabanPemasok = pgEnum("jawaban_pemasok", ["sertifikat", "tidak_ada"]);
export const jenisPemakaian = pgEnum("jenis_pemakaian", ["baca_label", "jalankan_agen"]);
export const keputusan = pgEnum("keputusan", ["setuju", "tolak"]);

const id = () => uuid("id").primaryKey().defaultRandom();
const dibuatPada = () => timestamp("dibuat_pada", { withTimezone: true }).notNull().defaultNow();

export const toko = pgTable("toko", { id: id(), nama: text("nama").notNull(), dibuatPada: dibuatPada() });

export const pengguna = pgTable("pengguna", {
  id: id(),
  tokoId: uuid("toko_id").notNull().references(() => toko.id),
  nama: text("nama").notNull(),
  peran: peran("peran").notNull(),
});

// Tabel sekitar 40 bahan yang disusun Irfan dan Larisa.
export const referensiBahan = pgTable("referensi_bahan", {
  id: id(),
  nama: text("nama").notNull().unique(),
  sinonim: text("sinonim").array().notNull().default(sql`'{}'::text[]`),
  kodeE: text("kode_e"),
  kelompok: kelompokAturan("kelompok").notNull(),
  // Syarat di sumbernya, ditampilkan di Data Bahan. Tidak mengubah status, karena tiap bahan tambahan di label dinilai sendiri.
  wajibTanpaTambahan: boolean("wajib_tanpa_tambahan").notNull().default(false),
  alasan: text("alasan").notNull(),
  judulSumber: text("judul_sumber").notNull(),
  tautanSumber: text("tautan_sumber").notNull(),
  diperiksaPada: date("diperiksa_pada").notNull(),
});

export const bahan = pgTable("bahan", {
  id: id(),
  tokoId: uuid("toko_id").notNull().references(() => toko.id),
  nama: text("nama").notNull(),
  merek: text("merek"),
  produsen: text("produsen"),
  komposisi: jsonb("komposisi").$type<Komponen[]>().notNull().default([]),
  // true = pemilik menyatakan bahannya tidak punya daftar komposisi. Tidak mengubah status.
  tanpaTambahan: boolean("tanpa_tambahan"),
  // Sisa stok, dihitung dalam jumlah adonan.
  stok: integer("stok").notNull().default(0),
  dibuatPada: dibuatPada(),
});

export const dokumenBahan = pgTable("dokumen_bahan", {
  id: id(),
  bahanId: uuid("bahan_id").notNull().references(() => bahan.id),
  nomorSertifikat: text("nomor_sertifikat").notNull(),
  merek: text("merek").notNull(),
  produsen: text("produsen").notNull(),
  // Kosong berarti dokumen tidak mencantumkan tanggal akhir.
  berlakuSampai: date("berlaku_sampai"),
  tautanBerkas: text("tautan_berkas"),
});

// Produk = menu yang dijual online.
export const produk = pgTable("produk", {
  id: id(),
  tokoId: uuid("toko_id").notNull().references(() => toko.id),
  nama: text("nama").notNull(),
  status: statusMenu("status").notNull().default("aktif"),
  dibuatPada: dibuatPada(),
});

// Resep: satu produk punya banyak bahan, satu bahan dipakai banyak produk.
export const produkBahan = pgTable(
  "produk_bahan",
  {
    produkId: uuid("produk_id").notNull().references(() => produk.id),
    bahanId: uuid("bahan_id").notNull().references(() => bahan.id),
  },
  (t) => [primaryKey({ columns: [t.produkId, t.bahanId] })],
);

export const kasus = pgTable("kasus", {
  id: id(),
  tokoId: uuid("toko_id").notNull().references(() => toko.id),
  judul: text("judul").notNull(),
  jenis: jenisKasus("jenis").notNull(),
  // Diisi untuk cek_bahan.
  produkId: uuid("produk_id").references(() => produk.id),
  // Diisi untuk ganti_bahan.
  bahanLamaId: uuid("bahan_lama_id").references(() => bahan.id),
  bahanBaruId: uuid("bahan_baru_id").references(() => bahan.id),
  tahap: tahapKasus("tahap").notNull().default("konfirmasi_data"),
  // Kunci supaya agen tidak berjalan dua kali untuk kasus yang sama.
  berjalanSejak: timestamp("berjalan_sejak", { withTimezone: true }),
  galatTerakhir: text("galat_terakhir"),
  dibuatPada: dibuatPada(),
});

export const hasilBahan = pgTable("hasil_bahan", {
  id: id(),
  kasusId: uuid("kasus_id").notNull().references(() => kasus.id),
  bahanId: uuid("bahan_id").notNull().references(() => bahan.id),
  urutan: integer("urutan").notNull(),
  namaTertulis: text("nama_tertulis").notNull(),
  referensiId: uuid("referensi_id").references(() => referensiBahan.id),
  status: statusBahan("status").notNull().default("perlu_bukti"),
  alasan: text("alasan").notNull(),
  judulSumber: text("judul_sumber").notNull(),
  tautanSumber: text("tautan_sumber"),
});

// Hanya laporan final. Drafnya berupa usulan sampai pemilik setuju.
export const laporan = pgTable("laporan", {
  id: id(),
  kasusId: uuid("kasus_id").notNull().references(() => kasus.id),
  versi: integer("versi").notNull().default(1),
  isi: jsonb("isi").$type<IsiLaporan>().notNull(),
  dibuatPada: dibuatPada(),
});

// Inti gerbang izin: agen hanya bisa membuat baris di sini.
export const usulanAksi = pgTable("usulan_aksi", {
  id: id(),
  kasusId: uuid("kasus_id").notNull().references(() => kasus.id),
  jenis: jenisUsulan("jenis").notNull(),
  isi: jsonb("isi").$type<IsiUsulan>().notNull(),
  sidikIsi: text("sidik_isi").notNull(),
  status: statusUsulan("status").notNull().default("menunggu_izin"),
  dibuatPada: dibuatPada(),
});

export const persetujuan = pgTable("persetujuan", {
  id: id(),
  // Unik: satu usulan hanya punya satu keputusan. Mengubah isi = usulan baru.
  usulanId: uuid("usulan_id").notNull().unique().references(() => usulanAksi.id),
  penggunaId: uuid("pengguna_id").notNull().references(() => pengguna.id),
  keputusan: keputusan("keputusan").notNull(),
  // Sidik isi yang dilihat penyetuju, dibandingkan lagi sebelum aksi dijalankan.
  sidikIsi: text("sidik_isi").notNull(),
  dibuatPada: dibuatPada(),
});

export const jejakAudit = pgTable("jejak_audit", {
  id: id(),
  kasusId: uuid("kasus_id").references(() => kasus.id),
  pelaku: text("pelaku").notNull(),
  kejadian: text("kejadian").notNull(),
  rincian: jsonb("rincian"),
  dibuatPada: dibuatPada(),
});

// Penilaian Agen Perubahan untuk tiap menu. Dinilai ulang jika status bahan baru berubah.
export const dampakMenu = pgTable(
  "dampak_menu",
  {
    kasusId: uuid("kasus_id").notNull().references(() => kasus.id),
    produkId: uuid("produk_id").notNull().references(() => produk.id),
    statusBaru: statusBahan("status_baru").notNull(),
    tindakan: tindakanMenu("tindakan").notNull(),
    alasan: text("alasan").notNull(),
    // Kosong untuk stok_lama, karena tidak ada aksi yang perlu dijalankan.
    usulanId: uuid("usulan_id").references(() => usulanAksi.id),
  },
  (t) => [primaryKey({ columns: [t.kasusId, t.produkId] })],
);

// SIMULASI: pengganti WhatsApp atau email ke pemasok.
export const pesanPemasok = pgTable("pesan_pemasok", {
  id: id(),
  // Unik: satu usulan tidak pernah menghasilkan dua pesan.
  usulanId: uuid("usulan_id").notNull().unique().references(() => usulanAksi.id),
  kasusId: uuid("kasus_id").notNull().references(() => kasus.id),
  bahanId: uuid("bahan_id").notNull().references(() => bahan.id),
  isi: text("isi").notNull(),
  jawaban: jawabanPemasok("jawaban"),
  dibuatPada: dibuatPada(),
});

// Foto yang sama tidak dibayar dua kali.
export const hasilBacaLabel = pgTable(
  "hasil_baca_label",
  {
    sidikFoto: text("sidik_foto").notNull(),
    model: text("model").notNull(),
    hasil: jsonb("hasil").$type<HasilBacaLabel>().notNull(),
    dibuatPada: dibuatPada(),
  },
  (t) => [primaryKey({ columns: [t.sidikFoto, t.model] })],
);

export const pemakaianAi = pgTable("pemakaian_ai", {
  id: id(),
  tokoId: uuid("toko_id").notNull().references(() => toko.id),
  jenis: jenisPemakaian("jenis").notNull(),
  tokenMasuk: integer("token_masuk").notNull().default(0),
  tokenKeluar: integer("token_keluar").notNull().default(0),
  dibuatPada: dibuatPada(),
});
