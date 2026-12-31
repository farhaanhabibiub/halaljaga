import Link from "next/link";
import { DokumenLaporan } from "@/components/dokumen-laporan";
import { Ikon } from "@/components/ikon";
import { LencanaStatus, tampilanStatus } from "@/components/lencana-status";
import { TombolCetak } from "@/components/tombol-aksi";
import type { StatusBahan } from "@/domain/aturan-status";
import type { daftarLaporan } from "@/layanan/laporan";
import { jamWib, tanggalIndonesia } from "@/lib/tanggal";

type Laporan = Awaited<ReturnType<typeof daftarLaporan>>;
type Props = { semua: Laporan; dipilih?: Laporan[number]; saring: unknown };

/** Daftar di kiri dan dokumennya di kanan. Di HP, dokumennya baru tampil setelah dipilih. */
export function TampilanLaporan({ semua, dipilih, saring }: Props) {
  const status = typeof saring === "string" && saring in tampilanStatus ? (saring as StatusBahan) : null;
  const daftar = semua.filter((l) => status === null || l.isi.status === status);
  const tampil = dipilih ?? daftar[0];
  const pilihan = [
    { nilai: null, nama: "Semua", jumlah: semua.length },
    ...(["terindikasi_haram", "perlu_bukti", "tidak_ada_masalah"] as const).map((s) => ({ nilai: s, nama: tampilanStatus[s].teks, jumlah: semua.filter((l) => l.isi.status === s).length })),
  ];
  const alamat = (dasar: string, s: string | null) => (s ? `${dasar}?status=${s}` : dasar);
  const judul = tampil ? `Laporan ${tampil.isi.produk}` : "";
  return (
    <div className={`halaman ${dipilih ? "buka-dok" : ""}`}>
      <div className="kepala"><h1>Laporan</h1>{tampil && <TombolCetak judul={judul} kelas="dorong cetak-tombol" />}</div>
      <div className="dua dua-kiri">
        <section className="panel daftar-laporan tanpa-cetak">
          <nav className="panel-isi saring border-b border-garis" aria-label="Saring status">
            {pilihan.map((k) => <Link key={k.nama} href={alamat("/laporan", k.nilai)} aria-current={k.nilai === status ? "true" : undefined} className={k.nilai === status ? "aktif" : ""}>{k.nama}<b>{k.jumlah}</b></Link>)}
          </nav>
          {daftar.length === 0 && <p className="panel-isi">{semua.length === 0 ? "Belum ada laporan final. Laporan muncul di sini setelah drafnya kamu setujui." : "Belum ada laporan dengan status ini."}</p>}
          <ul className="daftar">
            {daftar.map((l) => (
              <li key={l.id}>
                <Link href={alamat(`/laporan/${l.id}`, status)} aria-current={l === tampil ? "true" : undefined} className={`daftar-baris ${l === tampil ? "aktif" : ""}`}>
                  <span className="rapat lebar" style={{ gap: 5 }}><b>{l.isi.produk}</b><span><LencanaStatus status={l.isi.status} /></span><span className="ket">{tanggalIndonesia(l.isi.tanggal)}, {jamWib(l.dibuatPada)} WIB</span></span>
                  <Ikon nama="kanan" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
        {tampil && (
          <div className="dokumen">
            <Link href={alamat("/laporan", status)} className="tautan hanya-hp tanpa-cetak">Kembali ke daftar laporan</Link>
            <DokumenLaporan laporan={tampil} />
          </div>
        )}
      </div>
      {dipilih && <div className="aksi hanya-hp tanpa-cetak"><TombolCetak judul={judul} kelas="penuh" /></div>}
    </div>
  );
}
