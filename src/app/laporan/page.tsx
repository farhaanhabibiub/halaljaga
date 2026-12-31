import type { Metadata } from "next";
import { daftarLaporan } from "@/layanan/laporan";
import { ambilTokoId } from "@/layanan/toko";
import { TampilanLaporan } from "./tampilan";

export const metadata: Metadata = { title: "Laporan" };

export default async function Halaman({ searchParams }: PageProps<"/laporan">) {
  const tokoId = await ambilTokoId();
  return <TampilanLaporan semua={tokoId ? await daftarLaporan(tokoId) : []} saring={(await searchParams).status} />;
}
