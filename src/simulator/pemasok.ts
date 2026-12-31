import { and, desc, eq, isNull } from "drizzle-orm";
import { ambilDb } from "@/db";
import { bahan, dokumenBahan, jejakAudit, kasus, pesanPemasok } from "@/db/schema";
import { GalatPengguna } from "@/lib/galat";

// SIMULASI. Tidak ada pesan yang benar-benar terkirim, dan semua sertifikatnya fiktif.

export function daftarPesan(tokoId: string) {
  return ambilDb()
    .select({ pesan: pesanPemasok, bahan, judul: kasus.judul })
    .from(pesanPemasok)
    .innerJoin(bahan, eq(pesanPemasok.bahanId, bahan.id))
    .innerJoin(kasus, eq(pesanPemasok.kasusId, kasus.id))
    .where(eq(bahan.tokoId, tokoId))
    .orderBy(desc(pesanPemasok.dibuatPada));
}

export async function jawabSebagaiPemasok(tokoId: string, pesanId: string, jawaban: "sertifikat" | "tidak_ada") {
  await ambilDb().transaction(async (tx) => {
    const [baris] = await tx
      .select({ pesan: pesanPemasok, bahan })
      .from(pesanPemasok)
      .innerJoin(bahan, eq(pesanPemasok.bahanId, bahan.id))
      .where(and(eq(pesanPemasok.id, pesanId), eq(bahan.tokoId, tokoId)));
    if (!baris) throw new GalatPengguna("Pesan tidak ditemukan.");
    if (jawaban === "sertifikat" && !(baris.bahan.merek && baris.bahan.produsen)) {
      throw new GalatPengguna("Isi merek dan produsen bahan ini dulu supaya sertifikatnya bisa dicocokkan.");
    }
    // Syarat isNull memastikan pesan hanya dijawab satu kali.
    const [terjawab] = await tx.update(pesanPemasok).set({ jawaban })
      .where(and(eq(pesanPemasok.id, pesanId), isNull(pesanPemasok.jawaban))).returning();
    if (!terjawab) throw new GalatPengguna("Pesan ini sudah dijawab.");
    if (jawaban === "sertifikat") {
      await tx.insert(dokumenBahan).values({
        bahanId: baris.bahan.id,
        nomorSertifikat: `FIKTIF-${pesanId.slice(0, 8).toUpperCase()}`,
        merek: baris.bahan.merek!,
        produsen: baris.bahan.produsen!,
      });
    }
    await tx.insert(jejakAudit).values({
      kasusId: baris.pesan.kasusId,
      pelaku: "Pemasok (simulasi)",
      kejadian: jawaban === "sertifikat" ? `Mengirim sertifikat fiktif untuk ${baris.bahan.nama}` : `Tidak punya bukti untuk ${baris.bahan.nama}`,
    });
  });
}
