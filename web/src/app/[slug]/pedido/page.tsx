import { Suspense } from "react";
import Seguimiento from "./Seguimiento";

// Solo se usa al exportar la app como sitio estático (GitHub Pages): lista los restaurantes a generar.
export function generateStaticParams() {
  return [{ slug: "lacatrina" }];
}

export default async function Pagina({ params }: PageProps<"/[slug]/pedido">) {
  const { slug } = await params;
  return <Suspense><Seguimiento slug={slug} /></Suspense>;
}
