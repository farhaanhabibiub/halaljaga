import { z } from "zod";

// Satu-satunya tempat yang membaca process.env.
// Dibaca saat dibutuhkan, supaya halaman yang tidak memakai AI atau basis data
// tetap bisa dibuka walaupun variabelnya belum diisi.
const skemaBasisData = z.object({ DATABASE_URL: z.string().min(1) });

const skemaModel = z.object({
  OPENAI_API_KEY: z.string().min(1),
  MODEL_LABEL: z.string().min(1).default("gpt-6.1-terra"),
  MODEL_AGEN: z.string().min(1).default("gpt-6-luna"),
});

export const envBasisData = () => skemaBasisData.parse(process.env);
export const envModel = () => skemaModel.parse(process.env);

const skemaBatas = z.object({
  BATAS_HARIAN_PENGUNJUNG: z.coerce.number().int().positive().default(20),
  BATAS_HARIAN_TOTAL: z.coerce.number().int().positive().default(150),
});
export const envBatas = () => skemaBatas.parse(process.env);
