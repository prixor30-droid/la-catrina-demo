import type { Metadata, Viewport } from "next";
import { DM_Sans, Bebas_Neue, Kaushan_Script, Cormorant_Garamond } from "next/font/google";
import "./globals.css";

const nunito = DM_Sans({ variable: "--font-nunito", subsets: ["latin"] });
const rye = Bebas_Neue({ variable: "--font-rye", subsets: ["latin"], weight: "400" });
const script = Kaushan_Script({ variable: "--font-script", subsets: ["latin"], weight: "400" });

const serif = Cormorant_Garamond({ variable: "--font-serif", subsets: ["latin"], weight: ["400", "500", "600"], style: ["normal", "italic"] });

export const metadata: Metadata = {
  title: "Pedidos en línea",
  description: "Catálogo y pedidos para restaurantes",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#120e0d",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${nunito.variable} ${rye.variable} ${script.variable} ${serif.variable}`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
