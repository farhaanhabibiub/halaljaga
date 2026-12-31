const BENTUK_USAHA = ["pt", "cv", "ud", "pd"];

/** "PT. Contoh Pangan, Tbk" menjadi { bentuk: "pt", inti: "contoh pangan" }. */
function uraikan(nama: string) {
  const kata = nama.toLowerCase().replace(/[.,()]/g, " ").split(/\s+/).filter((k) => k !== "" && k !== "tbk");
  const bentuk = kata.find((k) => BENTUK_USAHA.includes(k)) ?? null;
  return { bentuk, inti: kata.filter((k) => !BENTUK_USAHA.includes(k)).join(" ") };
}

/**
 * Membandingkan produsen tanpa terpengaruh cara penulisan, misalnya titik, huruf besar, atau "Tbk".
 * Nama inti harus sama utuh. "Contoh" tidak dianggap sama dengan "Contoh Pangan", karena bisa jadi perusahaan lain.
 * PT dan CV dengan nama yang sama juga dianggap berbeda.
 */
export function produsenSama(kiri: string | null, kanan: string | null) {
  const a = uraikan(kiri ?? "");
  const b = uraikan(kanan ?? "");
  return a.inti === b.inti && (a.bentuk === null || b.bentuk === null || a.bentuk === b.bentuk);
}

/** Untuk sertifikat: nama yang kosong tidak boleh dianggap cocok. */
export function produsenTertulis(nama: string | null) {
  return uraikan(nama ?? "").inti !== "";
}
