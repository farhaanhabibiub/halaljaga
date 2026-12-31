import { Ikon } from "./ikon";

export function Tukar({ dari, menjadi, lencanaBaru }: { dari: string; menjadi: string; lencanaBaru?: React.ReactNode }) {
  return (
    <div className="tukar">
      <div><span className="ket">Bahan lama</span><b>{dari}</b></div>
      <Ikon nama="panah" besar />
      <div><span className="ket">Bahan baru</span><b>{menjadi}</b>{lencanaBaru}</div>
    </div>
  );
}

export const menuDijeda = (hasil: string) => /^(Dijeda|Diusulkan dijeda|Sudah dijeda)/.test(hasil);

/** Apa yang terjadi pada tiap menu saat bahannya diganti. */
export function NasibMenu({ menu }: { menu: { nama: string; hasil: string; alasan: string }[] }) {
  return (
    <div className="nasib">
      {menu.map((m) => {
        const dijeda = menuDijeda(m.hasil);
        return (
          <div key={m.nama} className={dijeda ? "bd-merah-muda" : "bd-biru"}>
            <b>{m.nama}</b>
            <span className="menu-status"><Ikon nama={dijeda ? "jeda" : "jual"} />{m.hasil}</span>
            <p>{m.alasan}</p>
          </div>
        );
      })}
    </div>
  );
}

export const StatusMenu = ({ status, awalan = "" }: { status: "aktif" | "dijeda"; awalan?: string }) => (
  <span className="menu-status"><Ikon nama={status === "dijeda" ? "jeda" : "jual"} />{awalan}{status === "dijeda" ? "Dijeda" : "Dijual"}</span>
);
