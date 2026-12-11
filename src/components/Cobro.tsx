import Ionicons from "@expo/vector-icons/Ionicons";
import { fmtBs, fmtNum, fmtUsd, METODOS_EN_USO, monedaDe, parseMonto, pideCaptura, type Metodo } from "@navi/core";
import { Image } from "expo-image";
import { Pressable, TextInput, View } from "react-native";
import { T } from "@/components/ui";
import { tomarCaptura, type Captura } from "@/lib/foto";
import { C, F } from "@/lib/tema";

export interface EstadoCobro {
  metodo: Metodo;
  tasaTexto: string;
  captura: Captura | null;
}

export const cobroInicial = (): EstadoCobro => ({ metodo: "Pago móvil (Bs)", tasaTexto: "", captura: null });

/** La tasa de este cobro: la escrita, o la del día si está vacía. */
export const tasaDe = (c: EstadoCobro, tasaHoy: number) => {
  const t = parseMonto(c.tasaTexto);
  return t > 0 ? t : tasaHoy;
};

const partes = (m: Metodo) => {
  const r = /^(.*) \((.*)\)$/.exec(m);
  return r ? [r[1], r[2]] : [m, ""];
};

const Etiqueta = ({ children }: { children: string }) => <T style={{ fontSize: 12, fontFamily: F.semi, color: C.mute, marginLeft: 8 }}>{children}</T>;

/** «Cómo pagó» del diseño: cuatro botones en 2×2. Si es en Bs, la tasa de este cobro y la captura del pago. */
export function Cobro({ valor, onChange, tasaHoy }: { valor: EstadoCobro; onChange: (c: EstadoCobro) => void; tasaHoy: number }) {
  const enBs = monedaDe(valor.metodo) === "Bs";
  const tasa = tasaDe(valor, tasaHoy);
  const dif = tasaHoy ? ((tasa - tasaHoy) / tasaHoy) * 100 : 0;
  const pedir = async (origen: "galeria" | "camara") => {
    const c = await tomarCaptura(origen);
    if (c) onChange({ ...valor, captura: c });
  };
  return (
    <View style={{ gap: 10 }}>
      <Etiqueta>Cómo pagó</Etiqueta>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {METODOS_EN_USO.map((m) => {
          const on = valor.metodo === m;
          const [nombre, moneda] = partes(m);
          return (
            <Pressable key={m} onPress={() => onChange({ ...valor, metodo: m, captura: on ? valor.captura : null })} accessibilityRole="radio" accessibilityState={{ selected: on }}
              style={{ width: "48.8%", height: 46, borderRadius: 14, paddingHorizontal: 14, flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: on ? C.olive : C.paper, borderWidth: on ? 0 : 1, borderColor: C.line }}>
              <T style={{ fontFamily: F.semi, fontSize: 14, color: on ? C.cream : C.olive }} numberOfLines={1}>{nombre}</T>
              <T style={{ fontSize: 12, color: on ? C.onOlive : C.mute }}>{moneda}</T>
            </Pressable>
          );
        })}
      </View>

      {enBs ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: C.paper, borderRadius: 14, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14, height: 48, marginTop: 4 }}>
          <T style={{ fontSize: 12, fontFamily: F.semi, color: C.mute }}>Tasa</T>
          <TextInput
            value={valor.tasaTexto}
            onChangeText={(t) => onChange({ ...valor, tasaTexto: t })}
            placeholder={fmtNum(tasaHoy)}
            placeholderTextColor={C.mute}
            keyboardType="decimal-pad"
            accessibilityLabel="Tasa de este cobro, Bs por dólar"
            style={{ flex: 1, fontFamily: F.bold, fontSize: 15, color: C.olive, paddingVertical: 10 }}
          />
          {valor.tasaTexto ? (
            <Pressable onPress={() => onChange({ ...valor, tasaTexto: "" })} hitSlop={8}>
              <T style={{ fontSize: 12, fontFamily: F.bold, color: C.goldD }}>{Math.abs(dif) > 0.05 ? `${dif > 0 ? "+" : ""}${dif.toFixed(1)}% · Usar BCV` : "Usar BCV"}</T>
            </Pressable>
          ) : <T style={{ fontSize: 12, color: C.mute }}>BCV hoy</T>}
        </View>
      ) : null}

      {pideCaptura(valor.metodo) ? (
        valor.captura ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: C.paper, borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 8 }}>
            <Image source={valor.captura.uri} style={{ width: 44, height: 44, borderRadius: 10 }} contentFit="cover" />
            <T style={{ flex: 1, fontFamily: F.semi, fontSize: 14, color: C.olive }}>Captura del pago lista</T>
            <Pressable onPress={() => onChange({ ...valor, captura: null })} hitSlop={10} accessibilityLabel="Quitar captura" style={{ padding: 6 }}>
              <Ionicons name="trash-outline" size={20} color={C.clay} />
            </Pressable>
          </View>
        ) : (
          <View style={{ flexDirection: "row", gap: 8 }}>
            {([["galeria", "images-outline", "Subir captura"], ["camara", "camera-outline", "Tomar foto"]] as const).map(([o, ic, txt]) => (
              <Pressable key={o} onPress={() => pedir(o)} style={({ pressed }) => ({ flex: 1, height: 46, borderRadius: 14, borderWidth: 1, borderStyle: "dashed", borderColor: C.sage, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, opacity: pressed ? 0.7 : 1 })}>
                <Ionicons name={ic} size={18} color={C.olive} />
                <T style={{ fontFamily: F.semi, fontSize: 13, color: C.olive }}>{txt}</T>
              </Pressable>
            ))}
          </View>
        )
      ) : null}
    </View>
  );
}

/** Recuadro dorado del total, en $ y en Bs a la tasa del cobro. */
export function Total({ usd, tasa, enBs, titulo = "Total" }: { usd: number; tasa: number; enBs: boolean; titulo?: string }) {
  return (
    <View style={{ backgroundColor: C.goldT, borderRadius: 18, padding: 18, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
      <View>
        <T style={{ fontSize: 12, fontFamily: F.semi, color: C.goldD }}>{titulo}</T>
        <T style={{ fontFamily: F.extra, fontSize: 30, color: C.olive }}>{fmtUsd(usd)}</T>
      </View>
      <View style={{ alignItems: "flex-end" }}>
        <T style={{ fontFamily: F.bold, fontSize: 18, color: C.olive }}>{fmtBs(usd * tasa)}</T>
        <T style={{ fontSize: 11, color: C.goldD }}>{enBs ? `a ${fmtNum(tasa)} Bs por $` : `a la tasa de hoy`}</T>
      </View>
    </View>
  );
}
