"use client";

import { ruta } from "@/lib/ruta";

/** Esquina ornamental del marco dorado. */
function Esquina({ clase }: { clase: string }) {
  return (
    <svg aria-hidden viewBox="0 0 40 40" className={`pointer-events-none absolute h-7 w-7 text-[#d9aa55]/70 sm:h-9 sm:w-9 ${clase}`} fill="none" stroke="currentColor" strokeWidth="1">
      <path d="M1 39V8Q1 1 8 1H39" />
      <path d="M8 39V14Q8 8 14 8H39" opacity=".45" />
    </svg>
  );
}

/** Pantalla de bienvenida: una cortina que cubre el menu y sube al tocar el boton. */
export default function Bienvenida({ saliendo, onEntrar, horario }: { saliendo: boolean; onEntrar: () => void; horario: string }) {
  return (
    <section aria-label="Bienvenida a La Catrina"
      className={`intro-cortina fixed inset-0 z-[60] flex select-none flex-col items-center justify-between overflow-hidden bg-[#080605] px-8 py-14 text-center ${saliendo ? "intro-salida" : ""}`}>
      {/* Fotografia en tono oscuro y calido, con movimiento lento */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={ruta("/img/hero-birria.webp")} alt="" aria-hidden
        className="intro-ambiente pointer-events-none absolute inset-0 h-full w-full object-cover opacity-[0.22] saturate-[0.55] sepia-[0.35]" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(8,6,5,0.35)_0%,#080605_80%)]" />
      <div className="intro-grano pointer-events-none absolute inset-0" />

      {/* Marco de filete doble con esquinas */}
      <div className="pointer-events-none absolute inset-4 border border-[#d9aa55]/25 sm:inset-8" />
      <div className="pointer-events-none absolute inset-[1.35rem] border border-[#d9aa55]/10 sm:inset-[2.35rem]" />
      <Esquina clase="left-4 top-4 sm:left-8 sm:top-8" />
      <Esquina clase="right-4 top-4 -scale-x-100 sm:right-8 sm:top-8" />
      <Esquina clase="bottom-4 left-4 -scale-y-100 sm:bottom-8 sm:left-8" />
      <Esquina clase="bottom-4 right-4 -scale-100 sm:bottom-8 sm:right-8" />

      <p className="intro-1 relative z-10 text-[10px] font-medium uppercase tracking-[0.5em] text-[#d9aa55]/80">Cocina mexicana</p>

      <div className="relative z-10 flex flex-col items-center">
        <p className="intro-serif intro-1 text-xl italic text-texto/70 sm:text-2xl">Bienvenido a</p>

        <h1 className="intro-2 mt-3">
          <span className="intro-serif intro-oro block text-[3.4rem] font-medium leading-none tracking-[0.12em] sm:text-8xl">LA CATRINA</span>
          <span className="mt-4 block text-[11px] font-medium uppercase tracking-[0.75em] text-texto/75 sm:text-sm">Taquería</span>
        </h1>

        <div className="intro-linea my-9 flex w-56 items-center gap-3">
          <div className="h-px flex-1 bg-gradient-to-r from-transparent to-[#d9aa55]/70" />
          <span className="h-1.5 w-1.5 rotate-45 border border-[#d9aa55]" />
          <div className="h-px flex-1 bg-gradient-to-l from-transparent to-[#d9aa55]/70" />
        </div>

        <p className="intro-serif intro-3 max-w-xs text-lg italic leading-snug text-texto/60 sm:text-xl">
          Birria, tacos y antojos, preparados al momento.
        </p>
      </div>

      <div className="intro-4 relative z-10 flex w-full max-w-xs flex-col items-center gap-5">
        <button type="button" autoFocus onClick={onEntrar}
          className="intro-boton min-h-[54px] w-full px-8 text-[11px] font-medium uppercase tracking-[0.28em]">
          Ver la carta
        </button>
        <span className="text-[10px] uppercase tracking-[0.3em] text-texto/40">{horario}</span>
      </div>
    </section>
  );
}
