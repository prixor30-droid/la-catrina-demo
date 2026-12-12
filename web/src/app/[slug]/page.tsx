import { Suspense } from "react";
import Cargador from "./Cargador";

// Solo se usa al exportar la app como sitio estático (GitHub Pages): lista los restaurantes a generar.
export function generateStaticParams() {
  return [{ slug: "lacatrina" }];
}

export default async function Pagina({ params }: PageProps<"/[slug]">) {
  const { slug } = await params;
  return <Suspense><Cargador slug={slug} /></Suspense>;
}
