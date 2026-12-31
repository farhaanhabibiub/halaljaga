"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { aksiMulaiPeriksa } from "@/app/aksi";
import { Ikon } from "@/components/ikon";
import { dariMasukan, IsianBahan, isianKosong, isianLengkap, keMasukan } from "@/components/isian-bahan";
import type { MasukanPemeriksaan } from "@/layanan/kasus";

const MAKS_BAHAN = 15; // sama dengan batas di layanan/kasus.ts

export function FormulirPeriksa({ awal, fotoContoh }: { awal: MasukanPemeriksaan | null; fotoContoh?: string }) {
  const router = useRouter();
  const [namaProduk, setNamaProduk] = useState(awal?.namaProduk ?? "");
  // kunci membuat React mengenali tiap bahan, walaupun ada yang dihapus.
  const [daftar, setDaftar] = useState(() => (awal?.bahan.map(dariMasukan) ?? [isianKosong()]).map((isi, kunci) => ({ kunci, isi })));
  const [pilihan, setPilihan] = useState(0);
  const [pesan, setPesan] = useState<string | null>(null);
  const [mengirim, mulaiKirim] = useTransition();
  const aktif = daftar.find((d) => d.kunci === pilihan) ?? daftar[0];
  const judul = (d: (typeof daftar)[number]) => d.isi.nama.trim() || `Bahan ${daftar.indexOf(d) + 1}`;

  function tambah() {
    const kunci = Math.max(...daftar.map((d) => d.kunci)) + 1;
    setDaftar([...daftar, { kunci, isi: isianKosong() }]);
    setPilihan(kunci);
  }

  function kirim() {
    const tanpaNama = daftar.find((d) => !d.isi.nama.trim());
    if (!namaProduk.trim()) return setPesan("Isi nama produk dulu.");
    if (tanpaNama) {
      setPilihan(tanpaNama.kunci);
      return setPesan(`Isi nama untuk bahan ${daftar.indexOf(tanpaNama) + 1}.`);
    }
    setPesan(null);
    mulaiKirim(async () => {
      const hasil = await aksiMulaiPeriksa({ produkId: awal?.produkId ?? null, namaProduk, bahan: daftar.map((d) => keMasukan(d.isi)) });
      if (hasil.ok) router.push(`/hasil/${hasil.data}`);
      else setPesan(hasil.pesan);
    });
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); kirim(); }} className="dua dua-kiri regang">
      <section className="panel kolom">
        <div className="panel-isi border-b border-garis">
          <label className="isian" data-tur="nama-produk"><span>Nama produk</span><input className="kotak" maxLength={120} value={namaProduk} onChange={(e) => setNamaProduk(e.target.value)} placeholder="Misalnya Brownies marshmallow" /></label>
        </div>
        <div className="baris panel-isi" style={{ paddingBottom: 6 }}><h2>Daftar bahan</h2><span className="ket dorong">{daftar.length} dari maksimal {MAKS_BAHAN}</span></div>
        <ul className="pilih-bahan gulir">
          {daftar.map((d, i) => {
            const lengkap = isianLengkap(d.isi);
            return (
              <li key={d.kunci}>
                <button type="button" aria-pressed={d === aktif} className={`${d === aktif ? "aktif" : ""} ${lengkap ? "ok" : ""}`} onClick={() => setPilihan(d.kunci)}>
                  <i>{i + 1}</i><b className="lebar">{judul(d)}</b>
                  <span className="tanda"><Ikon nama={lengkap ? "cek" : "belum"} />{lengkap ? "Lengkap" : "Belum lengkap"}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <div className="panel-isi"><button type="button" className="tombol penuh" disabled={daftar.length >= MAKS_BAHAN} onClick={tambah}><Ikon nama="tambah" />Tambah bahan</button></div>
      </section>
      <section className="panel kolom">
        <div className="panel-kepala">
          <h2>Bahan {daftar.indexOf(aktif) + 1}{aktif.isi.nama.trim() && `: ${aktif.isi.nama.trim()}`}</h2>
          {daftar.length > 1 && <button type="button" className="tombol kecil dorong" onClick={() => setDaftar(daftar.filter((d) => d !== aktif))}>Hapus bahan ini</button>}
        </div>
        <div className="panel-isi gulir">
          {/* Semua isian tetap terpasang supaya foto yang sedang dibaca tidak hilang saat pindah bahan. */}
          {daftar.map((d) => (
            <div key={d.kunci} hidden={d !== aktif}>
              <IsianBahan fotoContoh={fotoContoh} nilai={d.isi} ubah={(baru) => setDaftar((lama) => lama.map((x) => (x.kunci === d.kunci ? { ...x, isi: { ...x.isi, ...baru } } : x)))} />
            </div>
          ))}
        </div>
        <div className="aksi"><p className="lebar salah" role="alert">{pesan}</p><button disabled={mengirim} className="tombol utama"><Ikon nama="cek" />{mengirim ? "Menyimpan…" : "Data sudah benar, periksa"}</button></div>
      </section>
    </form>
  );
}
