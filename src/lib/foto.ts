import * as ImagePicker from "expo-image-picker";

/** Las fotos de productos guardadas como «/fotos/x.jpg» viven en la web publicada. */
export const urlFoto = (foto: string | null) =>
  !foto ? null : foto.startsWith("/") ? `https://navi-caja.vercel.app${foto}` : foto;

export interface Captura {
  uri: string;
  datos: ArrayBuffer;
  tipo: string;
}

const aBuffer = (b64: string) => {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
};

/** Toma la captura del pago de la galería o con la cámara. Devuelve null si la persona cancela o no da permiso. */
export async function tomarCaptura(origen: "galeria" | "camara"): Promise<Captura | null> {
  const permiso = origen === "camara" ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permiso.granted) return null;
  const opciones: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 0.6, base64: true };
  const r = origen === "camara" ? await ImagePicker.launchCameraAsync(opciones) : await ImagePicker.launchImageLibraryAsync(opciones);
  const a = r.canceled ? null : r.assets[0];
  if (!a?.base64) return null;
  return { uri: a.uri, datos: aBuffer(a.base64), tipo: a.mimeType || "image/jpeg" };
}
