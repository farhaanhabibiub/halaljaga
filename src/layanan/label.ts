import { createHash } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { bacaLabel, VERSI_INSTRUKSI } from "@/agents/baca-label";
import { ambilDb } from "@/db";
import { hasilBacaLabel } from "@/db/schema";
import { buangIndukGanda } from "@/domain/komponen";
import type { HasilBacaLabel } from "@/domain/label";
import { envModel } from "@/lib/env";
import { GalatPengguna } from "@/lib/galat";
import { mulaiPemakaian, tambahToken } from "./pemakaian";

const UKURAN_MAKSIMAL = 3 * 1024 * 1024;

export async function bacaLabelHemat(tokoId: string, foto: Uint8Array) {
  if (foto.length > UKURAN_MAKSIMAL) throw new GalatPengguna("Ukuran foto terlalu besar.");
  // Tiga bita pertama JPEG selalu FF D8 FF. Nama berkas saja tidak bisa dipercaya.
  if (foto[0] !== 0xff || foto[1] !== 0xd8 || foto[2] !== 0xff) throw new GalatPengguna("Berkas bukan foto JPEG.");

  const db = ambilDb();
  const sidikFoto = createHash("sha256").update(foto).digest("hex");
  // Versi instruksi ikut menjadi kunci, supaya hasil dari instruksi lama tidak dipakai lagi.
  const model = `${envModel().MODEL_LABEL}#${VERSI_INSTRUKSI}`;
  const [tersimpan] = await db
    .select()
    .from(hasilBacaLabel)
    .where(and(eq(hasilBacaLabel.sidikFoto, sidikFoto), eq(hasilBacaLabel.model, model)));
  if (tersimpan) return rapikan(tersimpan.hasil);

  const pemakaianId = await mulaiPemakaian(tokoId, "baca_label");
  const { hasil, token } = await bacaLabel(foto);
  await tambahToken(pemakaianId, token);
  await db.insert(hasilBacaLabel).values({ sidikFoto, model, hasil }).onConflictDoNothing();
  return rapikan(hasil);
}

// Jawaban asli model yang disimpan. Perapian dilakukan saat dibaca, jadi aturannya bisa diperbaiki tanpa membaca ulang foto.
const rapikan = (hasil: HasilBacaLabel) => ({ ...hasil, komposisi: buangIndukGanda(hasil.komposisi) });
