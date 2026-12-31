import { KELOMPOK, kelompokBaris, type Baris } from "@/domain/kelompok-baris";
import { sumberSimulasi } from "@/domain/usulan";
import { LencanaStatus } from "./lencana-status";

export function Sumber({ baris: r }: { baris: Baris }) {
  if (r.tautanSumber) return <a href={r.tautanSumber} target="_blank" rel="noreferrer" className="tautan">{r.judulSumber}</a>;
  return <span className="ket">{r.judulSumber}{sumberSimulasi(r.judulSumber) && " (simulasi)"}</span>;
}

/** Satu baris label: nama, status dan kelompoknya, alasan, lalu sumber. */
export function BarisKomposisi({ baris: r }: { baris: Baris }) {
  const id = kelompokBaris(r);
  return (
    <div className="komposisi">
      <b className="k-nama">{r.teks}</b>
      <div className="rapat k-status">
        <LencanaStatus status={r.status} />
        {/* Kelompok lain sudah sama dengan nama statusnya. */}
        {r.status === "perlu_bukti" && <span className="ket">{KELOMPOK.find((k) => k.id === id)!.nama}</span>}
      </div>
      <p className="k-alasan">{r.alasan}</p>
      <div className="k-sumber"><Sumber baris={r} /></div>
    </div>
  );
}
