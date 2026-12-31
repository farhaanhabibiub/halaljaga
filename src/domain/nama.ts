export const namaLengkap = (b: { nama: string; merek: string | null }) => (b.merek ? `${b.nama} (${b.merek})` : b.nama);
