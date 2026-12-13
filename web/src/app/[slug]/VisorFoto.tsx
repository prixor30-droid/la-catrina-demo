"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Minus, Plus, Star, X } from "lucide-react";
import { pesos } from "@/lib/formato";
import type { Producto } from "@/lib/tipos";

type Props = {
  producto: Producto;
  /** La miniatura tocada: la foto crece desde ahí y vuelve a ella al cerrar. */
  origen: HTMLElement;
  /** Cantidad que ya tiene en el pedido (0 si no está). */
  cant: number;
  categoria: string;
  puedePedir: boolean;
  /** Fija la cantidad de este plato en el pedido. */
  onConfirmar: (cantidad: number) => void;
  onCerrar: () => void;
};

const EASE_ABRIR = "cubic-bezier(0.2, 0.9, 0.25, 1.04)";
const EASE_CERRAR = "cubic-bezier(0.5, 0, 0.75, 0)";

/** Foto del plato en grande. Crece desde la tarjeta con un fondo difuminado y vuelve al cerrar. */
export default function VisorFoto({ producto: p, origen, cant, categoria, puedePedir, onConfirmar, onCerrar }: Props) {
  const [n, setN] = useState(cant > 0 ? cant : 1);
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
        <div ref={foto} className="relative aspect-[4/3] w-full overflow-hidden rounded-[28px] shadow-2xl shadow-black/60">
          {p.imagen_url?.endsWith("-recorte.webp") && <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#3a2b24,#150f0d)]" />}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.imagen_url ?? ""} alt={p.nombre} className={p.imagen_url?.endsWith("-recorte.webp") ? "relative h-full w-full object-contain p-3" : "h-full w-full object-cover"} />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/60 to-transparent" />
          <div className="absolute bottom-3 left-4 flex items-center gap-2">
            <span className="rounded-full bg-black/55 px-3 py-1 text-[11px] font-extrabold uppercase tracking-widest text-c1 backdrop-blur">{categoria}</span>
            {p.destacado && (
              <span className="inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-bold text-c3 backdrop-blur">
                <Star size={12} className="fill-c3" aria-hidden /> Favorito
              </span>
            )}
          </div>
        </div>

        <div ref={info} className="mt-4 rounded-2xl bg-tarjeta p-4">
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-lg font-extrabold leading-tight">{p.nombre}</h3>
            <span className="shrink-0 text-xl font-extrabold text-c3">{pesos(p.precio)}</span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-texto/70">{p.descripcion}</p>
          <div className="mt-4 flex items-center gap-3">
            {!p.disponible ? (
              <span className="w-full rounded-xl bg-white/5 py-3 text-center text-sm font-bold text-texto/60">Agotado por hoy</span>
            ) : (
              <>
                <div className="flex min-h-[50px] items-center gap-1 rounded-2xl border border-borde bg-fondo px-1.5">
                  <button aria-label="Disminuir cantidad" className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/5 hover:bg-white/15" onClick={() => setN((x) => Math.max(1, x - 1))}><Minus size={16} /></button>
                  <span className="w-7 text-center font-extrabold">{n}</span>
                  <button aria-label="Aumentar cantidad" className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/5 hover:bg-white/15" onClick={() => setN((x) => Math.min(50, x + 1))}><Plus size={16} /></button>
                </div>
                <button disabled={!puedePedir} className="boton flex min-h-[50px] flex-1 items-center justify-between !rounded-2xl bg-c1 text-sm text-white"
                  onClick={() => { onConfirmar(n); cerrar(); }}>
                  <span className="whitespace-nowrap">{cant > 0 ? "Actualizar" : "Agregar"}</span>
                  <span>{pesos(p.precio * n)}</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
