"use client";

import { useState } from "react";
import { api } from "@/lib/datos";
import { pesos } from "@/lib/formato";
import { Bell, Circle, CircleCheck, Flame, Info, X } from "lucide-react";
import type { CuentaMesa, Producto, Restaurante } from "@/lib/tipos";

const PASOS = ["Recibido", "En cocina", "Listo"];
/** Cuántos pasos ya se cumplieron: recibido (1), en cocina (1 y el segundo en curso), listo (todos). */
const hechos = (estado: CuentaMesa["estado"]) => (estado === "listo" || estado === "entregado" ? 3 : 1);

/** Etiqueta corta del estado de la última ronda. */
export const estadoRonda = (estado: CuentaMesa["estado"]) =>
  estado === "nuevo" ? "Recibido" : estado === "preparando" ? "En cocina" : estado === "listo" ? "Listo" : estado === "entregado" ? "Servido" : "";

function Hoja({ titulo, mesa, onCerrar, children }: { titulo: string; mesa: number; onCerrar: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-40 flex items-end bg-black/70" onClick={onCerrar}>
      <div className="mx-auto max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-fondo p-5" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-titulo text-2xl text-c3">{titulo}</h2>
          <div className="flex items-center gap-3">
            <span className="rounded-full border border-c2 px-3 py-1 text-xs font-extrabold text-c2">Mesa {mesa}</span>
            <button className="text-texto/60" onClick={onCerrar} aria-label="Cerrar"><X size={26} /></button>
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}

type PropsPedido = {
  r: Restaurante;
  mesa: number;
  lineas: { p: Producto; cant: number }[];
  notas: Record<string, string>;
  setNota: (id: string, v: string) => void;
  cambiar: (id: string, d: number) => void;
  onEnviado: () => void;
  onCerrar: () => void;
};

/** Revisar y confirmar lo que el cliente pide para su mesa (una ronda). */
export function HojaPedidoMesa({ r, mesa, lineas, notas, setNota, cambiar, onEnviado, onCerrar }: PropsPedido) {
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const total = lineas.reduce((s, l) => s + l.p.precio * l.cant, 0);

  async function enviar() {
    setError("");
    setEnviando(true);
    try {
      await api.pedirEnMesa(r.slug, mesa, lineas.map((l) => ({ id: l.p.id, cantidad: l.cant, nota: (notas[l.p.id] ?? "").trim() })));
      onEnviado();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo enviar el pedido.");
      setEnviando(false);
    }
  }

  return (
    <Hoja titulo="Tu pedido" mesa={mesa} onCerrar={onCerrar}>
      <ul className="space-y-2">
        {lineas.map(({ p, cant }) => (
          <li key={p.id} className="rounded-2xl border border-borde bg-tarjeta p-3">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-bold leading-tight">{p.nombre}</p>
                <p className="text-xs text-texto/60">{pesos(p.precio)} c/u</p>
              </div>
              <div className="flex items-center gap-2">
                <button className="h-7 w-7 rounded-full border border-borde font-bold" aria-label="Quitar uno" onClick={() => cambiar(p.id, -1)}>−</button>
                <span className="w-4 text-center font-bold">{cant}</span>
                <button className="h-7 w-7 rounded-full bg-c1 font-bold text-white" aria-label="Agregar uno" onClick={() => cambiar(p.id, 1)}>+</button>
              </div>
              <span className="w-20 text-right font-bold">{pesos(p.precio * cant)}</span>
            </div>
            <input className="campo mt-2 !py-1.5 !text-sm" placeholder="Nota (ej. sin cilantro)" maxLength={120}
              value={notas[p.id] ?? ""} onChange={(e) => setNota(p.id, e.target.value)} />
          </li>
        ))}
      </ul>

      <p className="mt-4 flex justify-between text-lg font-extrabold text-c3"><span>Esta ronda</span><span>{pesos(total)}</span></p>
      <p className="mt-2 flex items-start gap-2 text-xs text-texto/60">
        <Info size={14} className="mt-0.5 shrink-0" aria-hidden />
        Se suma a la cuenta de tu mesa. La pagas con el mesero al final.
      </p>

      {error && <p className="mt-4 rounded-xl bg-c1/15 p-3 text-sm font-bold text-c1">{error}</p>}
      <button className="boton mt-5 w-full bg-c1 text-lg text-white" onClick={enviar} disabled={enviando}>
        {enviando ? "Enviando…" : `Pedir en Mesa ${mesa}`}
      </button>
    </Hoja>
  );
}

type PropsCuenta = { mesa: number; cuenta: CuentaMesa; onCerrar: () => void; onLlamar: () => Promise<void> };

/** Cuenta de la mesa y estado de la última ronda. */
export function HojaCuenta({ mesa, cuenta, onCerrar, onLlamar }: PropsCuenta) {
  const [llamando, setLlamando] = useState(false);
  const nHechos = hechos(cuenta.estado);
  const enCocina = cuenta.estado === "preparando";
  const rondas = [...new Set(cuenta.items.map((i) => i.ronda))];

  return (
    <Hoja titulo="Tu cuenta" mesa={mesa} onCerrar={onCerrar}>
      {cuenta.items.length > 0 && (
        <div className="rounded-2xl border border-borde bg-tarjeta p-4">
          <p className="mb-3 font-extrabold">Ronda {cuenta.ronda} · {estadoRonda(cuenta.estado)}</p>
          <div className="flex items-center gap-2 text-xs font-bold">
            {PASOS.map((t, i) => {
              const hecho = i < nHechos;
              const activo = enCocina && i === 1;
              const Icono = hecho ? CircleCheck : activo ? Flame : Circle;
              return (
                <div key={t} className="flex flex-1 items-center gap-2 last:flex-none">
                  <span className={`inline-flex items-center gap-1 ${hecho ? "text-c2" : activo ? "text-c3" : "text-texto/40"}`}>
                    <Icono size={16} aria-hidden /> {t}
                  </span>
                  {i < PASOS.length - 1 && <span className={`h-px flex-1 ${hecho ? "bg-c2" : "bg-borde"}`} />}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="mt-3 rounded-2xl border border-borde bg-tarjeta p-4 text-sm">
        <p className="mb-2 font-extrabold">Cuenta de la mesa</p>
        {cuenta.items.length === 0 && <p className="text-texto/60">Todavía no has pedido nada.</p>}
        {rondas.map((n) => (
          <div key={n} className="mb-2">
            {rondas.length > 1 && <p className="text-xs font-extrabold uppercase tracking-wider text-c2">Ronda {n}</p>}
            <ul className="space-y-0.5">
              {cuenta.items.filter((i) => i.ronda === n).map((i, k) => (
                <li key={k} className="flex justify-between gap-2">
                  <span>{i.cantidad} × {i.nombre}{i.nota && <em className="text-texto/60"> ({i.nota})</em>}</span>
                  <span>{pesos(i.precio * i.cantidad)}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <p className="mt-2 flex justify-between border-t border-borde pt-2 text-base font-extrabold text-c3"><span>Total</span><span>{pesos(cuenta.total)}</span></p>
      </div>

      <div className="mt-4 grid gap-2">
        <button className="boton w-full bg-c1 text-white" onClick={onCerrar}>Pedir algo más</button>
        {cuenta.llamando ? (
          <p className="rounded-full border border-c3/50 py-3 text-center text-sm font-bold text-c3">Avisamos al mesero, ya va para tu mesa.</p>
        ) : (
          <button className="boton w-full border border-borde text-texto" disabled={llamando}
            onClick={async () => { setLlamando(true); try { await onLlamar(); } finally { setLlamando(false); } }}>
            <Bell size={16} className="mr-2 inline" aria-hidden />Llamar al mesero
          </button>
        )}
      </div>
    </Hoja>
  );
}
