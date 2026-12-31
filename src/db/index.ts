import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { envBasisData } from "@/lib/env";
import * as skema from "./schema";

export type Db = PostgresJsDatabase<typeof skema>;

let db: Db | undefined;

// Koneksi dibuat sekali, lalu dipakai ulang oleh permintaan berikutnya.
export function ambilDb(): Db {
  if (!db) {
    // prepare: false diperlukan jika penyedia memakai connection pooler.
    const klien = postgres(envBasisData().DATABASE_URL, { prepare: false, max: 5, connect_timeout: 10 });
    db = drizzle(klien, { schema: skema });
  }
  return db;
}
