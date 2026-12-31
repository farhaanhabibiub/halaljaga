import Link from "next/link";
import { jamWib } from "@/lib/tanggal";
import { Ikon } from "./ikon";
import { tampilkanUsulan, type Usulan } from "./isi-usulan";
import { PenandaPelaku } from "./penanda-pelaku";

type Props = { usulan: Usulan; judul: string; aktif: boolean; putusan?: string };

export function KartuUsulan({ usulan, judul, aktif, putusan }: Props) {
  const u = tampilkanUsulan(usulan.isi, judul);
  return (
    <Link href={`/persetujuan?usulan=${usulan.id}`} aria-current={aktif ? "true" : undefined} className={`usulan ${aktif ? "aktif" : ""} ${putusan ? "sudah" : ""}`}>
      <i><Ikon nama={u.ikon} besar /></i>
      <span className="rapat lebar" style={{ gap: 4 }}>
        <span className="ket">{u.jenis}</span>
        <b>{u.judul}</b>
        {putusan ? <span className="ket">{putusan}</span> : <span className="baris"><PenandaPelaku pelaku={u.pelaku} /><span className="ket dorong">{jamWib(usulan.dibuatPada)}</span></span>}
      </span>
    </Link>
  );
}
