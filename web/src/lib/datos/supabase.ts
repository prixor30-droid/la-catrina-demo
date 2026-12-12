import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Categoria, CuentaMesa, Item, MesaAbierta, Miembro, Pedido, Producto, Restaurante } from "@/lib/tipos";
import type { Backend, Catalogo, Vista } from "./tipos";

let cliente: SupabaseClient | null = null;
function db(): SupabaseClient {
  if (!cliente) cliente = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "");
  return cliente;
}
const fallar = (e: { message: string } | null) => { if (e) throw new Error(e.message); };

export const backendSupabase: Backend = {
  demo: false,

  async getCatalogo(slug): Promise<Catalogo | null> {
    const { data: r } = await db().from("restaurantes").select("*").eq("slug", slug).maybeSingle();
    if (!r) return null;
    const [c, p] = await Promise.all([
      db().from("categorias").select("*").eq("restaurante_id", r.id).order("orden"),
      db().from("productos").select("*").eq("restaurante_id", r.id).order("orden"),
    ]);
    return { r: r as Restaurante, categorias: (c.data ?? []) as Categoria[], productos: (p.data ?? []) as Producto[] };
  },

  async crearPedido(slug, f, items) {
    const { data, error } = await db().rpc("crear_pedido_domicilio", {
      p_slug: slug, p_entrega: f.entrega, p_nombre: f.nombre, p_telefono: f.telefono, p_direccion: f.direccion,
      p_referencia: f.referencia, p_pago: f.pago, p_notas: f.notas, p_items: items,
    });
    fallar(error);
    return data;
  },

  async verPedido(id, token) {
    const { data, error } = await db().rpc("ver_pedido", { p_id: id, p_token: token });
    if (error || !data) return null;
    return data as Vista;
  },

  async getCuentaMesa(slug, mesa) {
    const { data, error } = await db().rpc("cuenta_mesa", { p_slug: slug, p_mesa: mesa });
    if (error || !data) return null;
    return data as CuentaMesa;
  },

  async pedirEnMesa(slug, mesa, items) {
    const { error } = await db().rpc("pedir_en_mesa", { p_slug: slug, p_mesa: mesa, p_items: items });
    fallar(error);
  },

  async llamarMesero(slug, mesa) {
    const { error } = await db().rpc("llamar_mesero", { p_slug: slug, p_mesa: mesa });
    fallar(error);
  },

  async abrirMesa(restauranteId, mesa) {
    const { error } = await db().rpc("abrir_mesa", { p_restaurante: restauranteId, p_mesa: mesa });
    fallar(error);
  },

  async cerrarMesa(restauranteId, mesa) {
    const { error } = await db().rpc("cerrar_mesa", { p_restaurante: restauranteId, p_mesa: mesa });
    fallar(error);
  },

  async atenderLlamado(restauranteId, mesa) {
    const { error } = await db().rpc("atender_llamado", { p_restaurante: restauranteId, p_mesa: mesa });
    fallar(error);
  },

  async entrar(email, password) {
    const { error } = await db().auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw new Error("Correo o contraseña incorrectos.");
  },

  async salir() { await db().auth.signOut(); },

  async cargarStaff(slug) {
    const { data: sesion } = await db().auth.getSession();
    if (!sesion.session) return { estado: "sin_sesion" };
    const { data: r } = await db().from("restaurantes").select("*").eq("slug", slug).maybeSingle();
    if (!r) return { estado: "error", mensaje: "Restaurante no encontrado." };
    const { data: yo } = await db().from("miembros").select("*").eq("restaurante_id", r.id).eq("user_id", sesion.session.user.id).maybeSingle();
    if (!yo) return { estado: "error", mensaje: "Tu usuario no tiene acceso a este restaurante." };

    const desde = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const [cats, prods, peds, equipo, abiertas] = await Promise.all([
      db().from("categorias").select("*").eq("restaurante_id", r.id).order("orden"),
      db().from("productos").select("*").eq("restaurante_id", r.id).order("orden"),
      db().from("pedidos").select("*").eq("restaurante_id", r.id)
        .or(`creado.gte.${desde},estado.not.in.(entregado,cancelado)`).order("creado", { ascending: true }),
      db().from("miembros").select("*").eq("restaurante_id", r.id),
      db().from("mesas_abiertas").select("mesa, llamando").eq("restaurante_id", r.id),
    ]);
    const pedidos = (peds.data ?? []) as Pedido[];
    let items: Item[] = [];
    if (pedidos.length) {
      const { data } = await db().from("pedido_items").select("*").in("pedido_id", pedidos.map((p) => p.id)).order("id");
      items = (data ?? []) as Item[];
    }
    return {
      estado: "ok",
      datos: {
        r: r as Restaurante,
        mesasAbiertas: (abiertas.data ?? []) as MesaAbierta[],
        yo: yo as Miembro,
        categorias: (cats.data ?? []) as Categoria[],
        productos: (prods.data ?? []) as Producto[],
        pedidos: pedidos.map((p) => ({ ...p, items: items.filter((i) => i.pedido_id === p.id) })),
        equipo: (equipo.data ?? []) as Miembro[],
      },
    };
  },

  async actualizarPedido(id, cambios) {
    const { error } = await db().from("pedidos").update(cambios).eq("id", id);
    fallar(error);
  },

  async agregarAMesa(restauranteId, mesa, items) {
    const { error } = await db().rpc("agregar_a_mesa", { p_restaurante: restauranteId, p_mesa: mesa, p_items: items });
    fallar(error);
  },

  async setDisponible(productoId, valor) {
    const { error } = await db().rpc("set_disponible", { p_producto: productoId, p_valor: valor });
    fallar(error);
  },

  async configurar(restauranteId, cambios) {
    const { error } = await db().from("restaurantes").update(cambios).eq("id", restauranteId);
    fallar(error);
  },

  suscribir(restauranteId, alCambiar) {
    const cliente = db();
    let t: ReturnType<typeof setTimeout> | undefined;
    const avisar = () => { clearTimeout(t); t = setTimeout(alCambiar, 250); };
    const canal = cliente.channel(`staff-${restauranteId}`);
    for (const tabla of ["pedidos", "pedido_items", "productos", "mesas_abiertas"]) {
      canal.on("postgres_changes", { event: "*", schema: "public", table: tabla, filter: `restaurante_id=eq.${restauranteId}` }, avisar);
    }
    canal.subscribe();
    const respaldo = setInterval(alCambiar, 30000); // por si se cae la conexión
    return () => { clearTimeout(t); clearInterval(respaldo); cliente.removeChannel(canal); };
  },
};
