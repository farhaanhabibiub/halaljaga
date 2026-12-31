import { sumberSimulasi, type IsiLaporan } from "@/domain/usulan";
import { LencanaStatus } from "./lencana-status";

type Baris = IsiLaporan["bahan"][number]["rincian"][number];

// Urutan ini juga urutan pengerjaan: yang paling perlu perhatian tampil di atas.
const KELOMPOK: { judul: string; milik: (r: Baris) => boolean }[] = [
  { judul: "Terindikasi haram", milik: (r) => r.status === "terindikasi_haram" },
  { judul: "Titik kritis, minta buktinya dulu", milik: (r) => r.golongan === "titik_kritis" },
  { judul: "Perlu dipastikan", milik: (r) => r.status === "perlu_bukti" && r.golongan !== "titik_kritis" && r.golongan !== "belum_ada_data" },
  { judul: "Belum ada di data kami", milik: (r) => r.golongan === "belum_ada_data" },
  { judul: "Tidak ada masalah ditemukan", milik: (r) => r.status === "tidak_ada_masalah" },
];

/** "Minta buktinya dulu" tidak cocok kalau bahannya disarankan diganti atau pemasoknya sudah menjawab tidak punya. */
function judulKelompok(judul: string, b: IsiLaporan["bahan"][number]) {
  if (!judul.startsWith("Titik kritis")) return judul;
  if (b.status === "terindikasi_haram") return "Titik kritis lain";
  return b.tanpaBukti ? "Titik kritis, belum ada buktinya" : judul;
}

export function RincianBahan({ bahan }: { bahan: IsiLaporan["bahan"] }) {
  return (
    <ul className="divide-y divide-stone-200 border-y border-stone-200">
      {bahan.map((b, i) => (
        <li key={i} className="boleh-terpotong py-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold">
              {b.nama}
              {b.merek && <span className="font-normal text-stone-600"> ({b.merek})</span>}
            </h3>
            <LencanaStatus status={b.status} />
          </div>
          {b.produsen && <p className="text-sm text-stone-600">Produsen: {b.produsen}</p>}
          {b.tanpaBukti && <p className="mt-1 text-sm font-medium text-amber-900">Pemasok menjawab tidak punya bukti (simulasi).</p>}
          {KELOMPOK.map(({ judul, milik }) => ({ judul, isi: b.rincian.filter(milik) })).filter((k) => k.isi.length > 0).map(({ judul, isi }) => (
          <div key={judul} className="mt-4">
          {b.rincian.length > 1 && <h4 className="text-sm font-semibold text-stone-800">{judulKelompok(judul, b)} ({isi.length})</h4>}
          <ul className="mt-2 space-y-3">
            {isi.map((r, j) => (
              <li key={j} className="grid gap-1 text-sm sm:grid-cols-[12rem_1fr]">
                <span className="font-medium">{r.teks}</span>
                <span className="text-stone-700">
                  {b.rincian.length > 1 && <LencanaStatus status={r.status} />} {r.alasan}{" "}
                  {r.tautanSumber ? (
                    <a href={r.tautanSumber} target="_blank" rel="noreferrer" className="text-emerald-800 underline">
                      {r.judulSumber}
                    </a>
                  ) : (
                    <span className="text-stone-500">{r.judulSumber}{sumberSimulasi(r.judulSumber) && " (simulasi)"}</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
          </div>
          ))}
        </li>
      ))}
    </ul>
  );
}
