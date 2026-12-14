"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/datos";
import { pesos } from "@/lib/formato";
import { ruta } from "@/lib/ruta";
import { Calavera, IconoCategoria } from "@/components/Iconos";
import { Armchair, Bike, GalleryHorizontal, List, Receipt, Search, Star, Store, X } from "lucide-react";
import type { Categoria, CuentaMesa, Producto, Restaurante } from "@/lib/tipos";
import VisorFoto from "./VisorFoto";
import Bienvenida from "./Bienvenida";
import Carrusel from "./Carrusel";
import { HojaCuenta, HojaPedidoMesa, estadoRonda } from "./HojasMesa";

type Props = { restaurante: Restaurante; categorias: Categoria[]; productos: Producto[]; mesa?: number };

// La bienvenida sale una vez cada vez que se abre la app; al volver desde el seguimiento del pedido no se repite.
let introVista = false;

export default function Catalogo({ restaurante: r, categorias, productos, mesa }: Props) {
  const router = useRouter();
  const [carrito, setCarrito] = useState<Record<string, number>>({});
  const [abierto, setAbierto] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  // Pedido en mesa (QR): notas por producto, cuenta de la mesa y qué hoja está abierta
  const [notas, setNotas] = useState<Record<string, string>>({});
  const [cuenta, setCuenta] = useState<CuentaMesa | null>(null);
  const [verCuenta, setVerCuenta] = useState(false);
  const [categoria, setCategoria] = useState("todos");
  const [vista, setVista] = useState<"lista" | "carrusel">("lista");

  // Logo flotante: empieza grande en el encabezado y, al bajar, viaja hasta la esquina del buscador
  const logoHeroRef = useRef<HTMLDivElement>(null);
  const logoEsquinaRef = useRef<HTMLDivElement>(null);
  const logoFlotanteRef = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (r.slug !== "lacatrina") return;
    let raf = 0;
    const mover = () => {
      raf = 0;
      const a = logoHeroRef.current, b = logoEsquinaRef.current, el = logoFlotanteRef.current;
      if (!a || !b || !el) return;
      const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, window.scrollY / (ra.height * 0.8)));
      const e = p * p * (3 - 2 * p);
      const l = (x: number, y: number) => x + (y - x) * e;
      el.style.width = `${l(ra.width, rb.width)}px`;
      el.style.height = `${l(ra.height, rb.height)}px`;
      el.style.transform = `translate(${l(ra.left, rb.left)}px, ${l(ra.top, rb.top)}px)`;
      el.style.opacity = "1";
    };
    const pedir = () => { if (!raf) raf = requestAnimationFrame(mover); };
    mover();
    window.addEventListener("scroll", pedir, { passive: true });
    window.addEventListener("resize", pedir);
    return () => { window.removeEventListener("scroll", pedir); window.removeEventListener("resize", pedir); if (raf) cancelAnimationFrame(raf); };
  }, [r.slug]);
  const [busqueda, setBusqueda] = useState("");
  const [intro, setIntro] = useState<"on" | "saliendo" | "off">(r.slug === "lacatrina" && !introVista ? "on" : "off");
  const [entrega, setEntrega] = useState<"domicilio" | "recoger">("domicilio");
  const [visor, setVisor] = useState<{ p: Producto; origen: HTMLElement } | null>(null);
  const [fueAbierta, setFueAbierta] = useState(false); // la mesa estuvo abierta y luego se cerró
  const [form, setForm] = useState({ nombre: "", telefono: "", direccion: "", referencia: "", notas: "", pago: "contraentrega" });

  useEffect(() => {
    if (intro === "off") return;
    const anterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = anterior; };
  }, [intro]);

  const entrarAlMenu = () => {
    setIntro("saliendo");
    // Mientras la cortina sube, el menu ya queda empezando desde el buscador hacia abajo
    requestAnimationFrame(() => {
      const b = document.getElementById("buscador-menu");
      // offsetTop no cambia con la animacion (translate/scale) del fondo, a diferencia de getBoundingClientRect
      let y = 0;
      for (let e: HTMLElement | null = b; e; e = e.offsetParent as HTMLElement | null) y += e.offsetTop;
      if (b) window.scrollTo({ top: y, behavior: "instant" });
    });
    setTimeout(() => { introVista = true; setIntro("off"); }, 900);
  };

  const lineas = useMemo(
    () => productos.filter((p) => carrito[p.id] > 0).map((p) => ({ p, cant: carrito[p.id] })),
    [productos, carrito],
  );
  const cantidadTotal = lineas.reduce((s, l) => s + l.cant, 0);
  const subtotal = lineas.reduce((s, l) => s + l.p.precio * l.cant, 0);
  const envio = entrega === "domicilio" ? r.costo_domicilio : 0;
  const total = subtotal + envio;

  const q = busqueda.trim().toLowerCase();
  const coincide = (p: Producto) => !q || p.nombre.toLowerCase().includes(q) || p.descripcion.toLowerCase().includes(q);
  const secciones = categorias
    .filter((c) => categoria === "todos" || categoria === c.id)
    .map((c) => ({ c, items: productos.filter((p) => p.categoria_id === c.id && coincide(p)) }))
    .filter((s) => s.items.length > 0);

  useEffect(() => {
    if (!mesa) return;
    let vivo = true;
    const traer = () => api.getCuentaMesa(r.slug, mesa).then((c) => { if (vivo) { setCuenta(c); if (c?.abierta) setFueAbierta(true); } }, () => {});
    traer();
    const t = setInterval(traer, 5000);
    return () => { vivo = false; clearInterval(t); };
  }, [r.slug, mesa]);

  const refrescarCuenta = async () => {
    if (!mesa) return;
    const c = await api.getCuentaMesa(r.slug, mesa);
    setCuenta(c);
    if (c?.abierta) setFueAbierta(true);
  };
  // En mesa solo se puede pedir si el mesero abrió la mesa; a domicilio, si el restaurante recibe pedidos
  const puedePedir = mesa ? cuenta?.abierta === true : r.pedidos_activos;

  const textoBoton = mesa ? `Pedir en Mesa ${mesa}` : "Continuar con el pedido";

  const cambiar = (id: string, delta: number) =>
    setCarrito((c) => {
      const n = Math.max(0, Math.min(50, (c[id] ?? 0) + delta));
      const copia = { ...c };
      if (n === 0) delete copia[id]; else copia[id] = n;
      return copia;
    });

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function enviar() {
    setError("");
    const sinDireccion = entrega === "domicilio" && !form.direccion.trim();
    if (!form.nombre.trim() || sinDireccion || form.telefono.replace(/\D/g, "").length < 7) {
      setError(entrega === "domicilio" ? "Completa tu nombre, teléfono y dirección." : "Completa tu nombre y teléfono.");
      return;
    }
    setEnviando(true);
    try {
      const res = await api.crearPedido(r.slug, { ...form, entrega }, lineas.map((l) => ({ id: l.p.id, cantidad: l.cant, nota: "" })));
      router.push(`/${r.slug}/pedido?id=${res.id}&t=${res.token}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo enviar el pedido.");
      setEnviando(false);
    }
  }

  const selectorEntrega = (
    <div role="radiogroup" aria-label="Tipo de entrega" className="grid grid-cols-2 gap-1.5 rounded-2xl bg-fondo p-1">
      {([
        { v: "domicilio", t: "Domicilio", d: pesos(r.costo_domicilio), Icono: Bike },
        { v: "recoger", t: "Recoger", d: "En el local · sin costo", Icono: Store },
      ] as const).map(({ v, t, d, Icono }) => (
        <button key={v} type="button" role="radio" aria-checked={entrega === v} onClick={() => setEntrega(v)}
          className={`flex min-h-[52px] flex-col items-center justify-center rounded-xl px-2 py-1.5 text-center transition ${entrega === v ? "bg-c1 text-white shadow-md" : "text-texto/70 hover:text-texto"}`}>
          <span className="inline-flex items-center gap-1.5 text-sm font-extrabold"><Icono size={15} aria-hidden /> {t}</span>
          <span className={`text-[11px] ${entrega === v ? "text-white/80" : "text-texto/50"}`}>{d}</span>
        </button>
      ))}
    </div>
  );

  const tema = { "--c1": r.color_1, "--c2": r.color_2, "--c3": r.color_3 } as CSSProperties;

  return (
    <>
      {/* Fuera del contenedor animado: si no, su transform rompe el position: fixed */}
      {intro !== "off" && <Bienvenida saliendo={intro === "saliendo"} onEntrar={entrarAlMenu} />}
    <div style={tema} className={`mx-auto max-w-2xl pb-44 lg:max-w-6xl lg:pb-28 ${intro !== "off" ? "intro-fondo" : ""} ${intro === "on" ? "intro-espera" : ""}`}>
      {/* Encabezado */}
      <header className="relative text-center">
        {r.slug === "lacatrina" ? (
          // Banner con el logo y la ambientación (solo La Catrina por ahora; luego será un campo por restaurante)
          <h1 className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={ruta("/img/banner-catrina-sin-logo.webp")} alt={`${r.nombre} ${r.subtitulo}`} className="h-[22rem] w-full object-cover object-center sm:h-[26rem] lg:h-[33rem]" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[30%] bg-gradient-to-t from-fondo via-fondo/75 to-transparent" />
            <div ref={logoHeroRef} aria-hidden className="pointer-events-none absolute left-1/2 top-[44%] aspect-[864/840] w-[min(68vw,17rem)] -translate-x-1/2 -translate-y-1/2 sm:w-[19rem] lg:w-[25rem]" />
          </h1>
        ) : (
          <div className="px-6 pt-8">
            <h1 className="font-script text-6xl leading-none text-white drop-shadow sm:text-7xl">{r.nombre}</h1>
            <p className="mt-1 text-sm font-extrabold uppercase tracking-[0.5em] text-c2">{r.subtitulo}</p>
          </div>
        )}
        <div className={`relative px-6 pb-6 ${r.slug === "lacatrina" ? "-mt-16 pt-0" : "pt-3"}`}>
          <p className="mx-auto mt-2 max-w-xs text-sm font-semibold text-texto/85">{r.horario_texto}</p>
          {mesa && (
            <p className="mx-auto mt-3 inline-flex items-center gap-2 rounded-full border border-c2 bg-fondo/70 px-4 py-1.5 text-sm font-extrabold text-c2">
              <Armchair size={16} aria-hidden /> Estás en la Mesa {mesa}
            </p>
          )}
          {!mesa && !r.pedidos_activos && (
            <p className="mx-auto mt-4 max-w-xs rounded-xl bg-c1/15 px-4 py-2 text-sm font-bold text-c1">
              Por ahora no estamos recibiendo pedidos.
            </p>
          )}
        </div>
      </header>

      {mesa && cuenta && !cuenta.abierta && (
        <p className="mx-4 mb-3 rounded-xl bg-c3/15 px-4 py-3 text-sm font-bold text-c3">
          {fueAbierta
            ? "Tu mesa se cerró. Gracias por visitarnos, vuelve pronto."
            : "Pídele al mesero que abra tu mesa para poder pedir. Mientras tanto, puedes ver el menú."}
        </p>
      )}
      {mesa && cuenta?.abierta && cuenta.items.length > 0 && (
        <button onClick={() => setVerCuenta(true)} className="mx-4 mb-3 flex w-[calc(100%-2rem)] items-center justify-between gap-3 rounded-2xl border border-c2/60 bg-c2/10 px-4 py-3 text-left">
          <span className="inline-flex items-center gap-2 text-sm font-extrabold text-c2">
            <Receipt size={18} aria-hidden /> Ronda {cuenta.ronda} · {estadoRonda(cuenta.estado)}
          </span>
          <span className="text-sm font-extrabold text-c3">Ver cuenta · {pesos(cuenta.total)}</span>
        </button>
      )}

      {/* Categorías y buscador */}
      <div id="buscador-menu" className="sticky top-0 z-20 border-b border-borde bg-fondo/90 backdrop-blur">
        <div className="flex items-center gap-2 px-4 py-3 lg:justify-end lg:px-6">
          <div role="group" aria-label="Forma de ver el menú" className="flex shrink-0 rounded-full bg-tarjeta p-1">
            {([["lista", "Lista", List], ["carrusel", "Carrusel", GalleryHorizontal]] as const).map(([id, nombre, Icono]) => (
              <button key={id} aria-pressed={vista === id} aria-label={nombre} title={nombre} onClick={() => setVista(id)}
                className={`flex h-9 w-10 items-center justify-center rounded-full transition ${vista === id ? "bg-c1 text-white" : "text-texto/60 hover:text-texto"}`}>
                <Icono size={18} aria-hidden />
              </button>
            ))}
          </div>
          <div className="relative min-w-0 flex-1 lg:w-80 lg:flex-none">
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-texto/50" aria-hidden />
            <input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar tacos, birria, nachos…"
              aria-label="Buscar en el menú"
              className="min-h-[42px] w-full rounded-full bg-tarjeta py-1.5 pl-10 pr-[5.5rem] text-sm placeholder:text-texto/40 focus:outline-none focus:ring-1 focus:ring-c1/70" />
            {r.slug === "lacatrina" && (
              <div ref={logoEsquinaRef} aria-hidden className="pointer-events-none absolute -right-1 top-0 h-[78px]" style={{ aspectRatio: "864 / 840" }} />
            )}
            {busqueda && (
              <button onClick={() => setBusqueda("")} aria-label="Limpiar búsqueda" className="absolute right-[5.2rem] top-1/2 -translate-y-1/2 p-1 text-texto/60">
                <X size={15} />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="lg:grid lg:grid-cols-12 lg:items-start lg:gap-8 lg:px-6">
        {/* Menú */}
        <main className="space-y-8 px-4 pt-5 lg:col-span-8 lg:px-0">
          {secciones.length === 0 && (
            <div className="rounded-2xl border border-borde bg-tarjeta p-8 text-center">
              <p className="font-bold">Sin resultados para «{busqueda}»</p>
              <p className="mt-1 text-sm text-texto/60">Prueba con birria, pollo, burrito o nachos.</p>
              <button className="boton mt-4 bg-c1 text-white" onClick={() => { setBusqueda(""); setCategoria("todos"); }}>Mostrar todo el menú</button>
            </div>
          )}
          {secciones.map(({ c, items }) => (
            <section key={c.id} id={`cat-${c.id}`}>
              <h2 className="mb-3 flex items-center gap-2 font-titulo text-2xl text-c1">
                <Calavera nombre={c.icono} size={26} className="shrink-0" />
                {c.nombre} <span className="text-xs font-semibold text-texto/50">({items.length})</span>
              </h2>
              {vista === "carrusel" ? (
                <Carrusel key={c.id} items={items} icono={c.icono} carrito={carrito} puedePedir={!!puedePedir} cambiar={cambiar}
                  onFoto={(p, origen) => setVisor({ p, origen })} />
              ) : (
              <div className="grid gap-3 lg:grid-cols-2">
                {items.map((p) => {
                  const cant = carrito[p.id] ?? 0;
                  const recorte = !!p.imagen_url?.endsWith("-recorte.webp");
                  return (
                    <article key={p.id} className={`flex gap-3 rounded-2xl bg-tarjeta transition hover:bg-white/[0.04] ${recorte ? "" : "overflow-hidden"} ${!p.disponible ? "opacity-50" : ""}`}>
                      <div className={`group relative flex min-h-[104px] w-[104px] shrink-0 items-center justify-center self-stretch lg:w-32 ${recorte ? "" : "overflow-hidden bg-gradient-to-br from-c1/30 to-c2/30"}`}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {p.imagen_url ? <img src={p.imagen_url} alt={p.nombre} loading="lazy" className={recorte ? "pointer-events-none absolute -left-4 top-1/2 z-10 w-[128px] -translate-y-1/2 max-w-none drop-shadow-[0_10px_14px_rgba(0,0,0,0.6)] transition duration-300 group-hover:scale-105 lg:w-[150px]" : "h-full w-full object-cover transition duration-300 group-hover:scale-105"} /> : <IconoCategoria nombre={c.icono} size={34} className="text-c3/80" />}
                        {p.imagen_url && (
                          <button type="button" aria-label={`Ver foto de ${p.nombre}`} className="absolute inset-0 cursor-zoom-in"
                            onClick={(e) => setVisor({ p, origen: e.currentTarget.parentElement as HTMLElement })} />
                        )}
                      </div>
                      <div className="flex min-w-0 flex-1 flex-col py-3 pr-3">
                        <h3 className="flex items-center gap-1.5 font-extrabold leading-tight">
                          {p.nombre}
                          {p.destacado && <Star size={14} className="shrink-0 fill-c3 text-c3" aria-label="Favorito de la casa" />}
                        </h3>
                        <p className="mt-0.5 line-clamp-2 text-xs text-texto/60">{p.descripcion}</p>
                        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                          <span className="font-extrabold text-c3">{pesos(p.precio)}</span>
                          {!p.disponible ? (
                            <span className="text-xs font-bold text-texto/60">Agotado</span>
                          ) : cant === 0 ? (
                            <button className="boton !min-h-[44px] !px-5 bg-c1 text-sm text-white" onClick={() => cambiar(p.id, 1)} disabled={!puedePedir}>
                              Agregar
                            </button>
                          ) : (
                            <div className="flex min-h-[44px] items-center gap-1.5 rounded-full border border-c1/60 bg-fondo px-1.5">
                              <button aria-label="Quitar uno" className="h-9 w-9 rounded-full bg-white/10 text-lg font-bold" onClick={() => cambiar(p.id, -1)}>−</button>
                              <span className="w-5 text-center font-extrabold">{cant}</span>
                              <button aria-label="Agregar uno" className="h-9 w-9 rounded-full bg-c1 text-lg font-bold text-white" onClick={() => cambiar(p.id, 1)}>+</button>
                            </div>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
              )}
            </section>
          ))}
        </main>

        {/* Pedido fijo a la derecha (solo computador) */}
        <aside className="hidden lg:sticky lg:top-24 lg:col-span-4 lg:block lg:pt-5">
          <div className="overflow-hidden rounded-2xl bg-tarjeta">
            <div className="flex items-baseline justify-between border-b border-borde px-5 py-4">
              <h2 className="font-titulo text-xl text-c3">Tu pedido</h2>
              <span className="text-xs text-texto/60">{cantidadTotal} {cantidadTotal === 1 ? "producto" : "productos"}</span>
            </div>
            <div className="px-5 pb-5">
            {lineas.length === 0 ? (
              <p className="py-8 text-center text-sm text-texto/60">Toca <span className="font-bold text-c1">Agregar</span> en cualquier plato para armar tu pedido.</p>
            ) : (
              <>
                <ul className="divide-y divide-borde">
                  {lineas.map(({ p, cant }) => (
                    <li key={p.id} className="flex items-center justify-between gap-2 py-2.5">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold">{p.nombre}</p>
                        <p className="text-xs font-bold text-c3">{pesos(p.precio * cant)}</p>
                      </div>
                      <div className="flex items-center gap-1.5 rounded-full border border-borde bg-fondo p-1">
                        <button aria-label="Quitar uno" className="h-7 w-7 rounded-full font-bold hover:bg-white/10" onClick={() => cambiar(p.id, -1)}>−</button>
                        <span className="w-4 text-center text-sm font-extrabold">{cant}</span>
                        <button aria-label="Agregar uno" className="h-7 w-7 rounded-full bg-c1 font-bold text-white" onClick={() => cambiar(p.id, 1)}>+</button>
                      </div>
                    </li>
                  ))}
                </ul>
                {!mesa && <div className="mt-3">{selectorEntrega}</div>}
                <div className="mt-3 space-y-1 border-t border-borde pt-3 text-sm">
                  <div className="flex justify-between text-texto/70"><span>Subtotal</span><span>{pesos(subtotal)}</span></div>
                  {!mesa && entrega === "domicilio" && <div className="flex justify-between text-texto/70"><span>Domicilio</span><span>{pesos(r.costo_domicilio)}</span></div>}
                  <div className="flex justify-between text-lg font-extrabold text-c3"><span>Total</span><span>{pesos(mesa ? subtotal : total)}</span></div>
                </div>
                <button className="boton mt-4 w-full bg-c1 text-white" onClick={() => setAbierto(true)} disabled={!puedePedir}>{textoBoton}</button>
              </>
            )}
            </div>
          </div>
        </aside>
      </div>

      {visor && (
        <VisorFoto producto={visor.p} origen={visor.origen} cant={carrito[visor.p.id] ?? 0} puedePedir={!!puedePedir}
          categoria={categorias.find((c) => c.id === visor.p.categoria_id)?.nombre ?? ""}
          onConfirmar={(n) => setCarrito((c) => ({ ...c, [visor.p.id]: n }))} onCerrar={() => setVisor(null)} />
      )}

      {r.slug === "lacatrina" && (
        <footer className="mt-10 px-6 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={ruta("/img/calavera-sombrero.webp")} alt="" aria-hidden className="mx-auto w-28 mix-blend-screen" />
          <p className="mt-2 text-xs text-texto/50">{r.nombre} {r.subtitulo} · {r.horario_texto}</p>
          <p className="mt-1 text-[10px] text-texto/30">Iconos: Iconaut, Griddy Icons, Streamline (CC BY 4.0) y Game-icons.net (CC BY 3.0)</p>
        </footer>
      )}

      {/* Abajo, flotando: barra del pedido (celular) y menú de categorías */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col items-center gap-2.5 px-4 pb-4">
        {cantidadTotal > 0 && !abierto && (
          <button onClick={() => setAbierto(true)} className="boton pointer-events-auto flex w-full max-w-md items-center justify-between bg-c1 text-white shadow-xl shadow-c1/30 lg:hidden">
            <span>Ver pedido · {cantidadTotal} {cantidadTotal === 1 ? "producto" : "productos"}</span>
            <span>{pesos(subtotal)}</span>
          </button>
        )}
      </div>

      {r.slug === "lacatrina" && (
        // eslint-disable-next-line @next/next/no-img-element
        <img ref={logoFlotanteRef} src={ruta("/img/medallon-catrina.webp")} alt="" aria-hidden
          className="pointer-events-none fixed left-0 top-0 z-[25] max-w-none object-cover opacity-0 drop-shadow-[0_8px_10px_rgba(0,0,0,0.65)]" />
      )}

      {/* Hoja de pedido */}
      {mesa && abierto && cuenta?.abierta && (
        <HojaPedidoMesa r={r} mesa={mesa} lineas={lineas} notas={notas}
          setNota={(id, v) => setNotas((n) => ({ ...n, [id]: v }))} cambiar={cambiar}
          onCerrar={() => setAbierto(false)}
          onEnviado={async () => { setCarrito({}); setNotas({}); setAbierto(false); await refrescarCuenta(); setVerCuenta(true); }} />
      )}
      {mesa && verCuenta && cuenta?.abierta && (
        <HojaCuenta mesa={mesa} cuenta={cuenta} onCerrar={() => setVerCuenta(false)}
          onLlamar={async () => { await api.llamarMesero(r.slug, mesa); await refrescarCuenta(); }} />
      )}

      {!mesa && abierto && (
        <div className="fixed inset-0 z-40 flex items-end bg-black/70" onClick={() => setAbierto(false)}>
          <div className="mx-auto max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-fondo p-5" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-titulo text-2xl text-c3">Tu pedido</h2>
              <button className="text-texto/60" onClick={() => setAbierto(false)} aria-label="Cerrar"><X size={26} /></button>
            </div>

            <ul className="divide-y divide-borde">
              {lineas.map(({ p, cant }) => (
                <li key={p.id} className="flex items-center justify-between gap-3 py-2">
                  <div className="min-w-0">
                    <p className="font-bold leading-tight">{p.nombre}</p>
                    <p className="text-xs text-texto/60">{pesos(p.precio)} c/u</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button className="h-7 w-7 rounded-full border border-borde font-bold" onClick={() => cambiar(p.id, -1)}>−</button>
                    <span className="w-4 text-center font-bold">{cant}</span>
                    <button className="h-7 w-7 rounded-full bg-c1 font-bold text-white" onClick={() => cambiar(p.id, 1)}>+</button>
                  </div>
                  <span className="w-20 text-right font-bold">{pesos(p.precio * cant)}</span>
                </li>
              ))}
            </ul>

            <div className="mt-4">{selectorEntrega}</div>

            <div className="mt-3 space-y-1 text-sm">
              <div className="flex justify-between text-texto/70"><span>Subtotal</span><span>{pesos(subtotal)}</span></div>
              {entrega === "domicilio" && <div className="flex justify-between text-texto/70"><span>Domicilio</span><span>{pesos(r.costo_domicilio)}</span></div>}
              <div className="flex justify-between text-lg font-extrabold text-c3"><span>Total</span><span>{pesos(total)}</span></div>
            </div>

            <h3 className="mb-2 mt-6 font-extrabold">{entrega === "domicilio" ? "¿A dónde lo llevamos?" : "¿Quién recoge?"}</h3>
            <div className="space-y-2">
              <input className="campo" placeholder="Tu nombre" value={form.nombre} onChange={set("nombre")} autoComplete="name" />
              <input className="campo" placeholder="Celular" inputMode="tel" value={form.telefono} onChange={set("telefono")} autoComplete="tel" />
              {entrega === "domicilio" && (
                <>
                  <input className="campo" placeholder="Dirección" value={form.direccion} onChange={set("direccion")} autoComplete="street-address" />
                  <input className="campo" placeholder="Barrio o referencia (opcional)" value={form.referencia} onChange={set("referencia")} />
                </>
              )}
              <textarea className="campo" rows={2} placeholder="Notas del pedido, por ejemplo: sin cebolla (opcional)" value={form.notas} onChange={set("notas")} />
            </div>

            <h3 className="mb-2 mt-5 font-extrabold">Forma de pago</h3>
            <div className="grid gap-2">
              {[
                { v: "contraentrega", t: entrega === "domicilio" ? "Pago contraentrega" : "Pago en el local", d: entrega === "domicilio" ? "Pagas en efectivo cuando llegue tu pedido." : "Pagas cuando recojas tu pedido." },
                { v: "transferencia", t: "Transferencia anticipada", d: "Transfieres y envías el comprobante. Despachamos al confirmar el pago." },
              ].map((o) => (
                <label key={o.v} className={`cursor-pointer rounded-xl border-2 p-3 ${form.pago === o.v ? "border-c2 bg-c2/10" : "border-borde"}`}>
                  <input type="radio" name="pago" className="sr-only" checked={form.pago === o.v} onChange={() => setForm((f) => ({ ...f, pago: o.v }))} />
                  <span className="block font-bold">{o.t}</span>
                  <span className="block text-xs text-texto/60">{o.d}</span>
                </label>
              ))}
            </div>
            {form.pago === "transferencia" && r.datos_pago && (
              <p className="mt-2 rounded-xl bg-c3/10 p-3 text-sm text-c3">{r.datos_pago}</p>
            )}

            {error && <p className="mt-4 rounded-xl bg-c1/15 p-3 text-sm font-bold text-c1">{error}</p>}
            <button className="boton mt-5 w-full bg-c1 text-lg text-white" onClick={enviar} disabled={enviando || !r.pedidos_activos}>
              {enviando ? "Enviando…" : `Hacer pedido · ${pesos(total)}`}
            </button>
          </div>
        </div>
      )}
    </div>
    </>
  );
}
