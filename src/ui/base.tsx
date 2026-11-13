import React from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { AVISO, Marca, Nombre, Trazos, TrazosEntrando, Trico, coloresTrazos } from "./marca";
import { ALTO, ANCHO, C, FUENTE } from "./tema";

export const LIMITE = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const seg = (s: number, fps: number) => Math.round(s * fps);

/** Fondo de papel: limpio, con una luz muy suave arriba. El verde no se usa de fondo. */
export const Papel: React.FC<{ children?: React.ReactNode; pie?: boolean }> = ({ children, pie = true }) => (
  <AbsoluteFill style={{ background: C.papel, fontFamily: FUENTE, color: C.tinta }}>
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #FFFFFF 0%, rgba(255,255,255,0) 34%)" }} />
    {children}
    {pie ? (
      <div
        style={{
          position: "absolute",
          left: 64,
          bottom: 436,
          display: "flex",
          alignItems: "center",
          gap: 14,
          fontWeight: 800,
          fontSize: 30,
          letterSpacing: "-0.02em",
          color: C.apagado,
        }}
      >
        <Trazos lado={30} grosor={13} />
        tricor.es
      </div>
    ) : null}
  </AbsoluteFill>
);

export const Tinta: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ background: C.tinta, fontFamily: FUENTE, color: C.papel }}>
    <AbsoluteFill
      style={{ background: "radial-gradient(110% 60% at 15% 0%, rgba(34,197,94,0.13), rgba(34,197,94,0) 62%)" }}
    />
    <AbsoluteFill
      style={{ background: "radial-gradient(70% 40% at 100% 78%, rgba(154,168,74,0.10), rgba(154,168,74,0) 70%)" }}
    />
    {children}
  </AbsoluteFill>
);

/**
 * Cambio de plano: lo nuevo sube desde abajo con el borde inclinado (el mismo ángulo del símbolo).
 * Envuelve al plano que ENTRA en el fotograma `en`.
 */
export const Barrido: React.FC<{ en: number; children: React.ReactNode }> = ({ en, children }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (f < en) return null;
  const m = spring({ frame: f - en, fps, config: { damping: 200, stiffness: 120 }, durationInFrames: 16 });
  const y1 = interpolate(m, [0, 1], [112, -14]);
  const y2 = interpolate(m, [0, 1], [126, -2]);
  return (
    <AbsoluteFill style={{ clipPath: `polygon(0% ${y2}%, 100% ${y1}%, 100% 101%, 0% 101%)` }}>{children}</AbsoluteFill>
  );
};

/** Entrada con muelle: sube unos píxeles y aparece. No vuelve a moverse. */
export const Entra: React.FC<{
  en: number;
  children: React.ReactNode;
  dy?: number;
  dx?: number;
  escala?: number;
  estilo?: React.CSSProperties;
}> = ({ en, children, dy = 44, dx = 0, escala = 1, estilo }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const m = spring({ frame: f - en, fps, config: { damping: 18, stiffness: 140, mass: 0.8 } });
  const o = interpolate(f, [en, en + 7], [0, 1], LIMITE);
  return (
    <div
      style={{
        opacity: o,
        transform: `translate(${(1 - m) * dx}px, ${(1 - m) * dy}px) scale(${escala + (1 - escala) * m})`,
        ...estilo,
      }}
    >
      {children}
    </div>
  );
};

/** Titular que entra palabra a palabra. `verdes`: palabras que van en verde. */
export const Titular: React.FC<{
  texto: string;
  en: number;
  px: number;
  oscuro?: boolean;
  paso?: number;
  verdes?: string[];
  alto?: number;
  centro?: boolean;
}> = ({ texto, en, px, oscuro = false, paso = 3, verdes = [], alto = 1.02, centro = false }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const palabras = texto.split(" ");
  const limpia = (s: string) => s.toLowerCase().replace(/[.,;:!?¿¡«»]/g, "");
  return (
    <div
      style={{
        fontWeight: 900,
        fontSize: px,
        lineHeight: alto,
        letterSpacing: "-0.045em",
        color: oscuro ? C.papel : C.tinta,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: centro ? "center" : "flex-start",
        columnGap: px * 0.24,
        rowGap: 0,
      }}
    >
      {palabras.map((p, i) => {
        const e = en + i * paso;
        const m = spring({ frame: f - e, fps, config: { damping: 16, stiffness: 170, mass: 0.7 } });
        const esVerde = verdes.map(limpia).includes(limpia(p));
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              opacity: interpolate(f, [e, e + 5], [0, 1], LIMITE),
              transform: `translateY(${(1 - m) * px * 0.42}px)`,
              color: esVerde ? (oscuro ? C.verdeVivo : C.verde) : undefined,
            }}
          >
            {p}
          </span>
        );
      })}
    </div>
  );
};

/** Cuenta atrás con el símbolo: los tres trazos se vacían uno tras otro. */
export const Contador: React.FC<{ desde: number; segundos: number; lado?: number; oscuro?: boolean }> = ({
  desde,
  segundos,
  lado = 150,
  oscuro = false,
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const total = segundos * fps;
  const p = interpolate(f, [desde, desde + total], [0, 1], LIMITE); // 0 → 1 gastado
  const queda = (i: number) => 1 - Math.max(0, Math.min(1, p * 3 - i));
  const restan = Math.max(0, Math.ceil(segundos - (f - desde) / fps));
  const activo = f >= desde && f < desde + total;
  const enSegundo = ((f - desde) % fps) / fps;
  const latido = activo ? 1 + 0.07 * Math.max(0, 1 - enSegundo * 5) : 1;
  const numero = f < desde ? segundos : restan;
  const col = coloresTrazos(oscuro);
  const urgente = activo && restan <= 2;
  return (
    <div style={{ position: "relative", width: lado, height: lado, transform: `scale(${latido})` }}>
      <Trazos
        lado={lado}
        grosor={11}
        llenos={[queda(0), queda(1), queda(2)]}
        colores={urgente ? [C.error, C.error, C.error] : col}
        fondoTrazo={oscuro ? "rgba(255,255,255,0.10)" : "rgba(14,31,21,0.08)"}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: lado * 0.25,
          textAlign: "center",
          fontFamily: FUENTE,
          fontWeight: 900,
          fontSize: lado * 0.34,
          letterSpacing: "-0.04em",
          fontVariantNumeric: "tabular-nums",
          color: urgente ? C.error : oscuro ? C.papel : C.tinta,
        }}
      >
        {numero}
      </div>
    </div>
  );
};

/** Cabecera de las piezas: marca a la izquierda y, si se pasa, algo a la derecha. */
export const Cabecera: React.FC<{ oscuro?: boolean; derecha?: React.ReactNode; top?: number }> = ({
  oscuro = false,
  derecha,
  top = 200,
}) => (
  <div
    style={{
      position: "absolute",
      left: 64,
      right: 64,
      top,
      height: 150,
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
    }}
  >
    <Marca alto={62} oscuro={oscuro} />
    {derecha}
  </div>
);

/** Cartela final común a todos los reels. Dura unos 2,6 s. */
export const Cierre: React.FC<{ en: number; pose?: "pulgar" | "celebra" | "saluda" }> = ({ en, pose = "pulgar" }) => {
  const f = useCurrentFrame();
  if (f < en) return null;
  return (
    <Barrido en={en}>
      <Tinta>
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 330 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
            <TrazosEntrando lado={128} oscuro desde={en + 6} grosor={11} />
            <Entra en={en + 9} dy={0} dx={-30}>
              <Nombre px={124} oscuro />
            </Entra>
          </div>
          <div style={{ marginTop: 70, textAlign: "center" }}>
            <Titular texto="Tu plaza, más cerca." en={en + 14} px={104} oscuro centro verdes={["más", "cerca"]} />
          </div>
          <div style={{ marginTop: 40, height: 400, display: "flex", alignItems: "flex-end" }}>
            <Trico pose={pose} alto={390} desde={en + 18} />
          </div>
          <Entra en={en + 24} estilo={{ marginTop: 56 }}>
            <div
              style={{
                padding: "26px 60px",
                borderRadius: 999,
                background: C.verdeVivo,
                color: "#04130A",
                fontWeight: 900,
                fontSize: 62,
                letterSpacing: "-0.035em",
              }}
            >
              tricor.es
            </div>
          </Entra>
          <Entra en={en + 28} dy={20} estilo={{ marginTop: 30 }}>
            <div style={{ fontWeight: 600, fontSize: 30, color: C.apagadoOscuro, letterSpacing: "-0.01em" }}>
              Gratis en la web, App Store y Google Play
            </div>
          </Entra>
          <Entra en={en + 30} dy={0} estilo={{ position: "absolute", left: 90, right: 90, top: 1440, textAlign: "center" }}>
            <div style={{ fontWeight: 500, fontSize: 24, lineHeight: 1.3, color: "rgba(244,248,245,0.42)" }}>{AVISO}</div>
          </Entra>
        </AbsoluteFill>
      </Tinta>
    </Barrido>
  );
};
export const DUR_CIERRE = 2.8;

/** Un efecto de sonido en un fotograma concreto. */
export const Efecto: React.FC<{ en: number; src: string; volumen?: number }> = ({ en, src, volumen = 0.6 }) => (
  <Sequence from={Math.max(0, en)} layout="none">
    <Audio src={staticFile(src)} volume={volumen} />
  </Sequence>
);

/** Música de fondo con entrada y salida suaves; baja mientras suena la voz. */
export const Musica: React.FC<{ src: string | null; total: number; voz?: [number, number][]; volumen?: number }> = ({
  src,
  total,
  voz = [],
  volumen = 0.16,
}) => {
  if (!src) return null;
  return (
    <Audio
      src={staticFile(src)}
      loop
      volume={(f) => {
        const entrada = interpolate(f, [0, 20], [0, 1], LIMITE);
        const salida = interpolate(f, [total - 50, total - 4], [1, 0], LIMITE);
        const hablando = voz.some(([a, b]) => f >= a - 6 && f <= b + 6);
        return volumen * entrada * salida * (hablando ? 0.42 : 1);
      }}
    />
  );
};

export { ALTO, ANCHO };
