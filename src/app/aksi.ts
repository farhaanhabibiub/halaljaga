"use server";

// Pintu masuk dari tombol di halaman. Tugasnya hanya mengenali pengguna, memeriksa
// masukan, lalu memanggil layanan. Server action bisa dipanggil siapa saja lewat HTTP,
// jadi setiap fungsi tetap memeriksa pemilik dan bentuk datanya.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { coba, GalatPengguna } from "@/lib/galat";
import { tujuanSetelahKeputusan } from "@/layanan/arahan";
import { buatKasus, buatKasusGanti } from "@/layanan/kasus";
import { bacaLabelHemat } from "@/layanan/label";
import { lupakanToko, pastikanToko, wajibPemilik } from "@/layanan/toko";
import { putuskanUsulan, ubahUsulan } from "@/layanan/usulan";
import { ubahStatusMenu } from "@/simulator/menu";
import { jawabSebagaiPemasok } from "@/simulator/pemasok";
import { muatTokoContoh } from "@/simulator/toko-contoh";

const id = z.uuid();
const sidik = z.string().length(64);

export async function aksiBacaLabel(form: FormData) {
  return coba(async () => {
    const foto = form.get("foto");
    if (!(foto instanceof File)) throw new GalatPengguna("Pilih foto label dulu.");
    return bacaLabelHemat(await pastikanToko(), new Uint8Array(await foto.arrayBuffer()));
  });
}

export async function aksiMulaiPeriksa(masukan: unknown) {
  return coba(async () => buatKasus(await pastikanToko(), masukan));
}

export async function aksiMulaiGanti(masukan: unknown) {
  return coba(async () => buatKasusGanti((await wajibPemilik()).tokoId, masukan));
}

export async function aksiUbahMenu(produkId: string, status: "aktif" | "dijeda") {
  const hasil = await coba(async () => {
    const { tokoId } = await wajibPemilik();
    await ubahStatusMenu(tokoId, id.parse(produkId), z.enum(["aktif", "dijeda"]).parse(status));
  });
  revalidatePath("/", "layout");
  return hasil;
}

export async function aksiMuatContoh() {
  const hasil = await coba(async () => muatTokoContoh(await pastikanToko()));
  revalidatePath("/", "layout");
  return hasil;
}

export async function aksiPutuskan(usulanId: string, sidikDilihat: string, keputusan: "setuju" | "tolak") {
  const hasil = await coba(async () => {
    const pemilik = await wajibPemilik();
    const kasusId = await putuskanUsulan({
      ...pemilik,
      usulanId: id.parse(usulanId),
      sidikDilihat: sidik.parse(sidikDilihat),
      keputusan: z.enum(["setuju", "tolak"]).parse(keputusan),
    });
    return { tujuan: await tujuanSetelahKeputusan(kasusId, pemilik.tokoId) };
  });
  revalidatePath("/", "layout");
  return hasil;
}

export async function aksiUbah(usulanId: string, sidikDilihat: string, teks: string) {
  const hasil = await coba(async () => {
    const { tokoId } = await wajibPemilik();
    return ubahUsulan({ tokoId, usulanId: id.parse(usulanId), sidikDilihat: sidik.parse(sidikDilihat), teks: z.string().parse(teks) });
  });
  revalidatePath("/", "layout");
  return hasil;
}

export async function aksiJawabPemasok(pesanId: string, jawaban: "sertifikat" | "tidak_ada") {
  const hasil = await coba(async () => {
    const { tokoId } = await wajibPemilik();
    await jawabSebagaiPemasok(tokoId, id.parse(pesanId), z.enum(["sertifikat", "tidak_ada"]).parse(jawaban));
  });
  revalidatePath("/", "layout");
  return hasil;
}

export async function aksiMulaiBaru() {
  await lupakanToko();
  redirect("/");
}
