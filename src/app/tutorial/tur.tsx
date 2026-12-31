"use client";

import { useRouter } from "next/navigation";
import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { Ikon } from "@/components/ikon";
import type { Langkah } from "./langkah";

type Kotak = { x: number; y: number; w: number; h: number };
type Letak = { sorot: Kotak | null; kartu: { x: number; y: number } };
const JARAK = 12;
const jepit = (nilai: number, min: number, maks: number) => Math.max(min, Math.min(nilai, Math.max(min, maks)));

/** Menu yang sama ada di samping (desktop) dan di bawah (HP). Yang dipakai adalah yang sedang terlihat. */
const cariSasaran = (pilih?: string) =>
  pilih ? ([...document.querySelectorAll<HTMLElement>(pilih)].find((e) => e.getClientRects().length > 0) ?? null) : null;

/** Kartu dicoba di bawah, atas, kanan, lalu kiri sorotan. Kalau tidak ada yang muat, ditaruh di tepi yang paling jauh. */
export function letakKartu(s: Kotak | null, k: { w: number; h: number }, layar: { w: number; h: number }) {
  const maksX = layar.w - k.w - JARAK;
  const maksY = layar.h - k.h - JARAK;
  if (!s) return { x: (layar.w - k.w) / 2, y: Math.max(JARAK, (layar.h - k.h) / 2) };
  const x = jepit(s.x, JARAK, maksX);
  const y = jepit(s.y, JARAK, maksY);
  const bawah = s.y + s.h + JARAK;
  const kanan = s.x + s.w + JARAK;
  if (bawah <= maksY) return { x, y: bawah };
  if (s.y - k.h - JARAK >= JARAK) return { x, y: s.y - k.h - JARAK };
  if (kanan <= maksX) return { x: kanan, y };
  if (s.x - k.w - JARAK >= JARAK) return { x: s.x - k.w - JARAK, y };
  return { x: maksX, y: s.y + s.h / 2 > layar.h / 2 ? JARAK : maksY };
}

type Props = { nama: string; langkah: Langkah[]; adegan: Record<string, React.ReactNode>; coba: string };

/**
 * Tutorial di atas tampilan asli dengan data contoh. <dialog> yang dibuka dengan showModal() membuat
 * semua hal di belakangnya tidak bisa diklik atau dicapai lewat keyboard, jadi tidak ada data yang berubah.
 */
export function Tur({ nama, langkah, adegan, coba }: Props) {
  const router = useRouter();
  const [ke, setKe] = useState(0);
  const [letak, setLetak] = useState<Letak | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const kartu = useRef<HTMLDivElement>(null);
  const tombolLanjut = useRef<HTMLButtonElement>(null);
  const kini = langkah[ke];
  const terakhir = ke === langkah.length - 1;
  const lewati = () => router.push("/");
  const lanjut = () => (terakhir ? router.push(coba) : setKe(ke + 1));

  const ukur = useCallback(() => {
    if (!kartu.current) return;
    const layar = { w: window.innerWidth, h: window.innerHeight };
    const r = cariSasaran(kini.sasaran)?.getBoundingClientRect();
    let sorot: Kotak | null = null;
    if (r) {
      const x = Math.max(4, r.left - 6);
      const y = Math.max(4, r.top - 6);
      sorot = { x, y, w: Math.min(layar.w - 4, r.right + 6) - x, h: Math.min(layar.h - 4, r.bottom + 6) - y };
    }
    setLetak({ sorot, kartu: letakKartu(sorot, { w: kartu.current.offsetWidth, h: kartu.current.offsetHeight }, layar) });
  }, [kini]);

  useEffect(() => {
    const d = dialog.current;
    if (d && !d.open) d.showModal();
  }, []);

  useEffect(() => {
    const sasaran = cariSasaran(kini.sasaran);
    // Sasaran yang tinggi diratakan ke atas, supaya kartunya masih punya tempat di bawah.
    sasaran?.scrollIntoView({ block: sasaran.offsetHeight > window.innerHeight * 0.4 ? "start" : "center" });
    tombolLanjut.current?.focus();
    // Mengukur juga saat ukuran layar atau isi halaman berubah, misalnya setelah foto selesai dimuat.
    const pengamat = new ResizeObserver(ukur);
    pengamat.observe(document.documentElement);
    if (sasaran) pengamat.observe(sasaran);
    if (kartu.current) pengamat.observe(kartu.current);
    window.addEventListener("scroll", ukur, true);
    return () => { pengamat.disconnect(); window.removeEventListener("scroll", ukur, true); };
  }, [kini, ukur]);

  return (
    <>
      <Fragment key={kini.adegan}>{adegan[kini.adegan]}</Fragment>
      <dialog ref={dialog} className="tur" aria-labelledby="tur-judul" aria-describedby="tur-teks" onCancel={(e) => { e.preventDefault(); lewati(); }}>
        {letak?.sorot
          ? <button type="button" tabIndex={-1} aria-hidden className="tur-sorot" onClick={lanjut} style={{ left: letak.sorot.x, top: letak.sorot.y, width: letak.sorot.w, height: letak.sorot.h }} />
          : <div className="tur-sorot tanpa-sasaran" />}
        <div ref={kartu} className="tur-kartu" style={letak ? { left: letak.kartu.x, top: letak.kartu.y } : { visibility: "hidden" }}>
          <div className="baris"><span className="ket tebal">{nama}, langkah {ke + 1} dari {langkah.length}</span>{!terakhir && <button type="button" className="tautan dorong" onClick={lewati}>Lewati</button>}</div>
          <div className="tur-kemajuan" aria-hidden>{langkah.map((l, i) => <i key={l.judul} className={i <= ke ? "lewat" : ""} />)}</div>
          <div aria-live="polite" className="rapat" style={{ gap: 6 }}><h2 id="tur-judul">{kini.judul}</h2><p id="tur-teks">{kini.teks}</p></div>
          <p className="ket">Data contoh. Tidak ada yang disimpan atau dikirim.</p>
          <div className="baris">
            {ke > 0 && <button type="button" className="tombol" onClick={() => setKe(ke - 1)}>Kembali</button>}
            {terakhir && <button type="button" className="tombol dorong" onClick={lewati}>Selesai</button>}
            <button ref={tombolLanjut} type="button" className={`tombol utama ${terakhir ? "" : "dorong"}`} onClick={lanjut}>{terakhir ? "Coba sendiri" : "Lanjut"}{!terakhir && <Ikon nama="kanan" />}</button>
          </div>
        </div>
      </dialog>
    </>
  );
}
