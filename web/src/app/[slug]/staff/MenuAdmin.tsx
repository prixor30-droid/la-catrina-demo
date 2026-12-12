"use client";

import { useState } from "react";
import { api } from "@/lib/datos";
import { pesos } from "@/lib/formato";
import { IconoCategoria } from "@/components/Iconos";
import type { Datos } from "./tipos";

export default function MenuAdmin({ datos, recargar }: { datos: Datos; recargar: () => Promise<void> }) {
  const { r, yo, categorias, productos } = datos;
  const esDueno = yo.rol === "dueno";
  const [domicilio, setDomicilio] = useState(String(r.costo_domicilio));

  async function alternar(id: string, valor: boolean) {
    try { await api.setDisponible(id, valor); recargar(); } catch (e) { alert(e instanceof Error ? e.message : "Error"); }
  }
  async function configurar(cambios: { pedidos_activos?: boolean; costo_domicilio?: number }) {
    try { await api.configurar(r.id, cambios); recargar(); } catch (e) { alert(e instanceof Error ? e.message : "Error"); }
  }

  return (
    <div className="space-y-6">
      {esDueno && (
        <section className="space-y-3 rounded-2xl border border-borde bg-tarjeta p-4">
          <label className="flex items-center justify-between gap-3">
            <span>
              <span className="block font-extrabold">Recibiendo pedidos a domicilio</span>
              <span className="text-xs text-texto/60">Apágalo cuando se acabe la comida o cierres.</span>
            </span>
            <input type="checkbox" className="h-6 w-6 accent-[var(--c2)]" checked={r.pedidos_activos} onChange={(e) => configurar({ pedidos_activos: e.target.checked })} />
          </label>
          <div className="flex items-end gap-2">
            <label className="flex-1">
              <span className="block text-sm font-extrabold">Costo del domicilio (COP)</span>
              <input className="campo mt-1" inputMode="numeric" value={domicilio} onChange={(e) => setDomicilio(e.target.value.replace(/\D/g, ""))} />
            </label>
            <button className="boton bg-c2 text-black" disabled={domicilio === "" || Number(domicilio) === r.costo_domicilio}
              onClick={() => configurar({ costo_domicilio: Number(domicilio) })}>Guardar</button>
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-2 font-extrabold">Disponibilidad de productos</h2>
        {categorias.map((c) => (
          <div key={c.id} className="mb-4">
            <p className="mb-1 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-c2"><IconoCategoria nombre={c.icono} size={14} /> {c.nombre}</p>
            <div className="space-y-1">
              {productos.filter((p) => p.categoria_id === c.id).map((p) => (
                <label key={p.id} className="flex items-center justify-between gap-3 rounded-xl bg-tarjeta px-3 py-2">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-bold">{p.nombre}</span>
                    <span className="text-xs text-c3">{pesos(p.precio)}</span>
                  </span>
                  <span className="flex items-center gap-2 text-xs font-bold">
                    {p.disponible ? "Disponible" : "Agotado"}
                    <input type="checkbox" className="h-6 w-6 accent-[var(--c2)]" checked={p.disponible} onChange={(e) => alternar(p.id, e.target.checked)} />
                  </span>
                </label>
              ))}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
