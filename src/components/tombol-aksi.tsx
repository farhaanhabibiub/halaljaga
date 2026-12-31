"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { aksiJawabPemasok, aksiMuatContoh, aksiPutuskan, aksiUbah, aksiUbahMenu } from "@/app/aksi";
import type { Hasil } from "@/lib/galat";
import { Ikon } from "./ikon";

function usePakaiAksi() {
  const [pesan, setPesan] = useState<string | null>(null);
  const [sibuk, mulai] = useTransition();
  const jalankan = (aksi: () => Promise<Hasil<unknown>>) => {
    setPesan(null);
    mulai(async () => {
      const hasil = await aksi();
      if (!hasil.ok) setPesan(hasil.pesan);
    });
  };
  return { pesan, sibuk, jalankan };
}

const Galat = ({ pesan }: { pesan: string | null }) => pesan && <p role="alert" className="salah">{pesan}</p>;

type PropsUsulan = {
  usulanId: string;
  sidik: string;
  teks: string | null; // null: isi usulan tidak bisa diubah, misalnya jeda menu
  labelTeks: string;
  labelSetuju: string;
  atas: React.ReactNode;
  bawah: React.ReactNode;
};

/** Sidik isi ikut dikirim, supaya yang disetujui pasti sama dengan yang dilihat. */
export function KeputusanUsulan({ usulanId, sidik, teks, labelTeks, labelSetuju, atas, bawah }: PropsUsulan) {
  const router = useRouter();
  const [isi, setIsi] = useState(teks ?? "");
  const { pesan, sibuk, jalankan } = usePakaiAksi();
  const berubah = teks !== null && isi !== teks;

  /** Setelah keputusan terakhir untuk satu kasus, pemilik langsung dibawa ke langkah berikutnya. */
  const putuskan = (keputusan: "setuju" | "tolak") =>
    jalankan(async () => {
      const hasil = await aksiPutuskan(usulanId, sidik, keputusan);
      if (hasil.ok) router.push(hasil.data.tujuan ?? "/persetujuan");
      return hasil;
    });
  const simpan = () =>
    jalankan(async () => {
      const hasil = await aksiUbah(usulanId, sidik, isi);
      if (hasil.ok) router.replace(`/persetujuan?usulan=${hasil.data}`);
      return hasil;
    });

  return (
    <>
      <div className="gulir panel-isi tumpuk" style={{ gap: 18 }}>
        {atas}
        {teks !== null && (
          <label className="isian"><span>{labelTeks}</span><textarea className="kotak" rows={4} maxLength={2000} value={isi} onChange={(e) => setIsi(e.target.value)} /></label>
        )}
        {bawah}
      </div>
      <div className="aksi">
        {pesan ? <div className="lebar"><Galat pesan={pesan} /></div>
          : <p className="lebar ket hanya-desktop">{berubah ? "Simpan perubahan dulu, lalu setujui versi barunya." : "Belum ada yang berubah sampai kamu memilih."}</p>}
        <button disabled={sibuk} className="tombol" onClick={() => putuskan("tolak")}><Ikon nama="silang" />Tolak</button>
        {berubah
          ? <button disabled={sibuk} className="tombol utama" onClick={simpan}>Simpan perubahan</button>
          : <button disabled={sibuk} className="tombol utama" onClick={() => putuskan("setuju")}><Ikon nama="cek" />{labelSetuju}</button>}
      </div>
    </>
  );
}

export function TombolMenu({ produkId, nama, status }: { produkId: string; nama: string; status: "aktif" | "dijeda" }) {
  const { pesan, sibuk, jalankan } = usePakaiAksi();
  const label = status === "aktif" ? "Jeda" : "Buka lagi";
  return (
    <>
      <Galat pesan={pesan} />
      <button disabled={sibuk} className="tombol kecil" aria-label={`${label} ${nama}`} onClick={() => jalankan(() => aksiUbahMenu(produkId, status === "aktif" ? "dijeda" : "aktif"))}>{label}</button>
    </>
  );
}

export function TombolContoh() {
  const { pesan, sibuk, jalankan } = usePakaiAksi();
  return (
    <>
      <button disabled={sibuk} className="tombol" onClick={() => jalankan(aksiMuatContoh)}>{sibuk ? "Memuat…" : "Muat toko contoh"}</button>
      <Galat pesan={pesan} />
    </>
  );
}

export function JawabanPemasok({ pesanId }: { pesanId: string }) {
  const { pesan, sibuk, jalankan } = usePakaiAksi();
  return (
    <div className="aksi">
      {pesan ? <div className="lebar"><Galat pesan={pesan} /></div> : <span className="lebar ket hanya-desktop">Jawab sebagai pemasok</span>}
      <button disabled={sibuk} className="tombol" onClick={() => jalankan(() => aksiJawabPemasok(pesanId, "tidak_ada"))}>Jawab tidak punya bukti</button>
      <button disabled={sibuk} className="tombol utama" onClick={() => jalankan(() => aksiJawabPemasok(pesanId, "sertifikat"))}>Kirim sertifikat fiktif</button>
    </div>
  );
}

/** Browser memakai judul halaman sebagai nama berkas PDF, jadi judulnya diganti sebentar saat mencetak. */
export function TombolCetak({ judul, kelas = "" }: { judul: string; kelas?: string }) {
  const cetak = () => {
    const semula = document.title;
    document.title = judul;
    window.print();
    document.title = semula;
  };
  return <button className={`tombol utama ${kelas}`} onClick={cetak}><Ikon nama="cetak" />Unduh atau cetak PDF</button>;
}
