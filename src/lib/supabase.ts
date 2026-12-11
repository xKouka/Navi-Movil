// Conexión con Supabase en el teléfono. La sesión se guarda con expo-sqlite (localStorage), como recomienda Expo.
import "expo-sqlite/localStorage/install";
import { crearCliente } from "./supabase-cliente";

export const sb = crearCliente(localStorage);
