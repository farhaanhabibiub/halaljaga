import { ambilDb } from "@/db";
import { referensiBahan } from "@/db/schema";
import { memuatKata } from "@/domain/komponen";

/** "INS 471" dan "e-471" menjadi "E471", bentuk yang dipakai di tabel. */
export function rapikanKodeE(teks: string) {
  return teks.replace(/\b(?:e|ins)[\s-]*(\d{3,4}[a-z]?)\b/gi, (_, nomor: string) => `E${nomor.toUpperCase()}`);
}

/**
 * Seberapa dekat satu istilah dengan kata kunci. Makin besar makin dekat, 0 berarti tidak cocok.
 * Untuk "bawang putih bubuk", "bawang putih" mengalahkan "bawang", karena istilahnya lebih panjang.
 */
export function nilaiCocok(istilah: string, kunci: string) {
  const i = istilah.toLowerCase();
  if (i === kunci) return 1000;
  // Pemeriksaan murah ini menyaring hampir semua baris, sehingga tabel besar tetap cepat dicari.
  if (!i.includes(kunci) && !kunci.includes(i)) return 0;
  if (memuatKata(kunci, i)) return 500 + Math.min(i.length, 400);
  if (memuatKata(i, kunci)) return 400 - Math.min(i.length, 300);
  // Hanya potongan kata, misalnya "teri" di dalam "bakteri". Tetap ditawarkan, tetapi paling akhir.
  return 1;
}

/**
 * Mencari kandidat untuk banyak kata kunci dengan satu kueri. Tabelnya sekitar 1.800 baris, jadi lebih cepat
 * mengambil semuanya sekali daripada satu kueri untuk tiap baris label.
 * Cocok jika salah satu teks memuat teks yang lain. Yang paling dekat ditaruh di atas, supaya bahan
 * yang tepat tidak terpotong oleh batas 8 kandidat.
 */
export async function cariReferensi(daftarKataKunci: string[]) {
  const r = referensiBahan;
  const tabel = await ambilDb().select({ id: r.id, nama: r.nama, sinonim: r.sinonim, kodeE: r.kodeE }).from(r).orderBy(r.nama);
  return daftarKataKunci.map((kataKunci) => {
    const kunci = rapikanKodeE(kataKunci).trim().toLowerCase();
    if (kunci.length < 2) return [];
    return tabel
      .map((b) => ({ b, nilai: Math.max(...[b.nama, ...b.sinonim, ...(b.kodeE ? [b.kodeE] : [])].map((i) => nilaiCocok(i, kunci))) }))
      .filter(({ nilai }) => nilai > 0)
      .sort((x, y) => y.nilai - x.nilai)
      .slice(0, 8)
      .map(({ b: { id, nama, kodeE } }) => ({ id, nama, kodeE }));
  });
}
