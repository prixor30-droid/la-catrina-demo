import type { Metadata, Viewport } from "next";
import { Nunito, Rye, Kaushan_Script } from "next/font/google";
import "./globals.css";

const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin"] });
const rye = Rye({ variable: "--font-rye", subsets: ["latin"], weight: "400" });
const script = Kaushan_Script({ variable: "--font-script", subsets: ["latin"], weight: "400" });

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
    <html lang="es" className={`${nunito.variable} ${rye.variable} ${script.variable}`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
