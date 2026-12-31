import { sql } from "drizzle-orm";
import { ambilDb } from "@/db";

export const dynamic = "force-dynamic"; // selalu periksa ulang, jangan simpan hasilnya

// Buka /api/kesehatan setelah deploy untuk memastikan basis data tersambung.
export async function GET() {
  try {
    await ambilDb().execute(sql`select 1`);
    return Response.json({ aplikasi: "ok", basisData: "ok" });
  } catch (galat) {
    console.error("Pemeriksaan basis data gagal", galat);
    return Response.json({ aplikasi: "ok", basisData: "gagal" }, { status: 503 });
  }
}
