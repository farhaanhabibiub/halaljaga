/** `sasaran` adalah pemilih CSS untuk bagian yang disorot. Tanpa sasaran, kartunya tampil di tengah. */
export type Langkah = { adegan: string; sasaran?: string; judul: string; teks: string };

export const langkahPeriksa: Langkah[] = [
  { adegan: "kosong", sasaran: '.menu a[href="/periksa"], .bawah a[href="/periksa"]', judul: "Mulai dari Periksa Produk", teks: "Buka menu ini setiap kali kamu mau memeriksa bahan sebuah produk." },
  { adegan: "kosong", sasaran: '[data-tur="nama-produk"]', judul: "Tulis nama produk", teks: "Pakai nama menu yang kamu jual. Di contoh ini, produknya Brownies marshmallow." },
  { adegan: "kosong", sasaran: ".foto", judul: "Foto label bahannya", teks: "Pastikan komposisi dan nama produsen terlihat. AI membaca tulisannya, jadi kamu tidak perlu mengetik." },
  { adegan: "terisi", sasaran: '[data-tur="identitas"]', judul: "Nama, merek, dan produsen terisi", teks: "Lengkapi kalau ada yang kosong. Merek dan produsen dipakai untuk mencocokkan sertifikat halal." },
  { adegan: "terisi", sasaran: '[data-tur="komposisi"]', judul: "Cocokkan komposisinya", teks: "Bandingkan dengan foto, lalu perbaiki yang salah. Tulisan yang tidak jelas diberi tanda ??, bukan ditebak." },
  { adegan: "terisi", sasaran: ".aksi .utama", judul: "Mulai pemeriksaan", teks: "Kalau semua bahan sudah benar, tekan tombol ini. Setelah itu agen mulai bekerja." },
  { adegan: "hasil", sasaran: '[data-tur="langkah"] .waktu', judul: "Lihat apa yang dikerjakan agen", teks: "Koordinator membagi tugas, Agen Bahan mencocokkan label, dan kode aturan menentukan status. Semua langkah tercatat di sini." },
  { adegan: "hasil", sasaran: ".bilah", judul: "Baca ringkasan status", teks: "Merah terindikasi haram, jingga perlu bukti, dan hijau tidak ada masalah ditemukan. Perlu bukti belum tentu bermasalah." },
  { adegan: "hasil", sasaran: ".komposisi", judul: "Periksa alasan setiap bahan", teks: "Setiap baris punya alasan dan sumber. Yang paling perlu perhatian tampil paling atas." },
  { adegan: "hasil", sasaran: ".pita.bd-merah-muda", judul: "Ikuti saran utamanya", teks: "Kalau ada bahan yang terindikasi haram, aplikasi menyarankan menggantinya. Tombolnya membuka Ganti Bahan." },
  { adegan: "hasil", sasaran: ".pita.bd-kuning", judul: "Agen menunggu keputusanmu", teks: "Warna kuning berarti ada usulan yang belum kamu putuskan. Di contoh ini, usulannya draf laporan." },
  { adegan: "draf", sasaran: ".rincian textarea", judul: "Baca draf laporannya", teks: "Ringkasan ini ditulis Agen Laporan. Kamu bisa mengubahnya sebelum setuju." },
  { adegan: "draf", sasaran: ".rincian .aksi", judul: "Setujui atau tolak", teks: "Laporan baru menjadi final setelah kamu setuju. Kalau kamu tolak, agen bisa menyusun draf baru." },
  { adegan: "draf", judul: "Tutorial Periksa Produk selesai", teks: "Laporan final bisa diunduh sebagai PDF di menu Laporan. Ingat, hasilnya pemeriksaan awal, bukan penetapan halal." },
];

export const langkahGanti: Langkah[] = [
  { adegan: "isian", sasaran: '.menu a[href="/ganti-bahan"], .bawah button', judul: "Buka Ganti Bahan", teks: "Pakai menu ini saat kamu mengganti merek atau pemasok. Di HP, menunya ada di dalam Lainnya." },
  { adegan: "isian", sasaran: '[data-tur="bahan-lama"]', judul: "Pilih bahan yang diganti", teks: "Daftarnya berasal dari bahan yang sudah dipakai di produkmu. Contohnya margarin." },
  { adegan: "isian", sasaran: '[data-tur="stok"]', judul: "Isi sisa stok lama", teks: "Tulis stoknya cukup untuk berapa adonan. Agen memakainya untuk memilih menu yang masih bisa dijual." },
  { adegan: "isian", sasaran: '[data-tur="komposisi"]', judul: "Isi bahan penggantinya", teks: "Caranya sama dengan Periksa Produk. Foto labelnya, lalu cocokkan komposisi yang terbaca." },
  { adegan: "isian", sasaran: ".aksi .utama", judul: "Periksa penggantian", teks: "Agen memeriksa bahan baru, lalu mencari semua menu yang memakai bahan lamanya." },
  { adegan: "dampak", sasaran: ".nasib", judul: "Lihat menu yang terdampak", teks: "Bahan baru belum punya bukti. Satu menu memakai sisa stok lama, dan dua menu diusulkan dijeda." },
  { adegan: "antrean", sasaran: ".antrean .kartu-daftar", judul: "Putuskan usulannya satu per satu", teks: "Menjeda menu dan mengirim pesan ke pemasok adalah usulan terpisah. Kamu boleh menyetujui sebagian saja." },
  { adegan: "usulan", sasaran: ".rincian .aksi", judul: "Minta bukti ke pemasok", teks: "Pesannya sudah ditulis Agen Laporan dan bisa diubah. Pesan baru dikirim setelah kamu setuju." },
  { adegan: "pemasok", sasaran: ".aksi", judul: "Jawab sebagai pemasok", teks: "Untuk demo, pemasoknya disimulasikan. Pilih mengirim sertifikat fiktif atau menjawab tidak punya bukti." },
  { adegan: "resep", sasaran: ".tukar", judul: "Agen mengusulkan resep baru", teks: "Sertifikatnya cocok dengan merek dan produsen, jadi bahan baru boleh diusulkan. Tanpa bukti, usulan ini tidak muncul." },
  { adegan: "resep", sasaran: ".rincian .aksi", judul: "Resep berubah setelah kamu setuju", teks: "Setelah disetujui, ketiga menu memakai margarin baru, dan menu yang dijeda dijual lagi." },
  { adegan: "resep", judul: "Tutorial Ganti Bahan selesai", teks: "Agen lalu menyusun laporan perubahan untuk kamu setujui. Untuk mencobanya sendiri, muat dulu toko contoh di Beranda." },
];
