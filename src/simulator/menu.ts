import { and, asc, eq } from "drizzle-orm";
import { ambilDb } from "@/db";
import { produk } from "@/db/schema";

// SIMULASI etalase online. Status di sini tidak terhubung ke aplikasi pesan antar mana pun.

export function daftarMenu(tokoId: string) {
  return ambilDb().select().from(produk).where(eq(produk.tokoId, tokoId)).orderBy(asc(produk.nama));
}

/** Tombol pemilik sendiri, jadi tidak lewat usulan agen. */
export async function ubahStatusMenu(tokoId: string, produkId: string, status: "aktif" | "dijeda") {
  await ambilDb().update(produk).set({ status }).where(and(eq(produk.id, produkId), eq(produk.tokoId, tokoId)));
}
