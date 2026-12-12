"use client";

import { hace, pesos } from "@/lib/formato";
import { Check, MapPin, Phone, Store } from "lucide-react";
import type { Estado } from "@/lib/tipos";
import type { Accion, Datos, PedidoConItems } from "./tipos";

const ETIQUETA: Record<Estado, string> = {
  esperando_pago: "Esperando pago", nuevo: "Nuevo", preparando: "En cocina", listo: "Listo",
  en_camino: "En camino", entregado: "Entregado", cancelado: "Cancelado",
};

function Tarjeta({ p, datos, actualizar }: { p: PedidoConItems; datos: Datos; actualizar: Accion }) {
  const domiciliarios = datos.equipo.filter((m) => m.rol === "domiciliario");
  const mapa = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.cliente_direccion ?? ""}`)}`;
  const recoger = p.tipo === "recoger";
  const cobrarEnPuerta = p.pago === "contraentrega";
  const yo = datos.yo;
  const esDomiciliario = yo.rol === "domiciliario";
  const puedeCancelar = yo.rol === "dueno";
  return (
    <article className="rounded-2xl border border-borde bg-tarjeta p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-titulo text-xl">#{p.numero} · {p.cliente_nombre}</p>
          <p className="text-xs text-texto/60">{hace(p.creado)}</p>
        </div>
        <span className="rounded-full bg-c2/20 px-3 py-1 text-xs font-extrabold text-c2">{ETIQUETA[p.estado]}</span>
      </div>

      {recoger ? (
        <p className="mt-2 flex items-center gap-2 text-sm font-bold text-c3">
          <Store size={16} className="shrink-0" aria-hidden /> Recoge en el local
        </p>
      ) : (
        <p className="mt-2 flex items-start gap-2 text-sm">
          <MapPin size={16} className="mt-0.5 shrink-0 text-c1" aria-hidden />
          <span>
          {p.cliente_direccion}{p.cliente_referencia && ` · ${p.cliente_referencia}`}{" "}
          <a href={mapa} target="_blank" rel="noreferrer" className="font-bold text-c2 underline">Abrir mapa</a>
          </span>
        </p>
      )}
      <p className="flex items-center gap-2 text-sm">
        <Phone size={16} className="shrink-0 text-c1" aria-hidden />
        <a href={`tel:${p.cliente_telefono}`} className="font-bold text-c2 underline">{p.cliente_telefono}</a>
      </p>

      <ul className="mt-2 text-sm text-texto/80">
        {p.items.map((i) => <li key={i.id}>{i.cantidad}× {i.nombre}{i.nota && ` (${i.nota})`}</li>)}
      </ul>
      {p.notas && <p className="mt-1 text-xs italic text-c3">Nota: {p.notas}</p>}

      <p className={`mt-3 rounded-lg px-3 py-2 text-sm font-extrabold ${cobrarEnPuerta ? "bg-c3/15 text-c3" : p.pago_confirmado ? "bg-c2/15 text-c2" : "bg-c1/15 text-c1"}`}>
        {cobrarEnPuerta ? `${recoger ? "Cobrar en el local" : "Cobrar en la puerta"}: ${pesos(p.total)}` : p.pago_confirmado ? <span className="inline-flex items-center gap-1.5"><Check size={16} aria-hidden /> Pagado por transferencia ({pesos(p.total)})</span> : `Transferencia por confirmar: ${pesos(p.total)}`}
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        {/* El domiciliario solo toma pedidos listos y marca los suyos como entregados */}
        {esDomiciliario && p.estado === "listo" && (
          <button className="boton flex-1 bg-c2 text-black" onClick={() => actualizar(p.id, { domiciliario_id: yo.id, estado: "en_camino" })}>Salí a entregar</button>
        )}
        {esDomiciliario && p.estado === "en_camino" && (
          <button className="boton flex-1 bg-c2 text-black" onClick={() => actualizar(p.id, { estado: "entregado" })}>Marcar entregado</button>
        )}
        {!esDomiciliario && p.estado === "esperando_pago" && (
          <button className="boton flex-1 bg-c2 text-black" onClick={() => actualizar(p.id, { pago_confirmado: true })}>Confirmar pago recibido</button>
        )}
        {!esDomiciliario && p.estado === "nuevo" && <button className="boton flex-1 bg-c2 text-black" onClick={() => actualizar(p.id, { estado: "preparando" })}>Pasar a cocina</button>}
        {!esDomiciliario && p.estado === "preparando" && <button className="boton flex-1 bg-c2 text-black" onClick={() => actualizar(p.id, { estado: "listo" })}>Marcar listo</button>}
        {!esDomiciliario && recoger && p.estado === "listo" && (
          <button className="boton flex-1 bg-c2 text-black" onClick={() => actualizar(p.id, { estado: "entregado" })}>Entregado al cliente</button>
        )}
        {!esDomiciliario && !recoger && p.estado === "listo" && (
          <>
            {domiciliarios.length > 0 && (
              <select className="campo !w-auto flex-1" value={p.domiciliario_id ?? ""} onChange={(e) => actualizar(p.id, { domiciliario_id: e.target.value || null })}>
                <option value="">Asignar domiciliario…</option>
                {domiciliarios.map((m) => <option key={m.id} value={m.id}>{m.nombre || "Domiciliario"}</option>)}
              </select>
            )}
            <button className="boton flex-1 bg-c2 text-black" onClick={() => actualizar(p.id, { estado: "en_camino" })}>Salió a entregar</button>
          </>
        )}
        {!esDomiciliario && p.estado === "en_camino" && <button className="boton flex-1 bg-c2 text-black" onClick={() => actualizar(p.id, { estado: "entregado" })}>Marcar entregado</button>}
        {puedeCancelar && (
          <button className="boton border border-borde text-texto/60"
            onClick={() => { if (confirm(`¿Cancelar el pedido #${p.numero}?`)) actualizar(p.id, { estado: "cancelado" }); }}>
            Cancelar
          </button>
        )}
      </div>
    </article>
  );
}

export default function Domicilios({ datos, actualizar }: { datos: Datos; actualizar: Accion }) {
  const yo = datos.yo;
  const esDomiciliario = yo.rol === "domiciliario";
  // El domiciliario solo ve: pedidos listos sin asignar (o asignados a él) y los que lleva en camino
  const visibles = datos.pedidos.filter((p) => {
    if (p.tipo === "mesa") return false;
    if (!esDomiciliario) return true;
    if (p.tipo === "recoger") return false;
    if (p.estado === "listo") return !p.domiciliario_id || p.domiciliario_id === yo.id;
    return p.domiciliario_id === yo.id && ["en_camino", "entregado"].includes(p.estado);
  });
  const activos = visibles.filter((p) => !["entregado", "cancelado"].includes(p.estado)).reverse();
  const terminados = visibles.filter((p) => ["entregado", "cancelado"].includes(p.estado)).reverse();
  const ventas = terminados.filter((p) => p.estado === "entregado").reduce((s, p) => s + p.total, 0);
  return (
    <div className="space-y-4">
      {!activos.length && <p className="text-texto/60">{esDomiciliario ? "No tienes pedidos por entregar." : "No hay domicilios activos."}</p>}
      <div className="grid gap-3 md:grid-cols-2">
        {activos.map((p) => <Tarjeta key={p.id} p={p} datos={datos} actualizar={actualizar} />)}
      </div>
      {terminados.length > 0 && (
        <details className="rounded-2xl border border-borde p-3">
          <summary className="cursor-pointer text-sm font-bold text-texto/70">{esDomiciliario ? "Tus entregas de hoy" : "Terminados hoy"} ({terminados.length}) · entregados {pesos(ventas)}</summary>
          <ul className="mt-2 space-y-1 text-sm text-texto/70">
            {terminados.map((p) => <li key={p.id}>#{p.numero} · {p.cliente_nombre} · {pesos(p.total)} · {ETIQUETA[p.estado]}</li>)}
          </ul>
        </details>
      )}
    </div>
  );
}
