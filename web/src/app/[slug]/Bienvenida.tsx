"use client";

import { ruta } from "@/lib/ruta";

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
