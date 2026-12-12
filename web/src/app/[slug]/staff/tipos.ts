import type { Cambios } from "@/lib/datos/tipos";

export type { Datos, PedidoConItems } from "@/lib/tipos";
export type Accion = (id: string, cambios: Cambios) => Promise<void>;
