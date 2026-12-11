// En el navegador (para probar la app en la computadora) se usa el localStorage normal.
import { crearCliente } from "./supabase-cliente";

export const sb = crearCliente(typeof localStorage === "undefined" ? undefined : localStorage);
