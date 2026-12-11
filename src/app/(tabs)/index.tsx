import Ionicons from "@expo/vector-icons/Ionicons";
import { fiadosDe, fmtCorta, fmtLarga, fmtNum, fmtUsd, isoDate, monday, nombreProducto, parseDate, semanasDe, stockDe, sum } from "@navi/core";
import { Redirect, router } from "expo-router";
import { useMemo } from "react";
import { Pressable, View } from "react-native";
import { Lista, Pantalla, Pastilla, T, Tarjeta, Vacio, type Icono } from "@/components/ui";
import { useStore } from "@/lib/store";
import { C, F } from "@/lib/tema";

const PRIMERA: [string, string][] = [["vender", "/vender"], ["fiados", "/fiados"], ["stock", "/stock"], ["clientes", "/clientes"]];
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

interface Tarea { id: string; icono: Icono; fondo: string; color: string; titulo: string; sub: string; ir?: () => void }

export default function Hoy() {
  const { datos, hoy, puede } = useStore();
  const r = useMemo(() => {
    const lunes = monday(hoy);
    const semanas = semanasDe(datos, hoy);
    // Las últimas 8 semanas, aunque alguna no tenga ventas.
    const barras = Array.from({ length: 8 }, (_, i) => {
      const d = parseDate(lunes);
      d.setDate(d.getDate() - (7 - i) * 7);
      const iso = isoDate(d);
      const s = semanas.find((x) => x.semana === iso);
      return { iso, valor: s?.ventasCobradas ?? 0, etiqueta: i === 0 || d.getDate() <= 7 ? `${d.getDate()} ${MESES[d.getMonth()]}` : String(d.getDate()) };
    });
    const esta = semanas.find((s) => s.semana === lunes);
    const fiados = fiadosDe(datos, hoy);
    const stock = stockDe(datos).filter((s) => s.producto.activo);
    const agotadosVendidos = stock.filter((s) => s.estado === "Agotado" && s.vendidas > 0).sort((a, b) => b.vendidas - a.vendidas);
    const domingo = parseDate(lunes);
    domingo.setDate(domingo.getDate() + 6);
    return {
      barras,
      cobrado: esta?.ventasCobradas ?? 0,
      ganancia: esta?.ganancia ?? 0,
      fiados,
      deben: sum(fiados, (f) => f.falta),
      piezas: sum(stock, (s) => Math.max(0, s.stock)),
      reponer: stock.filter((s) => s.estado !== "OK").length,
      viejo: [...fiados].sort((a, b) => b.dias - a.dias)[0],
      agotado: agotadosVendidos[0],
      domingo: isoDate(domingo),
    };
  }, [datos, hoy]);

  // Quien no puede ver el resumen empieza en la primera pantalla que sí puede ver.
  if (!puede("hoy")) {
    const destino = PRIMERA.find(([m]) => puede(m));
    return destino ? <Redirect href={destino[1] as never} /> : <Pantalla><Vacio icono="lock-closed-outline" texto="Tu usuario todavía no tiene acceso a nada." /></Pantalla>;
  }

  const max = Math.max(...r.barras.map((b) => b.valor), 1);
  const tareas: Tarea[] = [];
  if (r.viejo && puede("fiados")) tareas.push({ id: "cobrar", icono: "time-outline", fondo: C.clayT, color: C.clay, titulo: `Cobrarle a ${r.viejo.cliente}`, sub: `${fmtUsd(r.viejo.falta)}, lleva ${r.viejo.dias} ${r.viejo.dias === 1 ? "día" : "días"}`, ir: () => router.push({ pathname: "/cliente/[nombre]", params: { nombre: r.viejo!.cliente } }) });
  if (r.agotado) tareas.push({ id: "reponer", icono: "warning-outline", fondo: C.goldT, color: C.goldD, titulo: `Reponer ${nombreProducto(r.agotado.producto)}`, sub: `Agotado. Se ${r.agotado.vendidas === 1 ? "vendió 1" : `vendieron ${r.agotado.vendidas}`}`, ir: () => router.push("/stock") });
  tareas.push({ id: "cierre", icono: "calendar-outline", fondo: C.sageT, color: C.olive, titulo: "Cerrar la semana", sub: `${hoy === r.domingo ? "Hoy" : `El ${fmtLarga(r.domingo).toLowerCase()}`}, en la computadora` });

  return (
    <Pantalla>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <T s="marca">Navi</T>
        <Pastilla texto={`BCV ${fmtNum(datos.ajustes.tasaHoy)} Bs`} icono="swap-horizontal" fondo={C.paper} borde={C.line} alto={32} onPress={() => router.push("/tasa")} />
      </View>
      <T s="chico" style={{ color: C.mute, marginTop: -8 }}>{fmtLarga(hoy)}</T>

      <View style={{ backgroundColor: C.olive, borderRadius: 24, padding: 20, gap: 4 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
          <View>
            <T s="chico" style={{ color: C.cream }}>Cobrado esta semana</T>
            <T style={{ fontFamily: F.extra, fontSize: 44, color: C.cream, lineHeight: 52 }}>{fmtUsd(r.cobrado)}</T>
          </View>
          {puede("cuentas") ? <Pastilla texto={`Ganancia ${fmtUsd(r.ganancia)}`} fondo="#575A47" color={C.cream} alto={26} tam={11} /> : null}
        </View>
        <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", height: 92, marginTop: 6 }}>
          {r.barras.map((b, i) => (
            <View key={b.iso} style={{ alignItems: "center", gap: 6, width: 30 }}>
              <View style={{ width: 28, height: Math.max(4, (b.valor / max) * 66), borderRadius: 6, backgroundColor: i === 7 ? C.gold : "#6A6D58" }} />
              <T style={{ fontSize: 9, color: C.onOlive, fontFamily: F.medium }} numberOfLines={1}>{b.etiqueta}</T>
            </View>
          ))}
        </View>
      </View>

      <View style={{ flexDirection: "row", gap: 16 }}>
        <Tarjeta style={{ flex: 1, gap: 6 }} onPress={puede("fiados") ? () => router.push("/fiados") : undefined}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Ionicons name="people-outline" size={20} color={C.clay} />
            <T style={{ fontSize: 12, fontFamily: F.semi, color: C.mute }}>Te deben</T>
          </View>
          <T style={{ fontFamily: F.extra, fontSize: 24, color: C.olive }}>{fmtUsd(r.deben)}</T>
          <T style={{ fontSize: 12, color: C.mute }}>{r.fiados.length} {r.fiados.length === 1 ? "cliente" : "clientes"}</T>
        </Tarjeta>
        <Tarjeta style={{ flex: 1, gap: 6 }} onPress={puede("stock") ? () => router.push("/stock") : undefined}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Ionicons name="cube-outline" size={20} color={C.sage} />
            <T style={{ fontSize: 12, fontFamily: F.semi, color: C.mute }}>En casa</T>
          </View>
          <T style={{ fontFamily: F.extra, fontSize: 24, color: C.olive }}>{r.piezas} piezas</T>
          <T style={{ fontSize: 12, color: C.mute }}>{r.reponer} {r.reponer === 1 ? "modelo" : "modelos"} por reponer</T>
        </Tarjeta>
      </View>

      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", paddingHorizontal: 8, marginTop: 6 }}>
        <T style={{ fontFamily: F.bold, fontSize: 17, color: C.olive }}>Para hoy</T>
        <T style={{ fontSize: 12, color: C.mute }}>{tareas.length} {tareas.length === 1 ? "pendiente" : "pendientes"}</T>
      </View>
      <Lista filas={tareas} clave={(t) => t.id} fila={(t) => (
        <Pressable disabled={!t.ir} onPress={t.ir} style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 14, padding: 14, opacity: pressed ? 0.7 : 1 })}>
          <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: t.fondo, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name={t.icono} size={20} color={t.color} />
          </View>
          <View style={{ flex: 1 }}>
            <T style={{ fontFamily: F.semi, fontSize: 14, color: C.olive }} numberOfLines={1}>{t.titulo}</T>
            <T style={{ fontSize: 12, color: C.mute }} numberOfLines={1}>{t.sub}</T>
          </View>
          {t.ir ? <Ionicons name="chevron-forward" size={18} color={C.mute} /> : null}
        </Pressable>
      )} />
      {r.fiados.length === 0 && !r.agotado ? <T s="chico" style={{ color: C.mute, textAlign: "center" }}>Nadie te debe y no hay piezas vendidas agotadas.</T> : null}
      <T s="chico" style={{ color: C.mute, textAlign: "center", fontSize: 11 }}>Tasa del {fmtCorta(datos.ajustes.tasaFecha || hoy)}</T>
    </Pantalla>
  );
}
