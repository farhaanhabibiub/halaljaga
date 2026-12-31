CREATE TYPE "public"."tindakan_menu" AS ENUM('jeda', 'stok_lama', 'ganti');--> statement-breakpoint
ALTER TYPE "public"."tahap_kasus" ADD VALUE 'menunggu_keputusan' BEFORE 'draf_laporan';--> statement-breakpoint
CREATE TABLE "dampak_menu" (
	"kasus_id" uuid NOT NULL,
	"produk_id" uuid NOT NULL,
	"status_baru" "status_bahan" NOT NULL,
	"tindakan" "tindakan_menu" NOT NULL,
	"alasan" text NOT NULL,
	"usulan_id" uuid,
	CONSTRAINT "dampak_menu_kasus_id_produk_id_pk" PRIMARY KEY("kasus_id","produk_id")
);
--> statement-breakpoint
ALTER TABLE "kasus" ALTER COLUMN "produk_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "kasus" ADD COLUMN "toko_id" uuid;--> statement-breakpoint
ALTER TABLE "kasus" ADD COLUMN "judul" text;--> statement-breakpoint
-- Kasus lama diisi dari produknya dulu, baru kolomnya diwajibkan.
UPDATE "kasus" SET "toko_id" = "produk"."toko_id", "judul" = "produk"."nama" FROM "produk" WHERE "kasus"."produk_id" = "produk"."id";--> statement-breakpoint
ALTER TABLE "kasus" ALTER COLUMN "toko_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "kasus" ALTER COLUMN "judul" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "kasus" ADD COLUMN "bahan_lama_id" uuid;--> statement-breakpoint
ALTER TABLE "kasus" ADD COLUMN "bahan_baru_id" uuid;--> statement-breakpoint
ALTER TABLE "dampak_menu" ADD CONSTRAINT "dampak_menu_kasus_id_kasus_id_fk" FOREIGN KEY ("kasus_id") REFERENCES "public"."kasus"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dampak_menu" ADD CONSTRAINT "dampak_menu_produk_id_produk_id_fk" FOREIGN KEY ("produk_id") REFERENCES "public"."produk"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dampak_menu" ADD CONSTRAINT "dampak_menu_usulan_id_usulan_aksi_id_fk" FOREIGN KEY ("usulan_id") REFERENCES "public"."usulan_aksi"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kasus" ADD CONSTRAINT "kasus_toko_id_toko_id_fk" FOREIGN KEY ("toko_id") REFERENCES "public"."toko"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kasus" ADD CONSTRAINT "kasus_bahan_lama_id_bahan_id_fk" FOREIGN KEY ("bahan_lama_id") REFERENCES "public"."bahan"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kasus" ADD CONSTRAINT "kasus_bahan_baru_id_bahan_id_fk" FOREIGN KEY ("bahan_baru_id") REFERENCES "public"."bahan"("id") ON DELETE no action ON UPDATE no action;