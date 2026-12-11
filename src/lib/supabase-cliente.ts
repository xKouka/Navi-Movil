import { createClient, type SupportedStorage } from "@supabase/supabase-js";

// Solo la URL y la clave publicable: son públicas y van dentro de la app. Los permisos los pone la base (RLS).
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY;

export function crearCliente(storage: SupportedStorage | undefined) {
  if (!url || !key) throw new Error("Falta EXPO_PUBLIC_SUPABASE_URL o EXPO_PUBLIC_SUPABASE_KEY en .env.local");
  return createClient(url, key, {
    auth: { storage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
  });
}
