import type { Metadata } from "next";
import { ambilIsianProduk } from "@/layanan/kasus";
import { ambilTokoId } from "@/layanan/toko";
import { FormulirPeriksa } from "./formulir";

export const metadata: Metadata = { title: "Periksa Produk" };
export const maxDuration = 90; // baca label berjalan sebagai server action di halaman ini

export default async function Halaman({ searchParams }: PageProps<"/periksa">) {
  const { produk } = await searchParams;
  const tokoId = await ambilTokoId();
  const lama = typeof produk === "string" && tokoId ? await ambilIsianProduk(produk, tokoId) : null;
  return (
    <div className="halaman tetap">
      <div className="kepala"><h1>Periksa Produk</h1><span className="ket">Pakai data contoh, bukan data pribadi.</span></div>
      <FormulirPeriksa key={lama?.produkId ?? "baru"} awal={lama} />
    </div>
  );
}
