import { antiguedad, type DeudaClienta } from "@navi/core";
import { C } from "@/lib/tema";

/** Colores por antigüedad, como en el diseño: salvia esta semana, oro 1 a 2 semanas o con abono, barro más de 2. */
export const tonoDeuda = (f: DeudaClienta) =>
  f.abonado > 0 || antiguedad(f.dias) === "dos" ? { fondo: C.goldT, color: C.goldD }
  : antiguedad(f.dias) === "semana" ? { fondo: C.sageT, color: C.sageD }
  : { fondo: C.clayT, color: C.clay };
