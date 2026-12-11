import Ionicons from "@expo/vector-icons/Ionicons";
import { faltaDe, fmtUsd, monedaDe, nombreProducto, resumenCompra, stockDe, type Venta } from "@navi/core";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, Switch, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Cobro, cobroInicial, tasaDe, Total, type EstadoCobro } from "@/components/Cobro";
import { Boton, Cabecera, Foto, Lista, Pastilla, T } from "@/components/ui";
import { useCarrito } from "@/lib/carrito";
import { useStore } from "@/lib/store";
import { C, F } from "@/lib/tema";

const sinTildes = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export default function Cobrar() {
  const ins = useSafeAreaInsets();
  const { datos, hoy, vender } = useStore();
  const { piezas, poner, vaciar } = useCarrito();
  const [cliente, setCliente] = useState("");
  const [fiado, setFiado] = useState(false);
  const [cobro, setCobro] = useState<EstadoCobro>(cobroInicial);
  const [guardando, setGuardando] = useState(false);
  const [hecha, setHecha] = useState<Venta[] | null>(null);

  const stock = useMemo(() => new Map(stockDe(datos).map((s) => [s.producto.codigo, s.stock])), [datos]);
  const lineas = Object.entries(piezas).map(([codigo, n]) => ({ codigo, n, p: datos.productos.find((x) => x.codigo === codigo)! })).filter((l) => l.p);
  const total = lineas.reduce((t, l) => t + l.p.precio * l.n, 0);
  const cuantas = lineas.reduce((t, l) => t + l.n, 0);
  const tasa = tasaDe(cobro, datos.ajustes.tasaHoy);

  // Clientes que más compran primero; al escribir, los que coinciden.
  const sugeridos = useMemo(() => {
    const cuenta = new Map<string, { nombre: string; n: number }>();
    for (const v of datos.ventas) {
      const k = v.cliente.trim().toLowerCase();
      cuenta.set(k, { nombre: cuenta.get(k)?.nombre ?? v.cliente.trim(), n: (cuenta.get(k)?.n ?? 0) + 1 });
    }
    for (const c of datos.clientes) if (!cuenta.has(c.nombre.toLowerCase())) cuenta.set(c.nombre.toLowerCase(), { nombre: c.nombre, n: 0 });
    const s = sinTildes(cliente.trim());
    return [...cuenta.values()].filter((x) => !s || (sinTildes(x.nombre).includes(s) && sinTildes(x.nombre) !== s)).sort((a, b) => b.n - a.n).slice(0, 4).map((x) => x.nombre);
  }, [datos, cliente]);
  const nuevo = cliente.trim() && !datos.clientes.some((c) => c.nombre.toLowerCase() === cliente.trim().toLowerCase()) && !datos.ventas.some((v) => v.cliente.trim().toLowerCase() === cliente.trim().toLowerCase());

  const guardar = async () => {
    setGuardando(true);
    try {
      const ventas = await vender({
        cliente, fiado, metodo: fiado ? null : cobro.metodo, tasa,
        lineas: lineas.map((l) => ({ codigo: l.codigo, cantidad: l.n })),
        captura: fiado ? null : cobro.captura,
      });
      vaciar();
      setHecha(ventas);
    } catch {
      /* el aviso ya lo muestra el store */
    } finally {
      setGuardando(false);
    }
  };

  if (hecha) {
    const c = hecha[0]?.cliente ?? "";
    const monto = hecha.reduce((t, v) => t + v.precio * v.cantidad, 0);
    const mandar = () => {
      const texto = resumenCompra(hecha, datos.productos, { tasa: datos.ajustes.tasaHoy, falta: faltaDe(datos, c, hoy) });
      const tel = datos.clientes.find((x) => x.nombre.toLowerCase() === c.toLowerCase())?.telefono?.replace(/\D/g, "").replace(/^0/, "58");
      Linking.openURL(`https://wa.me/${tel || ""}?text=${encodeURIComponent(texto)}`);
    };
    return (
      <View style={{ flex: 1, backgroundColor: C.cream, padding: 24, paddingTop: ins.top + 60, paddingBottom: ins.bottom + 20, gap: 14 }}>
        <View style={{ alignItems: "center", gap: 12, flex: 1, justifyContent: "center" }}>
          <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: C.sageT, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="checkmark" size={46} color={C.olive} />
          </View>
          <T style={{ fontFamily: F.bold, fontSize: 24, color: C.olive }}>Venta guardada</T>
          <T style={{ fontSize: 15, color: C.mute, textAlign: "center" }}>{c} · {fmtUsd(monto)}{hecha[0]?.estado === "Fiado" ? " · fiado" : ""}</T>
          <T style={{ fontSize: 13, color: C.mute, textAlign: "center", maxWidth: 300 }}>¿Le mandas el resumen? Se abre WhatsApp con el mensaje listo y tú lo envías.</T>
        </View>
        <Boton texto="Mandarle el resumen" icono="logo-whatsapp" onPress={mandar} />
        <Boton texto="Listo" tipo="suave" onPress={() => router.back()} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: C.cream }}>
      <ScrollView contentContainerStyle={{ paddingTop: ins.top + 14, paddingHorizontal: 16, paddingBottom: 20, gap: 16 }} keyboardShouldPersistTaps="handled">
        <Cabecera titulo="Cobrar" volver={() => router.back()} derecha={<Pastilla texto={`${cuantas} ${cuantas === 1 ? "pieza" : "piezas"}`} />} />

        {lineas.length === 0 ? <T s="chico" style={{ color: C.mute, textAlign: "center", padding: 24 }}>No hay piezas en la venta.</T> : (
          <Lista filas={lineas} clave={(l) => l.codigo} fila={(l) => (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 12 }}>
              <Foto foto={l.p.foto} size={44} radius={10} />
              <View style={{ flex: 1 }}>
                <T style={{ fontFamily: F.semi, fontSize: 14, color: C.olive }} numberOfLines={1}>{nombreProducto(l.p)}</T>
                <T style={{ fontSize: 13, color: C.mute }}>{fmtUsd(l.p.precio)}</T>
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", backgroundColor: C.cream, borderRadius: 17, padding: 3, gap: 4 }}>
                <Pressable onPress={() => poner(l.codigo, l.n - 1)} accessibilityLabel="Quitar una" style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: C.paper, alignItems: "center", justifyContent: "center" }}>
                  <Ionicons name={l.n === 1 ? "trash-outline" : "remove"} size={16} color={C.olive} />
                </Pressable>
                <T style={{ fontFamily: F.bold, fontSize: 14, color: C.olive, minWidth: 30, textAlign: "center" }}>{l.n}</T>
                <Pressable disabled={l.n >= (stock.get(l.codigo) ?? 0)} onPress={() => poner(l.codigo, l.n + 1)} accessibilityLabel="Añadir una"
                  style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: C.olive, alignItems: "center", justifyContent: "center", opacity: l.n >= (stock.get(l.codigo) ?? 0) ? 0.35 : 1 }}>
                  <Ionicons name="add" size={16} color={C.cream} />
                </Pressable>
              </View>
            </View>
          )} />
        )}

        <View style={{ gap: 8 }}>
          <T style={{ fontSize: 12, fontFamily: F.semi, color: C.mute, marginLeft: 8 }}>Cliente</T>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: C.paper, borderRadius: 14, borderWidth: cliente ? 1.5 : 1, borderColor: cliente ? C.olive : C.line, paddingHorizontal: 14, height: 48 }}>
            <Ionicons name="person-outline" size={20} color={C.olive} />
            <TextInputCliente valor={cliente} onChange={setCliente} />
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} keyboardShouldPersistTaps="handled">
            {sugeridos.map((n) => <Pastilla key={n} texto={n} fondo={C.paper} borde={C.line} alto={30} onPress={() => setCliente(n)} />)}
            {nuevo ? <Pastilla texto={`+ Nuevo: ${cliente.trim()}`} fondo={C.cream} borde={C.line} alto={30} /> : null}
          </ScrollView>
        </View>

        {!fiado ? <Cobro valor={cobro} onChange={setCobro} tasaHoy={datos.ajustes.tasaHoy} /> : null}

        <Total usd={total} tasa={fiado ? datos.ajustes.tasaHoy : tasa} enBs={!fiado && monedaDe(cobro.metodo) === "Bs"} />

        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 8 }}>
          <T style={{ fontSize: 14, color: C.olive }}>Es fiado, me paga después</T>
          <Switch value={fiado} onValueChange={setFiado} trackColor={{ true: C.gold, false: "#D9D6CB" }} thumbColor={C.paper} />
        </View>
      </ScrollView>
      <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: Math.max(ins.bottom, 14), backgroundColor: C.cream }}>
        <Boton texto={`Guardar venta de ${fmtUsd(total)}`} onPress={guardar} cargando={guardando} disabled={!cliente.trim() || !cuantas} />
      </View>
    </KeyboardAvoidingView>
  );
}

function TextInputCliente({ valor, onChange }: { valor: string; onChange: (s: string) => void }) {
  return (
    <TextInput value={valor} onChangeText={onChange} placeholder="Nombre del cliente" placeholderTextColor={C.mute} autoCapitalize="words" accessibilityLabel="Cliente"
      style={{ flex: 1, fontFamily: F.semi, fontSize: 15, color: C.olive, paddingVertical: 10 }} />
  );
}
