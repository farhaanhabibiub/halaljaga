import { asc, desc, eq, inArray } from "drizzle-orm";
import { ambilDb } from "@/db";
import { hasilBahan, jejakAudit, kasus, laporan, pesanPemasok, produkBahan } from "@/db/schema";
import { statusProduk, type StatusBahan } from "@/domain/aturan-status";
import { daftarArahan } from "./arahan";
import { daftarProduk, daftarUsulan } from "./kasus";

/** Status bahan tiap kasus, dan bahan apa saja yang diperiksa di dalamnya. */
async function statusKasus(kasusId: string[]) {
  if (kasusId.length === 0) return new Map<string, { status: StatusBahan; bahan: Set<string> }>();
  const baris = await ambilDb().select({ kasusId: hasilBahan.kasusId, bahanId: hasilBahan.bahanId, status: hasilBahan.status })
    .from(hasilBahan).where(inArray(hasilBahan.kasusId, kasusId));
  return new Map([...new Set(baris.map((b) => b.kasusId))].map((id) => {
    const milik = baris.filter((b) => b.kasusId === id);
    return [id, { status: statusProduk(milik.map((b) => b.status)), bahan: new Set(milik.map((b) => b.bahanId)) }];
  }));
}

/** Semua yang tampil di Beranda. Setiap angka dihitung dari basis data, tidak ada yang ditulis tetap. */
export async function dataBeranda(tokoId: string) {
  const db = ambilDb();
  const [produk, arahan, usulan, final, pesan, aktivitas] = await Promise.all([
    daftarProduk(tokoId),
    daftarArahan(tokoId),
    daftarUsulan(tokoId),
    db.select({ id: laporan.id }).from(laporan).innerJoin(kasus, eq(laporan.kasusId, kasus.id)).where(eq(kasus.tokoId, tokoId)),
    db.select({ kasusId: pesanPemasok.kasusId, isi: pesanPemasok.isi, jawaban: pesanPemasok.jawaban })
      .from(pesanPemasok).innerJoin(kasus, eq(pesanPemasok.kasusId, kasus.id)).where(eq(kasus.tokoId, tokoId)).orderBy(asc(pesanPemasok.dibuatPada)),
    db.select({ id: jejakAudit.id, pelaku: jejakAudit.pelaku, kejadian: jejakAudit.kejadian, waktu: jejakAudit.dibuatPada, kasusId: kasus.id, judul: kasus.judul })
      .from(jejakAudit).innerJoin(kasus, eq(jejakAudit.kasusId, kasus.id)).where(eq(kasus.tokoId, tokoId)).orderBy(desc(jejakAudit.dibuatPada)).limit(8),
  ]);
  const produkId = produk.map((p) => p.id);
  const [status, resep] = await Promise.all([
    statusKasus([...produk.flatMap((p) => (p.kasusId ? [p.kasusId] : [])), ...arahan.map((k) => k.id)]),
    produkId.length > 0 ? db.select().from(produkBahan).where(inArray(produkBahan.produkId, produkId)) : [],
  ]);

  return {
    produk: produk.map((p) => {
      const hasil = p.kasusId ? status.get(p.kasusId) : undefined;
      // Setelah ganti bahan, hasil pemeriksaan lama tidak lagi menggambarkan resep yang sekarang.
      const resepBerubah = hasil !== undefined && resep.some((r) => r.produkId === p.id && !hasil.bahan.has(r.bahanId));
      return { ...p, statusBahan: hasil && !resepBerubah ? hasil.status : null, resepBerubah };
    }),
    langkah: arahan.map((k) => ({
      ...k,
      status: status.get(k.id)?.status ?? null,
      usulan: usulan.filter((u) => u.usulan.kasusId === k.id).map((u) => u.usulan.isi),
      pesan: pesan.filter((p) => p.kasusId === k.id && p.jawaban === null).map((p) => p.isi),
    })),
    aktivitas,
    jumlah: {
      produk: produk.length,
      usulan: usulan.length,
      pemasok: pesan.filter((p) => p.jawaban === null && arahan.some((k) => k.id === p.kasusId)).length,
      laporan: final.length,
      dijeda: produk.filter((p) => p.status === "dijeda").length,
    },
  };
}
