import Link from "next/link";
import { namaLengkap } from "@/domain/nama";
import { bahanUntukDiganti, type IsiLaporan, type PerluDiganti } from "@/domain/usulan";
import { Ikon } from "./ikon";

/** Saran utama kalau ada bahan yang sebaiknya tidak dipakai. Ditulis kode, jadi tidak bergantung pada ringkasan AI. */
function tulisSaran(b: PerluDiganti, pengganti: boolean) {
  const nama = namaLengkap(b);
  if (b.sebab === "terindikasi_haram") {
    return {
      saran: `${pengganti ? "Pilih pengganti lain untuk" : "Ganti"} ${nama}. Bahan ini terindikasi haram karena ${b.penyebab.join(", ")}.`,
      catatan: "Bukti untuk komposisi lainnya bisa ditunda, karena ikut diganti. Ini saran dari pemeriksaan awal, bukan penetapan hukum. Kalau labelnya salah terbaca, perbaiki datanya dulu.",
    };
  }
  return {
    saran: `Cari pilihan lain untuk ${nama}. Pemasoknya menjawab tidak punya bukti, jadi meminta lagi ke pemasok yang sama kemungkinan tidak membantu.`,
    catatan: `Cari merek atau pemasok lain yang bisa menunjukkan sertifikat halal${pengganti ? ", atau tetap memakai bahan lama selama masih tersedia" : ""}. Tidak ada bukti bukan berarti bahannya haram.`,
  };
}

type Props = { bahan: IsiLaporan["bahan"]; pengganti: boolean };

export function SaranGanti({ bahan, pengganti }: Props) {
  return bahanUntukDiganti(bahan).map((b) => {
    const { saran, catatan } = tulisSaran(b, pengganti);
    return (
      <div key={namaLengkap(b)} className="pita bd-merah-muda">
        <Ikon nama="saran" besar />
        <div className="lebar"><p><b>Saran utama.</b> {saran}</p><p className="mt-1 text-keterangan">{catatan}</p></div>
        <Link href={pengganti ? "/ganti-bahan" : `/ganti-bahan?bahan=${encodeURIComponent(namaLengkap(b))}`} className="tombol">
          {pengganti ? "Periksa pengganti lain" : "Periksa penggantinya di Ganti Bahan"}
        </Link>
      </div>
    );
  });
}

/** Saran yang sama di dalam laporan, tanpa tombol. */
export function SaranDokumen({ bahan, pengganti }: Props) {
  const daftar = bahanUntukDiganti(bahan);
  if (daftar.length === 0) return null;
  return (
    <section>
      <h2>Saran utama</h2>
      {daftar.map((b) => {
        const { saran, catatan } = tulisSaran(b, pengganti);
        return <div key={namaLengkap(b)} className="mb-2"><p><b>{saran}</b></p><p>{catatan}</p></div>;
      })}
    </section>
  );
}
