"use client";

import { useEffect, useRef } from "react";
import { hace } from "@/lib/formato";
import type { Accion, Datos, PedidoConItems } from "./tipos";

function pitido() {
  try {
    const ctx = new AudioContext();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    o.frequency.value = 880; g.gain.value = 0.15;
    o.start(); o.stop(ctx.currentTime + 0.25);
    setTimeout(() => ctx.close(), 400);
  } catch { /* el navegador puede bloquear el sonido hasta que el usuario toque la pantalla */ }
}

function Tiquete({ p, actualizar }: { p: PedidoConItems; actualizar: Accion }) {
  const rondaMax = Math.max(...p.items.map((i) => i.ronda), 1);
  return (
    <article className="rounded-2xl border-2 border-borde bg-tarjeta p-3">
      <div className="flex items-center justify-between">
        <p className="font-titulo text-xl">{p.tipo === "mesa" ? `Mesa ${p.mesa}` : p.tipo === "recoger" ? `Recoger #${p.numero}` : `Domicilio #${p.numero}`}</p>
        <span className="text-xs text-texto/60">{hace(p.creado)}</span>
      </div>
      <ul className="mt-2 space-y-1 text-sm">
        {p.items.map((i) => (
          <li key={i.id} className={p.tipo === "mesa" && rondaMax > 1 && i.ronda === rondaMax ? "rounded bg-c3/15 px-1 font-bold" : ""}>
            <b>{i.cantidad}×</b> {i.nombre}{i.nota && <em className="text-c3"> — {i.nota}</em>}
          </li>
        ))}
      </ul>
      {p.notas && <p className="mt-2 rounded-lg bg-c1/15 p-2 text-xs font-bold text-c1">Nota: {p.notas}</p>}
      {p.tipo === "mesa" && rondaMax > 1 && <p className="mt-2 text-xs text-c3">Resaltado: lo que se agregó después.</p>}
      <button className="boton mt-3 w-full bg-c2 text-black"
        onClick={() => actualizar(p.id, { estado: p.estado === "nuevo" ? "preparando" : "listo" })}>
        {p.estado === "nuevo" ? "Empezar a preparar" : "Marcar listo"}
      </button>
    </article>
  );
}

export default function Cocina({ datos, actualizar }: { datos: Datos; actualizar: Accion }) {
  const activos = datos.pedidos.filter((p) => ["nuevo", "preparando"].includes(p.estado));
  const nuevos = activos.filter((p) => p.estado === "nuevo");
  const previo = useRef<string | null>(null);

  // Suena cuando aparece algo nuevo (o se agrega a una mesa)
  const firma = nuevos.map((p) => `${p.id}:${p.ronda}`).join(",");
  useEffect(() => {
    if (previo.current !== null) {
      const antes = new Set(previo.current.split(",").filter(Boolean));
      if (firma.split(",").filter(Boolean).some((f) => !antes.has(f))) pitido();
    }
    previo.current = firma;
  }, [firma]);

  const preparando = activos.filter((p) => p.estado === "preparando");
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <section>
        <h2 className="mb-2 font-extrabold text-c3">Nuevos ({nuevos.length})</h2>
        <div className="space-y-3">
          {nuevos.map((p) => <Tiquete key={p.id} p={p} actualizar={actualizar} />)}
          {!nuevos.length && <p className="text-sm text-texto/50">Nada por ahora.</p>}
        </div>
      </section>
      <section>
        <h2 className="mb-2 font-extrabold text-c2">Preparando ({preparando.length})</h2>
        <div className="space-y-3">
          {preparando.map((p) => <Tiquete key={p.id} p={p} actualizar={actualizar} />)}
          {!preparando.length && <p className="text-sm text-texto/50">Nada en preparación.</p>}
        </div>
      </section>
    </div>
  );
}
