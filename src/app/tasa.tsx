import { fmtBs, fmtCorta, parseMonto } from "@navi/core";
import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Boton, Campo, T, Tarjeta } from "@/components/ui";
import { useStore } from "@/lib/store";
import { C, F } from "@/lib/tema";

export default function Tasa() {
  const ins = useSafeAreaInsets();
  const { datos, bcv, actualizarTasa, tasaManual, puede, avisar } = useStore();
  const [texto, setTexto] = useState("");
  const a = datos.ajustes;
  const n = parseMonto(texto);
  return (
    <View style={{ flex: 1, backgroundColor: C.cream, padding: 20, paddingBottom: ins.bottom + 20, gap: 16 }}>
      <T s="titulo">Tasa del dólar</T>
      <Tarjeta style={{ backgroundColor: C.olive, gap: 4 }}>
        <T s="mini" style={{ color: C.onOlive }}>{a.tasaFuente === "manual" ? "Escrita a mano" : "BCV oficial"}</T>
        <T style={{ fontFamily: F.extra, fontSize: 32, color: C.cream }}>{fmtBs(a.tasaHoy)}</T>
        <T s="chico" style={{ color: C.onOlive }}>{a.tasaFecha ? `Vigente desde ${fmtCorta(a.tasaFecha)}` : ""}</T>
        <T s="chico" style={{ color: bcv.estado === "error" ? C.goldT : C.onOlive }}>
          {bcv.estado === "cargando" ? "Consultando el BCV…" : bcv.estado === "error" ? "Sin conexión con el BCV: se usa la última tasa." : "Conectado con el BCV."}
        </T>
      </Tarjeta>
      <Boton texto="Buscar de nuevo en el BCV" icono="refresh" tipo="suave" onPress={() => actualizarTasa(true)} cargando={bcv.estado === "cargando"} />
      {puede("ajustes", "editar") && (
        <View style={{ gap: 10 }}>
          <Campo etiqueta="Escribir otra tasa a mano" value={texto} onChangeText={setTexto} keyboardType="decimal-pad" placeholder={String(a.tasaHoy)} />
          <Boton texto="Usar esta tasa" disabled={!(n > 0)} onPress={async () => { await tasaManual(n); avisar("Tasa guardada."); router.back(); }} />
          <T s="chico" style={{ color: C.mute }}>Se respeta hasta que el BCV publique una nueva.</T>
        </View>
      )}
      <View style={{ flex: 1 }} />
      <Boton texto="Cerrar" tipo="oliva" onPress={() => router.back()} />
    </View>
  );
}
