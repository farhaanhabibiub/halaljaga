import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { BilahAtas, BilahBawah, BilahSamping } from "@/components/navigasi";
import { daftarUsulan } from "@/layanan/kasus";
import { ambilTokoId } from "@/layanan/toko";
import "./globals.css";

const huruf = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "HalalJaga", template: "%s | HalalJaga" },
  description: "Pemeriksaan awal bahan produk untuk usaha kuliner kecil.",
};

/** Jumlah untuk lencana di menu. Menu tetap harus muncul walaupun basis data sedang bermasalah. */
async function jumlahUsulan() {
  const tokoId = await ambilTokoId();
  if (!tokoId) return 0;
  return daftarUsulan(tokoId).then((d) => d.length, () => 0);
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const usulan = await jumlahUsulan();
  return (
    <html lang="id" className={`${huruf.variable} antialiased`}>
      <body>
        <div className="hj">
          <div className="kerangka">
            <BilahSamping usulan={usulan} />
            <BilahAtas />
            <main className="isi">
              {children}
              <p className="kaki">Hasil HalalJaga adalah pemeriksaan awal, bukan penetapan halal.</p>
            </main>
            <BilahBawah usulan={usulan} />
          </div>
        </div>
      </body>
    </html>
  );
}
