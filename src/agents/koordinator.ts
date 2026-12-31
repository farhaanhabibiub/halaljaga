import { isStepCount, tool, ToolChoiceViolationError, ToolLoopAgent } from "ai";
import { z } from "zod";
import { catat } from "@/layanan/audit";
import { nilaiDampak } from "@/layanan/dampak";
import type { Token } from "@/layanan/pemakaian";
import type { bahan } from "@/db/schema";
import { periksaBahan } from "@/layanan/periksa-bahan";
import { buatUsulan } from "@/layanan/usulan";
import { langkahBerikutnya, type Langkah } from "@/domain/langkah";
import { masihRencana } from "@/domain/perubahan";
import { bahanUntukDiganti, menetapkanHukum, PERINGATAN } from "@/domain/usulan";
import { namaLengkap } from "@/domain/nama";
import { hariIniWib } from "@/lib/tanggal";
import { bacaKasus } from "@/tools/baca-kasus";
import { tulisPermintaanBukti, tulisRingkasan } from "./agen-laporan";
import { modelAgen, opsiModel } from "./model";

type Kasus = {
  id: string;
  judul: string;
  bahan: (typeof bahan.$inferSelect)[];
  // Hanya untuk kasus ganti bahan.
  perubahan: { dari: string; menjadi: string; bahanLamaId: string; bahanBaruId: string } | null;
  lanjutTanpaBukti: boolean;
};
export type HasilKoordinator = "bukti" | "keputusan" | "laporan";

/**
 * Koordinator menerima tujuan pemilik, lalu memilih spesialis yang dipanggil.
 * Urutannya dijaga kode di domain/langkah.ts, jadi langkah yang salah atau berulang tidak bisa berjalan.
 */
export async function jalankanKoordinator(kasus: Kasus) {
  const token: Token = { masuk: 0, keluar: 0 };
  const tambah = (t: Token) => {
    token.masuk += t.masuk;
    token.keluar += t.keluar;
  };
  let sudahDiperiksa = false;
  let sudahDinilai = false;
  let selesai: HasilKoordinator | null = null;

  const kondisi = async () => {
    const data = await bacaKasus(kasus.id);
    const belumDiminta = data.bahan.filter((b) => b.status === "perlu_bukti" && b.permintaanBukti === "belum");
    const langkah = langkahBerikutnya({
      gantiBahan: kasus.perubahan !== null,
      sudahDiperiksa,
      // Dampak dinilai ulang jika status bahan baru sudah berubah, misalnya setelah sertifikat datang.
      dampakTerkini: sudahDinilai || (data.menuTerdampak.length > 0 && data.menuTerdampak.every((m) => m.statusBaru === data.status)),
      menungguPemilik: data.menuTerdampak.some((m) => m.usulan === "menunggu_izin"),
      adaYangBelumDiminta: belumDiminta.length > 0,
      lanjutTanpaBukti: kasus.lanjutTanpaBukti,
    });
    return { data, belumDiminta, langkah };
  };

  const kerjakan: Record<Langkah, () => Promise<unknown>> = {
    periksa_bahan: async () => {
      tambah(await periksaBahan(kasus.id, kasus.bahan));
      sudahDiperiksa = true;
      const { data } = await kondisi();
      return data.bahan.map(({ nama, status, permintaanBukti }) => ({ nama, status, permintaanBukti }));
    },
    nilai_dampak: async () => {
      const { bahanLamaId, bahanBaruId } = kasus.perubahan!;
      tambah(await nilaiDampak(kasus.id, bahanLamaId, bahanBaruId, (await kondisi()).data.status));
      sudahDinilai = true;
      const { data, langkah } = await kondisi();
      // Tidak ada lagi yang bisa dikerjakan agen sampai pemilik memutuskan.
      if (langkah === null) selesai = "keputusan";
      return data.menuTerdampak.map(({ nama, tindakan }) => ({ nama, tindakan }));
    },
    siapkan_permintaan_bukti: async () => {
      const { belumDiminta } = await kondisi();
      const { output, token: t } = await tulisPermintaanBukti(kasus.id, belumDiminta.map(({ id, nama }) => ({ id, nama })));
      tambah(t);
      // Setiap bahan pasti mendapat pesan, walaupun model melewatkannya atau mengarang ID.
      const isi = belumDiminta.map((b) => ({
        bahanId: b.id,
        namaBahan: b.nama,
        pesan:
          output.permintaan.find((p) => p.bahanId === b.id)?.pesan.trim().slice(0, 2000) ||
          `Halo, mohon kirim sertifikat halal atau keterangan asal bahan untuk ${b.nama}. Terima kasih.`,
      }));
      await buatUsulan(kasus.id, "kirim_permintaan_bukti", isi);
      await catat(kasus.id, "Agen Laporan", `Menulis ${isi.length} draf permintaan bukti`, { alat: ["baca_kasus", "cek_dokumen"] });
      selesai = "bukti";
      return { usulan: isi.length };
    },
    siapkan_laporan: async () => {
      const { data } = await kondisi();
      const diganti = bahanUntukDiganti(data.bahan).map((b) => ({ nama: namaLengkap(b), sebab: b.sebab }));
      const rencana = masihRencana(data.menuTerdampak);
      const { output, token: t } = await tulisRingkasan(kasus.id, kasus.perubahan ? (rencana ? "rencana" : "diterapkan") : null, diganti);
      tambah(t);
      const jumlah = (s: string) => data.bahan.filter((b) => b.status === s).length;
      const cadangan = kasus.perubahan
        ? `${rencana ? "Rencana penggantian" : "Penggantian"} ${kasus.perubahan.dari} dengan ${kasus.perubahan.menjadi}${rencana ? " belum diterapkan" : " sudah diterapkan"}. Ada ${data.menuTerdampak.length} menu yang terdampak.`
        : `Dari ${data.bahan.length} bahan, ${jumlah("terindikasi_haram")} terindikasi haram dan ${jumlah("perlu_bukti")} masih perlu bukti.`;
      const saran = diganti.length === 0 ? "" : kasus.perubahan ? " Sebaiknya pilih pengganti lain." : ` Sebaiknya ganti ${diganti.map((d) => d.nama).join(", ")} lebih dulu.`;
      const teks = output.ringkasan.trim().slice(0, 2000);
      const layak = teks !== "" && !menetapkanHukum(teks);
      if (!layak) await catat(kasus.id, "Kode aturan", "Mengganti ringkasan agen karena kosong atau menetapkan halal/haram");
      await buatUsulan(kasus.id, "finalkan_laporan", [
        {
          produk: data.judul,
          tanggal: hariIniWib(),
          status: data.status,
          ringkasan: layak ? teks : cadangan + saran,
          bahan: data.bahan.map(({ nama, merek, produsen, status, rincian, tanpaBukti }) => ({ nama, merek, produsen, status, rincian, tanpaBukti })),
          peringatan: PERINGATAN,
          ...(kasus.perubahan && {
            perubahan: {
              dari: kasus.perubahan.dari,
              menjadi: kasus.perubahan.menjadi,
              menu: data.menuTerdampak.map(({ nama, hasil, alasan }) => ({ nama, hasil, alasan })),
            },
          }),
        },
      ]);
      await catat(kasus.id, "Agen Laporan", "Menyusun draf laporan", { alat: ["baca_kasus", "cek_dokumen"] });
      selesai = "laporan";
      return { usulan: 1 };
    },
  };

  // Panggilan diantrekan. Kalau model memanggil dua alat sekaligus, yang kedua melihat hasil yang pertama.
  let antrean: Promise<unknown> = Promise.resolve();
  const panggil = (nama: Langkah) => {
    const hasil = antrean.then(async () => {
      const { langkah } = await kondisi();
      if (selesai || langkah !== nama) {
        await catat(kasus.id, "Kode aturan", `Menolak ${nama} karena bukan langkah berikutnya`);
        return { ditolak: selesai ? "Usulan sudah ada." : `Langkah berikutnya: ${langkah ?? "menunggu pemilik"}.` };
      }
      await catat(kasus.id, "Koordinator", `Memanggil ${nama}`);
      return kerjakan[nama]();
    });
    antrean = hasil.catch(() => undefined);
    return hasil;
  };
  const alat = (nama: Langkah, description: string) => tool({ description, inputSchema: z.object({}), execute: () => panggil(nama) });

  const agen = new ToolLoopAgent({
    model: modelAgen(),
    providerOptions: opsiModel,
    // Berhenti begitu usulan jadi, atau setelah 6 langkah supaya tidak berputar.
    stopWhen: [isStepCount(6), () => selesai !== null],
    toolChoice: "required",
    // Sebelum setiap giliran, model hanya diberi alat yang memang boleh dipakai saat itu.
    prepareStep: async () => {
      const { langkah } = await kondisi();
      return { activeTools: langkah ? [langkah] : [] };
    },
    instructions: [
      "Kamu Koordinator pemeriksaan bahan. Capai tujuan pemilik dengan memanggil alat satu per satu.",
      "Baca hasil alat sebelumnya, lalu panggil alat yang tersedia. Alat yang sudah selesai tidak ditawarkan lagi.",
      "Pekerjaan selesai saat ada usulan untuk pemilik.",
      "Kamu tidak bisa mengirim pesan atau memfinalkan laporan. Hanya pemilik yang bisa.",
    ].join("\n"),
    tools: {
      periksa_bahan: alat("periksa_bahan", "Meminta Agen Bahan mencocokkan label, lalu kode menentukan statusnya."),
      nilai_dampak: alat("nilai_dampak", "Meminta Agen Perubahan menilai menu yang memakai bahan lama. Hasilnya berupa usulan jeda atau ganti resep."),
      siapkan_permintaan_bukti: alat("siapkan_permintaan_bukti", "Meminta Agen Laporan menulis pesan ke pemasok. Hasilnya berupa usulan untuk pemilik."),
      siapkan_laporan: alat("siapkan_laporan", "Meminta Agen Laporan menyusun draf laporan. Hasilnya berupa usulan untuk pemilik."),
    },
  });

  const jawaban = await agen.generate({
    prompt: `Tujuan pemilik: ${
      kasus.perubahan
        ? `mengganti ${JSON.stringify(kasus.perubahan.dari)} dengan ${JSON.stringify(kasus.perubahan.menjadi)}, menjaga menu yang terdampak, dan menyiapkan laporan perubahan`
        : `memeriksa bahan produk ${JSON.stringify(kasus.judul)} dan menyiapkan laporannya`
    }.${
      kasus.lanjutTanpaBukti ? " Pemilik ingin langsung ke laporan walaupun buktinya belum lengkap." : ""
    }`,
    abortSignal: AbortSignal.timeout(150_000),
  }).catch((galat: unknown) => {
    // Model menjawab teks tanpa memanggil alat. Galat lain, misalnya kuota habis, tetap diteruskan.
    if (ToolChoiceViolationError.isInstance(galat)) return null;
    throw galat;
  });
  tambah({ masuk: jawaban?.totalUsage.inputTokens ?? 0, keluar: jawaban?.totalUsage.outputTokens ?? 0 });

  // Jaring pengaman: kalau model berhenti sebelum tujuan tercapai, kode menyelesaikan sisa langkahnya.
  // Paling banyak ada empat langkah, dan setiap langkah hanya bisa dikerjakan sekali.
  for (let i = 0; i < 4 && !selesai; i++) {
    const { langkah } = await kondisi();
    if (!langkah) {
      selesai = "keputusan";
      break;
    }
    await catat(kasus.id, "Kode aturan", `Melanjutkan ke ${langkah} karena Koordinator berhenti`);
    await kerjakan[langkah]();
  }
  // TypeScript tidak melihat perubahan nilai dari dalam alat, jadi tipenya ditulis ulang.
  return { selesai: selesai as HasilKoordinator | null, token };
}
