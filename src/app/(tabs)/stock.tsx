import Ionicons from "@expo/vector-icons/Ionicons";
import { fmtUsd, nombreProducto, stockDe, sum, type EstadoStock } from "@navi/core";
import { useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { Buscador, Foto, Lista, Paginacion, Pantalla, Pastilla, Redondo, T, Vacio, type Icono } from "@/components/ui";
import { usePaginas } from "@/lib/paginar";
import { useStore } from "@/lib/store";
import { C, F } from "@/lib/tema";

const sinTildes = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const ESTILO: Record<EstadoStock, { fondo: string; color: string; icono: Icono; texto: string }> = {
  Reponer: { fondo: C.goldT, color: C.goldD, icono: "warning-outline", texto: "Reponer" },
  OK: { fondo: C.sageT, color: C.sageD, icono: "checkmark-circle-outline", texto: "OK" },
  Agotado: { fondo: C.clayT, color: C.clay, icono: "close-circle-outline", texto: "Agotado" },
};
const FILTROS: [string, EstadoStock | null][] = [["Todos", null], ["Reponer", "Reponer"], ["Agotados", "Agotado"], ["OK", "OK"]];

export default function Stock() {
  const { datos } = useStore();
  const [estado, setEstado] = useState<EstadoStock | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [q, setQ] = useState("");
  const stock = useMemo(() => stockDe(datos).filter((s) => s.producto.activo), [datos]);
  const orden: Record<EstadoStock, number> = { Agotado: 1, Reponer: 0, OK: 2 };
  const lista = stock
    .filter((s) => (!estado || s.estado === estado) && (!q || sinTildes(`${nombreProducto(s.producto)} ${s.producto.codigo} ${s.producto.color}`).includes(sinTildes(q))))
    .sort((a, b) => orden[a.estado] - orden[b.estado] || a.producto.codigo.localeCompare(b.producto.codigo));
  const pag = usePaginas(lista, 12, `${estado}|${q}`);
  const tiles = [
    { n: sum(stock, (s) => Math.max(0, s.stock)), texto: "piezas en casa", fondo: C.paper, color: C.olive, icono: null as Icono | null },
    { n: stock.filter((s) => s.estado === "Reponer").length, texto: "por reponer", fondo: C.goldT, color: C.goldD, icono: "warning-outline" as Icono },
    { n: stock.filter((s) => s.estado === "Agotado").length, texto: "agotados", fondo: C.clayT, color: C.clay, icono: "close-circle-outline" as Icono },
  ];
  return (
    <Pantalla titulo="Stock" accion={<Redondo icono={buscando ? "close" : "search"} etiqueta="Buscar" onPress={() => { setBuscando(!buscando); setQ(""); }} />}>
      {buscando ? <Buscador valor={q} onChange={setQ} placeholder="Busca por nombre o código" /> : null}
      <View style={{ flexDirection: "row", gap: 8 }}>
        {tiles.map((t) => (
          <View key={t.texto} style={{ flex: 1, height: 84, borderRadius: 18, padding: 14, backgroundColor: t.fondo, borderWidth: t.fondo === C.paper ? 1 : 0, borderColor: C.line, justifyContent: "space-between" }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <T style={{ fontFamily: F.extra, fontSize: 28, color: t.color, lineHeight: 32 }}>{t.n}</T>
              {t.icono ? <Ionicons name={t.icono} size={18} color={t.color} /> : null}
            </View>
            <T style={{ fontSize: 11, fontFamily: F.semi, color: t.color }}>{t.texto}</T>
          </View>
        ))}
      </View>

      <View style={{ flexDirection: "row", backgroundColor: "#ECE8DE", borderRadius: 14, padding: 3, height: 40 }}>
        {FILTROS.map(([texto, e]) => {
          const on = estado === e;
          return (
            <Pressable key={texto} onPress={() => setEstado(e)} accessibilityRole="tab" accessibilityState={{ selected: on }}
              style={{ flex: 1, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: on ? C.paper : "transparent", shadowColor: C.olive, shadowOpacity: on ? 0.08 : 0, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } }}>
              <T style={{ fontSize: 13, fontFamily: on ? F.bold : F.medium, color: on ? C.olive : C.mute }}>{texto}</T>
            </Pressable>
          );
        })}
      </View>

      {lista.length === 0 ? <Vacio icono="cube-outline" texto="No hay piezas con ese filtro." /> : (
        <Lista filas={pag.items} clave={(s) => s.producto.codigo} sangria={72} fila={(s) => {
          const e = ESTILO[s.estado];
          return (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 12 }}>
              <View style={{ opacity: s.stock <= 0 ? 0.45 : 1 }}><Foto foto={s.producto.foto} size={46} radius={12} /></View>
              <View style={{ flex: 1, gap: 2 }}>
                <T style={{ fontFamily: F.semi, fontSize: 14, color: C.olive }} numberOfLines={1}>{nombreProducto(s.producto)}</T>
                <T style={{ fontSize: 11, color: C.mute }}>{s.producto.codigo}    {fmtUsd(s.producto.precio)}{s.enCamino > 0 ? `    +${s.enCamino} en camino` : ""}</T>
              </View>
              <View style={{ alignItems: "flex-end", gap: 4 }}>
                <T style={{ fontFamily: F.extra, fontSize: 20, color: s.stock <= 0 ? C.clay : C.olive }}>{Math.max(0, s.stock)}</T>
                <Pastilla texto={e.texto} icono={e.icono} fondo={e.fondo} color={e.color} alto={22} tam={10} />
              </View>
            </View>
          );
        }} />
      )}
      <Paginacion p={pag} nombre="piezas" />
      <T s="chico" style={{ color: C.mute, textAlign: "center", fontSize: 12 }}>Los productos y los pedidos al proveedor se editan en la computadora.</T>
    </Pantalla>
  );
}
