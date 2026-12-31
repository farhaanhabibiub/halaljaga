import Link from "next/link";
import { jamWib } from "@/lib/tanggal";
import { PenandaPelaku } from "./penanda-pelaku";

type Langkah = { id: string; waktu: Date | string; pelaku: string; teks: string; tautan?: { alamat: string; judul: string } };

/** Catatan dari jejak_audit. Saat agen bekerja, langkah terakhir diberi warna. */
export function GarisWaktu({ langkah, berjalan = false }: { langkah: Langkah[]; berjalan?: boolean }) {
  return (
    <ol className="waktu" aria-live={berjalan ? "polite" : undefined}>
      {langkah.map((l, i) => (
        <li key={l.id} className={berjalan && i === langkah.length - 1 ? "baru berjalan" : ""}>
          {typeof l.waktu === "string" ? <span className="ket">{l.waktu}</span> : <time dateTime={l.waktu.toISOString()}>{jamWib(l.waktu)}</time>}
          <div className="min-w-0">
            <PenandaPelaku pelaku={l.pelaku} />
            <p>{l.teks}</p>
            {l.tautan && <Link href={l.tautan.alamat} className="ket block truncate underline">{l.tautan.judul}</Link>}
          </div>
        </li>
      ))}
    </ol>
  );
}
