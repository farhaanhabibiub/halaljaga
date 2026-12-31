import { and, asc, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { ambilDb } from "@/db";
import { kasus, laporan, pengguna, persetujuan, usulanAksi } from "@/db/schema";

const kueri = () =>
  ambilDb().select({ laporan }).from(laporan).innerJoin(kasus, eq(laporan.kasusId, kasus.id));

export async function daftarLaporan(tokoId: string) {
  return (await kueri().where(eq(kasus.tokoId, tokoId)).orderBy(desc(laporan.dibuatPada))).map((b) => b.laporan);
}

export async function ambilLaporan(id: string, tokoId: string) {
  if (!z.uuid().safeParse(id).success) return null;
  const [baris] = await kueri().where(and(eq(laporan.id, id), eq(kasus.tokoId, tokoId)));
  return baris?.laporan ?? null;
}

/** Semua keputusan pemilik untuk satu kasus, dari yang paling awal. */
export function riwayatPersetujuan(kasusId: string) {
  return ambilDb()
    .select({ id: persetujuan.id, keputusan: persetujuan.keputusan, waktu: persetujuan.dibuatPada, oleh: pengguna.nama, isi: usulanAksi.isi })
    .from(persetujuan)
    .innerJoin(usulanAksi, eq(persetujuan.usulanId, usulanAksi.id))
    .innerJoin(pengguna, eq(persetujuan.penggunaId, pengguna.id))
    .where(eq(usulanAksi.kasusId, kasusId))
    .orderBy(asc(persetujuan.dibuatPada));
}
