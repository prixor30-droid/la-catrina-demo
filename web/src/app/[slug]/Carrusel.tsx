"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";
import { pesos } from "@/lib/formato";
import { IconoCategoria } from "@/components/Iconos";
import type { Producto } from "@/lib/tipos";

type Props = {
  items: Producto[];
  icono: string;
  carrito: Record<string, number>;
  puedePedir: boolean;
  cambiar: (id: string, delta: number) => void;
  onFoto: (p: Producto, origen: HTMLElement) => void;
};

// Carrusel de una categoría: un plato grande a la vez, se cambia deslizando o con las flechas.
export default function Carrusel({ items, icono, carrito, puedePedir, cambiar, onFoto }: Props) {
  const pista = useRef<HTMLDivElement>(null);
  const [actual, setActual] = useState(0);

  useEffect(() => {
    const el = pista.current;
    if (!el) return;
    const alScroll = () => {
      const hijo = el.children[0] as HTMLElement | undefined;
      if (!hijo) return;
      const paso = hijo.getBoundingClientRect().width + 12;
      setActual(Math.max(0, Math.min(items.length - 1, Math.round(el.scrollLeft / paso))));
    };
    el.addEventListener("scroll", alScroll, { passive: true });
    return () => el.removeEventListener("scroll", alScroll);
  }, [items.length]);

  const ir = (i: number) => {
    const el = pista.current;
    const hijo = el?.children[i] as HTMLElement | undefined;
    if (!el || !hijo) return;
    el.scrollTo({ left: hijo.offsetLeft - (el.clientWidth - hijo.clientWidth) / 2, behavior: "smooth" });
  };

  return (
    <div className="relative -mx-4 lg:mx-0">
      <div ref={pista} aria-roledescription="carrusel" className="no-scrollbar relative flex snap-x snap-mandatory overflow-x-auto pb-2 pt-32 before:w-[calc(9%-6px)] before:shrink-0 before:content-[''] after:w-[calc(9%-6px)] after:shrink-0 after:content-[''] lg:pt-60 lg:before:w-[calc(20%-6px)] lg:after:w-[calc(20%-6px)]">
        {items.map((p, i) => {
          const cant = carrito[p.id] ?? 0;
          const recorte = !!p.imagen_url?.endsWith("-recorte.webp");
          const activo = i === actual;
          return (
            <article key={p.id} aria-label={`${i + 1} de ${items.length}`}
              className={`relative mx-1.5 w-[82%] shrink-0 snap-center snap-always rounded-3xl bg-tarjeta transition-all duration-500 lg:w-[60%] ${activo ? "" : "scale-[0.93] opacity-60"} ${!p.disponible ? "grayscale" : ""}`}>
              <div className="relative h-44">
                <div className="absolute inset-0 overflow-hidden rounded-t-3xl bg-[radial-gradient(ellipse_at_center,#3a2b24,#1c1614_75%)]">
                  {p.imagen_url && !recorte && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.imagen_url} alt={p.nombre} className="h-full w-full object-cover" />
                  )}
                  {!p.imagen_url && <div className="flex h-full items-center justify-center"><IconoCategoria nombre={icono} size={64} className="text-c3/80" /></div>}
                </div>
                {p.imagen_url && recorte && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.imagen_url} alt={p.nombre}
                    className={`carrusel-plato pointer-events-none absolute bottom-3 left-1/2 w-[92%] max-w-none ${activo ? "activo" : ""}`} />
                )}
                {p.imagen_url && (
                  <button type="button" aria-label={`Ver foto de ${p.nombre}`} className="absolute inset-0 cursor-zoom-in"
                    onClick={(e) => onFoto(p, e.currentTarget.parentElement as HTMLElement)} />
                )}
              </div>
              <div className="flex flex-col gap-1 px-4 pb-4 pt-3">
                <h3 className="flex items-center gap-1.5 text-lg font-extrabold leading-tight">
                  {p.nombre}
                  {p.destacado && <Star size={15} className="shrink-0 fill-c3 text-c3" aria-label="Favorito de la casa" />}
                </h3>
                <p className="min-h-[2.5rem] text-xs text-texto/65">{p.descripcion}</p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-xl font-extrabold text-c3">{pesos(p.precio)}</span>
                  {!p.disponible ? (
                    <span className="text-xs font-bold text-texto/60">Agotado</span>
                  ) : cant === 0 ? (
                    <button className="boton !min-h-[44px] !px-6 bg-c1 text-sm text-white" onClick={() => cambiar(p.id, 1)} disabled={!puedePedir}>Agregar</button>
                  ) : (
                    <div className="flex min-h-[44px] items-center gap-1.5 rounded-full border border-c1/60 bg-fondo px-1.5">
                      <button aria-label="Quitar uno" className="h-9 w-9 rounded-full bg-white/10 text-lg font-bold" onClick={() => cambiar(p.id, -1)}>−</button>
                      <span className="w-5 text-center font-extrabold">{cant}</span>
                      <button aria-label="Agregar uno" className="h-9 w-9 rounded-full bg-c1 text-lg font-bold text-white" onClick={() => cambiar(p.id, 1)}>+</button>
                    </div>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {items.length > 1 && (
        <>
          <button aria-label="Anterior" onClick={() => ir(actual - 1)} disabled={actual === 0}
            className="absolute left-1 top-[28%] hidden h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur transition hover:bg-black/80 disabled:opacity-30 lg:flex">
            <ChevronLeft size={22} />
          </button>
          <button aria-label="Siguiente" onClick={() => ir(actual + 1)} disabled={actual === items.length - 1}
            className="absolute right-1 top-[28%] hidden h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur transition hover:bg-black/80 disabled:opacity-30 lg:flex">
            <ChevronRight size={22} />
          </button>
          <div className="mt-2 flex justify-center gap-2" role="tablist" aria-label="Platos">
            {items.map((p, i) => (
              <button key={p.id} role="tab" aria-selected={i === actual} aria-label={p.nombre} onClick={() => ir(i)}
                className={`h-2 rounded-full transition-all ${i === actual ? "w-6 bg-c1" : "w-2 bg-white/25"}`} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
