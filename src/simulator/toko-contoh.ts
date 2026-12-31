import { ambilDb } from "@/db";
import { bahan, dokumenBahan, produk, produkBahan } from "@/db/schema";
import { GalatPengguna } from "@/lib/galat";
import { daftarMenu } from "./menu";

// Semua merek, produsen, dan sertifikat di sini fiktif.
const daftarBahan = [
  { nama: "Telur ayam", tanpaTambahan: true },
  { nama: "Margarin", merek: "Fiktif Lembut", produsen: "PT Contoh Lemak", komposisi: ["minyak nabati", "garam", "pengemulsi E471"], stok: 1, sertifikat: true },
  { nama: "Tepung terigu", merek: "Fiktif Putih", produsen: "PT Contoh Tepung", komposisi: ["tepung gandum"], sertifikat: true },
  { nama: "Marshmallow", merek: "Fiktif Awan", produsen: "PT Contoh Manis", komposisi: ["gula", "gelatin babi", "perisa vanila"] },
  { nama: "Cokelat bubuk", merek: "Fiktif Kakao", produsen: "PT Contoh Kakao", komposisi: ["kakao bubuk"], sertifikat: true },
];
const daftarProduk: Record<string, string[]> = {
  "Brownies marshmallow": ["Telur ayam", "Margarin", "Tepung terigu", "Cokelat bubuk", "Marshmallow"],
  "Bolu cokelat": ["Telur ayam", "Margarin", "Tepung terigu", "Cokelat bubuk"],
  "Kue kering mentega": ["Telur ayam", "Margarin", "Tepung terigu"],
  "Cokelat panas": ["Cokelat bubuk"],
  "Telur gulung": ["Telur ayam"],
};

export async function muatTokoContoh(tokoId: string) {
  if ((await daftarMenu(tokoId)).length > 0) throw new GalatPengguna("Toko ini sudah berisi produk.");
  await ambilDb().transaction(async (tx) => {
    const idBahan = new Map<string, string>();
    for (const b of daftarBahan) {
      const [{ id }] = await tx
        .insert(bahan)
        .values({
          tokoId, nama: b.nama, merek: b.merek, produsen: b.produsen, stok: b.stok ?? 0, tanpaTambahan: b.tanpaTambahan ?? null,
          komposisi: (b.komposisi ?? []).map((teks) => ({ teks, terbaca: true })),
        })
        .returning({ id: bahan.id });
      idBahan.set(b.nama, id);
      if (b.sertifikat) {
        await tx.insert(dokumenBahan).values({ bahanId: id, nomorSertifikat: `FIKTIF-${b.nama.toUpperCase().replaceAll(" ", "-")}`, merek: b.merek!, produsen: b.produsen! });
      }
    }
    for (const [nama, resep] of Object.entries(daftarProduk)) {
      const [{ id: produkId }] = await tx.insert(produk).values({ tokoId, nama }).returning({ id: produk.id });
      await tx.insert(produkBahan).values(resep.map((b) => ({ produkId, bahanId: idBahan.get(b)! })));
    }
  });
}
