// Modo demo: todo se guarda en el navegador (localStorage). Sirve para mostrar el diseño y el flujo
// sin base de datos. Las pestañas del mismo navegador se sincronizan entre sí.
import type { CuentaMesa, Item, Miembro, PedidoConItems, Producto, Restaurante, Categoria } from "@/lib/tipos";
import type { Backend, Cambios, LineaEnvio, Vista } from "./tipos";
import { ruta } from "@/lib/ruta";

const KEY = "catrina-demo-v12";
const ROL_KEY = "catrina-demo-rol";

type Almacen = { r: Restaurante; categorias: Categoria[]; productos: Producto[]; pedidos: PedidoConItems[]; equipo: Miembro[]; seq: number; mesas: { mesa: number; llamando: boolean }[] };

const uid = () => (globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);

function semilla(): Almacen {
  const r: Restaurante = {
    id: "demo-r", slug: "lacatrina", nombre: "La Catrina", subtitulo: "Taquería",
    horario_texto: "Martes a sábado · 6:50 p. m. hasta agotar existencias",
    pedidos_activos: true, costo_domicilio: 4000, whatsapp: "573000000000",
    datos_pago: "Nequi 300 000 0000 · a nombre de La Catrina Taquería", mesas: 8,
    color_1: "#d91b60", color_2: "#2a9d5c", color_3: "#f2a93b",
  };
  const categorias: Categoria[] = [
    { id: "c1", nombre: "Tacos", icono: "taco", orden: 1 },
    { id: "c2", nombre: "Burritos", icono: "burrito", orden: 2 },
    { id: "c3", nombre: "Antojos", icono: "llama", orden: 3 },
  ];
  const p = (id: string, cat: string, nombre: string, descripcion: string, precio: number, orden: number): Producto =>
    ({ id, categoria_id: cat, nombre, descripcion, precio, imagen_url: null, destacado: false, disponible: true, orden });
  const productos = [
    { ...p("p1", "c1", "Taco individual de birria", "Birria de res jugosa en tortilla dorada con queso, cebolla y cilantro.", 6500, 1), imagen_url: ruta("/img/taco-birria-recorte.webp") },
    { ...p("p2", "c1", "Tacos de birria x3", "Tres tacos de birria para acompañar con consomé.", 18000, 2), imagen_url: ruta("/img/tacos-birria-x3-recorte.webp") },
    { ...p("p3", "c1", "Taco individual de pollo", "Pollo desmechado con salsa verde, cebolla morada y cilantro.", 7000, 3), imagen_url: ruta("/img/taco-pollo-recorte.webp") },
    { ...p("p4", "c1", "Tacos de pollo x3", "Tres tacos de pollo desmechado con cebolla morada, y salsa verde y roja para acompañar.", 19000, 4), imagen_url: ruta("/img/tacos-pollo-x3-recorte.webp") },
    { ...p("p5", "c2", "Burritos mixtos", "Tortilla grande rellena de carne, pollo, arroz, frijol negro y queso fundido.", 13000, 1), imagen_url: ruta("/img/burrito-mixto-recorte.webp") },
    { ...p("p6", "c2", "Mega burrito mixto", "La versión gigante, desbordando carne, pollo, arroz, frijol y queso fundido.", 20000, 2), imagen_url: ruta("/img/mega-burrito-recorte.webp") },
    { ...p("p7", "c3", "Quesadillas", "Tortilla dorada con queso fundido y relleno, con crema y salsa pico de gallo.", 18000, 1), imagen_url: ruta("/img/quesadillas-recorte.webp") },
    { ...p("p8", "c3", "Birriamen", "Ramen en caldo rojo de birria con carne deshebrada, cebolla morada, cilantro y chile.", 10000, 2), imagen_url: ruta("/img/birriamen-recorte.webp") },
    { ...p("p9", "c3", "Dorichingon", "Doritos cargados con carne, queso derretido, guacamole, crema, pico de gallo y jalapeños.", 10000, 3), imagen_url: ruta("/img/dorichingon-recorte.webp") },
    { ...p("p10", "c3", "Meronachos", "Nachos gratinados con queso, guacamole, pico de gallo, crema y jalapeños.", 18000, 4), imagen_url: ruta("/img/meronachos-recorte.webp") },
  ];
  for (const id of ["p1", "p6", "p8"]) productos.find((x) => x.id === id)!.destacado = true;
  const equipo: Miembro[] = [
    { id: "m-d1", user_id: "u-d1", nombre: "Carlos", rol: "domiciliario" },
    { id: "m-d2", user_id: "u-d2", nombre: "Andrea", rol: "domiciliario" },
  ];
  return { r, categorias, productos, pedidos: [], equipo, seq: 0, mesas: [] };
}

function leer(): Almacen {
  try {
    const s = localStorage.getItem(KEY);
    if (s) {
      const a = JSON.parse(s) as Almacen;
      const sem = semilla();
      const base = sem.productos;
      a.equipo = sem.equipo;
      a.mesas ??= [];
      a.r.color_1 = sem.r.color_1; a.r.color_2 = sem.r.color_2; a.r.color_3 = sem.r.color_3;
      for (const c of a.categorias) c.icono = sem.categorias.find((x) => x.id === c.id)?.icono ?? "";
      // El contenido del menú (fotos y descripciones) siempre viene del código; los pedidos y la disponibilidad se conservan
      for (const p of a.productos) {
        const b = base.find((x) => x.id === p.id);
        if (b) { p.imagen_url = b.imagen_url; p.descripcion = b.descripcion; p.destacado = b.destacado; }
      }
      return a;
    }
  } catch { /* datos dañados: se reinicia */ }
  const nuevo = semilla();
  localStorage.setItem(KEY, JSON.stringify(nuevo));
  return nuevo;
}

const oyentes = new Set<() => void>();
function guardar(a: Almacen) {
  localStorage.setItem(KEY, JSON.stringify(a));
  oyentes.forEach((f) => f());
}

const PUEDE_PAGO = ["contraentrega", "transferencia"];

function armarItems(a: Almacen, lineas: LineaEnvio[], pedidoId: string, ronda: number): Item[] {
  if (!lineas.length) throw new Error("El pedido está vacío.");
  return lineas.map((l) => {
    const prod = a.productos.find((p) => p.id === l.id);
    if (!prod) throw new Error("Producto no encontrado");
    if (!prod.disponible) throw new Error(`"${prod.nombre}" está agotado`);
    if (!(l.cantidad >= 1 && l.cantidad <= 50)) throw new Error("Cantidad inválida");
    return { id: uid(), pedido_id: pedidoId, nombre: prod.nombre, precio: prod.precio, cantidad: l.cantidad, nota: (l.nota ?? "").slice(0, 120), ronda };
  });
}
const sumar = (items: Item[]) => items.reduce((s, i) => s + i.precio * i.cantidad, 0);

const pedidoAbierto = (a: Almacen, mesa: number) => a.pedidos.find((x) => x.tipo === "mesa" && x.mesa === mesa && !x.cerrado);
const mesaAbierta = (a: Almacen, mesa: number) => a.mesas.some((m) => m.mesa === mesa) || !!pedidoAbierto(a, mesa);

/** Suma una ronda a la cuenta de la mesa (la crea si no existe) y deja la mesa abierta. */
function agregarRonda(a: Almacen, mesa: number, lineas: LineaEnvio[]) {
  if (!(mesa >= 1 && mesa <= a.r.mesas)) throw new Error("Mesa inválida");
  let p = pedidoAbierto(a, mesa);
  const ronda = (p?.ronda ?? 0) + 1;
  const id = p?.id ?? uid();
  const items = armarItems(a, lineas, id, ronda); // valida antes de tocar nada
  if (p) {
    p.ronda = ronda;
    if (p.estado === "listo" || p.estado === "entregado") p.estado = "nuevo";
  } else {
    p = {
      id, numero: ++a.seq, tipo: "mesa", mesa, estado: "nuevo", pago: null, pago_confirmado: false,
      cliente_nombre: null, cliente_telefono: null, cliente_direccion: null, cliente_referencia: null, notas: null,
      costo_domicilio: 0, subtotal: 0, total: 0, domiciliario_id: null, cerrado: false, ronda: 1,
      creado: new Date().toISOString(), items: [],
    };
    a.pedidos.push(p);
  }
  p.items.push(...items);
  p.subtotal = p.total = sumar(p.items);
  if (!a.mesas.some((m) => m.mesa === mesa)) a.mesas.push({ mesa, llamando: false });
}

export const backendDemo: Backend = {
  demo: true,

  async getCatalogo(slug) {
    const a = leer();
    return slug === a.r.slug ? { r: a.r, categorias: a.categorias, productos: a.productos } : null;
  },

  async crearPedido(slug, f, lineas) {
    const a = leer();
    if (slug !== a.r.slug) throw new Error("Restaurante no encontrado");
    if (!a.r.pedidos_activos) throw new Error("Por ahora no estamos recibiendo pedidos.");
    if (!PUEDE_PAGO.includes(f.pago)) throw new Error("Forma de pago inválida");
    const recoger = f.entrega === "recoger";
    if (!f.nombre.trim() || (!recoger && !f.direccion.trim()) || f.telefono.replace(/\D/g, "").length < 7) throw new Error(recoger ? "Revisa tu nombre y teléfono." : "Revisa tu nombre, teléfono y dirección.");
    const id = uid();
    const items = armarItems(a, lineas, id, 1);
    const subtotal = sumar(items);
    const p: PedidoConItems = {
      id, numero: ++a.seq, tipo: recoger ? "recoger" : "domicilio", mesa: null,
      estado: f.pago === "transferencia" ? "esperando_pago" : "nuevo",
      pago: f.pago as "contraentrega" | "transferencia", pago_confirmado: false,
      cliente_nombre: f.nombre.trim(), cliente_telefono: f.telefono.trim(), cliente_direccion: recoger ? null : f.direccion.trim(),
      cliente_referencia: recoger ? null : f.referencia.trim(), notas: f.notas.trim(),
      costo_domicilio: recoger ? 0 : a.r.costo_domicilio, subtotal, total: subtotal + (recoger ? 0 : a.r.costo_domicilio),
      domiciliario_id: null, cerrado: false, ronda: 1, creado: new Date().toISOString(), items,
    };
    a.pedidos.push(p);
    guardar(a);
    return { id, token: "demo", numero: p.numero, total: p.total };
  },

  async verPedido(id) {
    const p = leer().pedidos.find((x) => x.id === id);
    if (!p) return null;
    const v: Vista = {
      numero: p.numero, tipo: p.tipo === "recoger" ? "recoger" : "domicilio", estado: p.estado, pago: p.pago ?? "contraentrega", pago_confirmado: p.pago_confirmado,
      subtotal: p.subtotal, costo_domicilio: p.costo_domicilio, total: p.total,
      items: p.items.map((i) => ({ nombre: i.nombre, cantidad: i.cantidad, precio: i.precio, nota: i.nota })),
    };
    return v;
  },

  async entrar() { throw new Error("En modo demo elige un rol."); },
  async entrarDemo(rol) { sessionStorage.setItem(ROL_KEY, rol); },
  async salir() { sessionStorage.removeItem(ROL_KEY); },

  async cargarStaff(slug) {
    const rol = sessionStorage.getItem(ROL_KEY) as Miembro["rol"] | null;
    if (!rol) return { estado: "sin_sesion" };
    const a = leer();
    if (slug !== a.r.slug) return { estado: "error", mensaje: "Restaurante no encontrado." };
    const nombres = { dueno: "Dueño", mesero: "Mesero", cocina: "Cocina", domiciliario: "Domiciliario" };
    const yo: Miembro = rol === "domiciliario" ? a.equipo[0] : { id: "m-yo", user_id: "u-yo", nombre: nombres[rol], rol };
    return { estado: "ok", datos: { r: a.r, mesasAbiertas: a.mesas, yo, categorias: a.categorias, productos: a.productos, pedidos: a.pedidos, equipo: a.equipo } };
  },

  async actualizarPedido(id, cambios: Cambios) {
    const a = leer();
    const p = a.pedidos.find((x) => x.id === id);
    if (!p) throw new Error("Pedido no encontrado");
    Object.assign(p, cambios);
    if (cambios.pago_confirmado && p.estado === "esperando_pago") p.estado = "nuevo";
    guardar(a);
  },

  async agregarAMesa(_restauranteId, mesa, lineas) {
    const a = leer();
    agregarRonda(a, mesa, lineas);
    guardar(a);
  },

  async abrirMesa(_restauranteId, mesa) {
    const a = leer();
    if (!(mesa >= 1 && mesa <= a.r.mesas)) throw new Error("Mesa inválida");
    if (!mesaAbierta(a, mesa)) a.mesas.push({ mesa, llamando: false });
    guardar(a);
  },

  async cerrarMesa(_restauranteId, mesa) {
    const a = leer();
    for (const p of a.pedidos) if (p.tipo === "mesa" && p.mesa === mesa && !p.cerrado) p.cerrado = true;
    a.mesas = a.mesas.filter((m) => m.mesa !== mesa);
    guardar(a);
  },

  async atenderLlamado(_restauranteId, mesa) {
    const a = leer();
    const m = a.mesas.find((x) => x.mesa === mesa);
    if (m) m.llamando = false;
    guardar(a);
  },

  async getCuentaMesa(slug, mesa): Promise<CuentaMesa | null> {
    const a = leer();
    if (slug !== a.r.slug) return null;
    const p = pedidoAbierto(a, mesa);
    const m = a.mesas.find((x) => x.mesa === mesa);
    return {
      abierta: !!m || !!p, llamando: m?.llamando ?? false,
      estado: p?.estado ?? null, ronda: p?.ronda ?? 0, total: p?.total ?? 0,
      items: (p?.items ?? []).map((i) => ({ nombre: i.nombre, cantidad: i.cantidad, precio: i.precio, nota: i.nota, ronda: i.ronda })),
    };
  },

  async pedirEnMesa(slug, mesa, lineas) {
    const a = leer();
    if (slug !== a.r.slug) throw new Error("Restaurante no encontrado");
    if (!mesaAbierta(a, mesa)) throw new Error("Tu mesa aún no está abierta. Pídele al mesero que la abra.");
    agregarRonda(a, mesa, lineas);
    guardar(a);
  },

  async llamarMesero(slug, mesa) {
    const a = leer();
    if (slug !== a.r.slug) throw new Error("Restaurante no encontrado");
    const m = a.mesas.find((x) => x.mesa === mesa);
    if (m) m.llamando = true;
    guardar(a);
  },

  async setDisponible(productoId, valor) {
    const a = leer();
    const prod = a.productos.find((x) => x.id === productoId);
    if (prod) prod.disponible = valor;
    guardar(a);
  },

  async configurar(_restauranteId, cambios) {
    const a = leer();
    Object.assign(a.r, cambios);
    guardar(a);
  },

  suscribir(_restauranteId, alCambiar) {
    oyentes.add(alCambiar);
    const enOtraPestana = (e: StorageEvent) => { if (e.key === KEY) alCambiar(); };
    window.addEventListener("storage", enOtraPestana);
    return () => { oyentes.delete(alCambiar); window.removeEventListener("storage", enOtraPestana); };
  },

  reiniciarDemo() {
    localStorage.removeItem(KEY);
    oyentes.forEach((f) => f());
  },
};
