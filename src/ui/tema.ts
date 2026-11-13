// Identidad de Tricor para redes. Papel claro + tinta; el verde va solo como acento.
export const C = {
  papel: "#F4F8F5",
  blanco: "#FFFFFF",
  papelAlt: "#E9F1EB",
  linea: "#DCE6DF",
  tinta: "#0E1F15",
  tintaAlt: "#16291D",
  tintaLinea: "rgba(255,255,255,0.10)",
  apagado: "#546659",
  apagadoOscuro: "rgba(244,248,245,0.62)",
  verde: "#15803D",
  verdeVivo: "#22C55E",
  verdeSuave: "#DCF3E3",
  error: "#DC2626",
  errorSuave: "#FCE4E4",
  // los tres trazos del logo
  oliva1: "#9AA84A",
  oliva2: "#6B7C2E",
  oliva3: "#48551E",
  oliva1Oscuro: "#A9B85A",
  oliva2Oscuro: "#7D9038",
  oliva3Oscuro: "#5A6A27",
} as const;

// Color de cada modo, igual que en la app: sirve de etiqueta, nunca de fondo.
export const MODO = {
  oficial: "#0EA5A4",
  trampa: "#EF4444",
  psico: "#8B5CF6",
  ingles: "#3B82F6",
  orto: "#F59E0B",
  dato: "#22C55E",
} as const;

export const FPS = 30;
export const ANCHO = 1080;
export const ALTO = 1920;

// Zona segura de reels (Instagram y TikTok tapan arriba y, sobre todo, abajo).
export const SEGURO = { arriba: 200, abajo: 420, lado: 64 } as const;

export const FUENTE = "Inter, system-ui, sans-serif";

// Tamaño de letra por longitud del texto: [hasta N caracteres, px].
export const porLargo = (texto: string, tramos: [number, number][]): number => {
  const n = texto.length;
  for (const [hasta, px] of tramos) if (n <= hasta) return px;
  return tramos[tramos.length - 1][1];
};

// Líneas que ocupará un texto (estimación: Inter mide de media ~0,55 em por letra).
export const lineas = (texto: string, px: number, ancho: number, factor = 0.55): number =>
  Math.max(1, Math.ceil((texto.length * px * factor * 1.07) / ancho));

// El tamaño más grande de la lista con el que el texto cabe en `maxLineas`.
export const pxQueCabe = (texto: string, ancho: number, maxAlto: number, candidatos: number[], interlinea = 1.2, factor = 0.55): number => {
  for (const px of candidatos) if (lineas(texto, px, ancho, factor) * px * interlinea <= maxAlto) return px;
  return candidatos[candidatos.length - 1];
};
