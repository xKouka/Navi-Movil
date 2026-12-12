import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { createContext, useContext, useRef, type ComponentProps, type ComponentRef, type ReactNode } from "react";
import {
  ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
  type StyleProp, type TextInputProps, type TextStyle, type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { urlFoto } from "@/lib/foto";
import { numerosDePagina, type Paginas } from "@/lib/paginar";
import { C, F, R } from "@/lib/tema";

export type Icono = ComponentProps<typeof Ionicons>["name"];

export function T({ children, s, style, numberOfLines }: {
  children: ReactNode;
  s?: "titulo" | "h2" | "cuerpo" | "chico" | "mini" | "numero" | "marca";
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
}) {
  return <Text numberOfLines={numberOfLines} style={[st.t, s && st[s], style]}>{children}</Text>;
}

export function Tarjeta({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  if (onPress)
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [st.tarjeta, style, pressed && { opacity: 0.85 }]}>
        {children}
      </Pressable>
    );
  return <View style={[st.tarjeta, style]}>{children}</View>;
}

export function Boton({ texto, onPress, tipo = "oliva", icono, disabled, cargando, style }: {
  texto: string;
  onPress: () => void;
  tipo?: "oro" | "oliva" | "suave" | "peligro";
  icono?: Icono;
  disabled?: boolean;
  cargando?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const fondo = { oro: C.gold, oliva: C.olive, suave: C.paper, peligro: C.clayT }[tipo];
  const color = { oro: C.olive, oliva: C.cream, suave: C.olive, peligro: C.clay }[tipo];
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || cargando}
      onPress={onPress}
      style={({ pressed }) => [st.boton, { backgroundColor: fondo, opacity: disabled ? 0.45 : pressed ? 0.85 : 1 }, tipo === "suave" && { borderWidth: 1, borderColor: C.line }, style]}
    >
      {cargando ? <ActivityIndicator color={color} /> : icono ? <Ionicons name={icono} size={19} color={color} /> : null}
      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[st.botonTxt, { color }]}>{texto}</Text>
    </Pressable>
  );
}

export function Chip({ texto, activo, onPress }: { texto: string; activo?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[st.chip, activo && st.chipActivo]}>
      <Text style={[st.chipTxt, activo && { color: C.cream }]}>{texto}</Text>
    </Pressable>
  );
}

export function Campo({ etiqueta, ...p }: TextInputProps & { etiqueta?: string }) {
  return (
    <View style={{ gap: 6 }}>
      {etiqueta ? <T s="chico" style={{ color: C.mute, fontFamily: F.semi }}>{etiqueta}</T> : null}
      <TextInput placeholderTextColor={C.mute} {...p} style={[st.campo, p.style]} />
    </View>
  );
}

export function Buscador({ valor, onChange, placeholder }: { valor: string; onChange: (s: string) => void; placeholder: string }) {
  return (
    <View style={st.buscador}>
      <Ionicons name="search" size={20} color={C.mute} />
      <TextInput value={valor} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={C.mute} style={st.buscadorInput} autoCorrect={false} />
      {valor ? (
        <Pressable onPress={() => onChange("")} hitSlop={10}>
          <Ionicons name="close-circle" size={18} color={C.mute} />
        </Pressable>
      ) : null}
    </View>
  );
}

/** Foto del producto; sin foto, el destello dorado de Navi. `lleno` ocupa todo el espacio del padre. */
export function Foto({ foto, size, radius = 14, lleno }: { foto: string | null; size: number; radius?: number; lleno?: boolean }) {
  const url = urlFoto(foto);
  return (
    <View style={[st.foto, lleno ? { width: "100%", height: "100%" } : { width: size, height: size }, { borderRadius: radius }]}>
      {url ? <Image source={url} style={{ width: "100%", height: "100%" }} contentFit="cover" /> : <Ionicons name="sparkles" size={lleno ? 46 : size * 0.45} color={C.gold} />}
    </View>
  );
}

const TONOS = [C.sageT, C.goldT, C.clayT, "#e3e7ef", "#ece3ef"];
export function Avatar({ nombre, size = 40 }: { nombre: string; size?: number }) {
  const ini = nombre.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("");
  const tono = TONOS[[...nombre].reduce((s, c) => s + c.charCodeAt(0), 0) % TONOS.length];
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: tono, alignItems: "center", justifyContent: "center" }}>
      <Text style={{ fontFamily: F.bold, color: C.olive, fontSize: size * 0.36 }}>{ini}</Text>
    </View>
  );
}

export function Etiqueta({ texto, tono = "salvia" }: { texto: string; tono?: "salvia" | "oro" | "barro" }) {
  const [bg, fg] = { salvia: [C.sageT, C.sageD], oro: [C.goldT, C.goldD], barro: [C.clayT, C.clay] }[tono];
  return (
    <View style={{ backgroundColor: bg, paddingHorizontal: 9, paddingVertical: 3, borderRadius: R.chip, alignSelf: "flex-start" }}>
      <Text style={{ color: fg, fontFamily: F.bold, fontSize: 11 }}>{texto}</Text>
    </View>
  );
}

export function Vacio({ icono, texto }: { icono: Icono; texto: string }) {
  return (
    <View style={{ alignItems: "center", padding: 32, gap: 10 }}>
      <Ionicons name={icono} size={34} color={C.sage} />
      <T s="chico" style={{ color: C.mute, textAlign: "center" }}>{texto}</T>
    </View>
  );
}

/** Hoja que sube desde abajo, con su propio scroll y el título fijo. */
export function Hoja({ visible, titulo, onClose, children, pie }: { visible: boolean; titulo: string; onClose: () => void; children: ReactNode; pie?: ReactNode }) {
  const ins = useSafeAreaInsets();
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <Pressable style={st.velo} onPress={onClose} />
        <View style={[st.hoja, { paddingBottom: Math.max(ins.bottom, 16) }]}>
          <View style={st.hojaCab}>
            <T s="h2" style={{ flex: 1 }}>{titulo}</T>
            <Pressable onPress={onClose} hitSlop={12} accessibilityLabel="Cerrar">
              <Ionicons name="close" size={24} color={C.olive} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
          {pie ? <View style={{ paddingHorizontal: 20, paddingTop: 8 }}>{pie}</View> : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** Lleva la pantalla arriba; lo usa la paginación al cambiar de página. */
const SubirCtx = createContext<(() => void) | null>(null);

export function Pantalla({ children, titulo, accion }: { children: ReactNode; titulo?: string; accion?: ReactNode }) {
  const ins = useSafeAreaInsets();
  const ref = useRef<ComponentRef<typeof ScrollView>>(null);
  return (
    <SubirCtx.Provider value={() => ref.current?.scrollTo({ y: 0, animated: false })}>
      <ScrollView ref={ref} style={{ flex: 1, backgroundColor: C.cream }} contentContainerStyle={{ paddingTop: ins.top + 14, paddingHorizontal: 16, paddingBottom: 120, gap: 16 }} keyboardShouldPersistTaps="handled">
        {titulo ? <Cabecera titulo={titulo} derecha={accion} /> : null}
        {children}
      </ScrollView>
    </SubirCtx.Provider>
  );
}

/**
 * Paginación: ‹ 1 2 3 … 9 › y «1–10 de 36». No se muestra si todo cabe en una página.
 * Al cambiar de página sube al inicio de la pantalla, salvo con `subir={false}`
 * o si se pasa `alCambiar` (por ejemplo, para una FlatList).
 */
export function Paginacion({ p, nombre = "resultados", subir = true, alCambiar }: { p: Paginas; nombre?: string; subir?: boolean; alCambiar?: () => void }) {
  const subirPantalla = useContext(SubirCtx);
  if (p.paginas <= 1) return null;
  const ir = (n: number) => {
    if (n === p.pagina || n < 1 || n > p.paginas) return;
    p.ir(n);
    // Sube después de pintar la página nueva; si no, el salto se pierde cuando cambia el alto.
    const accion = alCambiar ?? (subir ? subirPantalla : null);
    if (accion) setTimeout(accion, 30);
  };
  const flecha = (icono: Icono, n: number, etiqueta: string) => {
    const off = n < 1 || n > p.paginas;
    return (
      <Pressable onPress={() => ir(n)} disabled={off} hitSlop={6} accessibilityRole="button" accessibilityLabel={etiqueta} accessibilityState={{ disabled: off }}
        style={({ pressed }) => [st.pag, { opacity: off ? 0.35 : pressed ? 0.7 : 1 }]}>
        <Ionicons name={icono} size={18} color={C.olive} />
      </Pressable>
    );
  };
  return (
    <View style={{ alignItems: "center", gap: 8, paddingTop: 2 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        {flecha("chevron-back", p.pagina - 1, "Página anterior")}
        {numerosDePagina(p.pagina, p.paginas).map((n, i) => n === "…" ? (
          <T key={`e${i}`} style={{ width: 18, textAlign: "center", color: C.mute }}>…</T>
        ) : (
          <Pressable key={n} onPress={() => ir(n)} hitSlop={4} accessibilityRole="button" accessibilityLabel={`Página ${n}`} accessibilityState={{ selected: n === p.pagina }}
            style={({ pressed }) => [st.pag, n === p.pagina && { backgroundColor: C.olive, borderColor: C.olive }, { opacity: pressed ? 0.7 : 1 }]}>
            <Text style={{ fontFamily: F.bold, fontSize: 14, color: n === p.pagina ? C.cream : C.olive }}>{n}</Text>
          </Pressable>
        ))}
        {flecha("chevron-forward", p.pagina + 1, "Página siguiente")}
      </View>
      <T style={{ fontSize: 12, color: C.mute }}>{p.desde}–{p.hasta} de {p.total} {nombre}</T>
    </View>
  );
}

export function Fila({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: "row", alignItems: "center", gap: 12 }, style]}>{children}</View>;
}

const st = StyleSheet.create({
  t: { fontFamily: F.medium, color: C.ink, fontSize: 15 },
  titulo: { fontFamily: F.bold, fontSize: 28, color: C.olive },
  h2: { fontFamily: F.bold, fontSize: 17, color: C.olive },
  cuerpo: { fontFamily: F.medium, fontSize: 15 },
  chico: { fontFamily: F.medium, fontSize: 13 },
  mini: { fontFamily: F.semi, fontSize: 11, color: C.mute, textTransform: "uppercase", letterSpacing: 0.6 },
  numero: { fontFamily: F.extra, fontSize: 24, color: C.olive },
  marca: { fontFamily: F.display, fontSize: 34, color: C.olive },
  tarjeta: { backgroundColor: C.paper, borderRadius: R.card, padding: 18, borderWidth: 1, borderColor: C.line },
  boton: { minHeight: 52, borderRadius: 16, paddingHorizontal: 14, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  botonTxt: { fontFamily: F.bold, fontSize: 15, flexShrink: 1 },
  chip: { paddingHorizontal: 16, height: 34, justifyContent: "center", borderRadius: R.chip, backgroundColor: C.paper, borderWidth: 1, borderColor: C.line },
  chipActivo: { backgroundColor: C.olive, borderColor: C.olive },
  chipTxt: { fontFamily: F.semi, fontSize: 13, color: C.olive },
  campo: { backgroundColor: C.paper, borderWidth: 1, borderColor: C.line, borderRadius: R.field, paddingHorizontal: 14, minHeight: 48, fontFamily: F.medium, fontSize: 16, color: C.ink },
  buscador: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: C.paper, borderRadius: R.field, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14, minHeight: 48 },
  buscadorInput: { flex: 1, fontFamily: F.medium, fontSize: 15, color: C.ink, paddingVertical: 10 },
  foto: { backgroundColor: C.goldT, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  velo: { flex: 1, backgroundColor: "rgba(46,48,39,0.45)" },
  hoja: { backgroundColor: C.cream, borderTopLeftRadius: 26, borderTopRightRadius: 26, maxHeight: "88%" },
  redondo: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.paper, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  pag: { minWidth: 38, height: 38, paddingHorizontal: 6, borderRadius: 19, backgroundColor: C.paper, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  lista: { backgroundColor: C.paper, borderRadius: R.card, borderWidth: 1, borderColor: C.line, overflow: "hidden" },
  hojaCab: { flexDirection: "row", alignItems: "center", paddingHorizontal: 20, paddingTop: 18, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: C.line },
});

/** Pastilla del diseño: fondo suave, texto en negrita y un ícono opcional. */
export function Pastilla({ texto, icono, iconoDer, fondo = C.sageT, color = C.olive, borde, alto = 28, tam = 12, onPress, style }: {
  texto: string;
  icono?: Icono;
  iconoDer?: Icono;
  fondo?: string;
  color?: string;
  borde?: string;
  alto?: number;
  tam?: number;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const cuerpo = (
    <>
      {icono ? <Ionicons name={icono} size={tam + 2} color={color} /> : null}
      <Text style={{ fontFamily: F.semi, fontSize: tam, color }}>{texto}</Text>
      {iconoDer ? <Ionicons name={iconoDer} size={tam + 4} color={color} /> : null}
    </>
  );
  const base: StyleProp<ViewStyle> = [{ height: alto, paddingHorizontal: alto > 30 ? 16 : 10, borderRadius: R.chip, backgroundColor: fondo, flexDirection: "row", alignItems: "center", gap: 5, alignSelf: "flex-start" }, borde ? { borderWidth: 1, borderColor: borde } : null, style];
  if (onPress) return <Pressable onPress={onPress} hitSlop={6} style={({ pressed }) => [base, pressed && { opacity: 0.8 }]}>{cuerpo}</Pressable>;
  return <View style={base}>{cuerpo}</View>;
}

/** Botón redondo de 40 px (volver, buscar). */
export function Redondo({ icono, onPress, etiqueta }: { icono: Icono; onPress: () => void; etiqueta: string }) {
  return (
    <Pressable onPress={onPress} accessibilityLabel={etiqueta} hitSlop={6} style={({ pressed }) => [st.redondo, pressed && { opacity: 0.8 }]}>
      <Ionicons name={icono} size={22} color={C.olive} />
    </Pressable>
  );
}

/** Cabecera de una pantalla interna: botón de volver, título y algo a la derecha. */
export function Cabecera({ titulo, volver, derecha, sub }: { titulo: string; volver?: () => void; derecha?: ReactNode; sub?: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
      {volver ? <Redondo icono="chevron-back" onPress={volver} etiqueta="Volver" /> : null}
      <View style={{ flex: 1 }}>
        {sub ? <T s="chico" style={{ color: C.mute }}>{sub}</T> : null}
        <T style={{ fontFamily: F.bold, fontSize: volver ? 24 : 28, color: C.olive }}>{titulo}</T>
      </View>
      {derecha}
    </View>
  );
}

/** Barra fina de progreso (lo abonado de una deuda). */
export function Progreso({ valor, alto = 6, ancho }: { valor: number; alto?: number; ancho?: number }) {
  return (
    <View style={{ height: alto, borderRadius: alto / 2, backgroundColor: C.cream, overflow: "hidden", width: ancho ?? "100%" }}>
      <View style={{ height: "100%", width: `${Math.max(0, Math.min(1, valor)) * 100}%`, backgroundColor: C.gold, borderRadius: alto / 2 }} />
    </View>
  );
}

/** Lista dentro de una tarjeta blanca, con líneas finas entre filas. */
export function Lista<X>({ filas, clave, fila, sangria = 70 }: { filas: X[]; clave: (x: X) => string; fila: (x: X) => ReactNode; sangria?: number }) {
  return (
    <View style={st.lista}>
      {filas.map((x, i) => (
        <View key={clave(x)}>
          {i > 0 ? <View style={{ height: 1, backgroundColor: C.line, marginLeft: sangria, marginRight: 14 }} /> : null}
          {fila(x)}
        </View>
      ))}
    </View>
  );
}
