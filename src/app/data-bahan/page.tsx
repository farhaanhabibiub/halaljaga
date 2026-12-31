import type { Metadata } from "next";
import Link from "next/link";
import { hitungReferensi, saringReferensi } from "@/layanan/referensi";
import { tanggalIndonesia } from "@/lib/tanggal";
import { KotakCari } from "./kotak-cari";

export const metadata: Metadata = { title: "Data Bahan" };

// Kelompok bukan status halal, jadi warna status hijau dan merah tidak dipakai di sini.
const kelompok = {
  diharamkan: ["Diharamkan", "kd-haram"],
  titik_kritis: ["Titik kritis", "kd-kritis"],
  dikecualikan: ["Tidak kritis atau dikecualikan", "kd-bebas"],
} as const;
type Kelompok = keyof typeof kelompok;

// Menggambar 1.800 baris sekaligus membuat halaman berat, terutama di HP.
const BATAS = 200;

/** Penilaian tim tidak punya tautan, supaya tidak tampak seperti sumber resmi. */
function Sumber({ b, kelas }: { b: { judulSumber: string; tautanSumber: string }; kelas: string }) {
  return b.tautanSumber ? <a href={b.tautanSumber} target="_blank" rel="noreferrer" className={kelas}>{b.judulSumber}</a> : <>{b.judulSumber}</>;
}

export default async function Halaman({ searchParams }: PageProps<"/data-bahan">) {
  const { cari, kelompok: k } = await searchParams;
  const kata = typeof cari === "string" ? cari.trim().slice(0, 80) : "";
  const pilihan = typeof k === "string" && k in kelompok ? (k as Kelompok) : null;
  const [jumlah, cocok] = await Promise.all([hitungReferensi(), saringReferensi(kata, pilihan)]);
  const daftar = cocok.slice(0, BATAS);
  const total = jumlah.reduce((n, j) => n + j.jumlah, 0);
  const alamat = (pilih: Kelompok | null) => `/data-bahan?${new URLSearchParams({ ...(kata && { cari: kata }), ...(pilih && { kelompok: pilih }) })}`;
  const saringan = [[null, "Semua", total], ...(Object.keys(kelompok) as Kelompok[]).map((k) => [k, kelompok[k][0], jumlah.find((j) => j.kelompok === k)?.jumlah ?? 0])] as [Kelompok | null, string, number][];

  return (
    <div className="halaman tetap">
      <div className="kepala"><h1>Data Bahan</h1><p>Referensi yang dipakai kode untuk menentukan status. Kelompok di sini bukan status halal, dan sebagian besar isinya masih ditinjau tim.</p></div>
      <section className="panel kolom lebar">
        <div className="panel-kepala">
          <KotakCari awal={kata} kelompok={pilihan} />
          <nav className="saring" aria-label="Saring kelompok">
            {saringan.map(([nilai, nama, n]) => <Link key={nama} href={alamat(nilai)} aria-current={pilihan === nilai ? "true" : undefined} className={pilihan === nilai ? "aktif" : ""}>{nama}<b>{n}</b></Link>)}
          </nav>
        </div>
        <div className="gulir">
          {daftar.length === 0 && (
            <div className="panel-isi tumpuk">
              <p>Tidak ada bahan yang cocok. Bahan yang belum ada di sini selalu berstatus &quot;Perlu bukti&quot; saat diperiksa.</p>
              <Link href="/data-bahan" className="tautan">Hapus pencarian dan saringan</Link>
            </div>
          )}
          {daftar.length > 0 && (
            <table className="tabel lekat hanya-desktop">
              <thead>
                <tr>
                  <th scope="col" className="w-[14%]">Nama</th><th scope="col" className="w-[14%]">Nama lain</th><th scope="col" className="w-[7%]">Kode E</th><th scope="col" className="w-[18%]">Kelompok</th>
                  <th scope="col" className="w-[25%]">Alasan</th><th scope="col" className="w-[13%]">Sumber</th><th scope="col" className="w-[9%]">Diperiksa</th>
                </tr>
              </thead>
              <tbody>
                {daftar.map((b) => (
                  <tr key={b.id}>
                    <th scope="row">{b.nama}</th><td>{b.sinonim.join(", ")}</td><td>{b.kodeE}</td>
                    <td><span className={`kelompok ${kelompok[b.kelompok][1]}`}>{kelompok[b.kelompok][0]}</span>{b.wajibTanpaTambahan && <><br /><span className="ket">selama tanpa bahan tambahan</span></>}</td>
                    <td>{b.alasan}</td><td><Sumber b={b} kelas="tautan" /></td><td>{tanggalIndonesia(b.diperiksaPada, "medium")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <ul className="daftar hanya-hp">
            {daftar.map((b) => (
              <li key={b.id} className="data-hp">
                <div className="baris bungkus"><b>{b.nama}</b><span className={`kelompok ${kelompok[b.kelompok][1]}`}>{kelompok[b.kelompok][0]}</span></div>
                {b.wajibTanpaTambahan && <p className="ket">selama tanpa bahan tambahan</p>}
                <p>{b.alasan}</p>
                <p className="ket">{b.sinonim.length > 0 && `Nama lain: ${b.sinonim.join(", ")}. `}{b.kodeE && `Kode E: ${b.kodeE}. `}<Sumber b={b} kelas="underline" />, diperiksa {tanggalIndonesia(b.diperiksaPada)}</p>
              </li>
            ))}
          </ul>
        </div>
        <p role="status" className="ket tabel-kaki">Menampilkan {daftar.length} dari {cocok.length} bahan yang cocok{cocok.length > BATAS && ". Ketik nama bahan untuk mempersempit"}</p>
      </section>
    </div>
  );
}
