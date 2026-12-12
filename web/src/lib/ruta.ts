/** Prefijo de la ruta cuando la app se publica en una subcarpeta (por ejemplo GitHub Pages). Vacío en uso normal. */
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Antepone el prefijo a rutas de archivos públicos y enlaces escritos a mano (next/link y router ya lo hacen solos). */
export const ruta = (p: string) => `${BASE}${p}`;
