import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Boton, T } from "@/components/ui";
import { DEMO, entrarDemo } from "@/lib/demo";
import { sb } from "@/lib/supabase";
import { C, F } from "@/lib/tema";

const traducir = (m: string) =>
  /rate limit|security purposes|only request this after|seconds/i.test(m) ? "Se pidieron muchos códigos seguidos. Espera un minuto y vuelve a intentarlo."
  : /expired|invalid|token/i.test(m) ? "Ese código no sirve o ya venció. Revísalo o pide uno nuevo."
  : "No se pudo. Revisa la conexión e inténtalo otra vez.";

/** Entrada igual que en la web: el correo, y luego el código de 6 dígitos que llega por correo. */
export function Entrar() {
  const ins = useSafeAreaInsets();
  const [correo, setCorreo] = useState("");
  const [codigo, setCodigo] = useState("");
  const [paso, setPaso] = useState<"correo" | "codigo">("correo");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [espera, setEspera] = useState(0);

  // Cuenta atrás para poder pedir otro código.
  useEffect(() => {
    if (espera <= 0) return;
    const t = setTimeout(() => setEspera((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [espera]);

  const email = correo.trim().toLowerCase();
  const valido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const pedir = async () => {
    if (!valido) return;
    setCargando(true);
    setError("");
    const { error } = DEMO ? { error: null } : await sb.auth.signInWithOtp({ email });
    setCargando(false);
    if (error) return setError(traducir(error.message));
    setPaso("codigo");
    setCodigo("");
    setEspera(60);
  };
  const verificar = async (token: string) => {
    if (token.length < 6) return;
    setCargando(true);
    setError("");
    if (DEMO) {
      setCargando(false);
      return entrarDemo(true);
    }
    const { error } = await sb.auth.verifyOtp({ email, token, type: "email" });
    setCargando(false);
    if (error) setError(traducir(error.message));
    // Si sale bien, la sesión cambia y la app entra sola.
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: C.olive }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 20, paddingTop: ins.top + 20, paddingBottom: ins.bottom + 20 }} keyboardShouldPersistTaps="handled">
        <View style={{ backgroundColor: C.paper, borderRadius: 28, padding: 28, gap: 14, shadowColor: "#000", shadowOpacity: 0.25, shadowRadius: 30, shadowOffset: { width: 0, height: 20 }, elevation: 10 }}>
          <View style={{ alignItems: "center", marginBottom: 8 }}>
            <T style={{ fontFamily: F.display, fontSize: 48, color: C.olive, lineHeight: 60 }}>Navi</T>
            <T style={{ fontSize: 13, color: C.mute }}>Inventario y caja</T>
          </View>

          {paso === "correo" ? (
            <>
              <View style={{ gap: 6 }}>
                <T style={{ fontSize: 12, fontFamily: F.semi, color: C.mute }}>Tu correo</T>
                <TextInput
                  value={correo}
                  onChangeText={(t) => { setCorreo(t); setError(""); }}
                  onSubmitEditing={pedir}
                  placeholder="nombre@gmail.com"
                  placeholderTextColor={C.mute}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  textContentType="emailAddress"
                  autoCorrect={false}
                  returnKeyType="send"
                  accessibilityLabel="Tu correo"
                  style={{ backgroundColor: C.cream, borderRadius: 14, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14, height: 50, fontFamily: F.medium, fontSize: 16, color: C.ink }}
                />
              </View>
              <Boton texto={cargando ? "Enviando…" : "Mandarme el código"} onPress={pedir} cargando={cargando} disabled={!valido} />
            </>
          ) : (
            <>
              <T style={{ fontFamily: F.bold, fontSize: 17, color: C.olive, textAlign: "center" }}>Escribe el código</T>
              <T style={{ fontSize: 13, color: C.mute, textAlign: "center", lineHeight: 19 }}>
                Te mandamos un código a <T style={{ fontSize: 13, fontFamily: F.bold, color: C.olive }}>{email}</T>. Si no llega en un minuto, mira en «Spam» o «Promociones».
              </T>
              <TextInput
                value={codigo}
                onChangeText={(t) => {
                  const n = t.replace(/\D/g, "").slice(0, 6);
                  setCodigo(n);
                  setError("");
                  if (n.length === 6) verificar(n);
                }}
                autoFocus
                placeholder="••••••"
                placeholderTextColor={C.line}
                keyboardType="number-pad"
                autoComplete="one-time-code"
                textContentType="oneTimeCode"
                maxLength={6}
                accessibilityLabel="Código"
                style={{ backgroundColor: C.cream, borderRadius: 14, borderWidth: 1, borderColor: C.line, height: 62, textAlign: "center", fontSize: 28, letterSpacing: 10, fontFamily: F.bold, color: C.olive }}
              />
              <Boton texto={cargando ? "Comprobando…" : "Entrar"} onPress={() => verificar(codigo)} cargando={cargando} disabled={codigo.length !== 6} />
              <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
                <Pressable onPress={() => { setPaso("correo"); setCodigo(""); setError(""); }} hitSlop={8} style={{ paddingVertical: 8 }}>
                  <T style={{ fontSize: 13, fontFamily: F.semi, color: C.olive }}>Usar otro correo</T>
                </Pressable>
                <Pressable disabled={espera > 0 || cargando} onPress={pedir} hitSlop={8} style={{ paddingVertical: 8 }}>
                  <T style={{ fontSize: 13, fontFamily: F.semi, color: espera > 0 ? C.mute : C.goldD }}>{espera > 0 ? `Pedir otro en ${espera}s` : "Mandar otro código"}</T>
                </Pressable>
              </View>
            </>
          )}
          {error ? <T style={{ fontSize: 13, color: C.clay, textAlign: "center" }}>{error}</T> : null}
          <T style={{ fontSize: 11, color: C.mute, textAlign: "center", lineHeight: 16, marginTop: 4 }}>Solo pueden entrar los correos que un administrador haya añadido.</T>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
