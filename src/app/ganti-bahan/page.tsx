import type { Metadata } from "next";
import Link from "next/link";
import { Ikon } from "@/components/ikon";
import { namaTahap } from "@/components/nama-tahap";
import { menuDijeda, StatusMenu } from "@/components/perubahan-menu";
import { TombolMenu } from "@/components/tombol-aksi";
import { daftarBahanDipakai, daftarPenggantian } from "@/layanan/kasus";
import { ambilTokoId } from "@/layanan/toko";
import { hariIniWib, tanggalIndonesia } from "@/lib/tanggal";
import { daftarMenu } from "@/simulator/menu";
import { bacaDampak } from "@/tools/perubahan";
import { FormulirGanti } from "./formulir";

export const metadata: Metadata = { title: "Ganti Bahan" };
export const maxDuration = 90;

export default async function Halaman({ searchParams }: PageProps<"/ganti-bahan">) {
  const { bahan } = await searchParams;
  const tokoId = await ambilTokoId();
  const [dipakai, menu, riwayat] = tokoId
    ? await Promise.all([daftarBahanDipakai(tokoId), daftarMenu(tokoId), daftarPenggantian(tokoId)])
    : [[], [], []];
  const sebelumnya = await Promise.all(riwayat.slice(0, 5).map(async (k) => ({ ...k, menu: await bacaDampak(k.id) })));
  return (
    <div className="halaman">
      <div className="kepala"><h1>Ganti Bahan</h1><p>Resep dan menu baru berubah setelah kamu setuju.</p></div>
      <div className="dua dua-kanan regang">
        {dipakai.length === 0 ? (
          <section className="panel panel-isi">
            Belum ada bahan yang dipakai. <Link href="/" className="tautan">Muat toko contoh</Link> atau <Link href="/periksa" className="tautan">periksa produkmu dulu</Link>.
          </section>
        ) : (
          <FormulirGanti key={String(bahan)} dipakai={dipakai} awal={dipakai.find((b) => b.nama === bahan)} />
        )}
        <div className="tumpuk">
          <section className="panel">
            <div className="panel-kepala"><h2>Menu online</h2><span className="tanda-simulasi dorong">Simulasi</span></div>
            {menu.length === 0 && <p className="panel-isi">Belum ada menu.</p>}
            <ul className="daftar">
              {menu.map((m) => (
                <li key={m.id} className="baris menu-online"><span className="rapat lebar" style={{ gap: 0 }}><b>{m.nama}</b><span className="ket"><StatusMenu status={m.status} /></span></span><TombolMenu produkId={m.id} nama={m.nama} status={m.status} /></li>
              ))}
            </ul>
          </section>
          <section className="panel lebar">
            <div className="panel-kepala"><h2>Penggantian sebelumnya</h2></div>
            {sebelumnya.length === 0 && <p className="panel-isi">Belum ada penggantian.</p>}
            <ul className="divide-y divide-garis">
              {sebelumnya.map((k) => (
                <li key={k.id} className="panel-isi rapat" style={{ gap: 8 }}>
                  <span className="ket">{tanggalIndonesia(hariIniWib(k.dibuatPada))}, {namaTahap[k.tahap].toLowerCase()}</span>
                  <Link href={`/hasil/${k.id}`} className="tautan">{k.judul}</Link>
                  {k.menu.length > 0 && <ul className="nasib-kecil">{k.menu.map((m) => <li key={m.produkId}><Ikon nama={menuDijeda(m.hasil) ? "jeda" : "jual"} /><span>{m.nama}: {m.hasil}</span></li>)}</ul>}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
