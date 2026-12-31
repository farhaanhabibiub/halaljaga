CREATE TYPE "public"."jawaban_pemasok" AS ENUM('sertifikat', 'tidak_ada');--> statement-breakpoint
CREATE TYPE "public"."jenis_kasus" AS ENUM('cek_bahan', 'ganti_bahan');--> statement-breakpoint
CREATE TYPE "public"."jenis_pemakaian" AS ENUM('baca_label', 'jalankan_agen');--> statement-breakpoint
CREATE TYPE "public"."jenis_usulan" AS ENUM('kirim_permintaan_bukti', 'finalkan_laporan', 'ganti_bahan', 'jeda_menu', 'buka_menu');--> statement-breakpoint
CREATE TYPE "public"."kelompok_aturan" AS ENUM('diharamkan', 'dikecualikan', 'titik_kritis');--> statement-breakpoint
CREATE TYPE "public"."keputusan" AS ENUM('setuju', 'tolak');--> statement-breakpoint
CREATE TYPE "public"."peran" AS ENUM('pemilik', 'pendamping');--> statement-breakpoint
CREATE TYPE "public"."status_bahan" AS ENUM('tidak_ada_masalah', 'perlu_bukti', 'terindikasi_haram');--> statement-breakpoint
CREATE TYPE "public"."status_menu" AS ENUM('aktif', 'dijeda');--> statement-breakpoint
CREATE TYPE "public"."status_usulan" AS ENUM('menunggu_izin', 'dijalankan', 'ditolak', 'diganti');--> statement-breakpoint
CREATE TYPE "public"."tahap_kasus" AS ENUM('konfirmasi_data', 'diperiksa', 'menunggu_bukti', 'draf_laporan', 'selesai', 'dibatalkan');--> statement-breakpoint
CREATE TABLE "bahan" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"toko_id" uuid NOT NULL,
	"nama" text NOT NULL,
	"merek" text,
	"produsen" text,
	"komposisi" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"tanpa_tambahan" boolean,
	"stok" integer DEFAULT 0 NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "dokumen_bahan" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"bahan_id" uuid NOT NULL,
	"nomor_sertifikat" text NOT NULL,
	"merek" text NOT NULL,
	"produsen" text NOT NULL,
	"berlaku_sampai" date,
	"tautan_berkas" text
);
--> statement-breakpoint
CREATE TABLE "hasil_baca_label" (
	"sidik_foto" text NOT NULL,
	"model" text NOT NULL,
	"hasil" jsonb NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hasil_baca_label_sidik_foto_model_pk" PRIMARY KEY("sidik_foto","model")
);
--> statement-breakpoint
CREATE TABLE "hasil_bahan" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kasus_id" uuid NOT NULL,
	"bahan_id" uuid NOT NULL,
	"urutan" integer NOT NULL,
	"nama_tertulis" text NOT NULL,
	"referensi_id" uuid,
	"status" "status_bahan" DEFAULT 'perlu_bukti' NOT NULL,
	"alasan" text NOT NULL,
	"judul_sumber" text NOT NULL,
	"tautan_sumber" text
);
--> statement-breakpoint
CREATE TABLE "jejak_audit" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kasus_id" uuid,
	"pelaku" text NOT NULL,
	"kejadian" text NOT NULL,
	"rincian" jsonb,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "kasus" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"produk_id" uuid NOT NULL,
	"jenis" "jenis_kasus" NOT NULL,
	"tahap" "tahap_kasus" DEFAULT 'konfirmasi_data' NOT NULL,
	"berjalan_sejak" timestamp with time zone,
	"galat_terakhir" text,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "laporan" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kasus_id" uuid NOT NULL,
	"versi" integer DEFAULT 1 NOT NULL,
	"isi" jsonb NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pemakaian_ai" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"toko_id" uuid NOT NULL,
	"jenis" "jenis_pemakaian" NOT NULL,
	"token_masuk" integer DEFAULT 0 NOT NULL,
	"token_keluar" integer DEFAULT 0 NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pengguna" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"toko_id" uuid NOT NULL,
	"nama" text NOT NULL,
	"peran" "peran" NOT NULL
);
--> statement-breakpoint
CREATE TABLE "persetujuan" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"usulan_id" uuid NOT NULL,
	"pengguna_id" uuid NOT NULL,
	"keputusan" "keputusan" NOT NULL,
	"sidik_isi" text NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "persetujuan_usulan_id_unique" UNIQUE("usulan_id")
);
--> statement-breakpoint
CREATE TABLE "pesan_pemasok" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"usulan_id" uuid NOT NULL,
	"kasus_id" uuid NOT NULL,
	"bahan_id" uuid NOT NULL,
	"isi" text NOT NULL,
	"jawaban" "jawaban_pemasok",
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pesan_pemasok_usulan_id_unique" UNIQUE("usulan_id")
);
--> statement-breakpoint
CREATE TABLE "produk" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"toko_id" uuid NOT NULL,
	"nama" text NOT NULL,
	"status" "status_menu" DEFAULT 'aktif' NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "produk_bahan" (
	"produk_id" uuid NOT NULL,
	"bahan_id" uuid NOT NULL,
	CONSTRAINT "produk_bahan_produk_id_bahan_id_pk" PRIMARY KEY("produk_id","bahan_id")
);
--> statement-breakpoint
CREATE TABLE "referensi_bahan" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nama" text NOT NULL,
	"sinonim" text[] DEFAULT '{}'::text[] NOT NULL,
	"kode_e" text,
	"kelompok" "kelompok_aturan" NOT NULL,
	"wajib_tanpa_tambahan" boolean DEFAULT false NOT NULL,
	"alasan" text NOT NULL,
	"judul_sumber" text NOT NULL,
	"tautan_sumber" text NOT NULL,
	"diperiksa_pada" date NOT NULL,
	CONSTRAINT "referensi_bahan_nama_unique" UNIQUE("nama")
);
--> statement-breakpoint
CREATE TABLE "toko" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nama" text NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "usulan_aksi" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kasus_id" uuid NOT NULL,
	"jenis" "jenis_usulan" NOT NULL,
	"isi" jsonb NOT NULL,
	"sidik_isi" text NOT NULL,
	"status" "status_usulan" DEFAULT 'menunggu_izin' NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "bahan" ADD CONSTRAINT "bahan_toko_id_toko_id_fk" FOREIGN KEY ("toko_id") REFERENCES "public"."toko"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dokumen_bahan" ADD CONSTRAINT "dokumen_bahan_bahan_id_bahan_id_fk" FOREIGN KEY ("bahan_id") REFERENCES "public"."bahan"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hasil_bahan" ADD CONSTRAINT "hasil_bahan_kasus_id_kasus_id_fk" FOREIGN KEY ("kasus_id") REFERENCES "public"."kasus"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hasil_bahan" ADD CONSTRAINT "hasil_bahan_bahan_id_bahan_id_fk" FOREIGN KEY ("bahan_id") REFERENCES "public"."bahan"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hasil_bahan" ADD CONSTRAINT "hasil_bahan_referensi_id_referensi_bahan_id_fk" FOREIGN KEY ("referensi_id") REFERENCES "public"."referensi_bahan"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jejak_audit" ADD CONSTRAINT "jejak_audit_kasus_id_kasus_id_fk" FOREIGN KEY ("kasus_id") REFERENCES "public"."kasus"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kasus" ADD CONSTRAINT "kasus_produk_id_produk_id_fk" FOREIGN KEY ("produk_id") REFERENCES "public"."produk"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "laporan" ADD CONSTRAINT "laporan_kasus_id_kasus_id_fk" FOREIGN KEY ("kasus_id") REFERENCES "public"."kasus"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pemakaian_ai" ADD CONSTRAINT "pemakaian_ai_toko_id_toko_id_fk" FOREIGN KEY ("toko_id") REFERENCES "public"."toko"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pengguna" ADD CONSTRAINT "pengguna_toko_id_toko_id_fk" FOREIGN KEY ("toko_id") REFERENCES "public"."toko"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "persetujuan" ADD CONSTRAINT "persetujuan_usulan_id_usulan_aksi_id_fk" FOREIGN KEY ("usulan_id") REFERENCES "public"."usulan_aksi"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "persetujuan" ADD CONSTRAINT "persetujuan_pengguna_id_pengguna_id_fk" FOREIGN KEY ("pengguna_id") REFERENCES "public"."pengguna"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pesan_pemasok" ADD CONSTRAINT "pesan_pemasok_usulan_id_usulan_aksi_id_fk" FOREIGN KEY ("usulan_id") REFERENCES "public"."usulan_aksi"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pesan_pemasok" ADD CONSTRAINT "pesan_pemasok_kasus_id_kasus_id_fk" FOREIGN KEY ("kasus_id") REFERENCES "public"."kasus"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pesan_pemasok" ADD CONSTRAINT "pesan_pemasok_bahan_id_bahan_id_fk" FOREIGN KEY ("bahan_id") REFERENCES "public"."bahan"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "produk" ADD CONSTRAINT "produk_toko_id_toko_id_fk" FOREIGN KEY ("toko_id") REFERENCES "public"."toko"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "produk_bahan" ADD CONSTRAINT "produk_bahan_produk_id_produk_id_fk" FOREIGN KEY ("produk_id") REFERENCES "public"."produk"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "produk_bahan" ADD CONSTRAINT "produk_bahan_bahan_id_bahan_id_fk" FOREIGN KEY ("bahan_id") REFERENCES "public"."bahan"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "usulan_aksi" ADD CONSTRAINT "usulan_aksi_kasus_id_kasus_id_fk" FOREIGN KEY ("kasus_id") REFERENCES "public"."kasus"("id") ON DELETE no action ON UPDATE no action;