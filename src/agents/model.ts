import { createOpenAI } from "@ai-sdk/openai";
import { envModel } from "@/lib/env";

// .responses() memakai Responses API. Lewat Chat Completions, GPT-6 Luna hanya bisa
// memanggil alat jika penalarannya dimatikan.
const model = (nama: "MODEL_LABEL" | "MODEL_AGEN") => {
  const env = envModel();
  return createOpenAI({ apiKey: env.OPENAI_API_KEY }).responses(env[nama]);
};

export const modelLabel = () => model("MODEL_LABEL");
export const modelAgen = () => model("MODEL_AGEN");

// Penalaran rendah: tugasnya sempit, dan keputusan status dipegang kode.
export const opsiModel = { openai: { reasoningEffort: "low" as const, reasoningSummary: null } };
