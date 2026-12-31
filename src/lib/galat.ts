/** Galat yang pesannya aman dan berguna untuk ditampilkan ke pengguna. */
export class GalatPengguna extends Error {}

export type Hasil<T = undefined> = { ok: true; data: T } | { ok: false; pesan: string };

/** Menjalankan pekerjaan server. Galat teknis dicatat di log, bukan ditampilkan. */
export async function coba<T>(kerja: () => Promise<T>): Promise<Hasil<T>> {
  try {
    return { ok: true, data: await kerja() };
  } catch (galat) {
    if (galat instanceof GalatPengguna) return { ok: false, pesan: galat.message };
    console.error(galat);
    return { ok: false, pesan: "Terjadi gangguan. Datamu tetap tersimpan, coba lagi sebentar lagi." };
  }
}
