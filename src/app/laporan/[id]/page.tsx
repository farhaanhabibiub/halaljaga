import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { daftarLaporan } from "@/layanan/laporan";
import { ambilTokoId } from "@/layanan/toko";
import { TampilanLaporan } from "../tampilan";

export const metadata: Metadata = { title: "Laporan" };

export default async function Halaman({ params, searchParams }: PageProps<"/laporan/[id]">) {
  const [{ id }, { status }, tokoId] = await Promise.all([params, searchParams, ambilTokoId()]);
  const semua = tokoId ? await daftarLaporan(tokoId) : [];
  const dipilih = semua.find((l) => l.id === id);
  if (!dipilih) notFound();
  return <TampilanLaporan semua={semua} dipilih={dipilih} saring={status} />;
}
