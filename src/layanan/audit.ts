import { ambilDb } from "@/db";
import { jejakAudit } from "@/db/schema";

export async function catat(kasusId: string, pelaku: string, kejadian: string, rincian?: unknown) {
  await ambilDb().insert(jejakAudit).values({ kasusId, pelaku, kejadian, rincian });
}
