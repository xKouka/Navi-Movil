import { Linking } from "react-native";

/** Abre WhatsApp con el texto listo; la persona lo revisa y lo envía. */
export const abrirWhatsApp = (tel: string | null | undefined, texto: string) =>
  Linking.openURL(`https://wa.me/${tel?.replace(/\D/g, "").replace(/^0/, "58") ?? ""}?text=${encodeURIComponent(texto)}`);
