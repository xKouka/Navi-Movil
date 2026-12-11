import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

/** La venta que se está armando: código → piezas. La comparten Vender y Cobrar. */
interface Carrito {
  piezas: Record<string, number>;
  poner: (codigo: string, n: number) => void;
  vaciar: () => void;
}

const Ctx = createContext<Carrito | null>(null);

export function CarritoProvider({ children }: { children: ReactNode }) {
  const [piezas, setPiezas] = useState<Record<string, number>>({});
  const valor = useMemo<Carrito>(() => ({
    piezas,
    poner: (codigo, n) => setPiezas((c) => {
      const sig = { ...c };
      if (n > 0) sig[codigo] = n;
      else delete sig[codigo];
      return sig;
    }),
    vaciar: () => setPiezas({}),
  }), [piezas]);
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useCarrito() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCarrito fuera de CarritoProvider");
  return c;
}
