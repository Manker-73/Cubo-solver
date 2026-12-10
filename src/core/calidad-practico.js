// @ts-check
/**
 * Calidad de los scrambles prácticos (sesión «longitud del scramble práctico», 26/11/2026), medida
 * fuera de la app: 200 scrambles por longitud (semilla 77), distancia de la forma al resuelto de cada
 * uno frente a la distribución EXACTA de las geometrías (BFS completo en C; ver DECISIONES.md).
 *   mezcla = 1 − TV (en %; con 200 muestras el ruido de la TV es ~0,1: el mezclado no llega al 100 %)
 *   distanciaMedia / distanciaExacta, hasta10 / hasta10Exacta = % de formas a distancia ≤ 10
 * longitudMedia (solo del mezclado): giros de media de los 200 (lo que la interfaz anuncia antes de pedirlo).
 * Medidas: 5x5 de 16 barras (80.452.680 geometrías, diámetro 31) y 2x4x4 sobre el 4x4 (807.003, diámetro 11).
 * Clave: `${N}:${claveBloqueos(bloques)}`. Las configuraciones que no están aquí no muestran la calidad.
 * @type {Record<string, Record<string, import('./tipos.d.ts').CalidadPractico>>}
 */
export const CALIDAD_PRACTICO = {
  // TheMaoiSha, «Bandaged 555 RUF 2»: más de 60 millones de formas. La mezcla es estimada: se compara la
  // suma de las bases de patrones de la forma con la de 1.500 paseos de 1.638.400 pasos
  // (scripts/calidad-dificil.mjs). Con giros al azar, antes del práctico dirigido: 26 % con 30, 35 % con 60
  // y 47 % con 100.
  "5:B.B23.BL-B13.BL3-B31.B32.B33.BL1-D.D21.DL-D11.DL3-D31.D32.D33.DL1-DB.DB1.DB3.DBL.DBR-F.F21.FL-F11.F12.F13.FL3.L13.U31.U32.U33.UF.UF1.UF3.UFL.UL3-F31.FL1-FR1.R31.R32-R13.R23.UR1-U.U21.UL-U11.UL1": {
    "30": { mezcla: 46, muestras: 200, estimada: true },
    "60": { mezcla: 80, muestras: 200, estimada: true },
    "100": { mezcla: 84, muestras: 200, estimada: true },
    mezclado: { mezcla: 90, muestras: 200, estimada: true, longitudMedia: 910 }
  },
  "5:B.B12.B32.DB-B11.B21.B31.DB3-B13.B23.B33.DB1-BL.BL1.BL3.DBL-BR.BR1.BR3.DBR-DF.F.F12.F32-DF1.F11.F21.F31-DF3.F13.F23.F33-DFL.FL.FL1.FL3-DFR.FR.FR1.FR3-DL.L.L12.L32-DL1.L11.L21.L31-DL3.L13.L23.L33-DR.R.R12.R32-DR1.R13.R23.R33-DR3.R11.R21.R31": {
    "30": {
      mezcla: 24,
      distanciaMedia: 8.03,
      distanciaExacta: 14.49,
      hasta10: 86,
      hasta10Exacta: 10.5,
      muestras: 200
    },
    "60": {
      mezcla: 36,
      distanciaMedia: 9.38,
      distanciaExacta: 14.49,
      hasta10: 69.5,
      hasta10Exacta: 10.5,
      muestras: 200
    },
    "100": {
      mezcla: 46,
      distanciaMedia: 10.21,
      distanciaExacta: 14.49,
      hasta10: 58,
      hasta10Exacta: 10.5,
      muestras: 200
    },
    mezclado: {
      longitudMedia: 922,
      mezcla: 90,
      distanciaMedia: 14.46,
      distanciaExacta: 14.49,
      hasta10: 12.5,
      hasta10Exacta: 10.5,
      muestras: 200
    }
  },
  "4:B11.UB2-B12.UB1-B21.DB2-B22.DB1-BL1.DBL-BL2.UBL-BR1.DBR-BR2.UBR-DF1.F21-DF2.F22-DFL.FL1-DFR.FR1-DL1.L21-DL2.L22-DR1.R22-DR2.R21-F11.UF1-F12.UF2-FL2.UFL-FR2.UFR-L11.UL1-L12.UL2-R11.UR2-R12.UR1": {
    "30": {
      mezcla: 86,
      distanciaMedia: 7.81,
      distanciaExacta: 8.08,
      hasta10: 100,
      hasta10Exacta: 100,
      muestras: 200
    },
    "40": {
      mezcla: 90,
      distanciaMedia: 7.9,
      distanciaExacta: 8.08,
      hasta10: 100,
      hasta10Exacta: 100,
      muestras: 200
    },
    "100": {
      mezcla: 93,
      distanciaMedia: 7.97,
      distanciaExacta: 8.08,
      hasta10: 100,
      hasta10Exacta: 100,
      muestras: 200
    },
    mezclado: {
      longitudMedia: 171,
      mezcla: 96,
      distanciaMedia: 8.04,
      distanciaExacta: 8.08,
      hasta10: 100,
      hasta10Exacta: 100,
      muestras: 200
    }
  }
};
