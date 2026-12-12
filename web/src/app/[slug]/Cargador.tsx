"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/datos";
import type { Catalogo as DatosCatalogo } from "@/lib/datos/tipos";
import Catalogo from "./Catalogo";

export default function Cargador({ slug }: { slug: string }) {
  const crudo = useSearchParams().get("mesa");
  const n = Number(crudo);
  const mesa = crudo && Number.isInteger(n) && n >= 1 ? n : undefined;
  const [datos, setDatos] = useState<DatosCatalogo | null | undefined>(undefined);
  const [error, setError] = useState("");

  useEffect(() => {
    api.getCatalogo(slug).then(setDatos, (e: Error) => setError(e.message));
  }, [slug]);

  useEffect(() => {
    if (datos) document.title = `${datos.r.nombre} ${datos.r.subtitulo} · Pedidos`;
  }, [datos]);

  if (error) return <p className="p-8 text-center font-bold text-c1">{error}</p>;
  if (datos === undefined) return <p className="p-8 text-center text-texto/60">Cargando menú…</p>;
  if (datos === null) return <p className="p-8 text-center text-texto/70">Este restaurante no existe.</p>;
  // El número de mesa solo vale si existe en este restaurante
  const mesaValida = mesa && mesa <= datos.r.mesas ? mesa : undefined;
  return <Catalogo restaurante={datos.r} categorias={datos.categorias} productos={datos.productos} mesa={mesaValida} />;
}
