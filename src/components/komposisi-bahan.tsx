"use client";

import { Fragment, useState } from "react";
import { ARTI_PERLU_BUKTI, hitungKelompok, kelompokBaris, urutkanBaris, type Baris, type IdKelompok } from "@/domain/kelompok-baris";
import { namaLengkap } from "@/domain/nama";
import { BarisKomposisi } from "./baris-komposisi";

type Bahan = { nama: string; merek: string | null; produsen?: string | null; catatan: string | null; rincian: Baris[] };

/** Bilah jumlah, tombol saring, lalu komposisi tiap bahan. Baris yang paling perlu perhatian tampil di atas. */
export function KomposisiBahan({ bahan }: { bahan: Bahan[] }) {
  const [pilihan, setPilihan] = useState<IdKelompok | null>(null);
  const semua = bahan.flatMap((b) => b.rincian);
  const kelompok = hitungKelompok(semua);
  // Kelompok yang dipilih bisa hilang setelah diperiksa ulang.
  const aktif = kelompok.some((k) => k.id === pilihan) ? pilihan : null;
  const tombol = [{ id: null, nama: "Semua", jumlah: semua.length }, ...kelompok];
  return (
    <>
      <div className="panel-isi tumpuk border-b border-garis">
        <div className="bilah" role="img" aria-label={kelompok.map((k) => `${k.nama} ${k.jumlah} baris`).join(", ")}>
          {kelompok.map((k) => <div key={k.id} className={`sg-${k.id}`} style={{ flex: `${k.jumlah} 1 0` }} title={k.nama}><b>{k.jumlah}</b><span>{k.nama}</span></div>)}
        </div>
        <div className="saring" role="group" aria-label="Saring kelompok">
          {tombol.map((k) => (
            <button key={k.nama} type="button" className={k.id === aktif ? "aktif" : ""} aria-pressed={k.id === aktif} onClick={() => setPilihan(k.id)}>
              {k.nama}<b>{k.jumlah}</b>
            </button>
          ))}
        </div>
        {semua.some((r) => r.status === "perlu_bukti") && <p className="ket">{ARTI_PERLU_BUKTI}</p>}
      </div>
      {bahan.map((b, i) => {
        const baris = urutkanBaris(b.rincian).filter((r) => aktif === null || kelompokBaris(r) === aktif);
        if (baris.length === 0) return null;
        return (
          <Fragment key={i}>
            <div className="bahan-kepala">
              <h3>{namaLengkap(b)}</h3>
              {b.produsen && <span className="ket">{b.produsen}</span>}
              {b.catatan && <span className="ket tebal dorong">{b.catatan}</span>}
            </div>
            {baris.map((r, j) => <BarisKomposisi key={j} baris={r} />)}
          </Fragment>
        );
      })}
    </>
  );
}
