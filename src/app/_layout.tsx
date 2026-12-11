import { BerkshireSwash_400Regular } from "@expo-google-fonts/berkshire-swash";
import { Montserrat_400Regular, Montserrat_500Medium, Montserrat_600SemiBold, Montserrat_700Bold, Montserrat_800ExtraBold, useFonts } from "@expo-google-fonts/montserrat";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ActivityIndicator, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Entrar } from "@/components/Entrar";
import { Boton, T } from "@/components/ui";
import { CarritoProvider } from "@/lib/carrito";
import { DataProvider, useStore } from "@/lib/store";
import { C, F } from "@/lib/tema";

function Centro({ children }: { children: React.ReactNode }) {
  return <View style={{ flex: 1, backgroundColor: C.olive, alignItems: "center", justifyContent: "center", padding: 28, gap: 16 }}>{children}</View>;
}

function Aviso() {
  const { aviso } = useStore();
  if (!aviso) return null;
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 16, right: 16, bottom: 100, backgroundColor: C.olive, borderRadius: 16, padding: 14, flexDirection: "row", gap: 10, alignItems: "center" }}>
      <Ionicons name="checkmark-circle" size={20} color={C.gold} />
      <T style={{ color: C.cream, flex: 1, fontFamily: F.semi }}>{aviso}</T>
    </View>
  );
}

export default function Raiz() {
  const [fuentes] = useFonts({ Montserrat_400Regular, Montserrat_500Medium, Montserrat_600SemiBold, Montserrat_700Bold, Montserrat_800ExtraBold, BerkshireSwash_400Regular });
  if (!fuentes) return <View style={{ flex: 1, backgroundColor: C.olive }} />;
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <DataProvider
        entrar={<><StatusBar style="light" /><Entrar /></>}
        cargando={<Centro><T s="marca" style={{ fontSize: 52 }}>Navi</T><ActivityIndicator color={C.gold} /></Centro>}
        sinAcceso={(correo, salir) => (
          <Centro>
            <T s="marca">Navi</T>
            <T style={{ color: C.cream, textAlign: "center" }}>{correo} todavía no tiene acceso. Pídele al administrador que te añada en Usuarios y permisos.</T>
            <Boton texto="Entrar con otro correo" onPress={salir} />
          </Centro>
        )}
        error={(mensaje, reintentar) => (
          <Centro>
            <T s="marca">Navi</T>
            <T style={{ color: C.cream, textAlign: "center" }}>No se pudieron cargar los datos: {mensaje}</T>
            <Boton texto="Intentar otra vez" onPress={reintentar} />
          </Centro>
        )}
      >
        <CarritoProvider>
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.cream } }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="cobrar" />
            <Stack.Screen name="cliente/[nombre]" />
            <Stack.Screen name="clientes" />
            <Stack.Screen name="tasa" options={{ presentation: "modal" }} />
          </Stack>
        </CarritoProvider>
        <Aviso />
      </DataProvider>
    </SafeAreaProvider>
  );
}
