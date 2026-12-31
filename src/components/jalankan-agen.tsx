"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Ikon } from "./ikon";

type Props = {
  kasusId: string;
  berjalan: boolean;
  langkahKe: number;
  otomatis: boolean;
  galatTersimpan: string | null;
  bolehPeriksaUlang: boolean;
  bolehLanjut: boolean;
  children: React.ReactNode; // kartu tugas tiap agen, hanya tampil saat agen bekerja
};

/** Menjalankan agen dan memuat ulang halaman tiap 2 detik supaya langkahnya terlihat. */
export function JalankanAgen({ kasusId, berjalan, langkahKe, otomatis, galatTersimpan, bolehPeriksaUlang, bolehLanjut, children }: Props) {
  const router = useRouter();
  const [mengirim, setMengirim] = useState(false);
  const [pesan, setPesan] = useState<string | null>(null);
  const sudahOtomatis = useRef(false);
  const sibuk = mengirim || berjalan;

  const jalankan = useCallback(
    async (lanjutTanpaBukti: boolean) => {
      setMengirim(true);
      setPesan(null);
      try {
        const respons = await fetch(`/api/kasus/${kasusId}/jalankan`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lanjutTanpaBukti }),
        });
        const hasil = await respons.json();
        if (!hasil.ok) setPesan(hasil.pesan);
      } catch {
        setPesan("Koneksi terputus. Muat ulang halaman untuk melihat hasil terakhir.");
      } finally {
        setMengirim(false);
        router.refresh();
      }
    },
    [kasusId, router],
  );

  useEffect(() => {
    if (!otomatis || sudahOtomatis.current) return;
    sudahOtomatis.current = true; // React bisa menjalankan efek dua kali saat pengembangan
    void jalankan(false);
  }, [otomatis, jalankan]);

  useEffect(() => {
    if (!sibuk) return;
    const waktu = setInterval(() => router.refresh(), 2000);
    return () => clearInterval(waktu);
  }, [sibuk, router]);

  if (sibuk) {
    return (
      <>
        <div role="status" className="pita bd-biru">
          <Ikon nama="cari" besar />
          <p className="lebar"><b>Agen sedang bekerja.</b> Biasanya sekitar 25 detik. Belum ada yang perlu kamu lakukan.</p>
          <b>Langkah ke-{langkahKe}</b>
        </div>
        {children}
      </>
    );
  }
  return (
    <>
      {/* Galat yang tersimpan sudah ditampilkan halaman, jadi tidak diulang di sini. */}
      {pesan && pesan !== galatTersimpan && <p role="alert" className="pita salah bg-haram-bidang">{pesan}</p>}
      {(bolehPeriksaUlang || bolehLanjut) && (
        <div className="baris bungkus">
          {bolehPeriksaUlang && <button className="tombol utama" onClick={() => jalankan(false)}>Lanjutkan pemeriksaan</button>}
          {bolehLanjut && <button className="tombol" onClick={() => jalankan(true)}>Lanjut ke laporan tanpa menunggu bukti</button>}
        </div>
      )}
    </>
  );
}
