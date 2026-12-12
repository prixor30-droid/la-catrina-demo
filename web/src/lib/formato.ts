import type { Estado } from "./tipos";

const cop = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });
export const pesos = (n: number) => cop.format(n);

export const ESTADO_CLIENTE: Record<Estado, { titulo: string; detalle: string }> = {
  esperando_pago: { titulo: "Esperando tu pago", detalle: "Envía el comprobante por WhatsApp para que empecemos a prepararlo." },
  nuevo: { titulo: "Pedido recibido", detalle: "Ya lo tenemos. En un momento pasa a cocina." },
  preparando: { titulo: "En cocina", detalle: "Estamos preparando tu pedido." },
  listo: { titulo: "Listo", detalle: "Tu pedido está listo y esperando al domiciliario." },
  en_camino: { titulo: "En camino", detalle: "El domiciliario va hacia tu dirección." },
  entregado: { titulo: "Entregado", detalle: "¡Buen provecho!" },
  cancelado: { titulo: "Cancelado", detalle: "Este pedido fue cancelado. Escríbenos si tienes dudas." },
};

/** Textos del seguimiento cuando el cliente recoge en el local. */
export const ESTADO_RECOGER: Partial<Record<Estado, { titulo: string; detalle: string }>> = {
  listo: { titulo: "Listo para recoger", detalle: "Tu pedido te espera en el local." },
  entregado: { titulo: "Entregado", detalle: "¡Buen provecho!" },
};

export const hace = (iso: string) => {
  const min = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (min < 1) return "ahora";
  if (min < 60) return `hace ${min} min`;
  return `hace ${Math.floor(min / 60)} h ${min % 60} min`;
};
