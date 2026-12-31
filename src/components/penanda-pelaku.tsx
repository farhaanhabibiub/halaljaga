import { Ikon, type NamaIkon } from "./ikon";

/** Nama pelaku sama persis dengan yang dicatat di tabel jejak_audit. */
const pelakuDikenal: Record<string, [ikon: NamaIkon, kelas: string]> = {
  Koordinator: ["koordinator", "pl-koordinator"],
  "Agen Bahan": ["cari", "pl-bahan"],
  "Agen Laporan": ["laporan", "pl-laporan"],
  "Agen Perubahan": ["ganti", "pl-perubahan"],
  "Kode aturan": ["kode", "pl-kode"],
  Pemilik: ["pemilik", "pl-pemilik"],
  "Pemasok (simulasi)": ["pemasok", "pl-pemasok"],
};

export function PenandaPelaku({ pelaku }: { pelaku: string }) {
  const [ikon, kelas] = pelakuDikenal[pelaku] ?? ["sistem", "pl-sistem"];
  return <span className={`pelaku ${kelas}`}><i><Ikon nama={ikon} /></i>{pelaku}</span>;
}
