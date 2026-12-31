import { masihRencana } from "@/domain/perubahan";
import { memuatSimulasi, type IsiLaporan } from "@/domain/usulan";

/** Batas laporan. Tampil sebelum disetujui dan di laporan final, supaya tidak ada yang mengira cakupannya lebih luas. */
export function CatatanLaporan({ isi }: { isi: IsiLaporan }) {
  return (
    <div className="a4-catatan">
      {isi.perubahan ? (
        <p><b>Cakupan.</b> Laporan ini hanya menilai bahan pengganti, yaitu {isi.perubahan.menjadi}. Bahan lain di menu yang terdampak tidak dinilai di sini.</p>
      ) : (
        <p><b>Cakupan.</b> Laporan ini hanya memeriksa komposisi yang tertulis di label dan dikonfirmasi pemilik.</p>
      )}
      {isi.perubahan && masihRencana(isi.perubahan.menu) && (
        <p><b>Masih rencana.</b> Resep belum berubah, dan {isi.perubahan.menjadi} belum dipakai di menu mana pun.</p>
      )}
      {(isi.perubahan || memuatSimulasi(isi)) && (
        <p>
          <b>Data simulasi.</b> {isi.perubahan ? "Status menu, jawaban" : "Jawaban"} pemasok, dan sertifikat bernomor FIKTIF berasal dari simulator HalalJaga, bukan dari
          aplikasi pesan antar atau pemasok asli.
        </p>
      )}
    </div>
  );
}
