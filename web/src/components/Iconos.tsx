import { Flame, Utensils, type LucideProps } from "lucide-react";

// Iconos propios (mismo trazo que lucide) para lo que lucide no trae: taco y burrito.
function Taco(props: LucideProps) {
  const { size = 24, strokeWidth = 2, ...rest } = props;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" {...rest}>
      <path d="M3 18a9 9 0 0 1 18 0Z" />
      <path d="M8 14l1.6-2.4L11.2 14M12.8 14l1.6-2.4L16 14" />
    </svg>
  );
}

function Burrito(props: LucideProps) {
  const { size = 24, strokeWidth = 2, ...rest } = props;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" {...rest}>
      <g transform="rotate(-25 12 12)">
        <rect x="2" y="8" width="20" height="8" rx="4" />
        <path d="M7 8v8M17 8v8" />
      </g>
    </svg>
  );
}

const POR_NOMBRE = { taco: Taco, burrito: Burrito, llama: Flame } as const;

/** Icono de una categoría del menú. `nombre` es la clave guardada en la base de datos (taco, burrito, llama). */
export function IconoCategoria({ nombre, size = 16, className }: { nombre: string; size?: number; className?: string }) {
  const Comp = (POR_NOMBRE as Record<string, typeof Taco>)[nombre] ?? Utensils;
  return <Comp size={size} className={className} aria-hidden />;
}
