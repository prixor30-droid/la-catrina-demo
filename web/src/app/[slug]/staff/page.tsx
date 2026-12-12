import Staff from "./Staff";

export const metadata = { title: "Panel del personal", robots: { index: false } };

// Solo se usa al exportar la app como sitio estático (GitHub Pages): lista los restaurantes a generar.
export function generateStaticParams() {
  return [{ slug: "lacatrina" }];
}

export default async function Pagina({ params }: PageProps<"/[slug]/staff">) {
  const { slug } = await params;
  return <Staff slug={slug} />;
}
