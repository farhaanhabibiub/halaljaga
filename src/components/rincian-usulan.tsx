import Link from "next/link";
import { urutkanBaris } from "@/domain/kelompok-baris";
import { namaLengkap } from "@/domain/nama";
import type { IsiLaporan } from "@/domain/usulan";
import { jamWib } from "@/lib/tanggal";
import { BarisKomposisi } from "./baris-komposisi";
import { CatatanLaporan } from "./catatan-laporan";
import { Ikon } from "./ikon";
import { tampilkanUsulan, type Usulan } from "./isi-usulan";
import { PenandaPelaku } from "./penanda-pelaku";
import { NasibMenu, Tukar } from "./perubahan-menu";
import { SaranGanti } from "./saran-ganti";
import { KeputusanUsulan } from "./tombol-aksi";

export function KepalaRincian({ usulan, judul }: { usulan: Usulan; judul: string }) {
  const u = tampilkanUsulan(usulan.isi, judul);
  return (
    <>
      <Link href="/persetujuan" className="tautan hanya-hp kembali">Kembali ke antrean</Link>
      <div className="rinci-kepala">
        <i><Ikon nama={u.ikon} besar /></i>
        <div className="rapat lebar"><span className="ket tebal">{u.jenis}</span><h2 style={{ fontSize: 18 }}>{u.judul}</h2></div>
        <Link href={`/hasil/${usulan.kasusId}`} className="tombol kecil">Lihat hasil bahan</Link>
      </div>
    </>
  );
}

type Props = { usulan: Usulan; judul: string; bahan: (IsiLaporan["bahan"][number] & { id: string })[]; menu: { nama: string; hasil: string; alasan: string }[] };

/** Semua yang perlu dibaca pemilik sebelum memutuskan satu usulan. `bahan` dan `menu` adalah hasil terbaru kasusnya. */
export function RincianUsulan({ usulan, judul, bahan, menu }: Props) {
  const { isi } = usulan;
  const u = tampilkanUsulan(isi, judul);
  const laporan = "ringkasan" in isi ? isi : null;
  // Untuk laporan, yang tampil adalah isi yang akan disetujui, bukan hasil terbaru.
  const dasar = laporan ? laporan.bahan : "pesan" in isi ? bahan.filter((b) => b.id === isi.bahanId) : bahan;
  const nasib = laporan ? laporan.perubahan?.menu : "resep" in isi ? menu : undefined;
  const tukar = laporan ? laporan.perubahan : "resep" in isi ? isi : undefined;
  const alasan = "pesan" in isi ? urutkanBaris(dasar.flatMap((b) => b.rincian)).find((r) => r.status === "perlu_bukti") : undefined;

  return (
    <section className="panel kolom rincian">
      <KepalaRincian usulan={usulan} judul={judul} />
      <KeputusanUsulan
        usulanId={usulan.id} sidik={usulan.sidikIsi} teks={u.teks?.isi ?? null} labelTeks={u.teks?.label ?? ""} labelSetuju={u.tombol}
        atas={
          <>
            <div className="rinci-dua">
              <div className="rapat" style={{ gap: 6 }}>
                <h3>Diusulkan oleh</h3>
                <div className="baris"><PenandaPelaku pelaku={u.pelaku} /><span className="ket">pukul {jamWib(usulan.dibuatPada)} WIB</span></div>
                <h3 className="mt-2">Alasannya</h3>
                <p>{u.alasan}{alasan && ` Contohnya ${alasan.teks}: ${alasan.alasan}`}</p>
              </div>
              <div className="rapat akibat"><h3>Kalau kamu setuju</h3><ul>{u.akibat.map((a) => <li key={a}><Ikon nama="panah" />{a}</li>)}</ul></div>
            </div>
            {laporan && <CatatanLaporan isi={laporan} />}
            {laporan && <SaranGanti bahan={laporan.bahan} pengganti={laporan.perubahan !== undefined} />}
            {tukar && <Tukar dari={tukar.dari} menjadi={tukar.menjadi} />}
          </>
        }
        bawah={
          <>
            {nasib && nasib.length > 0 && <NasibMenu menu={nasib} />}
            <div className="rapat" style={{ gap: 8 }}>
              <h3>Hasil bahan yang jadi dasarnya</h3>
              {dasar.map((b, i) => (
                <div key={i} className="dasar">
                  <div className="bahan-kepala"><h3>{namaLengkap(b)}</h3>{b.produsen && <span className="ket">{b.produsen}</span>}</div>
                  <div>{urutkanBaris(b.rincian).map((r, j) => <BarisKomposisi key={j} baris={r} />)}</div>
                </div>
              ))}
            </div>
          </>
        }
      />
    </section>
  );
}
