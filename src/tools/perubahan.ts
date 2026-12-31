import { and, asc, eq, sql } from "drizzle-orm";
import { ambilDb } from "@/db";
import { bahan, dampakMenu, produk, produkBahan, usulanAksi } from "@/db/schema";
import { bandingkanBahan, HASIL_DIGANTI } from "@/domain/perubahan";
import { produsenSama } from "@/domain/produsen";

async function ambilBahan(id: string) {
  const [baris] = await ambilDb().select().from(bahan).where(eq(bahan.id, id));
  return baris;
}

export async function bandingkan(bahanLamaId: string, bahanBaruId: string) {
  const [lama, baru] = await Promise.all([ambilBahan(bahanLamaId), ambilBahan(bahanBaruId)]);
  return { lama, baru, beda: bandingkanBahan(lama, baru) };
}

export async function cekStok(bahanLamaId: string) {
  return (await ambilBahan(bahanLamaId)).stok;
}

/**
 * Menu yang resepnya memakai bahan yang sama. "Sama" berarti nama, merek, dan produsennya sama,
 * karena tiap produk bisa menyimpan catatan bahannya sendiri.
 */
export async function cariMenuTerdampak(bahanLamaId: string) {
  const lama = await ambilBahan(bahanLamaId);
  const sama = (kolom: typeof bahan.nama | typeof bahan.merek, nilai: string | null) =>
    sql`lower(trim(coalesce(${kolom}, ''))) = lower(trim(${nilai ?? ""}))`;
  const baris = await ambilDb()
    .select({ produkId: produk.id, nama: produk.nama, status: produk.status, bahanLamaId: bahan.id, produsen: bahan.produsen })
    .from(produkBahan)
    .innerJoin(bahan, eq(produkBahan.bahanId, bahan.id))
    .innerJoin(produk, eq(produkBahan.produkId, produk.id))
    .where(and(eq(produk.tokoId, lama.tokoId), sama(bahan.nama, lama.nama), sama(bahan.merek, lama.merek)))
    .orderBy(asc(produk.nama));
  const cocok = baris.filter((b) => produsenSama(b.produsen, lama.produsen));
  return [...new Map(cocok.map((b) => [b.produkId, b])).values()];
}

/** Penilaian yang tersimpan, beserta keputusan pemilik. */
export async function bacaDampak(kasusId: string) {
  const baris = await ambilDb()
    .select({ dampak: dampakMenu, nama: produk.nama, usulan: usulanAksi.status })
    .from(dampakMenu)
    .innerJoin(produk, eq(dampakMenu.produkId, produk.id))
    .leftJoin(usulanAksi, eq(dampakMenu.usulanId, usulanAksi.id))
    .where(eq(dampakMenu.kasusId, kasusId))
    .orderBy(asc(produk.nama));
  return baris.map(({ dampak, nama, usulan }) => ({ ...dampak, nama, usulan, hasil: jelaskanHasil(dampak.tindakan, usulan) }));
}

function jelaskanHasil(tindakan: "jeda" | "stok_lama" | "ganti", usulan: string | null) {
  if (tindakan === "stok_lama") return "Tetap dijual dengan stok lama";
  if (usulan === null) return "Sudah dijeda sebelumnya";
  if (usulan === "menunggu_izin") return tindakan === "jeda" ? "Diusulkan dijeda" : "Diusulkan memakai bahan baru";
  if (usulan === "dijalankan") return tindakan === "jeda" ? "Dijeda" : HASIL_DIGANTI;
  return tindakan === "jeda" ? "Tidak dijeda, sesuai keputusan pemilik" : "Tetap memakai bahan lama, sesuai keputusan pemilik";
}
