import type { Cliente } from "@navi/core";
import { useState } from "react";
import { Boton, Campo, Hoja, T } from "@/components/ui";
import { useStore } from "@/lib/store";
import { C } from "@/lib/tema";

/** Añadir un cliente o editar sus datos de contacto. El nombre no se cambia porque las ventas se guardan con él. */
export function ClienteSheet({ visible, onClose, cliente }: { visible: boolean; onClose: () => void; cliente?: Cliente }) {
  const { datos, guardarCliente, avisar } = useStore();
  const vacio: Cliente = { nombre: "", telefono: null, instagram: null, zona: null, notas: "" };
  const [c, setC] = useState<Cliente>(cliente ?? vacio);
  const [guardando, setGuardando] = useState(false);
  // Al abrir la hoja se empieza de nuevo con los datos actuales del cliente.
  const [abiertaAntes, setAbiertaAntes] = useState(visible);
  if (visible !== abiertaAntes) {
    setAbiertaAntes(visible);
    if (visible) setC(cliente ?? vacio);
  }
  const repetido = !cliente && datos.clientes.some((x) => x.nombre.toLowerCase() === c.nombre.trim().toLowerCase());
  const guardar = async () => {
    setGuardando(true);
    try {
      await guardarCliente({ ...c, nombre: c.nombre.trim().replace(/\s+/g, " "), telefono: c.telefono?.trim() || null, instagram: c.instagram?.trim() || null, zona: c.zona?.trim() || null });
      avisar(cliente ? "Datos guardados." : `${c.nombre.trim()} quedó anotado.`);
      onClose();
    } catch {
      /* aviso del store */
    } finally {
      setGuardando(false);
    }
  };
  return (
    <Hoja visible={visible} titulo={cliente ? cliente.nombre : "Nuevo cliente"} onClose={onClose}
      pie={<Boton texto={cliente ? "Guardar cambios" : "Añadir cliente"} onPress={guardar} cargando={guardando} disabled={!c.nombre.trim() || repetido} />}>
      {!cliente && <Campo etiqueta="Nombre" value={c.nombre} onChangeText={(nombre) => setC({ ...c, nombre })} autoCapitalize="words" placeholder="Nombre y apellido" />}
      {repetido && <T s="chico" style={{ color: C.clay }}>Ya hay un cliente con ese nombre.</T>}
      <Campo etiqueta="WhatsApp" value={c.telefono ?? ""} onChangeText={(telefono) => setC({ ...c, telefono })} keyboardType="phone-pad" placeholder="0414 123 4567" />
      <Campo etiqueta="Instagram" value={c.instagram ?? ""} onChangeText={(instagram) => setC({ ...c, instagram })} autoCapitalize="none" placeholder="@usuario" />
      <Campo etiqueta="Zona" value={c.zona ?? ""} onChangeText={(zona) => setC({ ...c, zona })} placeholder="Porlamar, Pampatar…" />
      <Campo etiqueta="Notas" value={c.notas ?? ""} onChangeText={(notas) => setC({ ...c, notas })} multiline placeholder="Gustos, talla de anillo, cómo prefiere la entrega" style={{ minHeight: 80, paddingTop: 12, textAlignVertical: "top" }} />
    </Hoja>
  );
}
