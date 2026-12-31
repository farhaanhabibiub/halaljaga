/** Tanggal hari ini di Jakarta dengan format "2026-12-30". Server Vercel memakai UTC. */
export function hariIniWib(sekarang = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(sekarang);
}

/** "2026-12-31" menjadi "31 Desember 2026". */
export function tanggalIndonesia(tanggal: string, bentuk: "long" | "medium" = "long") {
  return new Intl.DateTimeFormat("id-ID", { dateStyle: bentuk, timeZone: "UTC" }).format(new Date(`${tanggal}T00:00:00Z`));
}

/** Contoh: "31 Desember 2026 pukul 02.10 WIB". */
export function waktuWib(waktu: Date) {
  return `${new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(waktu)} WIB`;
}

/** Contoh: "02.10", jam Jakarta. */
export function jamWib(waktu: Date) {
  return new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).format(waktu);
}
