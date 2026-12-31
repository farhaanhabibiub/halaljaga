import { FormulirGanti } from "@/app/ganti-bahan/formulir";
import { FormulirPeriksa } from "@/app/periksa/formulir";
import { AlurTahap } from "@/components/alur-tahap";
import { GarisWaktu } from "@/components/garis-waktu";
import { Ikon } from "@/components/ikon";
import type { Usulan } from "@/components/isi-usulan";
import { KartuUsulan } from "@/components/kartu-usulan";
import { KomposisiBahan } from "@/components/komposisi-bahan";
import { LencanaStatus } from "@/components/lencana-status";
import { NasibMenu, Tukar } from "@/components/perubahan-menu";
import { RincianUsulan } from "@/components/rincian-usulan";
import { SaranGanti } from "@/components/saran-ganti";
import { JawabanPemasok } from "@/components/tombol-aksi";
import * as c from "./contoh";
import fotoMargarin from "./label-margarin.jpg";
import fotoMarshmallow from "./label-marshmallow.jpg";

// Adegan memakai komponen yang sama dengan halaman asli, hanya datanya yang contoh.

const Kepala = ({ judul }: { judul: string }) => <div className="kepala"><h1>{judul}</h1></div>;

function Persetujuan({ antre, aktif, judul, bahan, rinci = true }: { rinci?: boolean; antre: Usulan[]; aktif: Usulan; judul: string; bahan: typeof c.hasilMargarin }) {
  // Di HP hanya satu yang tampil: antrean, atau rincian usulan.
  return (
    <div className={`halaman tetap ${rinci ? "buka-rinci" : ""}`}>
      <Kepala judul="Persetujuan" />
      <div className="dua dua-kiri regang">
        <section className="panel kolom antrean">
          <div className="panel-kepala"><h2>Menunggu keputusanmu</h2><span className="jumlah dorong">{antre.length}</span></div>
          <div className="kartu-daftar">{antre.map((u) => <KartuUsulan key={u.id} usulan={u} judul={judul} aktif={u === aktif} />)}</div>
        </section>
        <RincianUsulan usulan={aktif} judul={judul} bahan={[bahan]} menu={c.menuTerdampak} />
      </div>
    </div>
  );
}

const jejak = [
  ["Sistem", "Agen mulai bekerja"], ["Koordinator", "Memanggil periksa_bahan"], ["Agen Bahan", `Mencocokkan ${c.marshmallow.baris.length} baris label`],
  ["Kode aturan", "Menentukan status setiap baris"], ["Koordinator", "Memanggil siapkan_laporan"], ["Agen Laporan", "Menyusun draf laporan"],
].map(([pelaku, teks], i) => ({ id: String(i), waktu: c.WAKTU, pelaku, teks }));

const formulirPeriksa = (terisi: boolean) => (
  <div className="halaman tetap">
    <Kepala judul="Periksa Produk" />
    <FormulirPeriksa key={String(terisi)} awal={terisi ? { produkId: null, namaProduk: c.PRODUK, bahan: [c.keMasukan(c.marshmallow)] } : null} fotoContoh={terisi ? fotoMarshmallow.src : undefined} />
  </div>
);

export const adeganPeriksa: Record<string, React.ReactNode> = {
  kosong: formulirPeriksa(false),
  terisi: formulirPeriksa(true),
  hasil: (
    <div className="halaman">
      <section className="panel">
        <div className="hasil-kepala"><h1>{c.PRODUK}</h1><LencanaStatus status={c.hasilMarshmallow.status} /></div>
        <AlurTahap tahap="draf_laporan" buktiDiminta={false} />
      </section>
      <div className="dua dua-kanan regang">
        <div className="tumpuk">
          <div className="pita bd-kuning"><Ikon nama="setuju" besar /><p className="lebar"><b>Butuh keputusanmu.</b> Memfinalkan laporan.</p><span className="tombol utama">Baca usulannya</span></div>
          <SaranGanti bahan={[c.hasilMarshmallow]} pengganti={false} />
          <section className="panel">
            <div className="panel-kepala"><h2>Komposisi per bahan</h2><span className="ket">{c.marshmallow.baris.length} baris</span></div>
            <KomposisiBahan bahan={[{ ...c.hasilMarshmallow, catatan: null }]} />
          </section>
        </div>
        <section className="panel" data-tur="langkah">
          <div className="panel-kepala"><h2>Langkah pemeriksaan</h2><span className="ket dorong">Jam WIB</span></div>
          <div className="px-3.5 pt-1 pb-2.5"><GarisWaktu langkah={jejak} /></div>
        </section>
      </div>
    </div>
  ),
  draf: <Persetujuan antre={[c.usulanLaporan]} aktif={c.usulanLaporan} judul={c.PRODUK} bahan={c.hasilMarshmallow} />,
};

const lama = { id: "lama", nama: c.LAMA, stok: 1 };

export const adeganGanti: Record<string, React.ReactNode> = {
  isian: (
    <div className="halaman">
      <Kepala judul="Ganti Bahan" />
      <FormulirGanti dipakai={[lama]} awal={lama} contoh={{ baru: c.keMasukan(c.margarin), foto: fotoMargarin.src }} />
    </div>
  ),
  dampak: (
    <div className="halaman">
      <section className="panel">
        <div className="hasil-kepala"><h1>{c.JUDUL_GANTI}</h1><LencanaStatus status={c.hasilMargarin.status} /></div>
        <AlurTahap tahap="menunggu_bukti" buktiDiminta />
      </section>
      <section className="panel">
        <div className="panel-kepala"><h2>Hasil penggantian</h2></div>
        <div className="panel-isi tumpuk">
          <Tukar dari={c.LAMA} menjadi={c.BARU} lencanaBaru={<LencanaStatus status={c.hasilMargarin.status} />} />
          <h3>Yang terjadi pada tiap menu</h3>
          <NasibMenu menu={c.menuTerdampak} />
        </div>
      </section>
      <section className="panel">
        <div className="panel-kepala"><h2>Komposisi bahan baru</h2></div>
        <KomposisiBahan bahan={[{ ...c.hasilMargarin, catatan: null }]} />
      </section>
    </div>
  ),
  antrean: <Persetujuan rinci={false} antre={c.usulanGanti} aktif={c.usulanBukti} judul={c.JUDUL_GANTI} bahan={c.hasilMargarin} />,
  usulan: <Persetujuan antre={c.usulanGanti} aktif={c.usulanBukti} judul={c.JUDUL_GANTI} bahan={c.hasilMargarin} />,
  pemasok: (
    <div className="halaman">
      <Kepala judul="Simulator Pemasok" />
      <section className="panel kolom">
        <div className="panel-kepala"><h2>{c.margarin.produsen}</h2><span className="tanda-simulasi dorong">Simulasi</span></div>
        <div className="percakapan"><div className="pesan toko"><span className="ket tebal">Toko</span><p>{c.PESAN}</p></div></div>
        <JawabanPemasok pesanId="contoh" />
      </section>
    </div>
  ),
  resep: <Persetujuan antre={[c.usulanResep]} aktif={c.usulanResep} judul={c.JUDUL_GANTI} bahan={c.margarinBersertifikat} />,
};
