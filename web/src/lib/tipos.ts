export type Restaurante = {
  id: string;
  slug: string;
  nombre: string;
  subtitulo: string;
  horario_texto: string;
  pedidos_activos: boolean;
  costo_domicilio: number;
  whatsapp: string;
  datos_pago: string;
  mesas: number;
  color_1: string;
  color_2: string;
  color_3: string;
};

export type Categoria = { id: string; nombre: string; icono: string; orden: number };

export type Producto = {
  id: string;
  categoria_id: string | null;
  nombre: string;
  descripcion: string;
  precio: number;
  imagen_url: string | null;
  destacado: boolean; // favorito de la casa
  disponible: boolean;
  orden: number;
};

export type Estado =
  | "esperando_pago"
  | "nuevo"
  | "preparando"
  | "listo"
  | "en_camino"
  | "entregado"
  | "cancelado";

export type Item = {
  id: string;
  pedido_id: string;
  nombre: string;
  precio: number;
  cantidad: number;
  nota: string;
  ronda: number;
};

export type Pedido = {
  id: string;
  numero: number;
  tipo: "mesa" | "domicilio" | "recoger";
  mesa: number | null;
  estado: Estado;
  pago: "contraentrega" | "transferencia" | null;
  pago_confirmado: boolean;
  cliente_nombre: string | null;
  cliente_telefono: string | null;
  cliente_direccion: string | null;
  cliente_referencia: string | null;
  notas: string | null;
  costo_domicilio: number;
  subtotal: number;
  total: number;
  domiciliario_id: string | null;
  cerrado: boolean;
  ronda: number;
  creado: string;
};

export type Miembro = { id: string; nombre: string; rol: "dueno" | "mesero" | "cocina" | "domiciliario"; user_id: string };

export type PedidoConItems = Pedido & { items: Item[] };

/** Mesa abierta por el mesero: el QR de esa mesa ya puede pedir. */
export type MesaAbierta = { mesa: number; llamando: boolean };

/** Lo que el cliente ve de la cuenta de su mesa. */
export type CuentaMesa = {
  abierta: boolean;
  llamando: boolean;
  estado: Estado | null;
  ronda: number;
  total: number;
  items: { nombre: string; cantidad: number; precio: number; nota: string; ronda: number }[];
};

export type Datos = {
  r: Restaurante;
  mesasAbiertas: MesaAbierta[];
  yo: Miembro;
  categorias: Categoria[];
  productos: Producto[];
  pedidos: PedidoConItems[];
  equipo: Miembro[];
};

/** Línea del carrito: lo que el cliente o el mesero va armando. */
export type Linea = { producto: Producto; cantidad: number; nota: string };
