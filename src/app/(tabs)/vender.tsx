import Ionicons from "@expo/vector-icons/Ionicons";
import { fmtNum, fmtUsd, nombreProducto, stockDe } from "@navi/core";
import { router } from "expo-router";
import { useMemo, useRef, useState } from "react";
import { FlatList, Pressable, ScrollView, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Buscador, Chip, Foto, Paginacion, Pastilla, T, Vacio } from "@/components/ui";
import { useCarrito } from "@/lib/carrito";
import { usePaginas } from "@/lib/paginar";
import { useStore } from "@/lib/store";
import { C, F } from "@/lib/tema";

const sinTildes = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const plural: Record<string, string> = { JUEGO: "Juegos", COLLAR: "Collares", ARETES: "Aretes", "EAR CUFF": "Ear cuffs", ANILLOS: "Anillos", PULSERAS: "Pulseras", BRAZALETES: "Brazaletes", ARGOLLAS: "Argollas", "EAR WRAP": "Ear wraps" };

export default function Vender() {
  const { datos, avisar, puede } = useStore();
  const { piezas, poner } = useCarrito();
  const ins = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const ancho = (width - 32 - 16) / 2;
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string | null>(null);

  const stock = useMemo(() => stockDe(datos).filter((s) => s.producto.activo), [datos]);
  const categorias = useMemo(() => [...new Set(stock.map((s) => s.producto.categoria))].sort(), [stock]);
  const lista = stock
    .filter((s) => (!cat || s.producto.categoria === cat) && (!q || sinTildes(`${nombreProducto(s.producto)} ${s.producto.codigo} ${s.producto.color}`).includes(sinTildes(q))))
    .sort((a, b) => Number(b.stock > 0) - Number(a.stock > 0));
  const pag = usePaginas(lista, 10, `${cat}|${q}`);
  const listaRef = useRef<FlatList<(typeof lista)[number]>>(null);
  const lineas = Object.entries(piezas);
  const total = lineas.reduce((t, [c, n]) => t + (datos.productos.find((p) => p.codigo === c)?.precio ?? 0) * n, 0);
  const cuantas = lineas.reduce((t, [, n]) => t + n, 0);

  const sumar = (codigo: string, disp: number) => {
    const n = (piezas[codigo] ?? 0) + 1;
    if (n > disp) return avisar("No hay más piezas de esa en casa.");
    poner(codigo, n);
  };

  if (!puede("vender", "editar")) return <View style={{ flex: 1, backgroundColor: C.cream, paddingTop: ins.top + 40 }}><Vacio icono="lock-closed-outline" texto="Tu usuario no puede registrar ventas." /></View>;

  return (
    <View style={{ flex: 1, backgroundColor: C.cream }}>
      <FlatList
        ref={listaRef}
        data={pag.items}
        keyExtractor={(s) => s.producto.codigo}
        numColumns={2}
        columnWrapperStyle={{ gap: 16 }}
        contentContainerStyle={{ paddingTop: ins.top + 14, paddingHorizontal: 16, paddingBottom: cuantas ? 110 : 40, gap: 14 }}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={{ gap: 14, marginBottom: 2 }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <T style={{ fontFamily: F.bold, fontSize: 26, color: C.olive }}>Nueva venta</T>
              <Pastilla texto={`BCV ${fmtNum(datos.ajustes.tasaHoy)}`} icono="swap-horizontal" fondo={C.paper} borde={C.line} alto={30} tam={11} onPress={() => router.push("/tasa")} />
            </View>
            <Buscador valor={q} onChange={setQ} placeholder="Busca por nombre o código" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              <Chip texto="Todo" activo={!cat} onPress={() => setCat(null)} />
              {categorias.map((c) => <Chip key={c} texto={plural[c] ?? c[0] + c.slice(1).toLowerCase()} activo={cat === c} onPress={() => setCat(c)} />)}
            </ScrollView>
          </View>
        }
        ListFooterComponent={<Paginacion p={pag} nombre="piezas" alCambiar={() => listaRef.current?.scrollToOffset({ offset: 0, animated: false })} />}
        ListFooterComponentStyle={{ marginTop: 6 }}
        ListEmptyComponent={<Vacio icono="search" texto={q ? `No encontré nada con «${q}».` : "No hay productos activos."} />}
        renderItem={({ item: s }) => {
          const n = piezas[s.producto.codigo] ?? 0;
          const agotado = s.stock <= 0;
          const queda = agotado ? "Agotado" : s.stock === 1 ? "Queda 1" : `Quedan ${s.stock}`;
          return (
            <Pressable
              disabled={agotado}
              onPress={() => sumar(s.producto.codigo, s.stock)}
              accessibilityLabel={`${nombreProducto(s.producto)}, ${fmtUsd(s.producto.precio)}, ${queda}`}
              style={({ pressed }) => ({ flex: 1, maxWidth: ancho, backgroundColor: C.paper, borderRadius: 20, padding: 8, borderWidth: n ? 2 : 1, borderColor: n ? C.olive : C.line, opacity: pressed ? 0.88 : 1 })}
            >
              <View style={{ aspectRatio: 155 / 150, opacity: agotado ? 0.4 : 1 }}>
                <Foto foto={s.producto.foto} size={1000} radius={14} lleno />
              </View>
              <Pastilla texto={queda} icono={agotado ? "close-circle-outline" : undefined} fondo={agotado ? C.clayT : C.paper} color={agotado ? C.clay : C.olive} alto={24} tam={11} style={{ position: "absolute", top: 16, left: 16 }} />
              {n > 0 ? (
                <View style={{ position: "absolute", top: 16, right: 16, width: 28, height: 28, borderRadius: 14, backgroundColor: C.olive, alignItems: "center", justifyContent: "center" }}>
                  <T style={{ fontFamily: F.bold, fontSize: 13, color: C.cream }}>{n}</T>
                </View>
              ) : null}
              <View style={{ paddingHorizontal: 6, paddingTop: 10, paddingBottom: 6, gap: 2 }}>
                <T style={{ fontFamily: F.semi, fontSize: 13, color: agotado ? C.mute : C.olive }} numberOfLines={1}>{nombreProducto(s.producto)}</T>
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                  <T style={{ fontFamily: F.bold, fontSize: 16, color: agotado ? C.mute : C.olive }}>{fmtUsd(s.producto.precio)}</T>
                  {!agotado && !n ? (
                    <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: C.sageT, alignItems: "center", justifyContent: "center" }}>
                      <Ionicons name="add" size={20} color={C.olive} />
                    </View>
                  ) : <View style={{ height: 32 }} />}
                </View>
              </View>
            </Pressable>
          );
        }}
      />

      {cuantas > 0 ? (
        <Pressable onPress={() => router.push("/cobrar")} accessibilityRole="button" accessibilityLabel={`Cobrar ${cuantas} piezas, ${fmtUsd(total)}`}
          style={{ position: "absolute", left: 16, right: 16, bottom: 14, backgroundColor: C.olive, borderRadius: 20, height: 64, paddingHorizontal: 20, flexDirection: "row", alignItems: "center", shadowColor: C.olive, shadowOpacity: 0.3, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 6 }}>
          <View style={{ flex: 1 }}>
            <T style={{ fontSize: 12, color: C.onOlive }}>{cuantas} {cuantas === 1 ? "pieza" : "piezas"}</T>
            <T style={{ fontFamily: F.extra, fontSize: 20, color: C.cream }}>{fmtUsd(total)}</T>
          </View>
          <Pastilla texto="Cobrar" iconoDer="chevron-forward" fondo={C.gold} color={C.olive} alto={40} tam={14} />
        </Pressable>
      ) : null}
    </View>
  );
}
