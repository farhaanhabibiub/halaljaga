"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { aksiMulaiGanti } from "@/app/aksi";
import { Ikon } from "@/components/ikon";
import { dariMasukan, IsianBahan, isianKosong, keMasukan } from "@/components/isian-bahan";
import type { MasukanBahan } from "@/layanan/kasus";

type Dipakai = { id: string; nama: string; stok: number };

/** `awal` adalah bahan yang disarankan diganti di halaman hasil, jadi langsung terpilih. `contoh` hanya untuk tutorial. */
export function FormulirGanti({ dipakai, awal, contoh }: { dipakai: Dipakai[]; awal?: Dipakai; contoh?: { baru: MasukanBahan; foto: string } }) {
  const router = useRouter();
  const [lama, setLama] = useState(awal?.id ?? "");
  const [stok, setStok] = useState(String(awal?.stok ?? 0));
  const [baru, setBaru] = useState(() => (contoh ? dariMasukan(contoh.baru) : isianKosong()));
  const [pesan, setPesan] = useState<string | null>(null);
  const [mengirim, mulaiKirim] = useTransition();

  function kirim() {
    if (!baru.nama.trim()) return setPesan("Isi nama bahan pengganti dulu.");
    setPesan(null);
    mulaiKirim(async () => {
      const hasil = await aksiMulaiGanti({ bahanLamaId: lama, stokLama: Number(stok), bahanBaru: keMasukan(baru) });
      if (hasil.ok) router.push(`/hasil/${hasil.data}`);
      else setPesan(hasil.pesan);
    });
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); kirim(); }} className="panel kolom">
      <div className="panel-isi dua-isian border-b border-garis">
        <label className="isian" data-tur="bahan-lama">
          <span>Bahan yang diganti</span>
          <select required className="kotak" value={lama} onChange={(e) => { setLama(e.target.value); setStok(String(dipakai.find((b) => b.id === e.target.value)?.stok ?? 0)); }}>
            <option value="" disabled>Pilih bahan</option>
            {dipakai.map((b) => <option key={b.id} value={b.id}>{b.nama}</option>)}
          </select>
        </label>
        <label className="isian" data-tur="stok">
          <span>Sisa stok lama, cukup untuk berapa adonan</span>
          <input className="kotak" type="number" required min={0} max={999} step={1} value={stok} onChange={(e) => setStok(e.target.value)} />
        </label>
      </div>
      <div className="panel-kepala" style={{ border: 0, paddingBottom: 0 }}><h2>Bahan pengganti</h2></div>
      <div className="panel-isi lebar"><IsianBahan fotoContoh={contoh?.foto} nilai={baru} ubah={(isi) => setBaru((b) => ({ ...b, ...isi }))} /></div>
      <div className="aksi"><p className="lebar salah" role="alert">{pesan}</p><button disabled={mengirim} className="tombol utama"><Ikon nama="ganti" />{mengirim ? "Menyimpan…" : "Periksa penggantian"}</button></div>
    </form>
  );
}
