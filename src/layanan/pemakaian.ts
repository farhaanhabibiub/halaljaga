import { and, count, eq, gte, sql } from "drizzle-orm";
import { ambilDb } from "@/db";
import { pemakaianAi } from "@/db/schema";
import { envBatas } from "@/lib/env";
import { GalatPengguna } from "@/lib/galat";
import { hariIniWib } from "@/lib/tanggal";

export type Token = { masuk: number; keluar: number };

/** Mencatat satu pemakaian AI, atau menolaknya jika batas harian tercapai. */
export async function mulaiPemakaian(tokoId: string, jenis: "baca_label" | "jalankan_agen") {
  const db = ambilDb();
  const batas = envBatas();
  const hariIni = gte(pemakaianAi.dibuatPada, new Date(`${hariIniWib()}T00:00:00+07:00`));
  const [[total], [milikToko]] = await Promise.all([
    db.select({ n: count() }).from(pemakaianAi).where(hariIni),
    db.select({ n: count() }).from(pemakaianAi).where(and(hariIni, eq(pemakaianAi.tokoId, tokoId))),
  ]);
  if (milikToko.n >= batas.BATAS_HARIAN_PENGUNJUNG) throw new GalatPengguna("Batas pemeriksaanmu hari ini sudah habis.");
  if (total.n >= batas.BATAS_HARIAN_TOTAL) throw new GalatPengguna("Kuota demo hari ini sudah habis. Coba lagi besok.");
  const [baris] = await db.insert(pemakaianAi).values({ tokoId, jenis }).returning({ id: pemakaianAi.id });
  return baris.id;
}

export async function tambahToken(pemakaianId: string, token: Token) {
  await ambilDb()
    .update(pemakaianAi)
    .set({
      tokenMasuk: sql`${pemakaianAi.tokenMasuk} + ${token.masuk}`,
      tokenKeluar: sql`${pemakaianAi.tokenKeluar} + ${token.keluar}`,
    })
    .where(eq(pemakaianAi.id, pemakaianId));
}
