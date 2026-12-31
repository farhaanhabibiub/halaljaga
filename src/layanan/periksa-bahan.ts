import { desc, eq, inArray } from "drizzle-orm";
import { jalankanAgenBahan } from "@/agents/agen-bahan";
import { ambilDb } from "@/db";
import { bahan, dokumenBahan, hasilBahan, referensiBahan } from "@/db/schema";
import { tentukanStatus } from "@/domain/aturan-status";
import { cariBahanHaram, cocokPersis, pecahKomponen } from "@/domain/komponen";
import { hariIniWib } from "@/lib/tanggal";
import { rapikanKodeE } from "@/tools/cari-referensi";
import { catat } from "./audit";

/** Agen mencocokkan nama, lalu kode menentukan dan menyimpan status. */
export async function periksaBahan(kasusId: string, daftarBahan: (typeof bahan.$inferSelect)[]) {
  const db = ambilDb();
  const [referensi, dokumen] = await Promise.all([
    db.select().from(referensiBahan),
    db.select().from(dokumenBahan).where(inArray(dokumenBahan.bahanId, daftarBahan.map((b) => b.id))).orderBy(desc(dokumenBahan.nomorSertifikat)),
  ]);
  const diharamkan = referensi.filter((r) => r.kelompok === "diharamkan");

  const baris = daftarBahan
    .flatMap((b) =>
      pecahKomponen(b.nama, b.komposisi, (teks) => cariBahanHaram(teks, diharamkan) !== null).map((k) => ({ ...k, bahan: b })),
    )
    .map((k, nomor) => ({ ...k, nomor }));

  const { cocok, jumlahPencarian, token } = await jalankanAgenBahan(
    baris.filter((k) => k.terbaca).map((k) => ({ nomor: k.nomor, bahan: k.bahan.nama, teks: k.teks })),
  );

  const hariIni = hariIniWib();
  const hasil = baris.map((k) => {
    // Pengaman kode didahulukan daripada pilihan agen.
    const pilihanAgen = referensi.find((x) => x.id === cocok.get(k.nomor));
    // Yang bisa meloloskan bahan harus cocok persis. "Keripik kentang" bukan "kentang".
    const diterima = pilihanAgen && (pilihanAgen.kelompok !== "dikecualikan" || cocokPersis(rapikanKodeE(k.teks), pilihanAgen)) ? pilihanAgen : null;
    const r = cariBahanHaram(k.teks, diharamkan) ?? diterima;
    const masukan = {
      namaTertulis: k.teks,
      terbaca: k.terbaca,
      merek: k.bahan.merek,
      produsen: k.bahan.produsen,
      referensi: r && { ...r, sumber: { judul: r.judulSumber, tautan: r.tautanSumber } },
    };
    // Satu bahan bisa punya beberapa sertifikat. Cukup satu yang cocok.
    const pilihan = dokumen
      .filter((d) => d.bahanId === k.bahan.id)
      .map((d) => tentukanStatus({ ...masukan, sertifikat: { ...d, nomor: d.nomorSertifikat } }, hariIni));
    const status =
      pilihan.find((p) => p.status !== "perlu_bukti") ?? pilihan[0] ?? tentukanStatus({ ...masukan, sertifikat: null }, hariIni);
    return {
      kasusId,
      bahanId: k.bahan.id,
      urutan: k.nomor,
      namaTertulis: k.teks,
      referensiId: r?.id ?? null,
      status: status.status,
      alasan: status.alasan,
      judulSumber: status.sumber.judul,
      tautanSumber: status.sumber.tautan,
    };
  });

  await db.transaction(async (tx) => {
    await tx.delete(hasilBahan).where(eq(hasilBahan.kasusId, kasusId));
    await tx.insert(hasilBahan).values(hasil);
  });
  await catat(kasusId, "Agen Bahan", `Mencocokkan ${baris.length} baris label lewat ${jumlahPencarian} pencarian`, {
    alat: "cari_referensi_bahan",
    cocok: cocok.size,
  });
  await catat(kasusId, "Kode aturan", "Menentukan status setiap baris");
  return token;
}
