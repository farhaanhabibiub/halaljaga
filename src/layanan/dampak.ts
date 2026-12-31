import { namaLengkap } from "@/domain/nama";
import { eq } from "drizzle-orm";
import { jalankanAgenPerubahan } from "@/agents/agen-perubahan";
import { ambilDb } from "@/db";
import { dampakMenu } from "@/db/schema";
import type { StatusBahan } from "@/domain/aturan-status";
import { batasiTindakan, type TindakanMenu } from "@/domain/perubahan";
import { menetapkanHukum } from "@/domain/usulan";
import { bandingkan, cariMenuTerdampak, cekStok } from "@/tools/perubahan";
import { catat } from "./audit";
import { buatUsulan } from "./usulan";

const alasanBawaan: Record<TindakanMenu, string> = {
  jeda: "Bahan baru belum bisa dipakai, dan stok lama tidak cukup untuk menu ini.",
  stok_lama: "Stok bahan lama masih cukup untuk menu ini.",
  ganti: "Tidak ada masalah ditemukan pada bahan baru.",
};

/** Agen menimbang, kode membatasi, lalu hasilnya disimpan sebagai usulan untuk pemilik. */
export async function nilaiDampak(kasusId: string, bahanLamaId: string, bahanBaruId: string, statusBaru: StatusBahan) {
  const [agen, menu, stok, { lama, baru }] = await Promise.all([
    jalankanAgenPerubahan(bahanLamaId, bahanBaruId, statusBaru),
    cariMenuTerdampak(bahanLamaId),
    cekStok(bahanLamaId),
    bandingkan(bahanLamaId, bahanBaruId),
  ]);
  // Daftar menu berasal dari basis data. Jawaban agen hanya ditempelkan ke menu yang memang ada.
  const dinilai = batasiTindakan(
    menu.map((m) => {
      const pilihan = agen.menu.find((a) => a.produkId === m.produkId);
      // Menu yang sudah dijeda tidak dibuka lagi hanya karena ada stok lama.
      const tindakan = m.status === "dijeda" ? "jeda" : (pilihan?.tindakan ?? null);
      return { ...m, tindakan, alasan: pilihan?.alasan.trim().slice(0, 500) ?? "" };
    }),
    statusBaru,
    stok,
  ).map((m) => ({ ...m, alasan: m.dikoreksi || !m.alasan || menetapkanHukum(m.alasan) ? alasanBawaan[m.tindakan] : m.alasan }));

  await ambilDb().transaction(async (tx) => {
    const usulanPerMenu = new Map<string, string>();
    const jeda = dinilai.filter((m) => m.tindakan === "jeda" && m.status === "aktif");
    const idJeda = await buatUsulan(kasusId, "jeda_menu", jeda.map((m) => ({ produkId: m.produkId, namaMenu: m.nama, alasan: m.alasan })), tx);
    jeda.forEach((m, i) => usulanPerMenu.set(m.produkId, idJeda[i]));

    const ganti = dinilai.filter((m) => m.tindakan === "ganti");
    if (ganti.length > 0) {
      const [idGanti] = await buatUsulan(kasusId, "ganti_bahan", [
        {
          dari: namaLengkap(lama),
          menjadi: namaLengkap(baru),
          bahanBaruId,
          resep: ganti.map((m) => ({ produkId: m.produkId, namaMenu: m.nama, bahanLamaId: m.bahanLamaId })),
        },
      ], tx);
      ganti.forEach((m) => usulanPerMenu.set(m.produkId, idGanti));
    }

    await tx.delete(dampakMenu).where(eq(dampakMenu.kasusId, kasusId));
    if (dinilai.length > 0) {
      await tx.insert(dampakMenu).values(
        dinilai.map((m) => ({ kasusId, produkId: m.produkId, statusBaru, tindakan: m.tindakan, alasan: m.alasan, usulanId: usulanPerMenu.get(m.produkId) ?? null })),
      );
    }
  });
  await catat(kasusId, "Agen Perubahan", `Menilai ${dinilai.length} menu yang terdampak`, {
    alat: ["bandingkan_bahan", "cari_menu_terdampak", "cek_stok"],
    dikoreksiKode: dinilai.filter((m) => m.dikoreksi).length,
  });
  return agen.token;
}

