import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlurTahap } from "@/components/alur-tahap";
import { GarisWaktu } from "@/components/garis-waktu";
import { Ikon } from "@/components/ikon";
import { JalankanAgen } from "@/components/jalankan-agen";
import { KomposisiBahan } from "@/components/komposisi-bahan";
import { LencanaStatus } from "@/components/lencana-status";
import { PenandaPelaku } from "@/components/penanda-pelaku";
import { NasibMenu, StatusMenu, Tukar } from "@/components/perubahan-menu";
import { SaranGanti } from "@/components/saran-ganti";
import { tugasAgen } from "@/domain/tugas-agen";
import { sebutkanUsulan } from "@/domain/usulan";
import { daftarArahan } from "@/layanan/arahan";
import { ambilJejak, ambilKasus, bahanKasus, daftarUsulan, masihBerjalan } from "@/layanan/kasus";
import { daftarLaporan } from "@/layanan/laporan";
import { ambilTokoId } from "@/layanan/toko";
import { daftarMenu } from "@/simulator/menu";
import { bacaKasus } from "@/tools/baca-kasus";

export const metadata: Metadata = { title: "Hasil Bahan" };

export default async function Halaman({ params, searchParams }: PageProps<"/hasil/[id]">) {
  const { id } = await params;
  const tokoId = await ambilTokoId();
  const data = tokoId ? await ambilKasus(id, tokoId) : null;
  if (!data) notFound();
  const [hasil, jejak, terbuka, semuaUsulan, semuaLaporan, daftar, isi, { lanjut }] = await Promise.all([
    bacaKasus(id), ambilJejak(id), daftarArahan(data.tokoId), daftarUsulan(data.tokoId), daftarLaporan(data.tokoId), daftarMenu(data.tokoId), bahanKasus(data), searchParams,
  ]);
  const arahan = terbuka.find((k) => k.id === id)?.arahan ?? null;
  const usulan = semuaUsulan.filter((u) => u.usulan.kasusId === id).map((u) => u.usulan);
  const laporan = semuaLaporan.find((l) => l.kasusId === id);
  const menu = daftar.find((m) => m.id === data.produkId);

  const { tahap, berjalanSejak, galatTerakhir } = data;
  const berjalan = masihBerjalan(berjalanSejak);
  const ditutup = tahap === "selesai" || tahap === "dibatalkan";
  const gantiBahan = data.jenis === "ganti_bahan";
  const menunggu = hasil.bahan.filter((b) => b.permintaanBukti === "menunggu");
  const menuMenunggu = hasil.menuTerdampak.some((m) => m.usulan === "menunggu_izin");
  const pertamaKali = tahap === "konfirmasi_data" && galatTerakhir === null;
  const ditolak = arahan === "pilih";
  const buktiDiminta = tahap === "menunggu_bukti" || hasil.bahan.some((b) => b.permintaanBukti !== "belum");
  const jumlahBaris = hasil.bahan.reduce((n, b) => n + b.rincian.length, 0);
  // Baris yang ditunggu saat agen bekerja. Bahan tanpa komposisi diperiksa lewat namanya.
  const antrean = isi.bahan.flatMap((b) => (b.komposisi.length > 0 ? b.komposisi.map((k) => k.teks) : [b.nama]).map((teks) => ({ teks, bahan: b.nama })));

  return (
    <div className="halaman">
      <section className="panel">
        <div className="hasil-kepala">
          <h1>{hasil.judul}</h1>
          {hasil.bahan.length > 0 && !berjalan && <LencanaStatus status={hasil.status} />}
          {menu && <span className="dorong"><StatusMenu status={menu.status} awalan="Menu " /></span>}
        </div>
        <AlurTahap tahap={tahap} buktiDiminta={buktiDiminta} />
      </section>
      <div className="dua dua-kanan regang">
        <div className="tumpuk">
          {galatTerakhir && !berjalan && (
            <p role="alert" className="pita salah bg-haram-bidang">{menuMenunggu ? "Agen berhenti sebelum selesai. Putuskan dulu usulan menunya, lalu lanjutkan pemeriksaannya." : galatTerakhir}</p>
          )}
          {usulan.length > 0 && !berjalan && (
            <div className="pita bd-kuning">
              <Ikon nama="setuju" besar />
              <p className="lebar"><b>Butuh keputusanmu.</b> {sebutkanUsulan(usulan[0].isi)}{usulan.length > 1 && `, dan ${usulan.length - 1} usulan lain`}.</p>
              <Link href={`/persetujuan?usulan=${usulan[0].id}`} className="tombol utama">Baca usulannya</Link>
            </div>
          )}
          {menunggu.length > 0 && !ditutup && (
            <div className="pita bd-biru">
              <Ikon nama="pesan" besar />
              <p className="lebar"><b>Menunggu pemasok.</b> Permintaan bukti untuk {menunggu.map((b) => b.nama).join(", ")} belum dijawab.</p>
              <Link href="/simulator" className="tombol">Buka Simulator Pemasok</Link>
            </div>
          )}
          {ditolak && <p className="pita bd-putih border border-garis">{tahap === "draf_laporan" ? "Draf laporannya kamu tolak. Agen bisa menyusun draf baru, atau perbaiki dulu datanya." : "Permintaan buktinya kamu tolak. Agen bisa menulis permintaan baru, atau lanjut ke laporan."}</p>}
          {tahap === "dibatalkan" && <p className="pita bd-putih border border-garis">Pemeriksaan ini sudah diganti dengan yang lebih baru.</p>}
          {!ditutup && (
            <JalankanAgen
              kasusId={id}
              berjalan={berjalan}
              langkahKe={jejak.length}
              otomatis={arahan === "lanjut" && galatTerakhir === null && (pertamaKali || lanjut === "1")}
              galatTersimpan={galatTerakhir}
              bolehPeriksaUlang={(arahan === "lanjut" && !pertamaKali) || ditolak}
              bolehLanjut={tahap === "menunggu_bukti" && !menuMenunggu}
            >
              <div className="tugas">
                {tugasAgen(jejak, gantiBahan).map((t) => (
                  <div key={t.pelaku} className={t.keadaan === "Sedang bekerja" ? "kini" : ""}><PenandaPelaku pelaku={t.pelaku} /><p>{t.tugas}</p><b>{t.keadaan}</b></div>
                ))}
              </div>
              {hasil.bahan.length === 0 && (
                <section className="panel">
                  <div className="panel-kepala"><h2>Komposisi per bahan</h2><span className="ket dorong">{antrean.length} baris</span></div>
                  <ul className="daftar">
                    {antrean.map((a, i) => <li key={i} className="baris tunggu-baris"><b className="lebar">{a.teks}</b><span className="ket">{a.bahan}</span><span className="lencana st-belum">Belum ditentukan</span></li>)}
                  </ul>
                </section>
              )}
            </JalankanAgen>
          )}
          {hasil.bahan.length > 0 && (
            <>
              {tahap !== "dibatalkan" && !berjalan && <SaranGanti bahan={hasil.bahan} pengganti={gantiBahan} />}
              {isi.perubahan && (
                <section className="panel">
                  <div className="panel-kepala"><h2>Hasil penggantian</h2><span className="dorong"><PenandaPelaku pelaku="Agen Perubahan" /></span></div>
                  <div className="panel-isi tumpuk">
                    <Tukar dari={isi.perubahan.dari} menjadi={isi.perubahan.menjadi} lencanaBaru={<LencanaStatus status={hasil.status} />} />
                    {hasil.menuTerdampak.length > 0 && <><h3>Yang terjadi pada tiap menu</h3><NasibMenu menu={hasil.menuTerdampak} /></>}
                  </div>
                </section>
              )}
              <section className="panel">
                <div className="panel-kepala">
                  <h2>{gantiBahan ? "Komposisi bahan baru" : "Komposisi per bahan"}</h2><span className="ket">{jumlahBaris} baris</span>
                  <span className="baris bungkus dorong">
                    {!berjalan && data.produkId && tahap !== "dibatalkan" && <Link href={`/periksa?produk=${data.produkId}`} className="tombol kecil">Perbaiki data bahan</Link>}
                    {laporan && <Link href={`/laporan/${laporan.id}`} className="tombol kecil"><Ikon nama="laporan" />Buka laporan final</Link>}
                  </span>
                </div>
                <KomposisiBahan
                  bahan={hasil.bahan.map(({ nama, merek, produsen, rincian, tanpaBukti, permintaanBukti }) => ({
                    nama, merek, produsen, rincian,
                    catatan: tanpaBukti ? "Pemasok menjawab tidak punya bukti (simulasi)" : permintaanBukti === "menunggu" ? "Menunggu jawaban pemasok" : null,
                  }))}
                />
              </section>
            </>
          )}
        </div>
        <section className="panel">
          <div className="panel-kepala"><h2>Langkah pemeriksaan</h2><span className="ket dorong">Jam WIB</span></div>
          <div className="px-3.5 pt-1 pb-2.5"><GarisWaktu berjalan={berjalan} langkah={jejak.map((j) => ({ id: j.id, waktu: j.dibuatPada, pelaku: j.pelaku, teks: j.kejadian }))} /></div>
        </section>
      </div>
    </div>
  );
}
