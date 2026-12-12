import type { NextConfig } from "next";

// Para publicar como sitio estático (GitHub Pages) se compila con EXPORTAR_ESTATICO=1.
// NEXT_PUBLIC_BASE_PATH es la subcarpeta del sitio, por ejemplo /restaurante-catalogo.
const estatico = process.env.EXPORTAR_ESTATICO === "1";

const nextConfig: NextConfig = {
  ...(estatico ? { output: "export" as const, trailingSlash: true } : {}),
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
  images: { unoptimized: true },
  distDir: process.env.NEXT_DIST_DIR || ".next",
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
