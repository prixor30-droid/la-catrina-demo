import { Utensils } from "lucide-react";

// Iconos de bibliotecas libres (via Iconify). Creditos: Iconaut (MIT), Streamline (CC BY 4.0), Griddy Icons (MIT).
type Props = { size?: number | string; className?: string };

/** Taco. Iconaut, licencia MIT. */
function Taco({ size = 24, ...rest }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...rest}>
      <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75">
        <path d="M4.01 17.92 A7.99 6.8 0 0 1 19.99 17.92 Z" />
        <path d="M4.4 15.81 A3.32 3.32 0 0 1 6.71 9.58 A2.76 2.76 0 0 1 12 7.98 A2.76 2.76 0 0 1 17.29 9.58 A3.32 3.32 0 0 1 19.6 15.81" />
      </g>
    </svg>
  );
}

/** Burrito. Streamline, licencia CC BY 4.0. */
function Burrito({ size = 24, ...rest }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" {...rest}>
      <g fill="none" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="m.865 10.397l2.6 2.601a1 1 0 0 0 1.415 0l5.294-5.293l-4.016-4.016L.865 8.983a1 1 0 0 0 0 1.414" />
        <path strokeLinecap="round" strokeLinejoin="round" d="m.6 9.562l5.378 1.409a1 1 0 0 0 1.22-1.221L5.724 4.129" />
        <path strokeLinecap="round" d="M6.648 4.18c.122-.191.36-.502.547-.651a2.11 2.11 0 0 1 2.97.33c.73.911.583 2.24-.329 2.97l-.297.237" />
        <path strokeLinejoin="round" d="M6.46 4.003a1.784 1.784 0 0 1 0-2.523a1.79 1.79 0 0 1 2.083-.326l.055-.058a1.78 1.78 0 0 1 2.524 0c.315.316.488.72.518 1.134c.41.032.814.199 1.127.512a1.784 1.784 0 0 1 0 2.523l-.06.058A1.785 1.785 0 0 1 9.86 7.404" />
      </g>
    </svg>
  );
}

/** Nachos. Griddy Icons, licencia MIT. */
function Nachos({ size = 24, ...rest }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...rest}>
      <path fill="currentColor" fillRule="evenodd" clipRule="evenodd" d="M12.319 9.023L13.7 3.322l4.32 3.455l-5.702 2.246Zm2.012-7.118a1.25 1.25 0 0 0-1.995.682l-1.077 4.441l-2.089-.746A1.25 1.25 0 0 0 7.5 7.46V9H4.559a1.25 1.25 0 0 0-1.118 1.809L4.036 12h-.718c-.715 0-1.31.61-1.235 1.357a15.7 15.7 0 0 0 3.476 8.368l.225.275H18.21l.225-.275a15.7 15.7 0 0 0 3.477-8.368A1.237 1.237 0 0 0 20.676 12h-.952l-1.71-3.609l.957-.377a1.25 1.25 0 0 0 .323-2.139zm2.285 7.037L18.064 12H14.77l.83-2.658zm-2.808 1.106L13.198 12H9V7.814l1.904.68l-.156.643a1.25 1.25 0 0 0 1.673 1.458zM7.5 12H5.713l-.75-1.5H7.5zm-1 8.5a14.2 14.2 0 0 1-2.892-7h16.779a14.2 14.2 0 0 1-2.893 7z" />
    </svg>
  );
}

const POR_NOMBRE = { taco: Taco, burrito: Burrito, llama: Nachos } as const;

/** Icono de una categoría del menú. `nombre` es la clave guardada en la base de datos (taco, burrito, llama; "llama" ahora dibuja nachos). */
export function IconoCategoria({ nombre, size = 16, className }: { nombre: string; size?: number; className?: string }) {
  const Comp = (POR_NOMBRE as Record<string, typeof Taco>)[nombre] ?? Utensils;
  return <Comp size={size} className={className} aria-hidden />;
}
