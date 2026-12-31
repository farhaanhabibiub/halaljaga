// Ikon garis dari berkas desain, digambar di kotak 24 x 24.
const garis = {
  beranda: "M4 11l8-7 8 7v9h-5v-6H9v6H4z",
  periksa: "M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 12h8",
  setuju: "M4 4h16v16H4zM8 12.3l3 3 5.5-6",
  ganti: "M4 8h14l-3.5-3.5M20 16H6l3.5 3.5",
  laporan: "M6 3h8l4 4v14H6zM9 12h6M9 16h6",
  data: "M4 5h16v14H4zM4 10h16M10 10v9",
  pesan: "M4 5h16v11H10l-4 4v-4H4z",
  lain: "M5 7h14M5 12h14M5 17h14",
  tambah: "M12 5v14M5 12h14",
  ulang: "M5 12a7 7 0 1 0 2.3-5.2M5 4v4h4",
  kanan: "M9 5l7 7-7 7",
  bawah: "M6 9l6 6 6-6",
  jual: "M8 5l11 7-11 7z",
  jeda: "M8 5v14M16 5v14",
  kirim: "M4 12l16-8-5 16-3.5-6.5z",
  silang: "M6 6l12 12M18 6L6 18",
  cek: "M5 12.5l4.5 4.5L19 7.5",
  cari: "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.3 15.3L20 20",
  cetak: "M7 9V4h10v5M7 17H4V9h16v8h-3M7 14h10v6H7z",
  saran: "M9 18h6M10 21h4M8.5 15a6 6 0 1 1 7 0z",
  panah: "M4 12h15M13 6l6 6-6 6",
  belum: "M5 12h14",
  bantuan: "M12 6.5C10 5 7 4.5 3.5 5v13.5c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5V20",
  tanya: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9.6 9.4a2.5 2.5 0 1 1 3.4 2.5c-.7.3-1 .8-1 1.6M12 16.8v.1",
  awas: "M8.3 3h7.4L21 8.3v7.4L15.7 21H8.3L3 15.7V8.3zM12 7.5v5.5M12 16.4v.1",
  kamera: "M4 8h4l1.5-3h5L16 8h4v11H4zM12 10.5a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  membaca: "M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 9h8M8 12h8M8 15h5",
  gagal: "M4 5h16v14H4zM8 9l8 6M16 9l-8 6",
  koordinator: "M12 9V5M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM9.5 13.7L5 18M14.5 13.7L19 18M12 3v.1M4 19v.1M20 19v.1",
  kode: "M8 7l-5 5 5 5M16 7l5 5-5 5",
  pemilik: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4.5 20c.8-3.6 3.8-5 7.5-5s6.7 1.4 7.5 5",
  sistem: "M5 5h14v10H5zM9 20h6M12 15v5",
  pemasok: "M3 6h11v10H3zM14 10h4l3 3v3h-7M7 19v.1M17 19v.1",
} as const;

export type NamaIkon = keyof typeof garis;

export function Ikon({ nama, besar, kelas = "" }: { nama: NamaIkon; besar?: boolean; kelas?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={`ikon ${besar ? "ikon-b" : ""} ${kelas}`}>
      <path d={garis[nama]} />
    </svg>
  );
}
