import Ionicons from "@expo/vector-icons/Ionicons";
import { clientasDe, fiadosDe, fmtBs, fmtCorta, fmtUsd, monedaDe, nombreProducto, parseMonto, resumenCuenta, totalVenta } from "@navi/core";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { Modal, Pressable, View } from "react-native";
import { ClienteSheet } from "@/components/ClienteSheet";
import { Cobro, cobroInicial, tasaDe, Total, type EstadoCobro } from "@/components/Cobro";
import { Boton, Campo, Foto, Hoja, Lista, Paginacion, Pantalla, Progreso, Redondo, T, Tarjeta } from "@/components/ui";
import { usePaginas } from "@/lib/paginar";
import { useStore } from "@/lib/store";
import { C, F } from "@/lib/tema";
import { abrirWhatsApp } from "@/lib/whatsapp";
import { tonoDeuda } from "@/lib/deuda";

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

export default function FichaCliente() {
  const { nombre } = useLocalSearchParams<{ nombre: string }>();
  const { datos, hoy, puede, abonar, verComprobante } = useStore();
  const [abono, setAbono] = useState(false);
  const [editar, setEditar] = useState(false);
  const [monto, setMonto] = useState("");
  const [cobro, setCobro] = useState<EstadoCobro>(cobroInicial);
  const [guardando, setGuardando] = useState(false);
  const [captura, setCaptura] = useState<string | null>(null);

  const clave = String(nombre ?? "").trim().toLowerCase();
  const ficha = useMemo(() => clientasDe(datos, hoy).find((f) => f.cliente.nombre.toLowerCase() === clave), [datos, hoy, clave]);
  const deuda = useMemo(() => fiadosDe(datos, hoy).find((f) => f.cliente.trim().toLowerCase() === clave), [datos, hoy, clave]);
  const compras = useMemo(() => datos.ventas.filter((v) => v.cliente.trim().toLowerCase() === clave).sort((a, b) => b.fecha.localeCompare(a.fecha)), [datos, clave]);
  const volver = () => (router.canGoBack() ? router.back() : router.replace("/fiados"));
  const fiadas = useMemo(() => (deuda ? deuda.ventas : []), [deuda]);
  const otras = useMemo(() => compras.filter((v) => !fiadas.includes(v)), [compras, fiadas]);
  const pagAbonos = usePaginas(deuda?.abonos ?? [], 6, clave);
  const pagFiadas = usePaginas(fiadas, 8, clave);
  const pagOtras = usePaginas(otras, 8, clave);

  if (!ficha) return <Pantalla><Redondo icono="chevron-back" onPress={volver} etiqueta="Volver" /><T>No encontré a {nombre}.</T></Pantalla>;
  const c = ficha.cliente;
  const m = parseMonto(monto);
  const falta = deuda?.falta ?? 0;
  const primera = compras[compras.length - 1]?.fecha;
  const piezas = compras.reduce((t, v) => t + Math.max(0, v.cantidad), 0);
  const tono = deuda ? tonoDeuda(deuda) : { fondo: C.sageT, color: C.sageD };

  const guardarAbono = async () => {
    setGuardando(true);
    try {
      await abonar({ cliente: c.nombre, monto: m, metodo: cobro.metodo, tasa: tasaDe(cobro, datos.ajustes.tasaHoy), captura: cobro.captura });
      setAbono(false);
      setMonto("");
      setCobro(cobroInicial());
    } catch {
      /* aviso del store */
    } finally {
      setGuardando(false);
    }
  };
  const abrirCaptura = async (ref: string) => setCaptura(await verComprobante(ref));

  const filaVenta = (v: (typeof compras)[number]) => {
    const p = datos.productos.find((x) => x.codigo === v.codigo);
    return (
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 12 }}>
        <Foto foto={p?.foto ?? null} size={42} radius={10} />
        <View style={{ flex: 1 }}>
          <T style={{ fontFamily: F.semi, fontSize: 14, color: C.olive }} numberOfLines={1}>{v.cantidad < 0 ? "Devolución · " : ""}{p ? nombreProducto(p) : v.codigo}{Math.abs(v.cantidad) > 1 ? ` ×${Math.abs(v.cantidad)}` : ""}</T>
          <T style={{ fontSize: 12, color: C.mute }}>{fmtCorta(v.fecha)} · {v.estado === "Fiado" ? "Fiado" : v.metodo ?? v.estado}</T>
        </View>
        {v.comprobante ? <Pressable onPress={() => abrirCaptura(v.comprobante!)} hitSlop={8} accessibilityLabel="Ver captura"><Ionicons name="image-outline" size={20} color={C.goldD} /></Pressable> : null}
        <T style={{ fontFamily: F.bold, fontSize: 14, color: C.olive }}>{fmtUsd(totalVenta(v))}</T>
      </View>
    );
  };

  return (
    <>
      <Pantalla>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <Redondo icono="chevron-back" onPress={volver} etiqueta="Volver" />
          <T style={{ fontSize: 13, color: C.mute, flex: 1 }}>{deuda ? "Fiados" : "Clientes"}</T>
          {puede("clientes", "editar") ? <Redondo icono="create-outline" onPress={() => setEditar(true)} etiqueta="Editar datos" /> : null}
        </View>

        <View style={{ flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 8 }}>
          <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: tono.fondo, alignItems: "center", justifyContent: "center" }}>
            <T style={{ fontFamily: F.bold, fontSize: 24, color: tono.color }}>{c.nombre.trim()[0]?.toUpperCase()}</T>
          </View>
          <View style={{ flex: 1 }}>
            <T style={{ fontFamily: F.bold, fontSize: 24, color: C.olive }}>{c.nombre}</T>
            <T style={{ fontSize: 12, color: C.mute }}>
              {primera ? `Cliente desde ${MESES[Number(primera.slice(5, 7)) - 1]}. ${piezas} ${piezas === 1 ? "pieza comprada" : "piezas compradas"}.` : "Todavía no compra."}
            </T>
          </View>
        </View>

        {c.telefono || c.instagram || c.zona || c.notas ? (
          <Tarjeta style={{ gap: 10, padding: 16 }}>
            {c.telefono ? <Dato icono="logo-whatsapp" texto={c.telefono} /> : null}
            {c.instagram ? <Dato icono="logo-instagram" texto={c.instagram} /> : null}
            {c.zona ? <Dato icono="location-outline" texto={c.zona} /> : null}
            {c.notas ? <Dato icono="document-text-outline" texto={c.notas} /> : null}
          </Tarjeta>
        ) : null}

        {deuda ? (
          <>
            <Tarjeta style={{ gap: 12 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <View>
                  <T style={{ fontSize: 12, fontFamily: F.semi, color: C.mute }}>Le falta</T>
                  <T style={{ fontFamily: F.extra, fontSize: 34, color: C.olive }}>{fmtUsd(falta)}</T>
                </View>
                <View style={{ alignItems: "flex-end", paddingTop: 22 }}>
                  <T style={{ fontFamily: F.bold, fontSize: 14, color: C.olive }}>{fmtBs(falta * datos.ajustes.tasaHoy)}</T>
                  <T style={{ fontSize: 11, color: C.mute }}>a la tasa de hoy</T>
                </View>
              </View>
              <Progreso valor={deuda.abonado / deuda.total} alto={10} />
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <T style={{ fontSize: 12, fontFamily: F.semi, color: C.olive }}>Abonó {fmtUsd(deuda.abonado)}</T>
                <T style={{ fontSize: 12, color: C.mute }}>Total fiado {fmtUsd(deuda.total)}</T>
              </View>
            </Tarjeta>
            <View style={{ flexDirection: "row", gap: 10 }}>
              {puede("fiados", "editar") ? <Boton texto="Registrar abono" icono="wallet-outline" onPress={() => setAbono(true)} style={{ flex: 1.5 }} /> : null}
              <Boton texto="Escribirle" icono="chatbubble-outline" tipo="suave" onPress={() => abrirWhatsApp(c.telefono, resumenCuenta(deuda, datos.productos, datos.ajustes.tasaHoy))} style={{ flex: 1 }} />
            </View>

            {deuda.abonos.length > 0 ? (
              <>
                <T style={{ fontFamily: F.bold, fontSize: 15, color: C.olive, marginLeft: 8 }}>Abonos</T>
                <Lista filas={pagAbonos.items} clave={(a) => a.id} sangria={44} fila={(a) => (
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 14, padding: 14 }}>
                    <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: C.gold }} />
                    <View style={{ flex: 1 }}>
                      <T style={{ fontFamily: F.semi, fontSize: 14, color: C.olive }}>{a.metodo ?? "Abono"}</T>
                      <T style={{ fontSize: 12, color: C.mute }}>{a.fecha ? fmtCorta(a.fecha) : "Sin fecha"}{a.tasa && monedaDe(a.metodo ?? "Efectivo ($)") === "Bs" ? ` · ${fmtBs(a.monto * a.tasa)}` : ""}</T>
                    </View>
                    {a.comprobante ? <Pressable onPress={() => abrirCaptura(a.comprobante!)} hitSlop={8} accessibilityLabel="Ver captura"><Ionicons name="image-outline" size={20} color={C.goldD} /></Pressable> : null}
                    <T style={{ fontFamily: F.bold, fontSize: 15, color: C.olive }}>{fmtUsd(a.monto)}</T>
                  </View>
                )} />
                <Paginacion p={pagAbonos} nombre="abonos" subir={false} />
              </>
            ) : null}

            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginHorizontal: 8 }}>
              <T style={{ fontFamily: F.bold, fontSize: 15, color: C.olive }}>Se llevó fiado desde el {fmtCorta(deuda.desde)}</T>
              <T style={{ fontSize: 12, color: C.mute }}>{deuda.piezas} {deuda.piezas === 1 ? "pieza" : "piezas"}</T>
            </View>
            <Lista filas={pagFiadas.items} clave={(v) => v.id} sangria={66} fila={filaVenta} />
            <Paginacion p={pagFiadas} nombre="piezas" subir={false} />
          </>
        ) : null}

        {otras.length > 0 ? (
          <>
            <T style={{ fontFamily: F.bold, fontSize: 15, color: C.olive, marginLeft: 8 }}>{deuda ? "Compras pagadas" : "Lo que ha comprado"}</T>
            <Lista filas={pagOtras.items} clave={(v) => v.id} sangria={66} fila={filaVenta} />
            <Paginacion p={pagOtras} nombre="compras" subir={false} />
          </>
        ) : null}
      </Pantalla>

      <Hoja visible={abono} titulo={`Abono de ${c.nombre}`} onClose={() => setAbono(false)}
        pie={<Boton texto={m > 0 ? `Guardar abono de ${fmtUsd(m)}` : "Guardar abono"} onPress={guardarAbono} cargando={guardando} disabled={!(m > 0) || m > falta + 0.004} />}>
        <Campo etiqueta={`Cuánto abona en $ (le faltan ${fmtUsd(falta)})`} value={monto} onChangeText={setMonto} keyboardType="decimal-pad" placeholder="0,00" />
        <View style={{ flexDirection: "row", gap: 8, marginTop: -6 }}>
          <Pressable onPress={() => setMonto(String(falta))}><T style={{ fontSize: 13, fontFamily: F.bold, color: C.goldD, padding: 4 }}>Todo lo que debe</T></Pressable>
        </View>
        {m > falta + 0.004 ? <T s="chico" style={{ color: C.clay }}>Es más de lo que debe.</T> : null}
        <Cobro valor={cobro} onChange={setCobro} tasaHoy={datos.ajustes.tasaHoy} />
        {m > 0 ? <Total usd={m} tasa={tasaDe(cobro, datos.ajustes.tasaHoy)} enBs={monedaDe(cobro.metodo) === "Bs"} titulo="Abono" /> : null}
      </Hoja>

      <ClienteSheet visible={editar} onClose={() => setEditar(false)} cliente={c} />

      <Modal visible={!!captura} transparent animationType="fade" onRequestClose={() => setCaptura(null)}>
        <Pressable onPress={() => setCaptura(null)} style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.85)", alignItems: "center", justifyContent: "center", padding: 20 }}>
          {captura ? <Image source={captura} style={{ width: "100%", height: "80%" }} contentFit="contain" /> : null}
          <T style={{ color: C.cream, marginTop: 12 }}>Toca para cerrar</T>
        </Pressable>
      </Modal>
    </>
  );
}

function Dato({ icono, texto }: { icono: React.ComponentProps<typeof Ionicons>["name"]; texto: string }) {
  return (
    <View style={{ flexDirection: "row", gap: 10, alignItems: "flex-start" }}>
      <Ionicons name={icono} size={18} color={C.sage} style={{ marginTop: 1 }} />
      <T style={{ fontSize: 14, color: C.olive, flex: 1 }}>{texto}</T>
    </View>
  );
}
