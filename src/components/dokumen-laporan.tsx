import { Sumber } from "./baris-komposisi";
import { CatatanLaporan } from "./catatan-laporan";
import { LencanaStatus } from "./lencana-status";
import { SaranDokumen } from "./saran-ganti";
import { ARTI_PERLU_BUKTI, urutkanBaris } from "@/domain/kelompok-baris";
import { namaLengkap } from "@/domain/nama";
import { masihRencana } from "@/domain/perubahan";
import { sebutkanUsulan } from "@/domain/usulan";
import { riwayatPersetujuan, type daftarLaporan } from "@/layanan/laporan";
import { tanggalIndonesia, waktuWib } from "@/lib/tanggal";

type Laporan = Awaited<ReturnType<typeof daftarLaporan>>[number];

/** Laporan final seukuran kertas A4. Bagian ini saja yang ikut tercetak. */
export async function DokumenLaporan({ laporan }: { laporan: Laporan }) {
  const { isi } = laporan;
  const rencana = isi.perubahan !== undefined && masihRencana(isi.perubahan.menu);
  const riwayat = await riwayatPersetujuan(laporan.kasusId);
  return (
    <article className="a4">
      <header>
        <p className="ket tebal">HalalJaga, {!isi.perubahan ? "laporan pemeriksaan awal" : rencana ? "laporan rencana perubahan bahan" : "laporan perubahan bahan"}</p>
        <h1>{isi.produk}</h1>
        <p>Diperiksa pada {tanggalIndonesia(isi.tanggal)}</p>
      </header>
      <CatatanLaporan isi={isi} />
      <section><h2>{isi.perubahan ? "Status bahan pengganti" : "Status"}</h2><LencanaStatus status={isi.status} /></section>
      <section><h2>Ringkasan</h2><p className="whitespace-pre-line">{isi.ringkasan}</p></section>
      <SaranDokumen bahan={isi.bahan} pengganti={isi.perubahan !== undefined} />
      {isi.perubahan && (
        <section className="a4-bahan">
          <h2>Menu terdampak (simulasi)</h2>
          <ul>{isi.perubahan.menu.map((m) => <li key={m.nama}><b>{m.nama}</b><span>{m.hasil}</span><span>{m.alasan}</span></li>)}</ul>
          {/* Laporan lama sudah menyebutnya di ringkasan. */}
          {!isi.ringkasan.includes("BPJPH") && (
            <p className="mt-2">{rencana ? "Jika nanti bahannya jadi diganti dan produkmu bersertifikat halal" : "Jika produkmu bersertifikat halal"}, periksa apakah perubahan ini perlu dilaporkan ke BPJPH.</p>
          )}
        </section>
      )}
      <section>
        <h2>{isi.perubahan ? "Rincian bahan pengganti" : "Rincian bahan"}</h2>
        {isi.bahan.some((b) => b.rincian.some((r) => r.status === "perlu_bukti")) && <p className="ket">{ARTI_PERLU_BUKTI}</p>}
        {isi.bahan.map((b, i) => (
          <div key={i} className="a4-bahan">
            <h3>{namaLengkap(b)}</h3>
            {b.produsen && <p className="ket">{b.produsen}</p>}
            {b.tanpaBukti && <p className="ket tebal">Pemasok menjawab tidak punya bukti (simulasi).</p>}
            <ul>{urutkanBaris(b.rincian).map((r, j) => <li key={j}><b>{r.teks}</b><span><LencanaStatus status={r.status} /></span><span>{r.alasan} <span className="text-keterangan"><Sumber baris={r} /></span></span></li>)}</ul>
          </div>
        ))}
      </section>
      <section>
        <h2>Riwayat persetujuan pemilik</h2>
        <ol className="a4-riwayat">
          {riwayat.map((r) => <li key={r.id}><time dateTime={r.waktu.toISOString()}>{waktuWib(r.waktu)}</time><span>{r.keputusan === "setuju" ? "Disetujui" : "Ditolak"} oleh {r.oleh}: {sebutkanUsulan(r.isi)}</span></li>)}
        </ol>
      </section>
      <footer>{isi.peringatan}</footer>
    </article>
  );
}
