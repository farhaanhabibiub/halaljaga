import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { adeganGanti, adeganPeriksa } from "../adegan";
import { langkahGanti, langkahPeriksa } from "../langkah";
import { Tur } from "../tur";

export const metadata: Metadata = { title: "Tutorial" };

export default async function Halaman({ params }: PageProps<"/tutorial/[jenis]">) {
  const { jenis } = await params;
  if (jenis === "periksa") return <Tur nama="Periksa Produk" langkah={langkahPeriksa} adegan={adeganPeriksa} coba="/periksa" />;
  if (jenis === "ganti-bahan") return <Tur nama="Ganti Bahan" langkah={langkahGanti} adegan={adeganGanti} coba="/ganti-bahan" />;
  notFound();
}
