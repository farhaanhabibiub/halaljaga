import type { Metadata } from "next";
import type { Usulan } from "@/components/isi-usulan";
import { KartuUsulan } from "@/components/kartu-usulan";
import { LangkahBerikutnya } from "@/components/langkah-berikutnya";
import { KepalaRincian, RincianUsulan } from "@/components/rincian-usulan";
import { daftarArahan } from "@/layanan/arahan";
import { daftarPutusan, daftarUsulan } from "@/layanan/kasus";
import { ambilTokoId } from "@/layanan/toko";
import { jamWib, waktuWib } from "@/lib/tanggal";
import { bacaKasus } from "@/tools/baca-kasus";

export const metadata: Metadata = { title: "Persetujuan" };

const kata = { setuju: "Disetujui", tolak: "Ditolak" };

export default async function Halaman({ searchParams }: PageProps<"/persetujuan">) {
  const { usulan: dipilih } = await searchParams;
  const tokoId = await ambilTokoId();
  const [antre, putusan, arahan] = tokoId ? await Promise.all([daftarUsulan(tokoId), daftarPutusan(tokoId), daftarArahan(tokoId)]) : [[], [], []];
  const terbuka = antre.find((u) => u.usulan.id === dipilih);
  const selesai = putusan.find((u) => u.usulan.id === dipilih);
  const aktif = terbuka ?? (selesai ? undefined : antre[0]);
  // Di HP hanya satu yang tampil: antrean, atau rincian usulan yang dipilih.
  const bukaRinci = terbuka !== undefined || selesai !== undefined;

  return (
    <div className={`halaman tetap ${bukaRinci ? "buka-rinci" : ""}`}>
      <div className="kepala"><h1>Persetujuan</h1><p>Agen hanya mengusulkan. Tidak ada yang dikirim atau difinalkan sebelum kamu setuju.</p></div>
      <LangkahBerikutnya daftar={arahan} kecuali="putuskan" />
      <div className="dua dua-kiri regang">
        <section className="panel kolom antrean">
          <div className="panel-kepala"><h2>Menunggu keputusanmu</h2><span className="jumlah dorong">{antre.length}</span></div>
          <div className="gulir">
            {antre.length === 0
              ? <p className="panel-isi">Tidak ada usulan yang menunggu keputusanmu.</p>
              : <div className="kartu-daftar">{antre.map((u) => <KartuUsulan key={u.usulan.id} {...u} aktif={u === aktif} />)}</div>}
            {putusan.length > 0 && (
              <>
                <p className="ket tebal px-3.5 pt-2.5">Sudah diputuskan</p>
                <div className="kartu-daftar">{putusan.map((u) => <KartuUsulan key={u.usulan.id} usulan={u.usulan} judul={u.judul} aktif={u === selesai} putusan={`${kata[u.keputusan]}, ${jamWib(u.waktu)} WIB`} />)}</div>
              </>
            )}
          </div>
        </section>
        {/* Sidik menjadi key, jadi kotak teks dimulai ulang saat versi baru dibuat. */}
        {aktif && <Rincian key={aktif.usulan.sidikIsi + aktif.usulan.id} usulan={aktif.usulan} judul={aktif.judul} />}
        {!aktif && !selesai && (
          <section className="panel panel-isi rincian">
            <p>{putusan.length > 0 ? "Semua usulan sudah kamu putuskan." : "Usulan muncul di sini setelah agen selesai memeriksa."}</p>
          </section>
        )}
        {selesai && (
          <section className="panel kolom rincian">
            <KepalaRincian usulan={selesai.usulan} judul={selesai.judul} />
            <p className="panel-isi">{kata[selesai.keputusan]} pada {waktuWib(selesai.waktu)}.</p>
          </section>
        )}
      </div>
    </div>
  );
}

async function Rincian({ usulan, judul }: { usulan: Usulan; judul: string }) {
  const kasus = await bacaKasus(usulan.kasusId);
  return <RincianUsulan usulan={usulan} judul={judul} bahan={kasus.bahan} menu={kasus.menuTerdampak} />;
}
