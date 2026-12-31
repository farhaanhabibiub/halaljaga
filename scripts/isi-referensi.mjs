// Memasukkan data/referensi-bahan.json ke basis data. Aman dijalankan berulang kali.
import { readFileSync } from "node:fs";
import nextEnv from "@next/env";
import postgres from "postgres";

nextEnv.loadEnvConfig(process.cwd());
const daftar = JSON.parse(readFileSync("data/referensi-bahan.json", "utf8"));
const sql = postgres(process.env.DATABASE_URL, { prepare: false });

for (const b of daftar) {
  // Penilaian tim tidak punya sumber resmi, jadi tautannya sengaja kosong.
  if (b.judulSumber !== "Penilaian tim HalalJaga" && !b.tautanSumber?.startsWith("https://")) throw new Error(`${b.nama}: tautan sumber wajib diisi`);
}
// Satu transaksi: kalau satu baris gagal, tabel lama tidak berubah. Dikirim sekaligus supaya cepat.
await sql.begin((tx) => daftar.map((b) => tx`
    insert into referensi_bahan
      (nama, sinonim, kode_e, kelompok, wajib_tanpa_tambahan, alasan, judul_sumber, tautan_sumber, diperiksa_pada)
    values (${b.nama}, ${b.sinonim}, ${b.kodeE}, ${b.kelompok}, ${b.wajibTanpaTambahan}, ${b.alasan},
      ${b.judulSumber}, ${b.tautanSumber}, ${b.diperiksaPada})
    on conflict (nama) do update set
      sinonim = excluded.sinonim, kode_e = excluded.kode_e, kelompok = excluded.kelompok,
      wajib_tanpa_tambahan = excluded.wajib_tanpa_tambahan, alasan = excluded.alasan,
      judul_sumber = excluded.judul_sumber, tautan_sumber = excluded.tautan_sumber,
      diperiksa_pada = excluded.diperiksa_pada`));
console.log(`${daftar.length} bahan referensi tersimpan.`);
await sql.end();
