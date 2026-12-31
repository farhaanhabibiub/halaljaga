import { and, asc, count, eq, ilike, or, sql } from "drizzle-orm";
import { ambilDb } from "@/db";
import { referensiBahan } from "@/db/schema";

type Kelompok = (typeof referensiBahan.$inferSelect)["kelompok"];

export function hitungReferensi() {
  return ambilDb().select({ kelompok: referensiBahan.kelompok, jumlah: count() }).from(referensiBahan).groupBy(referensiBahan.kelompok).orderBy(asc(referensiBahan.kelompok));
}

/** Mencari di nama, nama lain, dan kode E. Tanda % dan _ dari pengguna dicari apa adanya. */
export function saringReferensi(kata: string, kelompok: Kelompok | null) {
  const pola = `%${kata.replace(/[\\%_]/g, "\\$&")}%`;
  return ambilDb().select().from(referensiBahan)
    .where(and(
      kelompok ? eq(referensiBahan.kelompok, kelompok) : undefined,
      kata ? or(ilike(referensiBahan.nama, pola), ilike(referensiBahan.kodeE, pola), sql`array_to_string(${referensiBahan.sinonim}, ' | ') ilike ${pola}`) : undefined,
    ))
    .orderBy(sql`lower(${referensiBahan.nama})`);
}
