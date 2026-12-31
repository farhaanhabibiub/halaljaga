"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { Ikon } from "@/components/ikon";

/** Mencari sambil mengetik. Jeda 300 ms supaya basis data tidak ditanya di setiap huruf. */
export function KotakCari({ awal, kelompok }: { awal: string; kelompok: string | null }) {
  const router = useRouter();
  const waktu = useRef<ReturnType<typeof setTimeout>>(undefined);
  const kotak = useRef<HTMLInputElement>(null);
  useEffect(() => () => clearTimeout(waktu.current), []);
  // Pencarian bisa dihapus lewat tautan. Yang sedang diketik jangan ditimpa.
  useEffect(() => {
    if (kotak.current && kotak.current !== document.activeElement) kotak.current.value = awal;
  }, [awal]);
  const cari = (kata: string) => {
    clearTimeout(waktu.current);
    waktu.current = setTimeout(() => router.replace(`/data-bahan?${new URLSearchParams({ ...(kata && { cari: kata }), ...(kelompok && { kelompok }) })}`), 300);
  };
  return (
    <label className="cari">
      <Ikon nama="cari" />
      <input ref={kotak} className="kotak" type="search" aria-label="Cari nama, nama lain, atau kode E" placeholder="Cari nama, nama lain, atau kode E" defaultValue={awal} onChange={(e) => cari(e.target.value.trim())} />
    </label>
  );
}
