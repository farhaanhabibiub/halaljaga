"use client"; // usePathname hanya tersedia di komponen klien

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Ikon, type NamaIkon } from "./ikon";

type Menu = { alamat: string; nama: string; pendek?: string; ikon: NamaIkon };
const beranda: Menu = { alamat: "/", nama: "Beranda", ikon: "beranda" };
const periksa: Menu = { alamat: "/periksa", nama: "Periksa Produk", pendek: "Periksa", ikon: "periksa" };
const persetujuan: Menu = { alamat: "/persetujuan", nama: "Persetujuan", ikon: "setuju" };
const ganti: Menu = { alamat: "/ganti-bahan", nama: "Ganti Bahan", ikon: "ganti" };
const laporan: Menu = { alamat: "/laporan", nama: "Laporan", ikon: "laporan" };
const data: Menu = { alamat: "/data-bahan", nama: "Data Bahan", ikon: "data" };
const simulator: Menu = { alamat: "/simulator", nama: "Simulator Pemasok", ikon: "pesan" };
const tutorial: Menu = { alamat: "/tutorial", nama: "Tutorial", ikon: "bantuan" };
const utama = [beranda, periksa, persetujuan, ganti, laporan, data];

// Halaman hasil termasuk bagian dari Periksa Produk.
const cocok = (lokasi: string, { alamat }: Menu) =>
  alamat === "/" ? lokasi === "/" : lokasi.startsWith(alamat) || (alamat === "/periksa" && lokasi.startsWith("/hasil"));
const tanda = (aktif: boolean) => ({ className: aktif ? "aktif" : "", "aria-current": aktif ? ("page" as const) : undefined });

const Jumlah = ({ menu, usulan }: { menu: Menu; usulan: number }) =>
  menu === persetujuan && usulan > 0 && <span className="jumlah">{usulan}<span className="sr-only"> menunggu</span></span>;

export function BilahSamping({ usulan }: { usulan: number }) {
  const lokasi = usePathname();
  const butir = (m: Menu) => {
    const { className, ...aria } = tanda(cocok(lokasi, m));
    return <Link key={m.alamat} href={m.alamat} className={`menu-butir ${className}`} {...aria}><Ikon nama={m.ikon} /><span className="lebar">{m.nama}</span><Jumlah menu={m} usulan={usulan} /></Link>;
  };
  return (
    <aside className="sisi">
      <Link href="/" className="merek">HalalJaga</Link>
      <Link href="/periksa" className="tombol utama penuh"><Ikon nama="tambah" />Periksa produk</Link>
      <nav className="menu" aria-label="Menu utama">{utama.map(butir)}</nav>
      <nav className="menu-simulasi" aria-label="Simulasi dan tutorial">
        <p className="ket tebal px-2.5 pb-1.5">Simulasi</p>
        {butir(simulator)}
        {butir(tutorial)}
      </nav>
    </aside>
  );
}

export function BilahAtas() {
  const lokasi = usePathname();
  const nama = lokasi.startsWith("/hasil") ? "Hasil Bahan" : [...utama, simulator, tutorial].find((m) => cocok(lokasi, m))?.nama;
  return <header className="atas tanpa-cetak"><Link href="/" className="merek">HalalJaga</Link><span className="ket dorong">{nama}</span><Link href="/tutorial" className="tombol ikon-saja" aria-label="Tutorial"><Ikon nama="bantuan" besar /></Link></header>;
}

export function BilahBawah({ usulan }: { usulan: number }) {
  const lokasi = usePathname();
  const [buka, setBuka] = useState(false);
  const lainnya = [ganti, data, simulator];
  const tutup = () => setBuka(false);
  return (
    <>
      {buka && (
        <div id="menu-lainnya" className="lembar tanpa-cetak">
          {lainnya.map((m) => <Link key={m.alamat} href={m.alamat} onClick={tutup} className="menu-butir"><Ikon nama={m.ikon} /><span className="lebar">{m.nama}</span>{m === simulator && <span className="ket">Simulasi</span>}</Link>)}
        </div>
      )}
      <nav className="bawah tanpa-cetak" aria-label="Menu bawah">
        {[beranda, periksa, persetujuan, laporan].map((m) => (
          <Link key={m.alamat} href={m.alamat} onClick={tutup} {...tanda(!buka && cocok(lokasi, m))}><Ikon nama={m.ikon} besar />{m.pendek ?? m.nama}<Jumlah menu={m} usulan={usulan} /></Link>
        ))}
        <button type="button" aria-expanded={buka} aria-controls="menu-lainnya" onClick={() => setBuka(!buka)}
          className={buka || lainnya.some((m) => cocok(lokasi, m)) ? "aktif" : ""}><Ikon nama="lain" besar />Lainnya</button>
      </nav>
    </>
  );
}
