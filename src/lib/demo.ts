// Modo demo: EXPO_PUBLIC_NAVI_DEMO=1 abre la app con datos inventados, sin Supabase ni correo.
// Sirve para probar pantallas sin tocar los datos reales. Los cambios viven solo en memoria.
import { migrarPedidos, type Datos, type Usuario } from "@navi/core";
import { aplicar, type Repo } from "@navi/datos";
import demo from "../compartido/demo.json";

export const DEMO = process.env.EXPO_PUBLIC_NAVI_DEMO === "1";
// En el modo demo la pantalla de entrada acepta cualquier código de 6 dígitos.
let oyente: ((dentro: boolean) => void) | null = null;
export const alCambiarSesionDemo = (f: (dentro: boolean) => void) => { oyente = f; };
export const entrarDemo = (dentro: boolean) => oyente?.(dentro);

export const usuarioDemo: Usuario = { id: "demo", nombre: "Prueba", email: "demo@navi.local", rol: "admin", activo: true, creadoEl: "2026-12-01" };

export function repoDemo(): Repo {
  let d = migrarPedidos(structuredClone(demo) as unknown as Datos);
  return {
    modo: "local",
    async cargar() { return d; },
    async guardar(cambios) { d = aplicar(d, cambios); },
    async guardarTasaBcv(tasa, fecha) { d = { ...d, ajustes: { ...d.ajustes, tasaHoy: tasa, tasaFecha: fecha, tasaFuente: "bcv" } }; },
    async subirComprobante() { return "demo"; },
    async verComprobante() { return "https://navi-caja.vercel.app/icon.svg"; },
  };
}
