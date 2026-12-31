import { and, desc, eq, inArray, notInArray } from "drizzle-orm";
import { ambilDb } from "@/db";
import { kasus, laporan, pesanPemasok, usulanAksi } from "@/db/schema";
import { tentukanArahan, type Arahan } from "@/domain/arahan";
import { masihBerjalan } from "./kasus";

export type KasusTerbuka = { id: string; judul: string; tahap: (typeof kasus.$inferSelect)["tahap"]; arahan: Arahan };

/** Semua kasus toko yang belum ditutup, beserta apa yang ditunggunya. Terbaru di atas. */
export async function daftarArahan(tokoId: string): Promise<KasusTerbuka[]> {
  const db = ambilDb();
  const terbuka = await db.select().from(kasus)
    .where(and(eq(kasus.tokoId, tokoId), notInArray(kasus.tahap, ["selesai", "dibatalkan"]))).orderBy(desc(kasus.dibuatPada));
  if (terbuka.length === 0) return [];
  const id = terbuka.map((k) => k.id);
  const [usulan, pesan] = await Promise.all([
    db.select({ kasusId: usulanAksi.kasusId }).from(usulanAksi).where(and(inArray(usulanAksi.kasusId, id), eq(usulanAksi.status, "menunggu_izin"))),
    db.select({ kasusId: pesanPemasok.kasusId, jawaban: pesanPemasok.jawaban }).from(pesanPemasok).where(inArray(pesanPemasok.kasusId, id)),
  ]);
  return terbuka.flatMap((k) => {
    const milik = pesan.filter((p) => p.kasusId === k.id);
    const arahan = tentukanArahan({
      tahap: k.tahap,
      berjalan: masihBerjalan(k.berjalanSejak),
      usulanMenunggu: usulan.filter((u) => u.kasusId === k.id).length,
      pesanBelumDijawab: milik.filter((p) => p.jawaban === null).length,
      pesanDijawab: milik.filter((p) => p.jawaban !== null).length,
    });
    return arahan ? [{ id: k.id, judul: k.judul, tahap: k.tahap, arahan }] : [];
  });
}

/** Halaman yang dibuka setelah pemilik memutuskan sebuah usulan. null berarti tetap di Persetujuan. */
export async function tujuanSetelahKeputusan(kasusId: string, tokoId: string) {
  const [final] = await ambilDb().select({ id: laporan.id }).from(laporan)
    .innerJoin(kasus, eq(laporan.kasusId, kasus.id)).where(and(eq(laporan.kasusId, kasusId), eq(kasus.tokoId, tokoId)));
  if (final) return `/laporan/${final.id}`;
  const ini = (await daftarArahan(tokoId)).find((k) => k.id === kasusId);
  return ini?.arahan === "lanjut" ? `/hasil/${kasusId}?lanjut=1` : null;
}
