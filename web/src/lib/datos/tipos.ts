import type { Categoria, CuentaMesa, Datos, Estado, Pedido, Producto, Restaurante } from "@/lib/tipos";

/** Lo que el cliente ve de su propio pedido. */
export type Vista = {
  numero: number;
  tipo: "domicilio" | "recoger";
  estado: Estado;
  pago: "contraentrega" | "transferencia";
  pago_confirmado: boolean;
  subtotal: number;
  costo_domicilio: number;
  total: number;
  items: { nombre: string; cantidad: number; precio: number; nota: string }[];
};

export type FormPedido = {
  nombre: string;
  telefono: string;
  /** "domicilio" lo llevamos; "recoger" lo recoge el cliente en el local (sin dirección ni costo de envío). */
  entrega: "domicilio" | "recoger";
  direccion: string;
  referencia: string;
  notas: string;
  pago: string;
};

export type Cambios = Partial<Pick<Pedido, "estado" | "pago_confirmado" | "domiciliario_id" | "cerrado">>;
export type LineaEnvio = { id: string; cantidad: number; nota: string };
export type Catalogo = { r: Restaurante; categorias: Categoria[]; productos: Producto[] };
export type ResultadoStaff = { estado: "ok"; datos: Datos } | { estado: "sin_sesion" } | { estado: "error"; mensaje: string };

/**
 * Toda la app habla con esta interfaz. Hay dos implementaciones:
 *  - supabase: la base de datos real (producción)
 *  - demo: datos guardados en el navegador, para mostrar el diseño sin base de datos
 * Los métodos lanzan Error con un mensaje legible cuando algo falla.
 */
export interface Backend {
  demo: boolean;
  // Público
  getCatalogo(slug: string): Promise<Catalogo | null>;
  crearPedido(slug: string, form: FormPedido, items: LineaEnvio[]): Promise<{ id: string; token: string; numero: number; total: number }>;
  verPedido(id: string, token: string): Promise<Vista | null>;
  // Cliente en mesa (QR)
  getCuentaMesa(slug: string, mesa: number): Promise<CuentaMesa | null>;
  pedirEnMesa(slug: string, mesa: number, items: LineaEnvio[]): Promise<void>;
  llamarMesero(slug: string, mesa: number): Promise<void>;
  // Personal
  abrirMesa(restauranteId: string, mesa: number): Promise<void>;
  /** Cobrar y cerrar: cierra la cuenta si la hay y deja la mesa libre. */
  cerrarMesa(restauranteId: string, mesa: number): Promise<void>;
  atenderLlamado(restauranteId: string, mesa: number): Promise<void>;
  entrar(email: string, password: string): Promise<void>;
  entrarDemo?(rol: "dueno" | "mesero" | "cocina" | "domiciliario"): Promise<void>;
  salir(): Promise<void>;
  cargarStaff(slug: string): Promise<ResultadoStaff>;
  actualizarPedido(id: string, cambios: Cambios): Promise<void>;
  agregarAMesa(restauranteId: string, mesa: number, items: LineaEnvio[]): Promise<void>;
  setDisponible(productoId: string, valor: boolean): Promise<void>;
  configurar(restauranteId: string, cambios: { pedidos_activos?: boolean; costo_domicilio?: number }): Promise<void>;
  /** Avisa cuando algo cambia. Devuelve la función para dejar de escuchar. */
  suscribir(restauranteId: string, alCambiar: () => void): () => void;
  reiniciarDemo?(): void;
}
