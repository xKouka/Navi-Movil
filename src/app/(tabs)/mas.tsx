import Ionicons from "@expo/vector-icons/Ionicons";
import { fmtCorta, fmtNum } from "@navi/core";
import { router, type Href } from "expo-router";
import { Linking, Pressable, View } from "react-native";
import { Avatar, Lista, Pantalla, T, Tarjeta, type Icono } from "@/components/ui";
import { useStore } from "@/lib/store";
import { C, F } from "@/lib/tema";

interface Opcion { id: string; icono: Icono; titulo: string; sub: string; ir: () => void; peligro?: boolean }

export default function Mas() {
  const { datos, usuario, rol, puede, salir } = useStore();
  const opciones: Opcion[] = [];
  if (puede("clientes")) opciones.push({ id: "clientes", icono: "people-outline", titulo: "Clientes", sub: `${datos.clientes.length} anotados`, ir: () => router.push("/clientes" as Href) });
  opciones.push({ id: "tasa", icono: "swap-horizontal", titulo: "Tasa del dólar", sub: `${fmtNum(datos.ajustes.tasaHoy)} Bs${datos.ajustes.tasaFecha ? ` · desde el ${fmtCorta(datos.ajustes.tasaFecha)}` : ""}`, ir: () => router.push("/tasa") });
  opciones.push({ id: "web", icono: "desktop-outline", titulo: "Abrir en la computadora", sub: "Compras, cierre, cuentas, reportes y usuarios", ir: () => Linking.openURL("https://navi-caja.vercel.app") });
  return (
    <Pantalla titulo="Más">
      <Tarjeta style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
        <Avatar nombre={usuario.nombre} size={52} />
        <View style={{ flex: 1 }}>
          <T style={{ fontFamily: F.bold, fontSize: 17, color: C.olive }}>{usuario.nombre}</T>
          <T style={{ fontSize: 12, color: C.mute }} numberOfLines={1}>{usuario.email}</T>
          <T style={{ fontSize: 12, fontFamily: F.semi, color: C.goldD, marginTop: 2 }}>{rol?.nombre ?? ""}</T>
        </View>
      </Tarjeta>
      <Lista filas={opciones} clave={(o) => o.id} fila={(o) => (
        <Pressable onPress={o.ir} style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 14, padding: 14, opacity: pressed ? 0.7 : 1 })}>
          <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: C.sageT, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name={o.icono} size={20} color={C.olive} />
          </View>
          <View style={{ flex: 1 }}>
            <T style={{ fontFamily: F.semi, fontSize: 14, color: C.olive }}>{o.titulo}</T>
            <T style={{ fontSize: 12, color: C.mute }} numberOfLines={1}>{o.sub}</T>
          </View>
          <Ionicons name="chevron-forward" size={18} color={C.mute} />
        </Pressable>
      )} />
      <Pressable onPress={salir} style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, height: 52, borderRadius: 16, backgroundColor: C.clayT, opacity: pressed ? 0.8 : 1 })}>
        <Ionicons name="log-out-outline" size={20} color={C.clay} />
        <T style={{ fontFamily: F.bold, fontSize: 15, color: C.clay }}>Cerrar sesión</T>
      </Pressable>
      <T s="chico" style={{ color: C.mute, textAlign: "center", fontSize: 12 }}>Navi Caja en el teléfono</T>
    </Pantalla>
  );
}
