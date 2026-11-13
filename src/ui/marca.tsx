import React from "react";
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, FUENTE } from "./tema";

const LIMITE = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// Geometría del símbolo: tres trazos que forman un triángulo con la punta hacia abajo.
// Orden: barra de arriba, lado derecho, lado izquierdo (sentido de las agujas del reloj).
export const TRAZOS: { x1: number; y1: number; x2: number; y2: number }[] = [
  { x1: 20, y1: 19, x2: 80, y2: 19 },
  { x1: 89, y1: 32, x2: 58, y2: 84 },
  { x1: 42, y1: 84, x2: 11, y2: 32 },
];
const largo = (t: (typeof TRAZOS)[number]) => Math.hypot(t.x2 - t.x1, t.y2 - t.y1);

export const coloresTrazos = (oscuro: boolean): [string, string, string] =>
  oscuro ? [C.oliva2Oscuro, C.oliva3Oscuro, C.oliva1Oscuro] : [C.oliva2, C.oliva3, C.oliva1];

/**
 * El símbolo de Tricor. `llenos` dice cuánto queda de cada trazo (0..1): sirve para
 * dibujarlo al entrar y, al revés, como cuenta atrás.
 */
export const Trazos: React.FC<{
  lado: number;
  oscuro?: boolean;
  llenos?: [number, number, number];
  grosor?: number;
  colores?: [string, string, string];
  fondoTrazo?: string;
}> = ({ lado, oscuro = false, llenos = [1, 1, 1], grosor = 10, colores, fondoTrazo }) => {
  const col = colores ?? coloresTrazos(oscuro);
  return (
    <svg width={lado} height={lado} viewBox="0 0 100 100" style={{ display: "block", overflow: "visible" }}>
      {fondoTrazo
        ? TRAZOS.map((t, i) => (
            <line key={`f${i}`} {...t} stroke={fondoTrazo} strokeWidth={grosor} strokeLinecap="round" />
          ))
        : null}
      {TRAZOS.map((t, i) => {
        const L = largo(t);
        const v = Math.max(0, Math.min(1, llenos[i]));
        if (v <= 0.001) return null;
        return (
          <line
            key={i}
            {...t}
            stroke={col[i]}
            strokeWidth={grosor}
            strokeLinecap="round"
            strokeDasharray={`${L * v} ${L * 2}`}
          />
        );
      })}
    </svg>
  );
};

/** El símbolo dibujándose trazo a trazo desde el fotograma `desde`. */
export const TrazosEntrando: React.FC<{ lado: number; oscuro?: boolean; desde?: number; grosor?: number }> = ({
  lado,
  oscuro,
  desde = 0,
  grosor,
}) => {
  const f = useCurrentFrame();
  const v = (i: number) => interpolate(f, [desde + i * 5, desde + i * 5 + 11], [0, 1], LIMITE);
  return <Trazos lado={lado} oscuro={oscuro} grosor={grosor} llenos={[v(0), v(1), v(2)]} />;
};

export const Nombre: React.FC<{ px: number; oscuro?: boolean }> = ({ px, oscuro = false }) => (
  <span
    style={{
      fontFamily: FUENTE,
      fontWeight: 900,
      fontSize: px,
      letterSpacing: "-0.045em",
      lineHeight: 1,
      color: oscuro ? C.papel : C.tinta,
    }}
  >
    Tri<span style={{ color: oscuro ? C.verdeVivo : C.verde }}>cor</span>
  </span>
);

/** Símbolo + nombre, en línea. */
export const Marca: React.FC<{ alto?: number; oscuro?: boolean }> = ({ alto = 64, oscuro = false }) => (
  <div style={{ display: "flex", alignItems: "center", gap: alto * 0.26 }}>
    <Trazos lado={alto} oscuro={oscuro} grosor={11} />
    <Nombre px={alto * 0.82} oscuro={oscuro} />
  </div>
);

export const Etiqueta: React.FC<{ texto: string; color: string; oscuro?: boolean; px?: number }> = ({
  texto,
  color,
  oscuro = false,
  px = 27,
}) => (
  <div
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: px * 0.5,
      padding: `${px * 0.48}px ${px * 0.85}px ${px * 0.48}px ${px * 0.7}px`,
      borderRadius: 999,
      background: oscuro ? "rgba(255,255,255,0.07)" : C.blanco,
      border: `2px solid ${oscuro ? C.tintaLinea : C.linea}`,
      fontFamily: FUENTE,
      fontWeight: 700,
      fontSize: px,
      letterSpacing: "0.06em",
      textTransform: "uppercase",
      color: oscuro ? C.papel : C.tinta,
      whiteSpace: "nowrap",
    }}
  >
    <span style={{ width: px * 0.5, height: px * 0.5, borderRadius: 999, background: color, flex: "none" }} />
    {texto}
  </div>
);

export type Pose = "saluda" | "celebra" | "fallo" | "piensa" | "pulgar" | "lee" | "moto" | "cara";

/** Trico con una sombra de suelo; entra con un muelle desde `desde`. */
export const Trico: React.FC<{
  pose: Pose;
  alto: number;
  desde?: number;
  sombra?: boolean;
  giro?: number;
  estilo?: React.CSSProperties;
}> = ({ pose, alto, desde = 0, sombra = true, giro = 0, estilo }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const m = spring({ frame: f - desde, fps, config: { damping: 11, stiffness: 150, mass: 0.7 } });
  const flota = Math.sin((f - desde) / 11) * 5;
  if (f < desde) return null;
  return (
    <div
      style={{
        position: "relative",
        height: alto,
        transform: `translateY(${(1 - m) * alto * 0.45 + flota}px) scale(${0.55 + 0.45 * m}) rotate(${giro}deg)`,
        transformOrigin: "50% 100%",
        opacity: Math.min(1, m * 2.2),
        ...estilo,
      }}
    >
      {sombra ? (
        <div
          style={{
            position: "absolute",
            left: "18%",
            right: "18%",
            bottom: -alto * 0.03 - flota,
            height: alto * 0.09,
            borderRadius: "50%",
            background: "rgba(14,31,21,0.20)",
            filter: `blur(${alto * 0.035}px)`,
          }}
        />
      ) : null}
      <Img src={staticFile(`marca/trico_${pose}.png`)} style={{ height: alto, display: "block", position: "relative" }} />
    </div>
  );
};

export const AVISO = "App independiente. No es oficial ni está avalada por la Guardia Civil.";
