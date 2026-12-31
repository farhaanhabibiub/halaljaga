import type { Metadata } from "next";
import Link from "next/link";
import { langkahGanti, langkahPeriksa } from "./langkah";

export const metadata: Metadata = { title: "Tutorial" };

export default function Halaman() {
  return (
    <div className="halaman">
      <div className="kepala"><h1>Tutorial</h1><p>Memakai data contoh, jadi datamu tidak berubah. Kamu bisa melewatinya kapan saja.</p></div>
      <div className="kosong">
        <div className="bd-biru">
          <span className="ket tebal">Fitur utama, {langkahPeriksa.length} langkah</span>
          <strong>Periksa Produk</strong>
          <p>Dari foto label sampai draf laporan yang menunggu persetujuanmu.</p>
          <Link href="/tutorial/periksa" className="tombol utama">Mulai tutorial</Link>
        </div>
        <div className="bd-merah-muda">
          <span className="ket tebal">Fitur pendukung, {langkahGanti.length} langkah</span>
          <strong>Ganti Bahan</strong>
          <p>Dari memilih bahan pengganti sampai usulan resep baru untuk menu yang terdampak.</p>
          <Link href="/tutorial/ganti-bahan" className="tombol utama">Mulai tutorial</Link>
        </div>
      </div>
    </div>
  );
}
