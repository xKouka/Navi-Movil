// Estado de la app del teléfono: sesión, permisos y datos de Supabase. Cada cambio se ve al momento y se guarda detrás.
import {
  crearVentas, fmtUsd, isoDate, ROLES_INICIALES, puede as puedeRol, registrarAbono as abonoCore,
  type Cliente, type Datos, type Metodo, type NuevaVenta, type Rol, type Usuario, type Venta,
} from "@navi/core";
import { aplicar, deMiembro, deRol, repoSupabase, traerTasaBcv, type Cambio, type Repo } from "@navi/datos";
import { alCambiarSesionDemo, DEMO, entrarDemo, repoDemo, usuarioDemo } from "./demo";
import type { Session } from "@supabase/supabase-js";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AppState } from "react-native";
import type { Captura } from "./foto";
import { sb } from "./supabase";

export interface Store {
  datos: Datos;
  hoy: string;
  correo: string;
  usuario: Usuario;
  rol: Rol | null;
  puede: (modulo: string, nivel?: "ver" | "editar") => boolean;
  aviso: string | null;
  avisar: (texto: string) => void;
  vender: (n: Omit<NuevaVenta, "fecha" | "comprobante"> & { captura?: Captura | null }) => Promise<Venta[]>;
  abonar: (a: { cliente: string; monto: number; metodo: Metodo | null; tasa?: number; captura?: Captura | null }) => Promise<boolean>;
  guardarCliente: (c: Cliente) => Promise<void>;
  verComprobante: (ref: string) => Promise<string>;
  bcv: { estado: "cargando" | "ok" | "error" };
  actualizarTasa: (forzar?: boolean) => Promise<void>;
  tasaManual: (tasa: number) => Promise<void>;
  recargar: () => Promise<void>;
  salir: () => Promise<void>;
}

type Estado =
  | { fase: "cargando" }
  | { fase: "entrar" }
  | { fase: "sin-acceso"; correo: string }
  | { fase: "error"; mensaje: string }
  | { fase: "lista" };

const Ctx = createContext<Store | null>(null);
export const useStore = () => {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore fuera de DataProvider");
  return s;
};

export function DataProvider({ children, entrar, sinAcceso, cargando, error }: {
  children: ReactNode;
  entrar: ReactNode;
  sinAcceso: (correo: string, salir: () => void) => ReactNode;
  cargando: ReactNode;
  error: (mensaje: string, reintentar: () => void) => ReactNode;
}) {
  const [session, setSession] = useState<Session | null | undefined>(DEMO ? null : undefined);
  const [datos, setDatos] = useState<Datos | null>(null);
  const [miembros, setMiembros] = useState<{ usuarios: Usuario[]; roles: Rol[] } | null>(null);
  const [falla, setFalla] = useState<string | null>(null);
  const [hoy, setHoy] = useState(isoDate(new Date()));
  const [aviso, setAviso] = useState<string | null>(null);
  const [vuelta, setVuelta] = useState(0);
  const repo = useMemo<Repo>(() => (DEMO ? repoDemo() : repoSupabase(sb)), []);

  useEffect(() => {
    if (DEMO) return alCambiarSesionDemo((dentro) => setSession(dentro ? ({ user: { email: usuarioDemo.email } } as Session) : null));
    sb.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s));
    // La sesión se renueva sola solo mientras la app está abierta.
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") {
        sb.auth.startAutoRefresh();
        setHoy(isoDate(new Date()));
      } else sb.auth.stopAutoRefresh();
    });
    return () => {
      data.subscription.unsubscribe();
      sub.remove();
    };
  }, []);

  const correo = session?.user.email?.toLowerCase() ?? null;
  useEffect(() => {
    if (!correo) return;
    let vivo = true;
    if (DEMO) {
      repo.cargar().then((d) => {
        if (!vivo) return;
        setMiembros({ usuarios: [usuarioDemo], roles: ROLES_INICIALES });
        setDatos(d);
      });
      return () => {
        vivo = false;
      };
    }
    Promise.all([sb.from("miembros").select("*"), sb.from("roles").select("*")])
      .then(async ([m, r]) => {
        if (m.error) throw m.error;
        const usuarios = (m.data ?? []).map(deMiembro);
        const roles = (r.data ?? []).map(deRol);
        if (!vivo) return;
        setMiembros({ usuarios, roles });
        // Solo se cargan los datos si la persona está en la lista de usuarios.
        if (usuarios.some((u) => u.email === correo && u.activo)) {
          const d = await repo.cargar();
          if (vivo) setDatos(d);
        }
      })
      .catch((e: Error) => vivo && setFalla(e.message));
    return () => {
      vivo = false;
    };
  }, [correo, repo, vuelta]);

  const avisar = useCallback((texto: string) => setAviso(texto), []);
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 2800);
    return () => clearTimeout(t);
  }, [aviso]);

  const commit = useCallback(
    async (cambios: Cambio[]) => {
      setDatos((d) => (d ? aplicar(d, cambios) : d));
      try {
        await repo.guardar(cambios);
      } catch (e) {
        avisar("No se pudo guardar. Revisa la conexión e inténtalo otra vez.");
        repo.cargar().then(setDatos);
        throw e;
      }
    },
    [avisar, repo],
  );

  const [bcv, setBcv] = useState<Store["bcv"]>({ estado: "cargando" });
  const ajustes = datos?.ajustes;
  const actualizarTasa = useCallback(
    async (forzar = false) => {
      if (!ajustes) return;
      setBcv({ estado: "cargando" });
      try {
        const t = await traerTasaBcv();
        setBcv({ estado: "ok" });
        const hoyIso = isoDate(new Date());
        // Igual que en la web: la tasa de mañana no se usa hoy, y una tasa a mano vale hasta que el BCV publique otra.
        if (!t.fecha || (!forzar && t.fecha > hoyIso)) return;
        const manualVigente = ajustes.tasaFuente === "manual" && !!ajustes.tasaFecha && t.fecha <= ajustes.tasaFecha;
        const cambia = ajustes.tasaHoy !== t.usd || ajustes.tasaFecha !== t.fecha || ajustes.tasaFuente !== "bcv";
        if (cambia && (forzar || !manualVigente)) {
          setDatos((d) => (d ? { ...d, ajustes: { ...d.ajustes, tasaHoy: t.usd, tasaFecha: t.fecha, tasaFuente: "bcv" } } : d));
          await repo.guardarTasaBcv(t.usd, t.fecha);
        }
      } catch {
        setBcv({ estado: "error" });
      }
    },
    [ajustes, repo],
  );
  const listo = !!datos;
  const actualizarRef = useRef(actualizarTasa);
  useEffect(() => {
    actualizarRef.current = actualizarTasa;
  }, [actualizarTasa]);
  useEffect(() => {
    if (!listo) return;
    actualizarRef.current();
    const sub = AppState.addEventListener("change", (s) => s === "active" && actualizarRef.current());
    return () => sub.remove();
  }, [listo]);

  const usuario = miembros?.usuarios.find((u) => u.email === correo && u.activo) ?? null;
  const rol = usuario ? miembros?.roles.find((r) => r.id === usuario.rol) ?? null : null;

  const store = useMemo<Store | null>(() => {
    if (!datos || !usuario || !correo) return null;
    const nombreDe = (nombre: string) => {
      const n = nombre.trim().replace(/\s+/g, " ");
      return datos.clientes.find((c) => c.nombre.toLowerCase() === n.toLowerCase())?.nombre
        ?? datos.ventas.find((v) => v.cliente.trim().toLowerCase() === n.toLowerCase())?.cliente.trim()
        ?? n;
    };
    return {
      datos, hoy, correo, usuario, rol, aviso, avisar, bcv, actualizarTasa,
      puede: (modulo, nivel = "ver") => puedeRol(rol, modulo, nivel),
      verComprobante: (ref) => repo.verComprobante(ref),
      async vender({ captura, ...n }) {
        const comprobante = captura && !n.fiado ? await repo.subirComprobante(captura.datos, captura.tipo) : null;
        const cliente = nombreDe(n.cliente);
        const ventas = crearVentas({ ...n, cliente, fecha: hoy, comprobante }, datos.productos, datos.ajustes);
        const nuevo = !datos.clientes.some((c) => c.nombre.toLowerCase() === cliente.toLowerCase());
        await commit([...(nuevo ? [{ tipo: "clientes" as const, filas: [{ nombre: cliente, telefono: null }] }] : []), { tipo: "ventas", filas: ventas }]);
        return ventas;
      },
      async abonar({ captura, ...a }) {
        const comprobante = captura ? await repo.subirComprobante(captura.datos, captura.tipo) : null;
        const r = abonoCore(datos, { ...a, cliente: nombreDe(a.cliente), fecha: hoy, tasa: a.tasa || datos.ajustes.tasaHoy, comprobante });
        await commit([
          ...(r.ventasPagadas.length ? [{ tipo: "ventas" as const, filas: r.ventasPagadas }] : []),
          { tipo: "abonos", filas: [...r.abonosSaldados, r.abono] },
        ]);
        if (r.saldada) avisar(`La deuda de ${a.cliente} quedó saldada.`);
        else avisar(`Abono de ${fmtUsd(a.monto)} guardado.`);
        return r.saldada;
      },
      async guardarCliente(c) {
        await commit([{ tipo: "clientes", filas: [c] }]);
      },
      async tasaManual(tasa) {
        await commit([{ tipo: "ajustes", valor: { ...datos.ajustes, tasaHoy: tasa, tasaFecha: hoy, tasaFuente: "manual" } }]);
      },
      async recargar() {
        setDatos(await repo.cargar());
      },
      async salir() {
        if (DEMO) entrarDemo(false);
        else await sb.auth.signOut();
        setDatos(null);
        setMiembros(null);
      },
    };
  }, [datos, usuario, correo, hoy, rol, aviso, avisar, bcv, actualizarTasa, repo, commit]);

  const estado: Estado =
    session === undefined ? { fase: "cargando" }
    : !session ? { fase: "entrar" }
    : falla ? { fase: "error", mensaje: falla }
    : miembros && !usuario ? { fase: "sin-acceso", correo: correo ?? "" }
    : store ? { fase: "lista" }
    : { fase: "cargando" };

  if (estado.fase === "entrar") return <>{entrar}</>;
  if (estado.fase === "sin-acceso") return <>{sinAcceso(estado.correo, () => void sb.auth.signOut())}</>;
  if (estado.fase === "error") return <>{error(estado.mensaje, () => { setFalla(null); setVuelta((v) => v + 1); })}</>;
  if (estado.fase === "cargando" || !store) return <>{cargando}</>;
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}
