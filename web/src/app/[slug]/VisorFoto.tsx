"use client";

import { useCallback, useEffect, useRef } from "react";
import { Star, X } from "lucide-react";
import { pesos } from "@/lib/formato";
import type { Producto } from "@/lib/tipos";

type Props = {
  producto: Producto;
  /** La miniatura tocada: la foto crece desde ahí y vuelve a ella al cerrar. */
  origen: HTMLElement;
  cant: number;
  puedePedir: boolean;
  onCambiar: (delta: number) => void;
  onCerrar: () => void;
};

const EASE_ABRIR = "cubic-bezier(0.2, 0.9, 0.25, 1.04)";
const EASE_CERRAR = "cubic-bezier(0.5, 0, 0.75, 0)";

/** Foto del plato en grande. Crece desde la tarjeta con un fondo difuminado y vuelve al cerrar. */
export default function VisorFoto({ producto: p, origen, cant, puedePedir, onCambiar, onCerrar }: Props) {
  const fondo = useRef<HTMLDivElement>(null);
  const foto = useRef<HTMLDivElement>(null);
  const info = useRef<HTMLDivElement>(null);
  const cerrando = useRef(false);
  const reducido = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /** Transformación que lleva la foto grande a la posición y tamaño de la miniatura. */
  const haciaOrigen = useCallback(() => {
    const f = foto.current;
    if (!f) return "none";
    const a = origen.getBoundingClientRect();
    const b = f.getBoundingClientRect();
    return `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width}, ${a.height / b.height})`;
  }, [origen]);

  useEffect(() => {
    const anterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (!reducido && foto.current && fondo.current && info.current) {
      const t = haciaOrigen();
      foto.current.animate(
        [{ transform: t, transformOrigin: "top left", borderRadius: "14px" }, { transform: "none", transformOrigin: "top left", borderRadius: "28px" }],
        { duration: 520, easing: EASE_ABRIR },
      );
      fondo.current.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: "ease-out" });
      info.current.animate(
        [{ opacity: 0, transform: "translateY(28px)" }, { opacity: 1, transform: "none" }],
        { duration: 460, delay: 180, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "backwards" },
      );
    }
    return () => { document.body.style.overflow = anterior; };
  }, [haciaOrigen, reducido]);

  const cerrar = useCallback(() => {
    if (cerrando.current) return;
    cerrando.current = true;
    if (reducido || !foto.current || !fondo.current || !info.current) { onCerrar(); return; }
    const t = haciaOrigen();
    info.current.animate([{ opacity: 1 }, { opacity: 0, transform: "translateY(16px)" }], { duration: 160, easing: "ease-in", fill: "forwards" });
    fondo.current.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 340, delay: 80, easing: "ease-in", fill: "forwards" });
    const a = foto.current.animate(
      [{ transform: "none", transformOrigin: "top left", borderRadius: "28px" }, { transform: t, transformOrigin: "top left", borderRadius: "14px" }],
      { duration: 360, easing: EASE_CERRAR, fill: "forwards" },
    );
    a.onfinish = onCerrar;
  }, [haciaOrigen, onCerrar, reducido]);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") cerrar(); };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [cerrar]);

  return (
    <div ref={fondo} role="dialog" aria-modal="true" aria-label={p.nombre} onClick={cerrar}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-5 backdrop-blur-md">
      <button aria-label="Cerrar foto" onClick={cerrar}
        className="fixed right-4 top-4 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-texto backdrop-blur hover:bg-white/20">
        <X size={22} />
      </button>

      <div className="w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        <div ref={foto} className="aspect-square w-full overflow-hidden rounded-[28px] shadow-2xl shadow-black/60">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.imagen_url ?? ""} alt={p.nombre} className="h-full w-full object-cover" />
        </div>

        <div ref={info} className="mt-4 rounded-2xl bg-tarjeta p-4">
          <h3 className="flex items-center gap-2 text-lg font-extrabold leading-tight">
            {p.nombre}
            {p.destacado && <Star size={16} className="shrink-0 fill-c3 text-c3" aria-label="Favorito de la casa" />}
          </h3>
          <p className="mt-1 text-sm text-texto/70">{p.descripcion}</p>
          <div className="mt-3 flex items-center justify-between gap-3">
            <span className="text-xl font-extrabold text-c3">{pesos(p.precio)}</span>
            {!p.disponible ? (
              <span className="text-sm font-bold text-texto/60">Agotado</span>
            ) : cant === 0 ? (
              <button className="boton !min-h-[44px] !px-6 bg-c1 text-white" disabled={!puedePedir} onClick={() => onCambiar(1)}>Agregar</button>
            ) : (
              <div className="flex min-h-[44px] items-center gap-1.5 rounded-full border border-c1/60 bg-fondo px-1.5">
                <button aria-label="Quitar uno" className="h-9 w-9 rounded-full bg-white/10 text-lg font-bold" onClick={() => onCambiar(-1)}>−</button>
                <span className="w-6 text-center font-extrabold">{cant}</span>
                <button aria-label="Agregar uno" className="h-9 w-9 rounded-full bg-c1 text-lg font-bold text-white" onClick={() => onCambiar(1)}>+</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
