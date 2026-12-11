import { Tabs } from "expo-router";
import { Barra } from "@/components/Barra";

export default function Pestanas() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(p) => <Barra {...p} />}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="stock" />
      <Tabs.Screen name="vender" />
      <Tabs.Screen name="fiados" />
      <Tabs.Screen name="mas" />
    </Tabs>
  );
}
