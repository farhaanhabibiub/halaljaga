"use client";

import { useEffect, useRef, useState } from "react";
import { aksiBacaLabel } from "@/app/aksi";
import { kecilkanFoto } from "@/lib/foto";
import type { MasukanBahan } from "@/layanan/kasus";
import { Ikon } from "./ikon";

// Baris yang diawali tanda ini berarti tulisannya tidak terbaca.
const TANDA = "?? ";

export type Isian = {
  nama: string;
  merek: string;
  produsen: string;
  komposisi: string;
  tanpaTambahan: boolean;
  nomorSertifikat: string;
  berlakuSampai: string;
  sertifikatDicek: boolean;
};

export const isianKosong = (): Isian => ({
  nama: "", merek: "", produsen: "", komposisi: "", tanpaTambahan: false,
  nomorSertifikat: "", berlakuSampai: "", sertifikatDicek: false,
});

const keTeks = (daftar: { teks: string; terbaca: boolean }[]) =>
  daftar.map((k) => (k.terbaca ? k.teks : TANDA + k.teks)).join("\n");

const keKomposisi = (teks: string) =>
  teks.split("\n").map((b) => b.trim()).filter(Boolean).map((b) =>
    b.startsWith("??") ? { teks: b.replace(/^\?+\s*/, "") || "tidak terbaca", terbaca: false } : { teks: b, terbaca: true },
  );

export const dariMasukan = (b: MasukanBahan): Isian => ({
  nama: b.nama, merek: b.merek, produsen: b.produsen, komposisi: keTeks(b.komposisi), tanpaTambahan: b.tanpaTambahan,
  nomorSertifikat: b.sertifikat?.nomor ?? "", berlakuSampai: b.sertifikat?.berlakuSampai ?? "", sertifikatDicek: b.sertifikat !== null,
});

export const keMasukan = (b: Isian): MasukanBahan => ({
  nama: b.nama, merek: b.merek, produsen: b.produsen, komposisi: keKomposisi(b.komposisi), tanpaTambahan: b.tanpaTambahan,
  sertifikat: b.sertifikatDicek && b.nomorSertifikat ? { nomor: b.nomorSertifikat, berlakuSampai: b.berlakuSampai || null } : null,
});

/** Cukup lengkap untuk diperiksa: ada nama, dan komposisinya terisi atau memang tidak ada daftarnya. */
export const isianLengkap = (b: Isian) => b.nama.trim() !== "" && (b.tanpaTambahan || b.komposisi.trim() !== "");

type Props = { fotoContoh?: string; nilai: Isian; ubah: (isi: Partial<Isian>) => void };

/** Komposisi sebagai baris bernomor. Nilainya tetap satu teks, dipisah baris baru. */
function BarisIsian({ nilai, ubah }: { nilai: string; ubah: (teks: string) => void }) {
  const daftar = nilai.split("\n");
  const wadah = useRef<HTMLDivElement>(null);
  const [fokus, setFokus] = useState<number | null>(null);
  useEffect(() => {
    if (fokus !== null) wadah.current?.querySelectorAll("input")[fokus]?.focus();
  }, [fokus, daftar.length]);
  const ganti = (i: number, ...baru: string[]) => ubah([...daftar.slice(0, i), ...baru, ...daftar.slice(i + 1)].join("\n"));
  const sisipkan = (i: number) => { ganti(i, daftar[i], ""); setFokus(i + 1); };
  return (
    <div ref={wadah} className="rapat" style={{ gap: 6 }}>
      {daftar.map((teks, i) => (
        <div key={i} className={`baris-isi ${teks.startsWith("??") ? "kabur" : ""}`}>
          <span>{i + 1}</span>
          <input className="kotak" maxLength={200} aria-label={`Komposisi baris ${i + 1}`} value={teks} onChange={(e) => ganti(i, e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); sisipkan(i); } }}
            onPaste={(e) => {
              // Daftar yang ditempel langsung dipecah menjadi beberapa baris.
              const baris = e.clipboardData.getData("text").split(/\r?\n/).map((b) => b.trim()).filter(Boolean);
              if (baris.length > 1) { e.preventDefault(); ganti(i, ...(teks.trim() ? [teks] : []), ...baris); }
            }} />
          <button type="button" className="tombol ikon-saja" aria-label={`Hapus baris ${i + 1}`} onClick={() => ganti(i)}><Ikon nama="silang" /></button>
        </div>
      ))}
      <button type="button" className="tautan ml-[26px] self-start" onClick={() => sisipkan(daftar.length - 1)}>Tambah baris</button>
    </div>
  );
}

type Foto = { keadaan: "kosong" | "membaca" | "gagal" | "terbaca"; pratinjau: string | null; pesan: string | null };

/** Isian satu bahan. Dipakai di Periksa Produk dan Ganti Bahan. */
export function IsianBahan({ nilai: b, ubah, fotoContoh }: Props) {
  // fotoContoh hanya dipakai tutorial, supaya terlihat seperti foto yang sudah dibaca.
  const [foto, setFoto] = useState<Foto>({ keadaan: fotoContoh ? "terbaca" : "kosong", pratinjau: fotoContoh ?? null, pesan: null });
  const [petunjukProdusen, setPetunjukProdusen] = useState<string | null>(null);
  const [bukaSertifikat, setBukaSertifikat] = useState(b.nomorSertifikat !== "");
  const kolomNama = useRef<HTMLInputElement>(null);

  async function bacaFoto(berkas: File) {
    if (foto.pratinjau) URL.revokeObjectURL(foto.pratinjau);
    setFoto({ keadaan: "membaca", pratinjau: null, pesan: null });
    setPetunjukProdusen(null);
    const gagal = (pesan: string) => setFoto({ keadaan: "gagal", pratinjau: null, pesan });
    try {
      const kecil = await kecilkanFoto(berkas);
      const form = new FormData();
      form.set("foto", kecil, "label.jpg");
      const hasil = await aksiBacaLabel(form);
      if (!hasil.ok) return gagal(hasil.pesan);
      const h = hasil.data;
      ubah({
        // Foto komposisi sering tidak memuat nama produk. Isian yang sudah diketik jangan dihapus.
        nama: h.namaProduk ?? b.nama, merek: h.merek ?? b.merek, produsen: h.produsen ?? b.produsen, komposisi: keTeks(h.komposisi),
        nomorSertifikat: h.nomorSertifikat ?? "", sertifikatDicek: false,
      });
      if (h.nomorSertifikat) setBukaSertifikat(true);
      if (!h.produsen) {
        setPetunjukProdusen(
          (h.perusahaanDiLogo ? `Di foto hanya ada logo "${h.perusahaanDiLogo}". ` : "Nama produsen tidak terlihat di foto. ") +
            "Biasanya ada di dekat tulisan \"Diproduksi oleh\". Isi sendiri dari sisi kemasan yang lain.",
        );
      }
      setFoto({
        keadaan: "terbaca", pratinjau: URL.createObjectURL(kecil),
        pesan: !h.namaProduk && !b.nama ? "Komposisi sudah terbaca, tetapi nama bahannya tidak ada di foto. Isi nama bahan dulu." : null,
      });
    } catch {
      gagal("Foto lagi di tempat terang dan dekatkan ke komposisi, atau isi sendiri.");
    }
  }

  const unggah = (teks: string, kelas = "") => (
    <label className={`tombol ${kelas}`}>
      {teks}
      <input type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) bacaFoto(f); }} />
    </label>
  );

  return (
    <fieldset disabled={foto.keadaan === "membaca"} className="formulir min-w-0">
      <div className="tumpuk">
        {foto.keadaan === "kosong" && <div className="foto garis"><Ikon nama="kamera" kelas="size-8" /><b>Foto label bahan</b><p className="ket">Pastikan komposisi dan nama produsen terlihat.</p>{unggah("Unggah foto label")}</div>}
        {foto.keadaan === "membaca" && <div className="foto bd-biru" role="status"><Ikon nama="membaca" kelas="size-8" /><b>Sedang membaca label</b><p>Isian bahan terisi sendiri setelah selesai.</p></div>}
        {foto.keadaan === "gagal" && (
          <div className="foto gagal" role="alert">
            <Ikon nama="gagal" kelas="size-8" /><b>Foto gagal dibaca</b><p>{foto.pesan}</p>{unggah("Coba foto lain", "text-teks")}
            <button type="button" className="tautan" onClick={() => { setFoto({ keadaan: "kosong", pratinjau: null, pesan: null }); kolomNama.current?.focus(); }}>Isi sendiri</button>
          </div>
        )}
        {foto.keadaan === "terbaca" && foto.pratinjau && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- foto hanya ada di browser pemilik, tidak lewat server gambar */}
            <div className="foto bd-merah-muda"><img src={foto.pratinjau} alt="Foto label yang dibaca" />{unggah("Ganti foto", "kecil")}</div>
            <p className="ket">Cocokkan isian dengan foto ini.</p>
          </>
        )}
      </div>
      <div className="tumpuk" style={{ gap: 14 }}>
        <div className="tiga-isian" data-tur="identitas">
          <label className="isian"><span>Nama bahan</span><input ref={kolomNama} className="kotak" maxLength={120} value={b.nama} onChange={(e) => ubah({ nama: e.target.value })} /></label>
          <label className="isian"><span>Merek</span><input className="kotak" maxLength={120} value={b.merek} onChange={(e) => ubah({ merek: e.target.value })} /></label>
          <label className="isian"><span>Produsen</span><input className="kotak" maxLength={120} placeholder="Nama lengkap, misalnya PT Contoh" value={b.produsen} onChange={(e) => ubah({ produsen: e.target.value })} /></label>
        </div>
        {foto.keadaan === "terbaca" && foto.pesan && !b.nama && <p role="alert" className="petunjuk">{foto.pesan}</p>}
        {petunjukProdusen && !b.produsen && <p role="status" className="petunjuk">{petunjukProdusen}</p>}
        <div className="rapat" style={{ gap: 6 }} data-tur="komposisi">
          <span className="label">Komposisi, satu bahan per baris</span>
          {/^\?\?/m.test(b.komposisi) && <p className="petunjuk">Baris bertanda ?? tidak terbaca jelas. Perbaiki tulisannya, lalu hapus tandanya kalau sudah yakin.</p>}
          <BarisIsian nilai={b.komposisi} ubah={(komposisi) => ubah({ komposisi })} />
        </div>
        <label className="centang"><input type="checkbox" checked={b.tanpaTambahan} onChange={(e) => ubah({ tanpaTambahan: e.target.checked })} /><span>Tidak punya daftar komposisi, misalnya telur atau sayur</span></label>
        <div className="lipat">
          <button type="button" aria-expanded={bukaSertifikat} onClick={() => setBukaSertifikat(!bukaSertifikat)}><Ikon nama={bukaSertifikat ? "bawah" : "kanan"} />Punya sertifikat halal</button>
          {bukaSertifikat && (
            <div>
              <div className="dua-isian">
                <label className="isian"><span>Nomor sertifikat</span><input className="kotak" maxLength={80} value={b.nomorSertifikat} onChange={(e) => ubah({ nomorSertifikat: e.target.value })} /></label>
                <label className="isian"><span>Berlaku sampai, jika tertulis</span><input className="kotak" type="date" value={b.berlakuSampai} onChange={(e) => ubah({ berlakuSampai: e.target.value })} /></label>
              </div>
              <label className="centang"><input type="checkbox" checked={b.sertifikatDicek} onChange={(e) => ubah({ sertifikatDicek: e.target.checked })} /><span>Saya sudah memeriksa nomor ini di situs BPJPH, dan merek serta produsennya sama. Tanpa centang ini, sertifikat tidak dipakai.</span></label>
            </div>
          )}
        </div>
      </div>
    </fieldset>
  );
}
