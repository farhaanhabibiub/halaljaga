// Menguji seluruh alur dengan PostgreSQL di memori (PGlite) dan model tiruan.
// Tidak ada panggilan ke OpenAI, jadi tes ini gratis dan hasilnya selalu sama.
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { MockLanguageModelV4 } from "ai/test";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, beforeEach, expect, it, vi } from "vitest";
import * as skema from "@/db/schema";
import { masihRencana } from "@/domain/perubahan";
import { bahanUntukDiganti, sebutkanUsulan } from "@/domain/usulan";

const db = drizzle(new PGlite(), { schema: skema });
vi.mock("@/db", () => ({ ambilDb: () => db }));

type Jawaban = { alat: string; masukan?: unknown } | { json: unknown };
type Permintaan = { sistem: string; prompt: string; alat: string[] };
let jawab: (p: Permintaan) => Jawaban;

const model = new MockLanguageModelV4({
  doGenerate: async ({ prompt, tools }) => {
    const j = jawab({ sistem: JSON.stringify(prompt.filter((p) => p.role === "system")), prompt: JSON.stringify(prompt), alat: (tools ?? []).map((t) => t.name) });
    return {
      content:
        "alat" in j
          ? [{ type: "tool-call", toolCallId: crypto.randomUUID(), toolName: j.alat, input: JSON.stringify(j.masukan ?? {}) }]
          : [{ type: "text", text: JSON.stringify(j.json) }],
      finishReason: { unified: "alat" in j ? "tool-calls" : "stop", raw: undefined },
      usage: { inputTokens: { total: 10, noCache: 10, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 5, text: 5, reasoning: 0 } },
      warnings: [],
    };
  },
});
vi.mock("@/agents/model", () => ({ modelAgen: () => model, modelLabel: () => model, opsiModel: {} }));

const { buatKasus, buatKasusGanti, daftarBahanDipakai, jalankanKasus, daftarUsulan, ambilKasus } = await import("@/layanan/kasus");
const { putuskanUsulan, ubahUsulan } = await import("@/layanan/usulan");
const { bacaLabelHemat } = await import("@/layanan/label");
const { jawabSebagaiPemasok, daftarPesan } = await import("@/simulator/pemasok");
const { daftarMenu } = await import("@/simulator/menu");
const { muatTokoContoh } = await import("@/simulator/toko-contoh");
const { daftarArahan, tujuanSetelahKeputusan } = await import("@/layanan/arahan");
const { riwayatPersetujuan } = await import("@/layanan/laporan");
const { dataBeranda } = await import("@/layanan/beranda");
const { saringReferensi } = await import("@/layanan/referensi");
const { bacaKasus } = await import("@/tools/baca-kasus");
const { cariReferensi } = await import("@/tools/cari-referensi");

/** Model tiruan yang patuh: mencari semua baris, memilih kandidat pertama, lalu mengikuti urutan alat. */
let ringkasan = "Laporan contoh.";
function modelPatuh({ sistem, prompt, alat }: Permintaan): Jawaban {
  if (sistem.includes("Kamu Agen Bahan")) {
    if (!prompt.includes('"tool-result"')) {
      const baris = [...prompt.matchAll(/\\"nomor\\":(\d+),\\"bahan\\":\\"(.*?)\\",\\"teks\\":\\"(.*?)\\"/g)];
      return { alat: "cari_referensi_bahan", masukan: { pencarian: baris.map((b) => ({ nomor: Number(b[1]), kataKunci: b[3] })) } };
    }
    const hasil = [...prompt.matchAll(/"nomor":(\d+),"kandidat":\[\{"id":"([0-9a-f-]+)"/g)];
    return { json: { pencocokan: hasil.map((h) => ({ nomor: Number(h[1]), referensiId: h[2] })) } };
  }
  if (sistem.includes("Kamu Agen Laporan")) {
    if (!prompt.includes('"tool-result"')) return { alat: "baca_kasus" };
    return { json: prompt.includes("Tulis satu pesan") ? { permintaan: [] } : { ringkasan } };
  }
  if (sistem.includes("Kamu Agen Perubahan")) {
    if (!prompt.includes('"tool-result"')) return { alat: "cari_menu_terdampak" };
    const menu = [...prompt.matchAll(/"produkId":"([0-9a-f-]+)"/g)];
    return { json: { menu: menu.map((m) => ({ produkId: m[1], tindakan: "stok_lama", alasan: "Stok lama dipakai dulu." })) } };
  }
  return { alat: alat[0] }; // Koordinator
}

const bahan = (nama: string, ubah = {}) => ({
  nama, merek: "", produsen: "", komposisi: [] as { teks: string; terbaca: boolean }[], tanpaTambahan: false, sertifikat: null, ...ubah,
});
const margarin = bahan("Margarin", {
  merek: "Merek Fiktif", produsen: "PT Fiktif",
  komposisi: [{ teks: "minyak nabati", terbaca: true }, { teks: "pengemulsi INS 471", terbaca: true }],
});
const telur = bahan("telur ayam", { tanpaTambahan: true });

let tokoId: string;
let penggunaId: string;

beforeAll(async () => {
  await migrate(db, { migrationsFolder: "drizzle" });
  await db.insert(skema.referensiBahan).values(JSON.parse(readFileSync("data/referensi-bahan.json", "utf8")));
}, 30_000);

beforeEach(async () => {
  vi.unstubAllEnvs(); // batas harian dari tes lain tidak ikut terbawa
  vi.stubEnv("OPENAI_API_KEY", "tiruan");
  jawab = modelPatuh;
  ringkasan = "Laporan contoh.";
  model.doGenerateCalls.length = 0;
  await db.delete(skema.pemakaianAi);
  [{ id: tokoId }] = await db.insert(skema.toko).values({ nama: "Uji" }).returning();
  [{ id: penggunaId }] = await db.insert(skema.pengguna).values({ tokoId, nama: "Uji", peran: "pemilik" }).returning();
});

const mulai = async (daftar: unknown[], lanjut = false) => {
  const id = await buatKasus(tokoId, { produkId: null, namaProduk: "Brownies", bahan: daftar });
  await jalankanKasus(id, tokoId, lanjut);
  return id;
};
const setuju = (u: { id: string; sidikIsi: string }) =>
  putuskanUsulan({ usulanId: u.id, tokoId, penggunaId, sidikDilihat: u.sidikIsi, keputusan: "setuju" });
const statusPer = async (id: string) => Object.fromEntries((await bacaKasus(id)).bahan.map((b) => [b.nama, b.status]));

it("alur utama: periksa, minta bukti, terima sertifikat, finalkan laporan", async () => {
  const id = await mulai([telur, margarin]);
  expect(await statusPer(id)).toEqual({ "telur ayam": "tidak_ada_masalah", Margarin: "perlu_bukti" });

  const [permintaan] = await daftarUsulan(tokoId);
  expect(permintaan.usulan.jenis).toBe("kirim_permintaan_bukti");
  expect(await daftarPesan(tokoId)).toHaveLength(0); // belum ada yang terkirim sebelum izin
  await setuju(permintaan.usulan);

  await expect(jalankanKasus(id, tokoId, false)).rejects.toThrow(/belum menjawab/);
  const [{ pesan }] = await daftarPesan(tokoId);
  await jawabSebagaiPemasok(tokoId, pesan.id, "sertifikat");
  await jalankanKasus(id, tokoId, false);
  expect(await statusPer(id)).toEqual({ "telur ayam": "tidak_ada_masalah", Margarin: "tidak_ada_masalah" });

  const [draf] = await daftarUsulan(tokoId);
  expect(await db.select().from(skema.laporan).where(eq(skema.laporan.kasusId, id))).toHaveLength(0);
  await setuju(draf.usulan);
  const [final] = await db.select().from(skema.laporan).where(eq(skema.laporan.kasusId, id));
  expect(final.isi.peringatan).toMatch(/bukan penetapan halal/);
  expect((await ambilKasus(id, tokoId))!.tahap).toBe("selesai");
});

it("dua klik setuju hanya mengirim satu pesan", async () => {
  await mulai([margarin]);
  const [{ usulan }] = await daftarUsulan(tokoId);
  const hasil = await Promise.allSettled([setuju(usulan), setuju(usulan)]);
  expect(hasil.map((h) => h.status).sort()).toEqual(["fulfilled", "rejected"]);
  expect(await daftarPesan(tokoId)).toHaveLength(1);
});

it("usulan yang diubah harus disetujui lagi", async () => {
  await mulai([margarin]);
  const [{ usulan }] = await daftarUsulan(tokoId);
  await ubahUsulan({ usulanId: usulan.id, tokoId, sidikDilihat: usulan.sidikIsi, teks: "Pesan baru" });
  await expect(setuju(usulan)).rejects.toThrow(/sudah diproses/);
  const [baru] = await daftarUsulan(tokoId);
  await setuju(baru.usulan);
  expect((await daftarPesan(tokoId))[0].pesan.isi).toBe("Pesan baru");
});

it("toko lain tidak bisa membuka atau menyetujui", async () => {
  const id = await mulai([margarin]);
  const [{ usulan }] = await daftarUsulan(tokoId);
  const [lain] = await db.insert(skema.toko).values({ nama: "Lain" }).returning();
  expect(await ambilKasus(id, lain.id)).toBeNull();
  await expect(
    putuskanUsulan({ usulanId: usulan.id, tokoId: lain.id, penggunaId, sidikDilihat: usulan.sidikIsi, keputusan: "setuju" }),
  ).rejects.toThrow(/tidak ditemukan/);
});

it("bahan haram tertangkap walaupun agen tidak mencocokkan apa pun", async () => {
  jawab = (p) => (p.sistem.includes("Kamu Agen Bahan") ? { json: { pencocokan: [] } } : modelPatuh(p));
  const id = await mulai([bahan("Marshmallow", { komposisi: [{ teks: "gelatin babi", terbaca: true }, { teks: "gula", terbaca: true }] })], true);
  expect((await bacaKasus(id)).status).toBe("terindikasi_haram");
});

it("ID referensi yang dikarang model diabaikan", async () => {
  const [telurSegar] = await db.select().from(skema.referensiBahan).where(eq(skema.referensiBahan.nama, "telur segar"));
  jawab = (p) =>
    p.sistem.includes("Kamu Agen Bahan") ? { json: { pencocokan: [{ nomor: 0, referensiId: telurSegar.id }] } } : modelPatuh(p);
  const id = await mulai([bahan("Bubuk misterius", { tanpaTambahan: true })], true);
  expect((await bacaKasus(id)).status).toBe("perlu_bukti");
});

it("ringkasan yang menyatakan halal diganti kode", async () => {
  ringkasan = "Produk ini sudah halal.";
  await mulai([telur, margarin], true);
  const [{ usulan }] = await daftarUsulan(tokoId);
  expect("ringkasan" in usulan.isi && usulan.isi.ringkasan).toMatch(/^Dari 2 bahan/);
});

it("bahan terindikasi haram: saran utamanya mengganti, dan AI tidak boleh menetapkan haram", async () => {
  ringkasan = "Marshmallow dinyatakan haram.";
  await mulai([bahan("Marshmallow", { merek: "Awan", komposisi: [{ teks: "gelatin babi", terbaca: true }, { teks: "gula", terbaca: true }] })]);
  const [{ usulan }] = await daftarUsulan(tokoId);
  expect(usulan.jenis).toBe("finalkan_laporan"); // tidak ada permintaan bukti untuk gula di dalamnya
  expect("ringkasan" in usulan.isi && usulan.isi.ringkasan).toMatch(/Sebaiknya ganti Marshmallow \(Awan\) lebih dulu\.$/);
  expect("ringkasan" in usulan.isi && bahanUntukDiganti(usulan.isi.bahan)).toEqual([{ nama: "Marshmallow", merek: "Awan", sebab: "terindikasi_haram", penyebab: ["gelatin babi"] }]);
  expect(JSON.stringify(model.doGenerateCalls.at(-1)!.prompt)).toContain("Langkah utama yang disarankan adalah menggantinya");
});

it("pemasok tidak punya bukti: status tetap perlu bukti dan jawabannya tercatat di laporan", async () => {
  const id = await mulai([margarin]);
  await setuju((await daftarUsulan(tokoId))[0].usulan);
  await jawabSebagaiPemasok(tokoId, (await daftarPesan(tokoId))[0].pesan.id, "tidak_ada");
  await jalankanKasus(id, tokoId, false);
  const [{ usulan }] = await daftarUsulan(tokoId);
  expect("ringkasan" in usulan.isi && usulan.isi).toMatchObject({ status: "perlu_bukti", bahan: [{ nama: "Margarin", tanpaBukti: true }] });
  expect(JSON.stringify(model.doGenerateCalls.at(-1)!.prompt)).toContain("Sarankan mencari merek atau pemasok lain");
});

it("ganti bahan tanpa bukti dari pemasok dilaporkan sebagai rencana, bukan penggantian", async () => {
  ringkasan = ""; // memakai ringkasan cadangan dari kode
  const id = await mulaiGanti(margarin);
  for (const { usulan } of await daftarUsulan(tokoId)) await setuju(usulan);
  await jawabSebagaiPemasok(tokoId, (await daftarPesan(tokoId))[0].pesan.id, "tidak_ada");
  await jalankanKasus(id, tokoId, false);
  const [{ usulan }] = await daftarUsulan(tokoId);
  if (!("ringkasan" in usulan.isi)) throw new Error("bukan laporan");
  expect(masihRencana(usulan.isi.perubahan!.menu)).toBe(true);
  expect(usulan.isi.ringkasan).toMatch(/^Rencana penggantian .* belum diterapkan.*pilih pengganti lain\.$/);
  expect(JSON.stringify(model.doGenerateCalls.at(-1)!.prompt)).toContain("Resep belum berubah");
});

it("model gagal: kasus tersimpan, kunci dilepas, dan bisa dicoba lagi", async () => {
  jawab = () => { throw new Error("kuota habis"); };
  const diam = vi.spyOn(console, "error").mockImplementation(() => {});
  const id = await buatKasus(tokoId, { produkId: null, namaProduk: "Brownies", bahan: [telur] });
  await expect(jalankanKasus(id, tokoId, false)).rejects.toThrow(/Datamu tersimpan/);
  expect((await ambilKasus(id, tokoId))!).toMatchObject({ berjalanSejak: null, tahap: "diperiksa" });
  diam.mockRestore();
  jawab = modelPatuh;
  await jalankanKasus(id, tokoId, false);
  expect((await ambilKasus(id, tokoId))!.tahap).toBe("draf_laporan");
}, 20_000);

it("batas harian pengunjung ditegakkan", async () => {
  vi.stubEnv("BATAS_HARIAN_PENGUNJUNG", "1");
  const id = await mulai([margarin]);
  await expect(jalankanKasus(id, tokoId, true)).rejects.toThrow(/sudah habis/);
});

it("foto yang sama hanya dibaca sekali", async () => {
  const label = { namaProduk: "Margarin", merek: null, produsen: null, perusahaanDiLogo: "Grup Fiktif", nomorSertifikat: null, komposisi: [] };
  jawab = () => ({ json: label });
  const foto = new Uint8Array([0xff, 0xd8, 0xff, 1, 2, 3]);
  expect(await bacaLabelHemat(tokoId, foto)).toEqual(label);
  expect(await bacaLabelHemat(tokoId, foto)).toEqual(label);
  expect(model.doGenerateCalls).toHaveLength(1);
  await expect(bacaLabelHemat(tokoId, new Uint8Array([1, 2, 3]))).rejects.toThrow(/bukan foto JPEG/);
});

const statusMenu = async () => Object.fromEntries((await daftarMenu(tokoId)).map((m) => [m.nama, m.status]));
const setujuiSemua = async () => {
  for (const { usulan } of await daftarUsulan(tokoId)) await setuju(usulan);
};
const mulaiGanti = async (baru: unknown) => {
  await muatTokoContoh(tokoId);
  const lama = (await daftarBahanDipakai(tokoId)).find((b) => b.nama.startsWith("Margarin"))!;
  const id = await buatKasusGanti(tokoId, { bahanLamaId: lama.id, stokLama: lama.stok, bahanBaru: baru });
  await jalankanKasus(id, tokoId, false);
  return id;
};

it("ganti bahan: jeda, minta bukti, ganti resep, lalu laporan perubahan", async () => {
  const id = await mulaiGanti(margarin);
  // Tiga menu memakai margarin, dan stok lama hanya cukup untuk satu.
  const usulan = (await daftarUsulan(tokoId)).map((u) => u.usulan.jenis).sort();
  expect(usulan).toEqual(["jeda_menu", "jeda_menu", "kirim_permintaan_bukti"]);
  expect(Object.values(await statusMenu())).not.toContain("dijeda"); // belum ada izin
  await expect(jalankanKasus(id, tokoId, true)).rejects.toThrow(/Putuskan dulu/);

  await setujuiSemua();
  expect(Object.values(await statusMenu()).filter((s) => s === "dijeda")).toHaveLength(2);
  await jawabSebagaiPemasok(tokoId, (await daftarPesan(tokoId))[0].pesan.id, "sertifikat");
  await jalankanKasus(id, tokoId, false);
  expect((await ambilKasus(id, tokoId))!.tahap).toBe("menunggu_keputusan");
  expect((await daftarUsulan(tokoId)).map((u) => u.usulan.jenis)).toEqual(["ganti_bahan"]);
  await setujuiSemua();
  expect(Object.values(await statusMenu())).not.toContain("dijeda");
  expect((await daftarBahanDipakai(tokoId)).filter((b) => b.nama.startsWith("Margarin")).map((b) => b.nama)).toEqual(["Margarin (Merek Fiktif)"]);

  await jalankanKasus(id, tokoId, false);
  await setujuiSemua();
  const [final] = await db.select().from(skema.laporan).where(eq(skema.laporan.kasusId, id));
  expect(final.isi.perubahan!.menu.map((m) => m.hasil)).toEqual(Array(3).fill("Memakai bahan baru"));
  expect(masihRencana(final.isi.perubahan!.menu)).toBe(false);
  expect(final.isi.bahan[0].produsen).toBe("PT Fiktif");
  const riwayat = (await riwayatPersetujuan(id)).map((r) => sebutkanUsulan(r.isi));
  expect(riwayat).toHaveLength(5); // dua jeda, satu permintaan bukti, ganti resep, laporan
  expect(riwayat.at(-1)).toBe("Memfinalkan laporan");
});

it("pengganti yang terindikasi haram tidak bisa masuk resep", async () => {
  const id = await mulaiGanti(bahan("Margarin", { merek: "B", produsen: "PT B", komposisi: [{ teks: "lemak babi", terbaca: true }] }));
  const usulan = await daftarUsulan(tokoId);
  expect(usulan.map((u) => u.usulan.jenis)).toEqual(["jeda_menu", "jeda_menu"]);
  await putuskanUsulan({ usulanId: usulan[0].usulan.id, tokoId, penggunaId, sidikDilihat: usulan[0].usulan.sidikIsi, keputusan: "tolak" });
  await setuju(usulan[1].usulan);
  await jalankanKasus(id, tokoId, false);
  const [{ usulan: draf }] = await daftarUsulan(tokoId);
  expect("perubahan" in draf.isi && draf.isi.perubahan!.menu.map((m) => m.hasil).sort()).toEqual([
    "Dijeda", "Tetap dijual dengan stok lama", "Tidak dijeda, sesuai keputusan pemilik",
  ]);
});

it("kasus ganti bahan milik toko lain tidak bisa dibuat", async () => {
  await muatTokoContoh(tokoId);
  const [milikku] = await daftarBahanDipakai(tokoId);
  const [lain] = await db.insert(skema.toko).values({ nama: "Lain" }).returning();
  await expect(buatKasusGanti(lain.id, { bahanLamaId: milikku.id, stokLama: 0, bahanBaru: margarin })).rejects.toThrow(/tidak ditemukan/);
});

const komposisi = (...teks: string[]) => teks.map((t) => ({ teks: t, terbaca: true }));
const coba = (daftar: unknown[], namaProduk = "Mi") => buatKasus(tokoId, { produkId: null, namaProduk, bahan: daftar });

it("label mi instan 41 baris diterima, baris kembar digabung", async () => {
  const label = readFileSync("tests/contoh/label-panjang.txt", "utf8").trim().split("\n");
  expect(label).toHaveLength(41);
  const id = await mulai([bahan("Mi goreng", { komposisi: komposisi(...label) })]);
  const [hasil] = (await bacaKasus(id)).bahan;
  expect(hasil.rincian).toHaveLength(39);
  expect(hasil.status).toBe("perlu_bukti");
});

it("komposisi panjang dibagi, dan bahan haram di baris terakhir tetap tertangkap", async () => {
  const id = await mulai([bahan("Bumbu", { komposisi: komposisi(...Array.from({ length: 95 }, (_, i) => `bahan ${i}`), "whey", "lemak babi") })], true);
  const [hasil] = (await bacaKasus(id)).bahan;
  expect(hasil.rincian).toHaveLength(97);
  expect(hasil.rincian[95].judulSumber).toBe("Artikel titik kritis LPPOM"); // cocok dari bagian ketiga
  expect(hasil.status).toBe("terindikasi_haram");
});

it("pesan galat menyebut masalah yang sebenarnya", async () => {
  const baris = (n: number) => komposisi(...Array.from({ length: n }, (_, i) => `b${i}`));
  await expect(coba([bahan("A"), bahan("B", { komposisi: baris(101) })])).rejects.toThrow("Bahan 2: Komposisi terlalu panjang, maksimal 100 baris.");
  await expect(coba([bahan(" ")])).rejects.toThrow("Bahan 1: Nama bahan belum diisi.");
  await expect(coba([bahan("A")], "")).rejects.toThrow("Nama produk belum diisi.");
  await expect(coba(["A", "B", "C"].map((n) => bahan(n, { komposisi: baris(80) })))).rejects.toThrow(/melebihi 200 baris/);
});

it("agen yang salah memilih garam tidak membuat bahan lain tampak aman", async () => {
  jawab = (p) => {
    if (!p.sistem.includes("Kamu Agen Bahan") || !p.prompt.includes('"tool-result"')) return modelPatuh(p);
    const garam = /"id":"([0-9a-f-]+)","nama":"garam"/.exec(p.prompt)![1];
    return { json: { pencocokan: [0, 1].map((nomor) => ({ nomor, referensiId: garam })) } };
  };
  const id = await mulai([bahan("Bumbu", { komposisi: [{ teks: "garam", terbaca: true }, { teks: "garam bumbu", terbaca: true }] })]);
  const { rincian } = (await bacaKasus(id)).bahan[0];
  expect(rincian.map((r) => [r.status, r.golongan])).toEqual([["tidak_ada_masalah", null], ["perlu_bukti", "belum_ada_data"]]);
});

it("bahan yang jelas asalnya lolos tanpa pernyataan, yang lain tetap tertahan", async () => {
  // Agen tiruan memilih kandidat terdekat, jadi "keripik kentang" dicocokkan dengan "kentang".
  const nama = { "Telur ayam": 1, Kentang: 1, "Bawang putih bubuk": 1, "Tepung maizena": 1, "Susu UHT": 1, Air: 1, "Garam beryodium": 1, "Pengemulsi lesitin kedelai INS 322": 1,
    "Telur asin": 1, "Keripik kentang": 0, "Daging sapi": 0, "Lesitin": 0, "Gelatin sapi": 0, "Santan": 0, "Air kaldu": 0 };
  const id = await mulai(Object.keys(nama).map((n) => bahan(n)));
  expect(await statusPer(id)).toEqual(Object.fromEntries(Object.entries(nama).map(([n, lolos]) => [n, lolos ? "tidak_ada_masalah" : "perlu_bukti"])));
});

it("bahan tambahan di label tetap dinilai sendiri", async () => {
  const id = await mulai([bahan("Telur bumbu", { komposisi: [{ teks: "telur", terbaca: true }, { teks: "perisa ayam", terbaca: true }] })]);
  expect((await bacaKasus(id)).bahan[0].rincian.map((r) => r.status)).toEqual(["tidak_ada_masalah", "perlu_bukti"]);
});

it("pencarian menaruh bahan yang tepat di urutan pertama", async () => {
  const kasus = {
    "bawang putih bubuk": "bawang putih", "kakao bubuk 4%": "serbuk cokelat", "pewarna beta karoten": "beta karoten", "gelatin babi": "babi",
    "Antikempal silikon dioksida INS 551": "silikon dioksida", "bubuk whey": "whey", "kultur bakteri": "kultur starter", "minyak nabati (kelapa sawit)": "minyak nabati",
    "pengatur keasaman asam sitrat": "asam sitrat", "daun jeruk": "daun jeruk", "tepung beras": "tepung beras", "santan": "santan kemasan",
    "pewarna tartrazin CI 19140": "tartrazin", "pengental gom xanthan INS 415": "gom xanthan", "pemanis buatan sukralosa": "sukralosa", "pati termodifikasi (tapioka)": "pati termodifikasi",
    "cabai rawit bubuk": "cabai rawit", "ikan tuna": "ikan tuna", "minyak kelapa": "minyak nabati", "ekstrak ragi": "ekstrak ragi", "daging ayam 40%": "daging ayam", "garam laut": "garam laut",
  };
  const hasil = await cariReferensi(Object.keys(kasus));
  expect(hasil.map((h) => h[0]?.nama)).toEqual(Object.values(kasus));
});

const langkahTercatat = async (id: string) =>
  (await db.select().from(skema.jejakAudit).where(eq(skema.jejakAudit.kasusId, id))).filter((j) => /^(Memanggil|Melanjutkan)/.test(j.kejadian)).map((j) => j.kejadian);

// Terjadi pada uji pertama Ganti Bahan dengan GPT: Koordinator memanggil periksa_bahan enam kali lalu berhenti.
const koordinatorMacet = (p: Permintaan): Jawaban => (p.sistem.includes("Kamu Koordinator") ? { alat: "periksa_bahan" } : modelPatuh(p));

it("Koordinator yang mengulang periksa_bahan tetap menghasilkan semua usulan ganti bahan", async () => {
  jawab = koordinatorMacet;
  const id = await mulaiGanti(margarin);
  expect((await daftarUsulan(tokoId)).map((u) => u.usulan.jenis).sort()).toEqual(["jeda_menu", "jeda_menu", "kirim_permintaan_bukti"]);
  expect((await ambilKasus(id, tokoId))!).toMatchObject({ tahap: "menunggu_bukti", galatTerakhir: null });
  const langkah = await langkahTercatat(id);
  expect(langkah.filter((l) => l.includes("periksa_bahan"))).toHaveLength(1);
  expect(langkah).toHaveLength(3);
});

it("Koordinator yang mengulang periksa_bahan tetap menyelesaikan Periksa Produk", async () => {
  jawab = koordinatorMacet;
  const id = await mulai([margarin]);
  expect((await daftarUsulan(tokoId)).map((u) => u.usulan.jenis)).toEqual(["kirim_permintaan_bukti"]);
  await jalankanKasus(id, tokoId, true);
  expect((await daftarUsulan(tokoId)).map((u) => u.usulan.jenis)).toEqual(["finalkan_laporan"]);
});

it("Koordinator yang hanya menjawab teks tetap diselesaikan kode", async () => {
  jawab = (p) => (p.sistem.includes("Kamu Koordinator") ? { json: "selesai" } : modelPatuh(p));
  await mulai([margarin]);
  expect((await daftarUsulan(tokoId)).map((u) => u.usulan.jenis)).toEqual(["kirim_permintaan_bukti"]);
});

it("hasil baca label tidak memuat bahan induk dua kali", async () => {
  const k = (teks: string, rincianDari: string | null = null) => ({ teks, terbaca: true, rincianDari });
  jawab = () => ({ json: { namaProduk: null, merek: null, produsen: null, perusahaanDiLogo: null, nomorSertifikat: null,
    komposisi: [k("Minyak nabati"), k("Minyak nabati kelapa sawit", "Minyak nabati"), k("air")] } });
  const { komposisi: hasil } = await bacaLabelHemat(tokoId, new Uint8Array([0xff, 0xd8, 0xff, 9]));
  expect(hasil.map((h) => h.teks)).toEqual(["Minyak nabati kelapa sawit", "air"]);
});

it("usulan menu tetap tersimpan jika agen gagal di tengah jalan, lalu bisa dilanjutkan", async () => {
  jawab = (p) => { if (p.sistem.includes("Kamu Agen Laporan")) throw new Error("kuota habis"); return modelPatuh(p); };
  const diam = vi.spyOn(console, "error").mockImplementation(() => {});
  await expect(mulaiGanti(margarin)).rejects.toThrow(/Datamu tersimpan/);
  diam.mockRestore();
  const usulan = await daftarUsulan(tokoId);
  expect(usulan.map((u) => u.usulan.jenis)).toEqual(["jeda_menu", "jeda_menu"]);
  await setujuiSemua();
  jawab = modelPatuh;
  await jalankanKasus(usulan[0].usulan.kasusId, tokoId, false);
  expect((await daftarUsulan(tokoId)).map((u) => u.usulan.jenis)).toEqual(["kirim_permintaan_bukti"]);
}, 60_000);

it("setelah keputusan terakhir, pemilik diarahkan ke langkah berikutnya sampai laporan", async () => {
  const id = await mulaiGanti(margarin);
  const arahan = async () => (await daftarArahan(tokoId)).find((k) => k.id === id)?.arahan;
  const [pertama, ...sisa] = await daftarUsulan(tokoId);
  await setuju(pertama.usulan);
  expect(await tujuanSetelahKeputusan(id, tokoId)).toBeNull(); // masih ada usulan lain
  expect(await arahan()).toBe("putuskan");
  for (const { usulan } of sisa) await setuju(usulan);
  expect(await arahan()).toBe("pemasok");
  await jawabSebagaiPemasok(tokoId, (await daftarPesan(tokoId))[0].pesan.id, "sertifikat");
  expect(await arahan()).toBe("lanjut");
  await jalankanKasus(id, tokoId, false);
  await setujuiSemua();
  expect(await tujuanSetelahKeputusan(id, tokoId)).toBe(`/hasil/${id}?lanjut=1`);
  await jalankanKasus(id, tokoId, false);
  await setujuiSemua();
  expect(await tujuanSetelahKeputusan(id, tokoId)).toMatch(/^\/laporan\//);
  expect(await arahan()).toBeUndefined();
  const [lain] = await db.insert(skema.toko).values({ nama: "Lain" }).returning();
  expect(await tujuanSetelahKeputusan(id, lain.id)).toBeNull();
});

it("laporan yang ditolak tidak menjadi jalan buntu", async () => {
  const id = await mulai([telur]);
  const [{ usulan }] = await daftarUsulan(tokoId);
  await putuskanUsulan({ usulanId: usulan.id, tokoId, penggunaId, sidikDilihat: usulan.sidikIsi, keputusan: "tolak" });
  expect((await daftarArahan(tokoId))[0].arahan).toBe("pilih");
  await jalankanKasus(id, tokoId, false);
  expect((await daftarUsulan(tokoId)).map((u) => u.usulan.jenis)).toEqual(["finalkan_laporan"]);
});

it("Beranda menghitung angka dari data, dan hasil lama tidak dipakai setelah resep berubah", async () => {
  await muatTokoContoh(tokoId);
  const awal = await dataBeranda(tokoId);
  expect(awal.jumlah).toEqual({ produk: 5, usulan: 0, pemasok: 0, laporan: 0, dijeda: 0 });
  expect(awal.produk.every((p) => p.statusBahan === null && !p.resepBerubah)).toBe(true);

  const id = await mulai([margarin]);
  const data = await dataBeranda(tokoId);
  expect(data.jumlah).toMatchObject({ produk: 6, usulan: 1 });
  expect(data.langkah).toMatchObject([{ id, arahan: "putuskan", tahap: "menunggu_bukti", status: "perlu_bukti" }]);
  const brownies = data.produk.find((p) => p.kasusId === id)!;
  expect(brownies.statusBahan).toBe("perlu_bukti");

  const telurContoh = (await daftarBahanDipakai(tokoId)).find((b) => b.nama === "Telur ayam")!;
  await db.insert(skema.produkBahan).values({ produkId: brownies.id, bahanId: telurContoh.id });
  expect((await dataBeranda(tokoId)).produk.find((p) => p.id === brownies.id)).toMatchObject({ statusBahan: null, resepBerubah: true });
});

it("Data Bahan bisa dicari dengan nama lain dan kode E, dan tanda % dicari apa adanya", async () => {
  expect((await saringReferensi("e471", null)).map((b) => b.nama)).toContain("mono- dan digliserida");
  expect((await saringReferensi("lard", "diharamkan")).map((b) => b.nama)).toEqual(["babi"]);
  expect(await saringReferensi("%", null)).toEqual([]);
});
