import { useState } from "react";

/**
 * Parte una lista en páginas. Vuelve a la página 1 cuando cambia `clave`
 * (por ejemplo, el filtro o la búsqueda), sin efectos.
 */
export function usePaginas<X>(lista: X[], porPagina: number, clave = "") {
  const [estado, setEstado] = useState({ clave, pagina: 1 });
  // Si cambió el filtro, vuelve a la página 1 (patrón de React para ajustar estado al renderizar).
  if (estado.clave !== clave) setEstado({ clave, pagina: 1 });
  const paginas = Math.max(1, Math.ceil(lista.length / porPagina));
  const pagina = estado.clave === clave ? Math.min(estado.pagina, paginas) : 1;
  const inicio = (pagina - 1) * porPagina;
  return {
    items: lista.slice(inicio, inicio + porPagina),
    pagina,
    paginas,
    total: lista.length,
    desde: lista.length ? inicio + 1 : 0,
    hasta: Math.min(inicio + porPagina, lista.length),
    ir: (p: number) => setEstado({ clave, pagina: Math.max(1, Math.min(p, paginas)) }),
  };
}

export type Paginas = ReturnType<typeof usePaginas>;

/** Números a mostrar: 1 … 4 5 6 … 12. */
export function numerosDePagina(pagina: number, paginas: number): (number | "…")[] {
  if (paginas <= 5) return Array.from({ length: paginas }, (_, i) => i + 1);
  const set = new Set([1, paginas, pagina - 1, pagina, pagina + 1].filter((n) => n >= 1 && n <= paginas));
  if (pagina <= 3) [2, 3, 4].forEach((n) => set.add(n));
  if (pagina >= paginas - 2) [paginas - 3, paginas - 2, paginas - 1].forEach((n) => set.add(n));
  const orden = [...set].sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  orden.forEach((n, i) => {
    if (i > 0 && n - orden[i - 1] > 1) out.push("…");
    out.push(n);
  });
  return out;
}
