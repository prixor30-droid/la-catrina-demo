"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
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

// Carrusel infinito de una categoría: se repite la lista tres veces y, al terminar de deslizar,
// se salta en silencio a la copia del medio, así nunca se llega a un extremo.
export default function Carrusel({ items, icono, carrito, puedePedir, cambiar, onFoto }: Props) {
  const pista = useRef<HTMLDivElement>(null);
  const n = items.length;
  const infinito = n > 1;
  const lista = infinito ? [...items, ...items, ...items] : items;
  const [pos, setPos] = useState(infinito ? n : 0); // posición dentro de la lista repetida
  const [saltando, setSaltando] = useState(false);
  const moverRef = useRef<() => void>(() => {});
  const real = infinito ? pos % n : 0;

  const centrar = (k: number) => {
    const el = pista.current;
    const hijo = el?.children[k] as HTMLElement | undefined;
    return el && hijo ? hijo.offsetLeft - (el.clientWidth - hijo.clientWidth) / 2 : 0;
  };

  // Salto instantáneo (sin animaciones) a otra posición equivalente
  const saltar = (k: number) => {
    const el = pista.current;
    if (!el) return;
    setSaltando(true);
    el.scrollTo({ left: centrar(k), behavior: "instant" });
    setPos(k);
    requestAnimationFrame(() => requestAnimationFrame(() => setSaltando(false)));
  };

  // Al abrir (o cambiar la lista) empieza en la copia del medio
  useLayoutEffect(() => {
    const el = pista.current;
    if (!el) return;
    const k = infinito ? n : 0;
    el.scrollTo({ left: centrar(k), behavior: "instant" });
    setPos(k);
    requestAnimationFrame(() => moverRef.current());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n]);

  useEffect(() => {
    const el = pista.current;
    if (!el) return;
    let t: ReturnType<typeof setTimeout> | undefined;
    let tocando = false;
    let inicio = { sl: 0, k: 0 };
    const paso = () => ((el.children[0] as HTMLElement | undefined)?.offsetWidth ?? 1) + 16;
    // Movimiento continuo: cada tarjeta recibe su distancia al centro (--d firmada, --a absoluta)
    const mover = () => {
      const p = paso();
      for (const h of Array.from(el.children) as HTMLElement[]) {
        const d = (h.offsetLeft + h.offsetWidth / 2 - el.scrollLeft - el.clientWidth / 2) / p;
        const c = Math.max(-1.5, Math.min(1.5, d));
        h.style.setProperty("--d", c.toFixed(3));
        h.style.setProperty("--a", Math.min(1, Math.abs(c)).toFixed(3));
      }
    };
    moverRef.current = mover;
    const limitar = (k: number) => Math.max(0, Math.min(lista.length - 1, k));

    const alScroll = () => {
      mover();
      const k = limitar(Math.round(el.scrollLeft / paso()));
      setPos(k);
      clearTimeout(t);
      // Al quedar quieto: si no quedó centrado lo acomoda, y en el carrusel infinito salta a la copia del medio
      t = setTimeout(() => {
        if (tocando) return;
        if (Math.abs(el.scrollLeft - centrar(k)) > 1.5) { el.scrollTo({ left: centrar(k), behavior: "smooth" }); return; }
        if (infinito) {
          if (k < n) saltar(k + n);
          else if (k >= 2 * n) saltar(k - n);
        }
      }, 140);
    };
    const alTocar = () => {
      tocando = true;
      inicio = { sl: el.scrollLeft, k: Math.round(el.scrollLeft / paso()) };
    };
    // Sensibilidad: un arrastre corto (7% de la tarjeta) ya cambia de plato
    const alSoltar = () => {
      tocando = false;
      const p = paso();
      const delta = el.scrollLeft - inicio.sl;
      let k = Math.round(el.scrollLeft / p);
      if (k === inicio.k && Math.abs(delta) > p * 0.07) k = inicio.k + Math.sign(delta);
      k = limitar(k);
      if (Math.abs(el.scrollLeft - centrar(k)) > 1) el.scrollTo({ left: centrar(k), behavior: "smooth" });
    };
    el.addEventListener("scroll", alScroll, { passive: true });
    el.addEventListener("touchstart", alTocar, { passive: true });
    el.addEventListener("touchend", alSoltar, { passive: true });
    el.addEventListener("touchcancel", alSoltar, { passive: true });
    return () => {
      el.removeEventListener("scroll", alScroll);
      el.removeEventListener("touchstart", alTocar);
      el.removeEventListener("touchend", alSoltar);
      el.removeEventListener("touchcancel", alSoltar);
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n]);

  const ir = (k: number) => {
    const el = pista.current;
    if (!el || k < 0 || k > lista.length - 1) return;
    el.scrollTo({ left: centrar(k), behavior: "smooth" });
  };
  // Punto de abajo: ir por el camino más corto hacia ese plato
  const irAlPlato = (i: number) => {
    let d = i - real;
    if (d > n / 2) d -= n;
    if (d < -n / 2) d += n;
    ir(pos + d);
  };

  return (
    <div className="relative -mx-4 lg:mx-0">
      <div ref={pista} aria-roledescription="carrusel" className={`no-scrollbar relative flex ${saltando ? "carrusel-sin-trans" : ""} snap-x snap-mandatory overflow-x-auto pb-2 pt-32 before:w-[calc(14%-8px)] before:shrink-0 before:content-[''] after:w-[calc(14%-8px)] after:shrink-0 after:content-[''] lg:pt-60 lg:before:w-[calc(20%-8px)] lg:after:w-[calc(20%-8px)]`}>
        {lista.map((p, i) => {
          const cant = carrito[p.id] ?? 0;
          const recorte = !!p.imagen_url?.endsWith("-recorte.webp");
          const activo = i === pos;
          return (
            <article key={`${p.id}-${i}`} aria-hidden={infinito && (i < n || i >= 2 * n) ? true : undefined} aria-label={`${(infinito ? i % n : i) + 1} de ${n}`}
              className={`carrusel-tarjeta relative mx-2 w-[72%] shrink-0 snap-center snap-always rounded-3xl bg-tarjeta lg:w-[60%] ${!p.disponible ? "grayscale" : ""}`}>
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
          <button aria-label="Anterior" onClick={() => ir(pos - 1)}
            className="absolute left-1 top-[28%] hidden h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur transition hover:bg-black/80 lg:flex">
            <ChevronLeft size={22} />
          </button>
          <button aria-label="Siguiente" onClick={() => ir(pos + 1)}
            className="absolute right-1 top-[28%] hidden h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur transition hover:bg-black/80 lg:flex">
            <ChevronRight size={22} />
          </button>
          <div className="mt-2 flex justify-center gap-2" role="tablist" aria-label="Platos">
            {items.map((p, i) => (
              <button key={p.id} role="tab" aria-selected={i === real} aria-label={p.nombre} onClick={() => irAlPlato(i)}
                className={`h-2 rounded-full transition-all ${i === real ? "w-6 bg-c1" : "w-2 bg-white/25"}`} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
