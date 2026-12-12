import { clientasDe, fmtUsd } from "@navi/core";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { ClienteSheet } from "@/components/ClienteSheet";
import { Avatar, Buscador, Cabecera, Chip, Fila, Lista, Paginacion, Pantalla, Redondo, T, Vacio } from "@/components/ui";
import { usePaginas } from "@/lib/paginar";
import { useStore } from "@/lib/store";
import { C, F } from "@/lib/tema";

const sinTildes = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export default function Clientes() {
  const { datos, hoy, puede } = useStore();
  const [q, setQ] = useState("");
  const [filtro, setFiltro] = useState<"todos" | "deben" | "dormidos">("todos");
  const [nuevo, setNuevo] = useState(false);
  const fichas = useMemo(() => clientasDe(datos, hoy).sort((a, b) => a.cliente.nombre.localeCompare(b.cliente.nombre, "es")), [datos, hoy]);
  const lista = fichas.filter((f) =>
    (!q || sinTildes(`${f.cliente.nombre} ${f.cliente.telefono ?? ""} ${f.cliente.instagram ?? ""}`).includes(sinTildes(q))) &&
    (filtro === "todos" || (filtro === "deben" ? f.debe > 0 : (f.sinComprar ?? 0) >= 30)));
  const pag = usePaginas(lista, 15, `${filtro}|${q}`);
  return (
    <Pantalla>
      <Cabecera titulo="Clientes" volver={() => router.back()} derecha={puede("clientes", "editar") ? <Redondo icono="person-add-outline" etiqueta="Nuevo cliente" onPress={() => setNuevo(true)} /> : undefined} />
      <Buscador valor={q} onChange={setQ} placeholder="Buscar por nombre, teléfono o Instagram" />
      <Fila style={{ gap: 8 }}>
        <Chip texto={`Todos ${fichas.length}`} activo={filtro === "todos"} onPress={() => setFiltro("todos")} />
        <Chip texto="Deben" activo={filtro === "deben"} onPress={() => setFiltro("deben")} />
        <Chip texto="Sin comprar 30+ días" activo={filtro === "dormidos"} onPress={() => setFiltro("dormidos")} />
      </Fila>
      {lista.length === 0 ? <Vacio icono="people-outline" texto="No hay clientes con ese filtro." /> : (
        <Lista filas={pag.items} clave={(f) => f.cliente.nombre} sangria={64} fila={(f) => (
            <Pressable onPress={() => router.push({ pathname: "/cliente/[nombre]", params: { nombre: f.cliente.nombre } })}
              style={({ pressed }) => ({ padding: 12, opacity: pressed ? 0.7 : 1 })}>
              <Fila>
                <Avatar nombre={f.cliente.nombre} size={38} />
                <View style={{ flex: 1 }}>
                  <T style={{ fontFamily: F.semi }}>{f.cliente.nombre}</T>
                  <T s="chico" style={{ color: C.mute }}>
                    {f.compras ? `${f.compras} ${f.compras === 1 ? "compra" : "compras"} · ${fmtUsd(f.gastado)}` : "Todavía no compra"}
                  </T>
                </View>
                {f.debe > 0 ? <T style={{ fontFamily: F.bold, color: C.goldD }}>Debe {fmtUsd(f.debe)}</T> : null}
              </Fila>
            </Pressable>
          )} />
      )}
      <Paginacion p={pag} nombre="clientes" />
      <ClienteSheet visible={nuevo} onClose={() => setNuevo(false)} />
    </Pantalla>
  );
}
