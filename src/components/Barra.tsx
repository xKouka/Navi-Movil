import Ionicons from "@expo/vector-icons/Ionicons";
import type { BottomTabBarProps } from "expo-router/build/layouts/Tabs";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Icono } from "@/components/ui";
import { useStore } from "@/lib/store";
import { C, F } from "@/lib/tema";

const ITEMS: { name: string; titulo: string; modulo: string; icono: Icono; activo: Icono }[] = [
  { name: "index", titulo: "Hoy", modulo: "hoy", icono: "home-outline", activo: "home" },
  { name: "stock", titulo: "Stock", modulo: "stock", icono: "cube-outline", activo: "cube" },
  { name: "vender", titulo: "Vender", modulo: "vender", icono: "add", activo: "add" },
  { name: "fiados", titulo: "Fiados", modulo: "fiados", icono: "people-outline", activo: "people" },
  { name: "mas", titulo: "Más", modulo: "", icono: "ellipsis-horizontal", activo: "ellipsis-horizontal" },
];

/** La barra de abajo del diseño: cuatro pestañas y el botón redondo de Vender en el centro. */
export function Barra({ state, navigateToTab }: BottomTabBarProps) {
  const ins = useSafeAreaInsets();
  const { puede, datos } = useStore();
  const actual = state.routes[state.index]?.name;
  const deben = new Set(datos.ventas.filter((v) => v.estado === "Fiado").map((v) => v.cliente.trim().toLowerCase())).size;
  const ir = (name: string) => {
    const ruta = state.routes.find((r) => r.name === name);
    if (ruta && actual !== name) navigateToTab(ruta.key);
  };
  return (
    <View style={{ backgroundColor: C.paper, borderTopWidth: 1, borderTopColor: C.line, paddingBottom: Math.max(ins.bottom, 10), flexDirection: "row" }}>
      {ITEMS.map((it) => {
        const visible = !it.modulo || puede(it.modulo);
        const on = actual === it.name;
        if (it.name === "vender") {
          return (
            <View key={it.name} style={{ flex: 1, alignItems: "center" }}>
              {visible ? (
                <Pressable onPress={() => ir(it.name)} accessibilityRole="button" accessibilityLabel="Vender" style={{ alignItems: "center" }}>
                  <View style={{ marginTop: -30, width: 62, height: 62, borderRadius: 31, backgroundColor: C.olive, borderWidth: 4, borderColor: C.cream, alignItems: "center", justifyContent: "center", shadowColor: C.olive, shadowOpacity: 0.28, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 6 }}>
                    <Ionicons name="add" size={30} color={C.cream} />
                  </View>
                  <Text style={{ fontFamily: F.bold, fontSize: 11, color: C.olive, marginTop: 3 }}>Vender</Text>
                </Pressable>
              ) : null}
            </View>
          );
        }
        return (
          <Pressable key={it.name} disabled={!visible} onPress={() => ir(it.name)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={it.titulo}
            style={{ flex: 1, alignItems: "center", paddingTop: 10, opacity: visible ? 1 : 0 }}>
            {on ? <View style={{ position: "absolute", top: 0, width: 20, height: 3, borderRadius: 2, backgroundColor: C.gold }} /> : null}
            <View>
              <Ionicons name={on ? it.activo : it.icono} size={24} color={on ? C.olive : C.mute} />
              {it.name === "fiados" && deben > 0 ? (
                <View style={{ position: "absolute", top: -4, right: -10, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: C.gold, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 }}>
                  <Text style={{ fontFamily: F.bold, fontSize: 10, color: C.olive }}>{deben}</Text>
                </View>
              ) : null}
            </View>
            <Text style={{ fontFamily: on ? F.bold : F.medium, fontSize: 11, color: on ? C.olive : C.mute, marginTop: 4 }}>{it.titulo}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
