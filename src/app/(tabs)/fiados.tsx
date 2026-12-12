import Ionicons from "@expo/vector-icons/Ionicons";
import { antiguedad, fiadosDe, fmtBs, fmtCorta, fmtUsd, resumenCuenta, sum } from "@navi/core";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { Buscador, Chip, Paginacion, Pantalla, Pastilla, Progreso, Redondo, T, Tarjeta, Vacio } from "@/components/ui";
import { usePaginas } from "@/lib/paginar";
import { useStore } from "@/lib/store";
import { C, F } from "@/lib/tema";
import { tonoDeuda } from "@/lib/deuda";
import { abrirWhatsApp } from "@/lib/whatsapp";

const sinTildes = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export default function Fiados() {
  const { datos, hoy } = useStore();
  const [filtro, setFiltro] = useState<"todas" | "viejas" | "abono">("todas");
  const [buscando, setBuscando] = useState(false);
  const [q, setQ] = useState("");
  const fiados = useMemo(() => fiadosDe(datos, hoy), [datos, hoy]);
  const total = sum(fiados, (f) => f.falta);
  const tramos = [
    { nombre: "Esta semana", valor: sum(fiados.filter((f) => antiguedad(f.dias) === "semana"), (f) => f.falta), color: C.sage },
    { nombre: "1 a 2 semanas", valor: sum(fiados.filter((f) => antiguedad(f.dias) === "dos"), (f) => f.falta), color: C.gold },
    { nombre: "Más de 2 semanas", valor: sum(fiados.filter((f) => antiguedad(f.dias) === "vieja"), (f) => f.falta), color: C.clay },
  ];
  const lista = fiados
    .filter((f) => (filtro !== "abono" || f.abonado > 0) && (!q || sinTildes(f.cliente).includes(sinTildes(q))))
    .sort((a, b) => (filtro === "viejas" ? b.dias - a.dias : b.falta - a.falta));
  const pag = usePaginas(lista, 8, `${filtro}|${q}`);
  const tel = (nombre: string) => datos.clientes.find((c) => c.nombre.toLowerCase() === nombre.toLowerCase())?.telefono;

  return (
    <Pantalla titulo="Fiados" accion={<Redondo icono={buscando ? "close" : "search"} etiqueta="Buscar" onPress={() => { setBuscando(!buscando); setQ(""); }} />}>
      {buscando ? <Buscador valor={q} onChange={setQ} placeholder="Buscar cliente" /> : null}
      <Tarjeta style={{ gap: 14 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <View>
            <T style={{ fontSize: 12, fontFamily: F.semi, color: C.mute }}>Te deben</T>
            <T style={{ fontFamily: F.extra, fontSize: 34, color: C.olive }}>{fmtUsd(total)}</T>
          </View>
          <View style={{ alignItems: "flex-end", paddingTop: 22 }}>
            <T style={{ fontFamily: F.bold, fontSize: 14, color: C.olive }}>{fmtBs(total * datos.ajustes.tasaHoy)}</T>
            <T style={{ fontSize: 11, color: C.mute }}>a la tasa de hoy</T>
          </View>
        </View>
        {total > 0 ? (
          <View style={{ flexDirection: "row", gap: 3, height: 10 }}>
            {tramos.filter((t) => t.valor > 0).map((t) => <View key={t.nombre} style={{ flex: t.valor, minWidth: 8, borderRadius: 5, backgroundColor: t.color }} />)}
          </View>
        ) : null}
        <View style={{ flexDirection: "row" }}>
          {tramos.map((t) => (
            <View key={t.nombre} style={{ flex: 1, flexDirection: "row", gap: 5 }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: t.color, marginTop: 4 }} />
              <View>
                <T style={{ fontSize: 10, color: C.mute }}>{t.nombre}</T>
                <T style={{ fontFamily: F.bold, fontSize: 13, color: C.olive }}>{fmtUsd(t.valor)}</T>
              </View>
            </View>
          ))}
        </View>
      </Tarjeta>

      <View style={{ flexDirection: "row", gap: 8 }}>
        <Chip texto={`Todas ${fiados.length}`} activo={filtro === "todas"} onPress={() => setFiltro("todas")} />
        <Chip texto="Más antiguas" activo={filtro === "viejas"} onPress={() => setFiltro("viejas")} />
        <Chip texto="Con abono" activo={filtro === "abono"} onPress={() => setFiltro("abono")} />
      </View>

      {lista.length === 0 ? <Vacio icono="happy-outline" texto={fiados.length ? "Nadie con ese filtro." : "Nadie te debe nada."} /> : pag.items.map((f) => {
        const tono = tonoDeuda(f);
        return (
          <Tarjeta key={f.cliente} style={{ padding: 14 }} onPress={() => router.push({ pathname: "/cliente/[nombre]", params: { nombre: f.cliente } })}>
            <View style={{ flexDirection: "row", gap: 12 }}>
              <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: tono.fondo, alignItems: "center", justifyContent: "center" }}>
                <T style={{ fontFamily: F.bold, fontSize: 17, color: tono.color }}>{f.cliente.trim()[0]?.toUpperCase()}</T>
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                  <T style={{ fontFamily: F.bold, fontSize: 15, color: C.olive, flex: 1 }} numberOfLines={1}>{f.cliente}</T>
                  <T style={{ fontFamily: F.extra, fontSize: 17, color: C.olive }}>{fmtUsd(f.falta)}</T>
                </View>
                <T style={{ fontSize: 12, color: C.mute }}>{f.abonado > 0 ? `Abonó ${fmtUsd(f.abonado)} de ${fmtUsd(f.total)}` : `${f.piezas} ${f.piezas === 1 ? "pieza" : "piezas"} desde el ${fmtCorta(f.desde)}`}</T>
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 2 }}>
                  {f.abonado > 0 ? <Progreso valor={f.abonado / f.total} ancho={150} /> : <Pastilla texto={f.dias === 0 ? "Hoy" : `Hace ${f.dias} ${f.dias === 1 ? "día" : "días"}`} icono="time-outline" fondo={tono.fondo} color={tono.color} alto={22} tam={10} />}
                  <Pressable onPress={() => abrirWhatsApp(tel(f.cliente), resumenCuenta(f, datos.productos, datos.ajustes.tasaHoy))} accessibilityLabel={`Escribirle a ${f.cliente}`} hitSlop={6}
                    style={({ pressed }) => ({ width: 44, height: 34, borderRadius: 12, backgroundColor: C.sageT, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.7 : 1 })}>
                    <Ionicons name="chatbubble-outline" size={19} color={C.olive} />
                  </Pressable>
                </View>
              </View>
            </View>
          </Tarjeta>
        );
      })}
      <Paginacion p={pag} nombre="clientes" />
    </Pantalla>
  );
}
