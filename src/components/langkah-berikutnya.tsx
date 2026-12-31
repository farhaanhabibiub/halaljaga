import Link from "next/link";
import type { Arahan } from "@/domain/arahan";
import type { KasusTerbuka } from "@/layanan/arahan";
import { Ikon } from "./ikon";

export const isiArahan: Record<Arahan, { judul: string; teks: string; tombol: string; tautan: (id: string) => string }> = {
  berjalan: { judul: "Agen sedang bekerja", teks: "Belum ada yang perlu kamu lakukan.", tombol: "Lihat langkahnya", tautan: (id) => `/hasil/${id}` },
  putuskan: { judul: "Butuh keputusanmu", teks: "Ada usulan yang menunggu keputusanmu.", tombol: "Baca usulannya", tautan: () => "/persetujuan" },
  pemasok: { judul: "Menunggu pemasok", teks: "Permintaan bukti sudah dikirim. Jawab sebagai pemasok di simulator.", tombol: "Buka Simulator Pemasok", tautan: () => "/simulator" },
  lanjut: { judul: "Siap dilanjutkan", teks: "Tidak ada lagi yang ditunggu. Agen bisa meneruskan.", tombol: "Lanjutkan pemeriksaan", tautan: (id) => `/hasil/${id}?lanjut=1` },
  pilih: { judul: "Pilih langkah berikutnya", teks: "Usulan terakhir kamu tolak.", tombol: "Buka hasil", tautan: (id) => `/hasil/${id}` },
};

/** Supaya pemilik selalu tahu ke mana setelah ini. `kecuali` menyembunyikan arahan ke halaman yang sedang dibuka. */
export function LangkahBerikutnya({ daftar, kecuali }: { daftar: KasusTerbuka[]; kecuali: Arahan }) {
  // Semua yang menunggu pemasok menuju halaman yang sama, jadi cukup satu baris.
  const pemasok = daftar.filter((k) => k.arahan === "pemasok");
  const tampil = daftar.filter((k) => k.arahan !== kecuali && (k.arahan !== "pemasok" || k === pemasok[0]));
  return tampil.map((k) => {
    const { judul, teks, tombol, tautan } = isiArahan[k.arahan];
    return (
      <div key={k.id} className={`pita ${k.arahan === "putuskan" ? "bd-kuning" : "bd-biru"}`}>
        <Ikon nama={k.arahan === "putuskan" ? "setuju" : k.arahan === "pemasok" ? "pesan" : "panah"} besar />
        <p className="lebar"><b>{k.arahan === "pemasok" ? pemasok.map((p) => p.judul).join(", ") : k.judul}: {judul.toLowerCase()}.</b> {teks}</p>
        <Link href={tautan(k.id)} className={`tombol ${k.arahan === "lanjut" || k.arahan === "putuskan" ? "utama" : ""}`}>{tombol}</Link>
      </div>
    );
  });
}
