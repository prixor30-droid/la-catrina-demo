"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { api } from "@/lib/datos";
import type { Miembro } from "@/lib/tipos";
import type { Accion, Datos } from "./tipos";
import Mesas from "./Mesas";
import Cocina from "./Cocina";
import Domicilios from "./Domicilios";
import MenuAdmin from "./MenuAdmin";

type Vista = "mesas" | "cocina" | "domicilios" | "menu";

const VISTAS_POR_ROL: Record<Miembro["rol"], Vista[]> = {
  dueno: ["mesas", "cocina", "domicilios", "menu"],
  mesero: ["mesas", "domicilios", "menu"],
  cocina: ["cocina", "menu"],
  domiciliario: ["domicilios"],
};
const ETIQUETA_ROL: Record<Miembro["rol"], string> = { dueno: "Dueño", mesero: "Mesero", cocina: "Cocina", domiciliario: "Domiciliario" };
const TITULO: Record<Vista, string> = { mesas: "Mesas", cocina: "Cocina", domicilios: "Domicilios", menu: "Menú" };

export default function Staff({ slug }: { slug: string }) {
  const [estado, setEstado] = useState<"cargando" | "login" | "listo">("cargando");
  const [datos, setDatos] = useState<Datos | null>(null);
  const [vista, setVista] = useState<Vista>("mesas");
  const [error, setError] = useState("");
  const [login, setLogin] = useState({ email: "", password: "", error: "", enviando: false });
  const cargando = useRef(false);

  const cargar = useCallback(async () => {
    if (cargando.current) return;
    cargando.current = true;
    try {
      const res = await api.cargarStaff(slug);
      if (res.estado === "sin_sesion") { setEstado("login"); return; }
      if (res.estado === "error") { setError(res.mensaje); setEstado("listo"); return; }
      setDatos(res.datos);
      const permitidas = VISTAS_POR_ROL[res.datos.yo.rol];
      setVista((v) => (permitidas.includes(v) ? v : permitidas[0]));
      setEstado("listo");
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo cargar.");
      setEstado("listo");
    } finally {
      cargando.current = false;
    }
  }, [slug]);

  useEffect(() => { cargar(); }, [cargar]);

  // Tiempo real: cualquier cambio recarga los datos
  const restauranteId = datos?.r.id;
  useEffect(() => {
    if (!restauranteId) return;
    return api.suscribir(restauranteId, cargar);
  }, [restauranteId, cargar]);

  async function entrar(ev: React.FormEvent) {
    ev.preventDefault();
    setLogin((l) => ({ ...l, enviando: true, error: "" }));
    try {
      await api.entrar(login.email, login.password);
    } catch (err) {
      setLogin((l) => ({ ...l, enviando: false, error: err instanceof Error ? err.message : "No se pudo entrar." }));
      return;
    }
    setLogin({ email: "", password: "", error: "", enviando: false });
    setEstado("cargando");
    cargar();
  }

  async function entrarDemo(rol: Miembro["rol"]) {
    await api.entrarDemo?.(rol);
    setEstado("cargando");
    cargar();
  }

  async function salir() {
    await api.salir();
    setDatos(null);
    setEstado("login");
  }

  const actualizar: Accion = async (id, cambios) => {
    try {
      await api.actualizarPedido(id, cambios);
      cargar();
    } catch (err) {
      alert(err instanceof Error ? err.message : "No se pudo actualizar.");
    }
  };

  if (estado === "cargando") return <p className="p-8 text-center text-texto/60">Cargando…</p>;

  if (estado === "login" && api.demo) {
    const roles: { rol: Miembro["rol"]; t: string; d: string }[] = [
      { rol: "dueno", t: "Dueño", d: "Todo: mesas, cocina, domicilios y menú" },
      { rol: "mesero", t: "Mesero", d: "Toma órdenes de las mesas" },
      { rol: "cocina", t: "Cocina", d: "Ve y prepara los pedidos" },
      { rol: "domiciliario", t: "Domiciliario", d: "Ve los domicilios y direcciones" },
    ];
    return (
      <div className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-3 p-6">
        <h1 className="font-titulo text-3xl text-c3">Panel del personal</h1>
        <p className="text-sm text-texto/70">Modo demo: entra con el rol que quieras probar. Puedes abrir varias pestañas con roles distintos.</p>
        {roles.map((o) => (
          <button key={o.rol} onClick={() => entrarDemo(o.rol)} className="rounded-2xl border-2 border-borde bg-tarjeta p-4 text-left">
            <span className="block font-extrabold">{o.t}</span>
            <span className="text-xs text-texto/60">{o.d}</span>
          </button>
        ))}
      </div>
    );
  }

  if (estado === "login") {
    return (
      <form onSubmit={entrar} className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-3 p-6">
        <h1 className="font-titulo text-3xl text-c3">Panel del personal</h1>
        <input className="campo" type="email" placeholder="Correo" autoComplete="username" value={login.email} onChange={(e) => setLogin((l) => ({ ...l, email: e.target.value }))} />
        <input className="campo" type="password" placeholder="Contraseña" autoComplete="current-password" value={login.password} onChange={(e) => setLogin((l) => ({ ...l, password: e.target.value }))} />
        {login.error && <p className="text-sm font-bold text-c1">{login.error}</p>}
        <button className="boton bg-c1 text-white" disabled={login.enviando || !login.email || !login.password}>Entrar</button>
      </form>
    );
  }

  if (!datos) {
    return (
      <div className="mx-auto max-w-sm p-8 text-center">
        <p className="font-bold text-c1">{error || "No se pudo cargar."}</p>
        <button className="boton mt-4 border border-borde" onClick={salir}>Cerrar sesión</button>
      </div>
    );
  }

  const tema = { "--c1": datos.r.color_1, "--c2": datos.r.color_2, "--c3": datos.r.color_3 } as CSSProperties;
  const vistas = VISTAS_POR_ROL[datos.yo.rol];
  const porCocinar = datos.pedidos.filter((p) => ["nuevo", "preparando"].includes(p.estado)).length;
  const porConfirmar = datos.pedidos.filter((p) => p.estado === "esperando_pago").length;

  return (
    <div style={tema} className="mx-auto max-w-5xl pb-10">
      <header className="sticky top-0 z-20 border-b border-borde bg-fondo/95 backdrop-blur">
        <div className="flex items-center justify-between px-4 py-3">
          <div>
            <p className="font-script text-2xl leading-none">{datos.r.nombre}</p>
            <p className="text-xs text-texto/60">{ETIQUETA_ROL[datos.yo.rol]}{datos.yo.nombre && datos.yo.nombre.toLowerCase() !== ETIQUETA_ROL[datos.yo.rol].toLowerCase() ? ` · ${datos.yo.nombre}` : ""}</p>
          </div>
          <div className="flex items-center gap-3">
            {api.demo && (
              <button className="rounded-full bg-c3/15 px-3 py-1 text-xs font-extrabold text-c3"
                onClick={() => { if (confirm("¿Borrar todos los pedidos de prueba y reiniciar el demo?")) api.reiniciarDemo?.(); }}>
                DEMO · reiniciar
              </button>
            )}
            <button className="text-sm font-bold text-texto/60" onClick={salir}>Salir</button>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-2">
          {vistas.map((v) => (
            <button key={v} onClick={() => setVista(v)} className={`relative shrink-0 rounded-full px-4 py-2 text-sm font-extrabold ${vista === v ? "bg-c1 text-white" : "bg-tarjeta text-texto/70"}`}>
              {v === "domicilios" && datos.yo.rol !== "domiciliario" ? "Domicilios y recoger" : TITULO[v]}
              {v === "cocina" && porCocinar > 0 && <span className="ml-1.5 rounded-full bg-c3 px-1.5 text-xs text-black">{porCocinar}</span>}
              {v === "domicilios" && porConfirmar > 0 && <span className="ml-1.5 rounded-full bg-c3 px-1.5 text-xs text-black">{porConfirmar}</span>}
            </button>
          ))}
        </nav>
      </header>

      <main className="p-4">
        {vista === "mesas" && <Mesas datos={datos} actualizar={actualizar} recargar={cargar} />}
        {vista === "cocina" && <Cocina datos={datos} actualizar={actualizar} />}
        {vista === "domicilios" && <Domicilios datos={datos} actualizar={actualizar} />}
        {vista === "menu" && <MenuAdmin datos={datos} recargar={cargar} />}
      </main>
    </div>
  );
}
