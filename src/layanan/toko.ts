import { and, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { ambilDb } from "@/db";
import { pengguna, toko } from "@/db/schema";
import { GalatPengguna } from "@/lib/galat";

// Aplikasi demo dibuka tanpa login. Setiap pengunjung mendapat toko sendiri,
// dan UUID acak di cookie menjadi kuncinya, jadi datanya tidak tercampur.
const NAMA_COOKIE = "halaljaga_toko";
const POLA_UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export async function ambilTokoId() {
  const nilai = (await cookies()).get(NAMA_COOKIE)?.value;
  return nilai && POLA_UUID.test(nilai) ? nilai : null;
}

/** Dipakai semua aksi yang mengubah data toko yang sudah ada. */
export async function wajibPemilik() {
  const tokoId = await ambilTokoId();
  const [orang] = tokoId
    ? await ambilDb().select().from(pengguna).where(and(eq(pengguna.tokoId, tokoId), eq(pengguna.peran, "pemilik")))
    : [];
  if (!orang) throw new GalatPengguna("Sesi demo tidak ditemukan. Mulai lagi dari Periksa Produk.");
  return { tokoId: orang.tokoId, penggunaId: orang.id };
}

/** Membuat toko demo saat pengunjung pertama kali memakai aplikasi. Hanya boleh dipanggil dari server action. */
export async function pastikanToko() {
  const lama = await ambilTokoId();
  if (lama) {
    const [ada] = await ambilDb().select({ id: toko.id }).from(toko).where(eq(toko.id, lama));
    if (ada) return ada.id;
  }
  const id = await ambilDb().transaction(async (tx) => {
    const [baru] = await tx.insert(toko).values({ nama: "Toko demo" }).returning();
    await tx.insert(pengguna).values({ tokoId: baru.id, nama: "Pemilik demo", peran: "pemilik" });
    return baru.id;
  });
  (await cookies()).set(NAMA_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 30,
    path: "/",
  });
  return id;
}

export async function lupakanToko() {
  (await cookies()).delete(NAMA_COOKIE);
}
