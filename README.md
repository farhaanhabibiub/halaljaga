# HalalJaga

HalalJaga membantu usaha kuliner kecil memeriksa bahan produknya. Agen AI membaca label dan menyiapkan draf laporan, sedangkan pemilik usaha menyetujui setiap tindakan. Hasilnya adalah **pemeriksaan awal, bukan penetapan halal**.

> Tanda centang berarti sudah dibuat. Fitur tanpa centang masih rencana.

## Fitur utama

- [x] Baca label dari foto, lalu pemilik memperbaiki hasilnya
- [x] Status awal tiap bahan beserta alasan dan sumber
- [x] Daftar bukti yang kurang dan pesan permintaannya
- [x] Draf laporan pemeriksaan dengan persetujuan pemilik
- [x] Pemeriksaan ulang menu saat bahan diganti

## Teknologi

Next.js 16, React 19, TypeScript, Tailwind CSS 4, PostgreSQL, Drizzle ORM, Vercel AI SDK 7, OpenAI API, Zod, dan Vitest. Versi pastinya ada di `package-lock.json`.

## Prasyarat

- Node.js 22 atau lebih baru
- Basis data PostgreSQL, lokal atau terkelola
- Kunci API OpenAI, untuk membaca foto dan menjalankan agen

## Variabel lingkungan

| Nama | Isi |
|---|---|
| `DATABASE_URL` | Alamat koneksi PostgreSQL |
| `OPENAI_API_KEY` | Kunci API, hanya dibaca di server |
| `MODEL_LABEL` | Model pembaca foto label, bawaan `gpt-6.1-terra` |
| `MODEL_AGEN` | Model untuk tugas agen lain, bawaan `gpt-6-luna` |
| `BATAS_HARIAN_PENGUNJUNG` | Panggilan AI per pengunjung per hari, bawaan 20 |
| `BATAS_HARIAN_TOTAL` | Panggilan AI seluruh pengunjung per hari, bawaan 150 |

## Menjalankan

1. `npm ci`
2. Salin `.env.example` menjadi `.env.local`, lalu isi `DATABASE_URL` dan `OPENAI_API_KEY`.
3. `npm run db:migrate` untuk membuat tabel, lalu `npm run db:isi` untuk mengisi referensi bahan.
4. `npm run dev`, lalu buka http://localhost:3000

Pemeriksaan kode: `npm test`, `npm run typecheck`, `npm run lint`, dan `npm run build`.

## Contoh penggunaan

1. Buka **Periksa Produk**, isi "Brownies", lalu tambahkan "telur ayam" dan centang bahan alami.
2. Tambahkan margarin dengan merek, produsen, dan komposisi `pengemulsi E471`. Klik **Data sudah benar, periksa**.
3. Agen menulis permintaan bukti. Setujui di **Persetujuan**.
4. Di **Simulator Pemasok**, kirim sertifikat fiktif. Kembali ke hasil, lalu jalankan pemeriksaan lagi.
5. Setujui draf laporan, lalu buka **Laporan** untuk mengunduh PDF.

Untuk mencoba **Ganti Bahan**, klik **Muat toko contoh** di Beranda. Ganti margarin dengan merek lain, lalu putuskan usulan jeda menunya di **Persetujuan**.

## Akun demo

Tidak perlu login. Setiap pengunjung mendapat data demo sendiri lewat cookie.

Penjelasan kode ada di [docs/penjelasan-kode.md](docs/penjelasan-kode.md).

## Lisensi dan penghargaan

Lisensi belum dipilih tim. Kerangka awal dibuat dengan `create-next-app`.
