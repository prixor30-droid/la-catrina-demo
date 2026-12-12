import Link from "next/link";

export default function Inicio() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="font-titulo text-3xl text-c3">Pedidos en línea</h1>
      <p className="text-texto/70">Cada restaurante tiene su propio enlace. Por ejemplo:</p>
      <Link href="/lacatrina" className="boton bg-c1 text-white">
        /lacatrina
      </Link>
    </main>
  );
}
