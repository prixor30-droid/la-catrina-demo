"use client";

import { ChevronRight } from "lucide-react";
import { ruta } from "@/lib/ruta";

/** Pantalla de bienvenida: una imagen a pantalla completa con un boton encima; sube como cortina al entrar. */
export default function Bienvenida({ saliendo, onEntrar }: { saliendo: boolean; onEntrar: () => void }) {
  return (
    <section aria-label="Bienvenida a La Catrina Taquería"
      className={`intro-cortina fixed inset-0 z-[60] select-none overflow-hidden bg-[#150f0d] ${saliendo ? "intro-salida" : ""}`}>
      {/* En celular la imagen llena la pantalla; en pantallas anchas se muestra completa y centrada */}
      <div className="intro-1 absolute inset-0 sm:inset-y-0 sm:left-1/2 sm:right-auto sm:aspect-[9/16] sm:-translate-x-1/2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={ruta("/img/bienvenida-catrina.webp")} alt="Bienvenidos a La Catrina Taquería. El auténtico sabor de México en cada mordida. Tacos, Birria y Antojos."
          className="h-full w-full object-cover" />
        <div className="intro-4 absolute inset-x-0 top-[86%] flex -translate-y-1/2 justify-center">
          <button type="button" autoFocus onClick={onEntrar}
            className="intro-boton flex min-h-[54px] w-56 items-center justify-center gap-2 rounded-full bg-c1 text-base font-bold text-white shadow-[0_0_28px_rgba(217,27,96,0.55)]">
            Ver Menú <ChevronRight size={18} aria-hidden />
          </button>
        </div>
      </div>
    </section>
  );
}
