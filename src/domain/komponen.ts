// Satu baris komposisi pada label.
export type Komponen = { teks: string; terbaca: boolean };

/** Label panjang sering menyebut bahan yang sama beberapa kali. Cukup diperiksa sekali. */
export function gabungkanKembar(daftar: Komponen[]): Komponen[] {
  const unik = new Map<string, Komponen>();
  for (const k of daftar) {
    const kunci = `${k.terbaca}|${k.teks.trim().toLowerCase().replace(/\s+/g, " ")}`;
    if (!unik.has(kunci)) unik.set(kunci, k);
  }
  return [...unik.values()];
}

const KELAS_FUNGSI = [
  "pengemulsi", "pengawet", "antioksidan", "pewarna", "penstabil", "pengental", "pengembang",
  "pemanis", "penguat rasa", "pengatur keasaman", "antikempal",
];
const rapikan = (teks: string) => teks.toLowerCase().replace(/\(?\s*\d+([.,]\d+)?\s*%\s*\)?/g, " ").replace(/[():]/g, " ").replace(/\s+/g, " ").trim();

/**
 * Label menulis "Minyak nabati (kelapa sawit)", lalu model kadang membuat dua baris:
 * "Minyak nabati" dan "Minyak nabati kelapa sawit". Baris induk dibuang jika semua rinciannya sudah
 * memuat nama induk. "Kecap manis (kedelai, gandum)" tetap utuh, karena rinciannya tidak menyebut kecap.
 * Bahan yang memang terpisah, seperti "gula" dan "gula merah", tidak punya rincianDari, jadi aman.
 */
export function buangIndukGanda(daftar: (Komponen & { rincianDari: string | null })[]): Komponen[] {
  const memuatInduk = (rincian: string, induk: string) => rapikan(rincian).startsWith(`${rapikan(induk)} `);
  return daftar
    .filter((k, i) => {
      if (!k.terbaca || k.rincianDari) return true;
      const rincian = daftar.filter((r) => r.rincianDari && rapikan(r.rincianDari) === rapikan(k.teks));
      if (rincian.length > 0) return !rincian.every((r) => memuatInduk(r.teks, k.teks));
      // Kelas fungsi saja, misalnya "pengemulsi", bukan bahan jika baris berikutnya sudah merincinya.
      const berikut = daftar[i + 1];
      return !(KELAS_FUNGSI.includes(rapikan(k.teks)) && berikut && memuatInduk(berikut.teks, k.teks));
    })
    .map(({ teks, terbaca }) => ({ teks, terbaca }));
}

const NEGASI = /\b(tanpa|bebas|non|bukan|tidak mengandung|free)\b/i;

const lolosRegex = (teks: string) => teks.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Mencari kata utuh, jadi "rum" tidak cocok dengan "rumput laut". */
export function memuatKata(teks: string, kata: string) {
  return new RegExp(`(?<![\\p{L}\\p{N}])${lolosRegex(kata)}(?![\\p{L}\\p{N}])`, "iu").test(teks);
}

/**
 * Pengaman di luar AI. Kalau label jelas menyebut bahan yang diharamkan,
 * hasil ini mengalahkan pencocokan agen.
 */
export function cariBahanHaram<T extends { nama: string; sinonim: string[] }>(teks: string, diharamkan: T[]): T | null {
  if (NEGASI.test(teks)) return null; // "tanpa babi" tidak dianggap memuat babi; statusnya tetap lewat aturan biasa
  return diharamkan.find((r) => [r.nama, ...r.sinonim].some((kata) => memuatKata(teks, kata))) ?? null;
}

/**
 * Bagian yang harus diperiksa dari satu bahan. Bahan tanpa komposisi, misalnya telur,
 * diperiksa lewat namanya sendiri.
 */
export function pecahKomponen(nama: string, komposisi: Komponen[], adaKataHaram: (teks: string) => boolean): Komponen[] {
  const barisNama = { teks: nama, terbaca: true };
  if (komposisi.length === 0) return [barisNama];
  return adaKataHaram(nama) ? [barisNama, ...komposisi] : komposisi;
}

const FUNGSI =
  /\b(pengawet|antioksidan|pengembang|pewarna|pemanis|pengental|penstabil|pengemulsi|antikempal|pengatur keasaman|preservative|antioxidant|leavening agent)\b/giu;

/**
 * Referensi yang langsung memberi status aman harus cocok persis dengan tulisan label.
 * "Antioksidan BHA" cocok dengan "BHA", tetapi "keripik kentang" tidak cocok dengan "kentang".
 * Kode E milik referensi itu sendiri boleh ikut tertulis: "antikempal silikon dioksida E551".
 * Dengan begitu, agen yang salah memilih tidak bisa membuat bahan lain tampak aman.
 */
export function cocokPersis(teks: string, referensi: { nama: string; sinonim: string[]; kodeE: string | null }) {
  const inti = (t: string) =>
    t.toLowerCase().replace(/\(?\s*\d+([.,]\d+)?\s*%\s*\)?/g, " ").replace(FUNGSI, " ").replace(/[():]/g, " ").replace(/\s+/g, " ").trim();
  const tanpaKode = (t: string) => (referensi.kodeE ? inti(t).split(" ").filter((k) => k !== referensi.kodeE!.toLowerCase()).join(" ") : inti(t));
  return [referensi.nama, ...referensi.sinonim, ...(referensi.kodeE ? [referensi.kodeE] : [])].some(
    (n) => inti(n) === inti(teks) || (tanpaKode(teks) !== "" && inti(n) === tanpaKode(teks)),
  );
}
