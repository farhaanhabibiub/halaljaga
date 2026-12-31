import { alurTahap } from "@/domain/alur-tahap";
import type { KeadaanKasus } from "@/domain/arahan";
import { Ikon } from "./ikon";

const kelas = { selesai: "selesai", dilewati: "", sekarang: "kini", belum: "" };
const keterangan = { selesai: "Selesai", dilewati: "Tidak diminta", sekarang: "Sedang berjalan", belum: "Belum" };

/** Alur besar di atas halaman hasil. */
export function AlurTahap({ tahap, buktiDiminta }: { tahap: KeadaanKasus["tahap"]; buktiDiminta: boolean }) {
  return (
    <ol className="alur" aria-label="Alur pemeriksaan">
      {alurTahap(tahap, buktiDiminta).map((t, i) => (
        <li key={t.nama} className={kelas[t.keadaan]} aria-current={t.keadaan === "sekarang" ? "step" : undefined}>
          <i>{t.keadaan === "selesai" && <Ikon nama="cek" />}<span>{i + 1}</span></i>
          <span className="rapat" style={{ gap: 0 }}><b>{t.nama}</b><small>{keterangan[t.keadaan]}</small></span>
        </li>
      ))}
    </ol>
  );
}

/** Bilah tipis di kartu Beranda. */
export function TahapKecil({ tahap }: { tahap: KeadaanKasus["tahap"] }) {
  return <div className="tahap-kecil" aria-hidden>{alurTahap(tahap).map((t) => <i key={t.nama} className={kelas[t.keadaan]} />)}</div>;
}
