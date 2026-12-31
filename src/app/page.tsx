import Link from "next/link";
import { aksiMulaiBaru } from "@/app/aksi";
import { GarisWaktu } from "@/components/garis-waktu";
import { Ikon } from "@/components/ikon";
import { KartuLangkah } from "@/components/kartu-langkah";
import { LencanaNetral, LencanaStatus } from "@/components/lencana-status";
import { namaTahap } from "@/components/nama-tahap";
import { StatusMenu } from "@/components/perubahan-menu";
import { TombolContoh } from "@/components/tombol-aksi";
import type { Arahan } from "@/domain/arahan";
import { dataBeranda } from "@/layanan/beranda";
import { ambilTokoId } from "@/layanan/toko";

/** Untuk kasus yang terbuka, siapa yang ditunggu lebih berguna daripada nama tahapnya. */
function tahapProduk(tahap: keyof typeof namaTahap | null, arahan?: Arahan) {
  if (!tahap) return "Belum dimulai";
  if (arahan === "putuskan") return "Menunggu keputusanmu";
  return arahan === "pemasok" ? "Menunggu pemasok" : namaTahap[tahap];
}

const Kepala = () => (
  <div className="kepala">
    <h1>Beranda</h1>
    <Link href="/tutorial" className="tombol kecil dorong"><Ikon nama="bantuan" />Tutorial</Link>
    <form action={aksiMulaiBaru}><button className="tombol kecil"><Ikon nama="ulang" />Mulai demo dari awal</button></form>
  </div>
);

export default async function Beranda() {
  const tokoId = await ambilTokoId();
  const data = tokoId ? await dataBeranda(tokoId) : null;
  if (!data || data.produk.length === 0) return <BerandaKosong />;
  const { langkah, aktivitas, jumlah } = data;
  const produk = data.produk.map((p) => {
    const buka = p.kasusId !== null && !p.resepBerubah;
    return {
      ...p,
      tautan: buka ? `/hasil/${p.kasusId}` : `/periksa?produk=${p.id}`,
      tombol: buka ? "Buka" : "Periksa",
      tahapnya: tahapProduk(p.tahap, langkah.find((k) => k.id === p.kasusId)?.arahan),
      lencana: p.statusBahan ? <LencanaStatus status={p.statusBahan} /> : <LencanaNetral teks={p.resepBerubah ? "Resep berubah" : "Belum diperiksa"} />,
    };
  });
  const ringkasan = [
    ["produk", jumlah.produk, "#daftar-produk", "bd-utama"],
    ["menunggu keputusanmu", jumlah.usulan, "/persetujuan", "bd-kuning"],
    ["menunggu pemasok", jumlah.pemasok, "/simulator", "bd-biru"],
    ["laporan final", jumlah.laporan, "/laporan", "bd-putih"],
    ["menu dijeda", jumlah.dijeda, "/ganti-bahan", "bd-merah-muda"],
  ] as const;

  return (
    <div className="halaman">
      <Kepala />
      <div className="angka-baris">
        {ringkasan.map(([nama, angka, tautan, bidang]) => (
          <Link key={nama} href={tautan} className={`angka ${bidang}`}><b>{angka}</b><span>{nama}{bidang === "bd-kuning" && <Ikon nama="kanan" kelas="dorong" />}</span></Link>
        ))}
      </div>
      <div className="dua dua-kanan regang">
        <div className="tumpuk">
          <section className="panel kolom lebar">
            <div className="panel-kepala"><h2>Langkah berikutnya</h2></div>
            {langkah.length === 0
              ? <p className="panel-isi">Tidak ada pemeriksaan yang terbuka. Pilih Periksa pada salah satu produk di bawah.</p>
              : <div className="lanjut">{langkah.map((k) => <KartuLangkah key={k.id} langkah={k} />)}</div>}
          </section>
          <section className="panel" id="daftar-produk">
            <div className="panel-kepala"><h2>Daftar produk</h2></div>
            <table className="tabel hanya-desktop">
              <thead>
                <tr>
                  <th scope="col" className="w-[25%]">Nama</th><th scope="col" className="w-[29%]">Status bahan</th><th scope="col" className="w-[23%]">Tahap</th>
                  <th scope="col" className="w-[12%]">Status menu</th><th scope="col" className="w-[11%]">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {produk.map((p) => (
                  <tr key={p.id}>
                    <th scope="row">{p.nama}</th><td>{p.lencana}</td><td>{p.tahapnya}</td><td><StatusMenu status={p.status} /></td>
                    <td><Link href={p.tautan} className="tombol kecil" aria-label={`${p.tombol} ${p.nama}`}>{p.tombol}</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <ul className="daftar hanya-hp">
              {produk.map((p) => (
                <li key={p.id}>
                  <Link href={p.tautan} className="daftar-baris">
                    <span className="rapat lebar" style={{ gap: 5 }}><b>{p.nama}</b><span>{p.lencana}</span><span className="ket">{p.tahapnya}, {p.status === "dijeda" ? "Dijeda" : "Dijual"}</span></span>
                    <Ikon nama="kanan" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
        <section className="panel">
          <div className="panel-kepala"><h2>Aktivitas agen terakhir</h2></div>
          {aktivitas.length === 0
            ? <p className="panel-isi">Belum ada. Langkah agen muncul di sini setelah kamu memeriksa produk.</p>
            : <div className="px-3.5 py-1"><GarisWaktu langkah={aktivitas.map((a) => ({ id: a.id, waktu: a.waktu, pelaku: a.pelaku, teks: a.kejadian, tautan: { alamat: `/hasil/${a.kasusId}`, judul: a.judul } }))} /></div>}
        </section>
      </div>
    </div>
  );
}

const yangTerjadi = [
  ["Pemilik", "Memfoto label dan memastikan hasil bacanya benar"],
  ["Agen Bahan", "Mencocokkan setiap baris komposisi"],
  ["Kode aturan", "Menentukan status setiap bahan"],
  ["Agen Laporan", "Menyusun draf laporan dan mengusulkannya"],
  ["Pemilik", "Menyetujui atau menolak setiap usulan"],
].map(([pelaku, teks], i) => ({ id: String(i), waktu: String(i + 1), pelaku, teks }));

function BerandaKosong() {
  return (
    <div className="halaman">
      <Kepala />
      <div className="kosong">
        <div className="bd-biru">
          <strong>Periksa produk pertamamu</strong>
          <p>Foto label setiap bahan. Agen membaca dan mencocokkannya, lalu kamu yang memutuskan.</p>
          <Link href="/periksa" className="tombol utama">Periksa produk</Link>
        </div>
        <div className="bd-merah-muda">
          <strong>Atau lihat dulu dengan toko contoh</strong>
          <p>Toko kue fiktif dengan lima menu dan daftar bahannya, siap kamu periksa.</p>
          <TombolContoh />
        </div>
      </div>
      <section className="panel"><div className="panel-kepala"><h2>Yang akan terjadi</h2></div><div className="panel-isi"><GarisWaktu langkah={yangTerjadi} /></div></section>
    </div>
  );
}
