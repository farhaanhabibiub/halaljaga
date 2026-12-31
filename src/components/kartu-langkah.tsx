import Link from "next/link";
import { ALUR, alurTahap } from "@/domain/alur-tahap";
import { sebutkanUsulan, type IsiUsulan } from "@/domain/usulan";
import type { dataBeranda } from "@/layanan/beranda";
import { TahapKecil } from "./alur-tahap";
import { isiArahan } from "./langkah-berikutnya";
import { LencanaNetral, LencanaStatus } from "./lencana-status";

type Langkah = Awaited<ReturnType<typeof dataBeranda>>["langkah"][number];

const bidang: Partial<Record<Langkah["arahan"], string>> = { putuskan: "bd-kuning", pemasok: "bd-biru" };

const kutipan = (isi: IsiUsulan) =>
  "pesan" in isi ? ["Pesan yang diusulkan", isi.pesan]
  : "alasan" in isi ? ["Alasan Agen Perubahan", isi.alasan]
  : "ringkasan" in isi ? ["Ringkasan dari Agen Laporan", isi.ringkasan]
  : ["Menu yang memakai bahan baru", isi.resep.map((r) => r.namaMenu).join(", ")];

/** Satu pemeriksaan yang masih terbuka: sudah sampai mana, apa yang ditunggu, dan ke mana setelah ini. */
export function KartuLangkah({ langkah: k }: { langkah: Langkah }) {
  const [usulan] = k.usulan;
  const cuplikan = usulan ? kutipan(usulan) : k.pesan.length > 0 ? ["Pesan yang terkirim", k.pesan[0]] : null;
  const lain = k.usulan.length - 1;
  const { judul, teks, tombol, tautan } = isiArahan[k.arahan];
  const kini = alurTahap(k.tahap).findIndex((t) => t.keadaan === "sekarang");
  return (
    <article className={`lanjut-kartu ${bidang[k.arahan] ?? "bg-latar"}`}>
      <div className="baris bungkus"><h3 className="lebar">{k.judul}</h3>{k.status ? <LencanaStatus status={k.status} /> : <LencanaNetral teks="Belum diperiksa" />}</div>
      <TahapKecil tahap={k.tahap} />
      <div className="rapat">
        <span className="text-keterangan">Tahap: {ALUR[kini]}</span>
        <b className="mt-1.5">{judul}</b>
        <p>{usulan ? `${sebutkanUsulan(usulan)}${lain > 0 ? `, dan ${lain} usulan lain` : ""}.` : teks}</p>
      </div>
      {cuplikan && <div className="kutip"><span className="ket">{cuplikan[0]}</span><p className="line-clamp-3">{cuplikan[1]}</p></div>}
      <Link href={tautan(k.id)} className={`tombol ${k.arahan === "pemasok" ? "" : "utama"}`}>{tombol}</Link>
    </article>
  );
}
