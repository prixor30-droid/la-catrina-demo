"use client";

import type { CSSProperties } from "react";
import { ChevronRight } from "lucide-react";
import { ruta } from "@/lib/ruta";

const ORO = "#d9aa55";
const retraso = (s: number) => ({ "--d": `${s}s` }) as CSSProperties;

/** Adorno a cada lado del titulo. */
function Rizo({ espejo }: { espejo?: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 60 20" className={`h-5 w-12 shrink-0 ${espejo ? "-scale-x-100" : ""}`} fill="none" stroke={ORO} strokeWidth="1.2" strokeLinecap="round">
      <path d="M2 10H28Q36 10 38 5Q40 0 34 1Q30 2 32 6" />
      <path d="M38 10H54" opacity=".7" />
      <path d="M50 4L52 10L50 16" opacity=".7" />
    </svg>
  );
}

/** Pantalla de bienvenida: medallon (imagen) + textos y boton en codigo, que entran uno tras otro. Sube como cortina al entrar. */
export default function Bienvenida({ saliendo, onEntrar }: { saliendo: boolean; onEntrar: () => void }) {
  return (
    <section aria-label="Bienvenida a La Catrina Taquería"
      className={`intro-cortina fixed inset-0 z-[60] select-none overflow-hidden bg-[#150f0d] text-center ${saliendo ? "intro-salida" : ""}`}>
      {/* Fondo: bandera de Mexico con papel picado, y resplandor dorado detras del medallon */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={ruta("/img/fondo-bienvenida.webp")} alt="" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full object-cover" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_42%_at_50%_34%,rgba(217,170,85,0.2),transparent_70%)]" />
      <div className="intro-grano pointer-events-none absolute inset-0" />

      <div className="relative z-10 mx-auto flex h-full max-w-md flex-col items-center justify-center gap-[2.4dvh] px-6 pb-8 pt-16">
        {/* Medallon: la imagen tiene el fondo transparente */}
        <div className="intro-medallon relative shrink-0 overflow-hidden" style={{ width: "min(94vw, 46dvh, 460px)", aspectRatio: "864 / 840" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={ruta("/img/medallon-catrina.webp")} alt="La Catrina Taquería" className="h-full w-full object-cover" />
        </div>

        <div className="flex flex-col items-center">
          <div className="intro-item flex items-center gap-3" style={retraso(0.7)}>
            <Rizo />
            <h1 className="intro-serif bg-gradient-to-b from-[#f7e3ac] via-[#dcae5a] to-[#b98a3e] bg-clip-text text-[2rem] font-semibold leading-none tracking-[0.06em] text-transparent sm:text-4xl">
              BIENVENIDOS
            </h1>
            <Rizo espejo />
          </div>
          <p className="intro-item mt-4 max-w-[16rem] text-xl leading-snug text-texto sm:text-2xl" style={retraso(1)}>
            El auténtico sabor de México en cada mordida
          </p>
          <p className="intro-item mt-2.5 text-sm text-texto/55" style={retraso(1.25)}>Tacos, Birria &amp; Antojos</p>
        </div>

        <button type="button" autoFocus onClick={onEntrar} style={retraso(1.55)}
          className="intro-boton intro-item mt-1 flex min-h-[54px] w-56 items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#f7e3ac] via-[#dcae5a] to-[#b98a3e] text-base font-extrabold text-[#1a0f0a] shadow-[0_0_28px_rgba(217,170,85,0.45)]">
          Ver Menú <ChevronRight size={18} aria-hidden />
        </button>
      </div>
    </section>
  );
}
