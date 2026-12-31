import type { Metadata } from "next";
import Link from "next/link";
import { Ikon } from "@/components/ikon";
import { isiArahan } from "@/components/langkah-berikutnya";
import { PenandaPelaku } from "@/components/penanda-pelaku";
import { JawabanPemasok } from "@/components/tombol-aksi";
import { daftarArahan } from "@/layanan/arahan";
import { ambilTokoId } from "@/layanan/toko";
import { jamWib } from "@/lib/tanggal";
import { daftarPesan } from "@/simulator/pemasok";

export const metadata: Metadata = { title: "Simulator Pemasok" };

const keadaan = { sertifikat: "Sertifikat fiktif dikirim", tidak_ada: "Tidak punya bukti" };

export default async function Halaman({ searchParams }: PageProps<"/simulator">) {
  const { pesan: dipilih } = await searchParams;
  const tokoId = await ambilTokoId();
  const [daftar, arahan] = tokoId ? await Promise.all([daftarPesan(tokoId), daftarArahan(tokoId)]) : [[], []];
  const chat = daftar.find((d) => d.pesan.id === dipilih) ?? daftar.find((d) => d.pesan.jawaban === null) ?? daftar[0];
  const kepada = (d: (typeof daftar)[number]) => d.bahan.produsen ?? "Pemasok";
  const berikutnya = chat && isiArahan[arahan.find((k) => k.id === chat.pesan.kasusId)?.arahan ?? "pilih"];
  const masihTerbuka = chat && arahan.some((k) => k.id === chat.pesan.kasusId);

  return (
    <div className="halaman tetap">
      <div className="kepala"><h1>Simulator Pemasok</h1></div>
      <div className="pita bd-biru"><Ikon nama="pesan" besar /><p className="lebar"><b>Simulasi.</b> Tidak ada pesan yang benar-benar terkirim, dan semua sertifikatnya fiktif.</p></div>
      {!chat && <section className="panel panel-isi">Belum ada pesan. Setujui permintaan bukti di Persetujuan, lalu pesannya muncul di sini.</section>}
      {chat && (
        <div className="dua dua-kiri regang">
          <section className="panel kolom">
            <div className="panel-kepala"><h2>Pesan</h2></div>
            <ul className="daftar gulir">
              {daftar.map((d) => (
                <li key={d.pesan.id}>
                  <Link href={`/simulator?pesan=${d.pesan.id}`} aria-current={d === chat ? "true" : undefined} className={`daftar-baris ${d === chat ? "aktif" : ""}`}>
                    <span className="rapat lebar"><b>{kepada(d)}</b><span>{d.bahan.nama}, {d.judul}</span><span className="ket">{d.pesan.jawaban ? keadaan[d.pesan.jawaban] : "Menunggu jawaban"}</span></span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          <section className="panel kolom">
            <div className="panel-kepala"><h2>{kepada(chat)}</h2><span className="ket">{chat.bahan.nama} untuk {chat.judul}</span></div>
            <div className="gulir percakapan">
              <div className="pesan toko"><span className="ket tebal">Toko</span><p className="whitespace-pre-line">{chat.pesan.isi}</p><time className="ket" dateTime={chat.pesan.dibuatPada.toISOString()}>{jamWib(chat.pesan.dibuatPada)} WIB</time></div>
              {chat.pesan.jawaban === null && <p className="ket self-center">Belum dijawab. Pilih jawaban pemasok di bawah.</p>}
              {chat.pesan.jawaban === "sertifikat" && (
                <div className="pesan pemasok">
                  <PenandaPelaku pelaku="Pemasok (simulasi)" /><p>Halo, ini dokumen untuk {chat.bahan.nama}.</p>
                  <div className="lampiran"><Ikon nama="laporan" besar /><span><b>Sertifikat fiktif</b><br /><span className="ket">Contoh untuk simulasi, bukan dokumen asli</span></span></div>
                </div>
              )}
              {chat.pesan.jawaban === "tidak_ada" && <div className="pesan pemasok"><PenandaPelaku pelaku="Pemasok (simulasi)" /><p>Halo, kami tidak punya bukti untuk {chat.bahan.nama}.</p></div>}
            </div>
            {/* key: pesan galat dari percakapan lain tidak ikut terbawa. */}
            {chat.pesan.jawaban === null ? <JawabanPemasok key={chat.pesan.id} pesanId={chat.pesan.id} /> : (
              <div className="aksi">
                <span className="lebar">{masihTerbuka ? berikutnya.teks : "Pemeriksaan ini sudah ditutup."}</span>
                <Link href={masihTerbuka ? berikutnya.tautan(chat.pesan.kasusId) : `/hasil/${chat.pesan.kasusId}`} className="tombol utama">{masihTerbuka ? berikutnya.tombol : "Buka hasil"}</Link>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
