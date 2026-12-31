export type KeadaanTugas = "Selesai" | "Sedang bekerja" | "Menunggu";

const pelaksana: Record<string, string> = {
  periksa_bahan: "Agen Bahan",
  nilai_dampak: "Agen Perubahan",
  siapkan_permintaan_bukti: "Agen Laporan",
  siapkan_laporan: "Agen Laporan",
};

/** Siapa yang sedang bekerja, dibaca dari jejak audit sejak agen terakhir kali mulai. */
export function tugasAgen(jejak: { pelaku: string; kejadian: string }[], gantiBahan: boolean) {
  const kini = jejak.slice(jejak.findLastIndex((j) => j.kejadian === "Agen mulai bekerja") + 1);
  // Alat terakhir yang dipanggil Koordinator, atau yang dilanjutkan kode saat Koordinator berhenti.
  const terakhir = kini.findLastIndex((j) => Object.keys(pelaksana).some((alat) => j.kejadian.startsWith(`Memanggil ${alat}`) || j.kejadian.startsWith(`Melanjutkan ke ${alat}`)));
  const dipanggil = Object.keys(pelaksana).find((alat) => kini[terakhir]?.kejadian.includes(alat));
  const sibuk = dipanggil && !kini.slice(terakhir + 1).some((j) => j.pelaku === pelaksana[dipanggil]) ? pelaksana[dipanggil] : "Koordinator";

  const daftar = [
    ["Koordinator", "Memilih langkah berikutnya"],
    ["Agen Bahan", "Mencocokkan komposisi dengan data"],
    gantiBahan ? ["Agen Perubahan", "Menilai menu yang terdampak"] : ["Kode aturan", "Menentukan status setiap baris"],
    ["Agen Laporan", "Menulis permintaan bukti atau draf laporan"],
  ];
  return daftar.map(([pelaku, tugas]) => {
    const keadaan: KeadaanTugas = pelaku === sibuk ? "Sedang bekerja" : kini.some((j) => j.pelaku === pelaku) ? "Selesai" : "Menunggu";
    return { pelaku, tugas, keadaan };
  });
}
