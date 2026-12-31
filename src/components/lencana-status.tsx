import type { StatusBahan } from "@/domain/aturan-status";
import { Ikon, type NamaIkon } from "./ikon";

export const tampilanStatus: Record<StatusBahan, { teks: string; ikon: NamaIkon; kelas: string }> = {
  tidak_ada_masalah: { teks: "Tidak ada masalah ditemukan", ikon: "cek", kelas: "st-bersih" },
  perlu_bukti: { teks: "Perlu bukti", ikon: "tanya", kelas: "st-perlu" },
  terindikasi_haram: { teks: "Terindikasi haram", ikon: "awas", kelas: "st-haram" },
};

export function LencanaStatus({ status }: { status: StatusBahan }) {
  const { teks, ikon, kelas } = tampilanStatus[status];
  return <span className={`lencana ${kelas}`}><Ikon nama={ikon} />{teks}</span>;
}

/** Untuk yang belum punya status bahan. */
export function LencanaNetral({ teks }: { teks: string }) {
  return <span className="lencana st-belum"><Ikon nama="belum" />{teks}</span>;
}
