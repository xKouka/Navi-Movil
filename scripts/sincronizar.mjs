// Copia la lógica del negocio y la capa de Supabase desde el repositorio de la web (navi-caja),
// para que el teléfono calcule exactamente igual. Uso: npm run sincronizar
// Por defecto busca ../navi-caja; se puede pasar otra ruta: npm run sincronizar -- C:/ruta/navi-caja
import { cpSync, existsSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const web = resolve(process.argv[2] || join(raiz, "../navi-caja"));
for (const pkg of ["core", "datos"]) {
  const origen = join(web, "packages", pkg, "src");
  if (!existsSync(origen)) throw new Error(`No encontré ${origen}`);
  const destino = join(raiz, "src/compartido", pkg);
  rmSync(destino, { recursive: true, force: true });
  cpSync(origen, destino, { recursive: true });
  console.log(`copiado ${pkg}`);
}
// Datos inventados para el modo demo (EXPO_PUBLIC_NAVI_DEMO=1).
cpSync(join(web, "apps/web/src/data/demo.json"), join(raiz, "src/compartido/demo.json"));
console.log("copiado demo.json");
