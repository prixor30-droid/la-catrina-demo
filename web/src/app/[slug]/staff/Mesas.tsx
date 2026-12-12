"use client";

import { useState } from "react";
import { api } from "@/lib/datos";
import { pesos } from "@/lib/formato";
import { ruta } from "@/lib/ruta";
import { IconoCategoria } from "@/components/Iconos";
import { Bell, ExternalLink, QrCode, X } from "lucide-react";
import type { Accion, Datos } from "./tipos";

type Props = { datos: Datos; actualizar: Accion; recargar: () => Promise<void> };

const ETIQUETA: Record<string, string> = { nuevo: "En cocina", preparando: "Preparando", listo: "Listo para servir", entregado: "Servido" };

export default function Mesas({ datos, actualizar, recargar }: Props) {
  const { r, productos, categorias, pedidos, mesasAbiertas } = datos;
  const [mesa, setMesa] = useState<number | null>(null);
  const [carrito, setCarrito] = useState<Record<string, { cant: number; nota: string }>>({});
  const [enviando, setEnviando] = useState(false);

  const abierta = (n: number) => pedidos.find((p) => p.tipo === "mesa" && p.mesa === n && !p.cerrado);
  const pedido = mesa ? abierta(mesa) : undefined;
  const registro = (n: number) => mesasAbiertas.find((m) => m.mesa === n);
  const estaAbierta = (n: number) => !!registro(n) || !!abierta(n);
  const llamando = (n: number) => !!registro(n)?.llamando;
  const [ocupado, setOcupado] = useState(false);

  async function accion(f: () => Promise<void>, cerrarHoja = false) {
    setOcupado(true);
    try { await f(); await recargar(); if (cerrarHoja) cerrar(); }
    catch (e) { alert(e instanceof Error ? e.message : "No se pudo completar la acción."); }
    setOcupado(false);
  }
  const nuevas = productos.filter((p) => carrito[p.id]?.cant > 0);
  const totalNuevo = nuevas.reduce((s, p) => s + p.precio * carrito[p.id].cant, 0);

  const cambiar = (id: string, d: number) =>
    setCarrito((c) => {
      const cant = Math.max(0, Math.min(50, (c[id]?.cant ?? 0) + d));
      const copia = { ...c };
      if (cant === 0) delete copia[id]; else copia[id] = { cant, nota: c[id]?.nota ?? "" };
      return copia;
    });

  const cerrar = () => { setMesa(null); setCarrito({}); };

  async function enviar() {
    if (!mesa || !nuevas.length) return;
    setEnviando(true);
    try {
      await api.agregarAMesa(r.id, mesa, nuevas.map((p) => ({ id: p.id, cantidad: carrito[p.id].cant, nota: carrito[p.id].nota })));
    } catch (e) {
      setEnviando(false);
      alert(e instanceof Error ? e.message : "No se pudo enviar la orden.");
      return;
    }
    setEnviando(false);
    await recargar();
    cerrar();
  }

  if (r.mesas === 0) return <p className="text-texto/60">Este restaurante no tiene mesas configuradas.</p>;

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Array.from({ length: r.mesas }, (_, i) => i + 1).map((n) => {
          const p = abierta(n);
          const abiertaSinPedido = !p && estaAbierta(n);
          return (
            <button key={n} onClick={() => setMesa(n)}
              className={`relative rounded-2xl border-2 p-4 text-left ${p ? "border-c1 bg-c1/10" : abiertaSinPedido ? "border-c2 bg-c2/10" : "border-borde bg-tarjeta"}`}>
              {llamando(n) && (
                <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-c3 px-2 py-0.5 text-xs font-extrabold text-black">
                  <Bell size={12} aria-hidden /> Llama
                </span>
              )}
              <p className="font-titulo text-2xl">Mesa {n}</p>
              {p ? (
                <>
                  <p className="mt-1 text-sm font-bold text-c3">{pesos(p.total)}</p>
                  <p className="text-xs text-texto/70">{ETIQUETA[p.estado] ?? p.estado}</p>
                </>
              ) : abiertaSinPedido ? <p className="mt-1 text-sm font-bold text-c2">Abierta · sin pedido</p>
                : <p className="mt-1 text-sm text-texto/50">Libre</p>}
            </button>
          );
        })}
      </div>

      {mesa && (
        <div className="fixed inset-0 z-40 flex items-end bg-black/70 sm:items-center sm:justify-center" onClick={cerrar}>
          <div className="max-h-[94dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-fondo p-5 sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-titulo text-2xl text-c3">Mesa {mesa}</h2>
              <button className="text-texto/60" onClick={cerrar} aria-label="Cerrar"><X size={26} /></button>
            </div>

            {llamando(mesa) && (
              <div className="mb-3 flex items-center justify-between gap-3 rounded-2xl bg-c3/15 p-3 text-sm font-bold text-c3">
                <span className="inline-flex items-center gap-2"><Bell size={16} aria-hidden /> La mesa pidió al mesero</span>
                <button className="boton !px-3 !py-1.5 bg-c3 text-sm text-black" disabled={ocupado} onClick={() => accion(() => api.atenderLlamado(r.id, mesa))}>Atendido</button>
              </div>
            )}

            {!estaAbierta(mesa) && (
              <div className="mb-4 rounded-2xl border border-c2/50 bg-c2/10 p-4">
                <p className="text-sm text-texto/80">Cuando sientes a los clientes, abre la mesa para que puedan pedir desde el celular con el QR.</p>
                <button className="boton mt-3 w-full bg-c2 text-black" disabled={ocupado} onClick={() => accion(() => api.abrirMesa(r.id, mesa))}>
                  <QrCode size={18} className="mr-2 inline" aria-hidden />Abrir mesa
                </button>
              </div>
            )}

            {estaAbierta(mesa) && (
              <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-c2/15 px-3 py-1 font-extrabold text-c2"><QrCode size={14} aria-hidden /> Mesa abierta: el QR puede pedir</span>
                <a href={ruta(`/${r.slug}?mesa=${mesa}`)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-bold text-c2 underline">
                  Ver como cliente <ExternalLink size={13} aria-hidden />
                </a>
                {!pedido && (
                  <button className="ml-auto text-texto/60 underline" disabled={ocupado}
                    onClick={() => { if (confirm(`¿Cerrar la mesa ${mesa} sin pedido?`)) accion(() => api.cerrarMesa(r.id, mesa), true); }}>
                    Cerrar mesa
                  </button>
                )}
              </div>
            )}

            {pedido && (
              <div className="mb-4 rounded-2xl border border-borde bg-tarjeta p-3 text-sm">
                <p className="mb-1 font-extrabold">Cuenta actual · {ETIQUETA[pedido.estado] ?? pedido.estado}</p>
                <ul className="space-y-0.5">
                  {pedido.items.map((i) => (
                    <li key={i.id} className="flex justify-between gap-2">
                      <span>{i.cantidad} × {i.nombre}{i.nota && <em className="text-texto/60"> ({i.nota})</em>}</span>
                      <span>{pesos(i.precio * i.cantidad)}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 flex justify-between border-t border-borde pt-2 font-extrabold text-c3"><span>Total</span><span>{pesos(pedido.total)}</span></p>
                <div className="mt-3 flex gap-2">
                  {pedido.estado === "listo" && (
                    <button className="boton flex-1 bg-c2 text-black" onClick={() => actualizar(pedido.id, { estado: "entregado" })}>Marcar servido</button>
                  )}
                  <button className="boton flex-1 border border-c1 text-c1"
                    disabled={ocupado}
                    onClick={() => { if (confirm(`¿Cobrar ${pesos(pedido.total)} y cerrar la mesa ${mesa}?`)) accion(() => api.cerrarMesa(r.id, mesa), true); }}>
                    Cobrar y cerrar
                  </button>
                </div>
              </div>
            )}

            <h3 className="mb-2 font-extrabold">{pedido ? "Agregar más" : "Tomar orden"}</h3>
            {categorias.map((c) => (
              <div key={c.id} className="mb-3">
                <p className="mb-1 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-c2"><IconoCategoria nombre={c.icono} size={14} /> {c.nombre}</p>
                <div className="space-y-1">
                  {productos.filter((p) => p.categoria_id === c.id).map((p) => {
                    const l = carrito[p.id];
                    return (
                      <div key={p.id} className={`rounded-xl bg-tarjeta px-3 py-2 ${!p.disponible ? "opacity-40" : ""}`}>
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold">{p.nombre}</p>
                            <p className="text-xs text-c3">{pesos(p.precio)}{!p.disponible && " · agotado"}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            {l && <button className="h-8 w-8 rounded-full border border-borde font-bold" onClick={() => cambiar(p.id, -1)}>−</button>}
                            {l && <span className="w-4 text-center font-bold">{l.cant}</span>}
                            <button className="h-8 w-8 rounded-full bg-c1 font-bold text-white disabled:opacity-30" disabled={!p.disponible} onClick={() => cambiar(p.id, 1)}>+</button>
                          </div>
                        </div>
                        {l && (
                          <input className="campo mt-2 !py-1.5 !text-sm" placeholder="Nota (ej. sin cebolla)" value={l.nota}
                            onChange={(e) => setCarrito((c2) => ({ ...c2, [p.id]: { ...c2[p.id], nota: e.target.value } }))} />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}

            <button className="boton sticky bottom-0 mt-2 w-full bg-c1 text-white" disabled={!nuevas.length || enviando} onClick={enviar}>
              {enviando ? "Enviando…" : nuevas.length ? `Enviar a cocina · ${pesos(totalNuevo)}` : "Elige productos"}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
