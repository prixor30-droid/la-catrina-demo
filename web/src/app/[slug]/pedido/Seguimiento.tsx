"use client";

import { useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ruta } from "@/lib/ruta";
import { api } from "@/lib/datos";
import type { Vista } from "@/lib/datos/tipos";
import { ESTADO_CLIENTE, ESTADO_RECOGER, pesos } from "@/lib/formato";
import { Check } from "lucide-react";
import type { Estado, Restaurante } from "@/lib/tipos";

const PASOS_DOMICILIO: Estado[] = ["nuevo", "preparando", "listo", "en_camino", "entregado"];
const PASOS_RECOGER: Estado[] = ["nuevo", "preparando", "listo", "entregado"];

export default function Seguimiento({ slug }: { slug: string }) {
  const sp = useSearchParams();
  const id = sp.get("id") ?? "";
  const token = sp.get("t") ?? undefined;

  const [r, setR] = useState<Restaurante | null>(null);
  const [p, setP] = useState<Vista | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.getCatalogo(slug).then((d) => setR(d?.r ?? null));
  }, [slug]);

  useEffect(() => {
    if (!token || !id) return;
    let vivo = true;
    const cargar = async () => {
      const data = await api.verPedido(id, token);
      if (!vivo) return;
      if (!data) setError("No encontramos este pedido."); else { setP(data); setError(""); }
    };
    cargar();
    const t = setInterval(cargar, 5000);
    return () => { vivo = false; clearInterval(t); };
  }, [id, token]);

  const tema = r ? ({ "--c1": r.color_1, "--c2": r.color_2, "--c3": r.color_3 } as CSSProperties) : undefined;
  const recoger = p?.tipo === "recoger";
  const PASOS = recoger ? PASOS_RECOGER : PASOS_DOMICILIO;
  const info = p ? (recoger ? ESTADO_RECOGER[p.estado] : undefined) ?? ESTADO_CLIENTE[p.estado] : null;
  const paso = p ? PASOS.indexOf(p.estado) : -1;

  const waTexto = p ? encodeURIComponent(`Hola, soy el pedido #${p.numero}. Envío el comprobante de pago por ${pesos(p.total)}.`) : "";

  return (
    <div style={tema} className="mx-auto max-w-md p-5">
      <Link href={`/${slug}`} className="text-sm font-bold text-c2">← Volver al menú</Link>
      {slug === "lacatrina" && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={ruta("/img/catrina-flores.webp")} alt="" aria-hidden className="mx-auto mt-2 w-40 mix-blend-screen" />
      )}
      {(error || !token) && (
        <p className="mt-6 rounded-xl bg-c1/15 p-4 font-bold text-c1">{error || "Falta el código de seguimiento de tu pedido."}</p>
      )}
      {p && info && (
        <>
          <h1 className="mt-4 font-titulo text-3xl text-c3">Pedido #{p.numero}</h1>

          <div className="mt-4 rounded-2xl border border-borde bg-tarjeta p-5">
            <p className="text-xl font-extrabold">{info.titulo}</p>
            <p className="mt-1 text-sm text-texto/70">{info.detalle}</p>
            {paso >= 0 && (
              <div className="mt-4 flex gap-1">
                {PASOS.map((_, i) => (
                  <div key={i} className={`h-2 flex-1 rounded-full ${i <= paso ? "bg-c2" : "bg-borde"}`} />
                ))}
              </div>
            )}
          </div>

          {p.estado === "esperando_pago" && r && (
            <div className="mt-4 rounded-2xl border-2 border-c3/60 bg-c3/10 p-4">
              <p className="font-extrabold text-c3">Paga por transferencia</p>
              <p className="mt-1 text-sm">{r.datos_pago}</p>
              <p className="mt-2 text-sm">Total a transferir: <b>{pesos(p.total)}</b></p>
              <a
                href={`https://wa.me/${r.whatsapp}?text=${waTexto}`}
                target="_blank"
                rel="noreferrer"
                className="boton mt-3 block bg-c2 text-center text-black"
              >
                Enviar comprobante por WhatsApp
              </a>
            </div>
          )}

          <div className="mt-4 rounded-2xl border border-borde bg-tarjeta p-4 text-sm">
            <ul className="space-y-1">
              {p.items.map((i, k) => (
                <li key={k} className="flex justify-between gap-2">
                  <span>{i.cantidad} × {i.nombre}</span>
                  <span>{pesos(i.precio * i.cantidad)}</span>
                </li>
              ))}
            </ul>
            {!recoger && <div className="mt-3 flex justify-between border-t border-borde pt-2 text-texto/70"><span>Domicilio</span><span>{pesos(p.costo_domicilio)}</span></div>}
            <div className="flex justify-between text-base font-extrabold text-c3"><span>Total</span><span>{pesos(p.total)}</span></div>
            <p className="mt-2 text-xs text-texto/60">
              {p.pago === "contraentrega" ? (recoger ? "Pagas en el local cuando recojas tu pedido." : "Pagas en efectivo cuando llegue tu pedido.") : p.pago_confirmado ? <span className="inline-flex items-center gap-1"><Check size={14} aria-hidden /> Pago confirmado</span> : "Pago por transferencia pendiente de confirmar."}
            </p>
          </div>
        </>
      )}
    </div>
  );
}
