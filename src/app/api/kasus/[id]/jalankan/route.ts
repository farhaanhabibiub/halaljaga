import { jalankanKasus } from "@/layanan/kasus";
import { wajibPemilik } from "@/layanan/toko";
import { coba } from "@/lib/galat";

export const maxDuration = 180; // detik; agen bisa perlu beberapa kali panggilan model

// Route handler, bukan server action, supaya halaman tetap bisa memuat ulang langkah agen selagi menunggu.
export async function POST(permintaan: Request, { params }: RouteContext<"/api/kasus/[id]/jalankan">) {
  const { id } = await params;
  const badan: unknown = await permintaan.json().catch(() => null);
  const lanjut = typeof badan === "object" && badan !== null && "lanjutTanpaBukti" in badan && badan.lanjutTanpaBukti === true;
  const hasil = await coba(async () => {
    const { tokoId } = await wajibPemilik();
    await jalankanKasus(id, tokoId, lanjut);
  });
  return Response.json(hasil, { status: hasil.ok ? 200 : 409 });
}
