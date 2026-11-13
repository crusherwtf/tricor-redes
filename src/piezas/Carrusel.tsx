import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { AVISO, Etiqueta, Marca } from "../ui/marca";
import { C, FUENTE, MODO, porLargo } from "../ui/tema";

export type CarruselProps = {
  lamina: number; // 0 portada · 1..n datos · n+1 cierre
  tema: string;
  titular: string;
  datos: { titulo: string; pregunta: string; respuesta: string; fuente: string }[];
};

const Pose: React.FC<{ pose: string; alto: number }> = ({ pose, alto }) => (
  <div style={{ position: "relative", height: alto }}>
    <div
      style={{
        position: "absolute",
        left: "18%",
        right: "18%",
        bottom: -alto * 0.03,
        height: alto * 0.09,
        borderRadius: "50%",
        background: "rgba(0,0,0,0.28)",
        filter: `blur(${alto * 0.035}px)`,
      }}
    />
    <Img src={staticFile(`marca/trico_${pose}.png`)} style={{ height: alto, display: "block", position: "relative" }} />
  </div>
);

const Oscura: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ background: C.tinta, fontFamily: FUENTE, color: C.papel }}>
    <AbsoluteFill style={{ background: "radial-gradient(120% 70% at 20% 0%, rgba(34,197,94,0.11), rgba(34,197,94,0) 60%)" }} />
    {children}
  </AbsoluteFill>
);

// Titular con las cifras en verde.
const conCifras = (texto: string, verde: string) =>
  texto.split(" ").map((w, i) => (
    <span key={i} style={{ color: /\d/.test(w) ? verde : undefined }}>
      {w}{" "}
    </span>
  ));

export const Carrusel: React.FC<CarruselProps> = ({ lamina, tema, titular, datos }) => {
  const n = datos.length;

  if (lamina <= 0) {
    return (
      <Oscura>
        <div style={{ position: "absolute", left: 64, top: 64 }}>
          <Marca alto={60} oscuro />
        </div>
        <div style={{ position: "absolute", left: 64, right: 64, top: 230 }}>
          <Etiqueta texto={tema} color={MODO.dato} oscuro px={28} />
          <div
            style={{
              marginTop: 44,
              fontWeight: 900,
              fontSize: porLargo(titular, [
                [26, 150],
                [36, 128],
                [999, 108],
              ]),
              lineHeight: 0.99,
              letterSpacing: "-0.05em",
            }}
          >
            {conCifras(titular, C.verdeVivo)}
          </div>
        </div>
        <div style={{ position: "absolute", right: 50, bottom: 70 }}>
          <Pose pose="lee" alto={430} />
        </div>
        <div style={{ position: "absolute", left: 64, bottom: 84, display: "flex", alignItems: "center", gap: 20 }}>
          <span style={{ fontWeight: 800, fontSize: 40, letterSpacing: "-0.02em" }}>Desliza</span>
          <svg width={86} height={34} viewBox="0 0 86 34">
            <path d="M3 17h76M64 4l15 13-15 13" fill="none" stroke={C.verdeVivo} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </Oscura>
    );
  }

  if (lamina > n) {
    return (
      <Oscura>
        <div style={{ position: "absolute", left: 64, top: 64 }}>
          <Marca alto={60} oscuro />
        </div>
        <div style={{ position: "absolute", left: 64, right: 64, top: 220 }}>
          <div style={{ fontWeight: 900, fontSize: 124, lineHeight: 1.0, letterSpacing: "-0.05em" }}>
            Guárdalo.
            <br />
            <span style={{ color: C.verdeVivo }}>Te hará falta.</span>
          </div>
          <div style={{ marginTop: 40, fontWeight: 600, fontSize: 42, lineHeight: 1.25, color: C.apagadoOscuro, width: 640 }}>
            Mañana, más. Y si quieres practicar hoy, tienes miles de preguntas en la web y en la app.
          </div>
        </div>
        <div style={{ position: "absolute", left: 64, bottom: 180 }}>
          <div
            style={{
              display: "inline-block",
              padding: "24px 56px",
              borderRadius: 999,
              background: C.verdeVivo,
              color: "#04130A",
              fontWeight: 900,
              fontSize: 60,
              letterSpacing: "-0.035em",
            }}
          >
            tricor.es
          </div>
        </div>
        <div style={{ position: "absolute", right: 60, bottom: 150 }}>
          <Pose pose="pulgar" alto={400} />
        </div>
        <div style={{ position: "absolute", left: 64, right: 64, bottom: 60, fontWeight: 500, fontSize: 23, color: "rgba(244,248,245,0.42)" }}>
          {AVISO}
        </div>
      </Oscura>
    );
  }

  const d = datos[lamina - 1];
  return (
    <AbsoluteFill style={{ background: C.papel, fontFamily: FUENTE, color: C.tinta }}>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, #FFFFFF 0%, rgba(255,255,255,0) 34%)" }} />
      <div style={{ position: "absolute", left: 64, right: 64, top: 64, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Marca alto={54} />
        <div style={{ fontWeight: 800, fontSize: 30, color: C.apagado, fontVariantNumeric: "tabular-nums" }}>
          {String(lamina).padStart(2, "0")} <span style={{ opacity: 0.45 }}>/ {String(n).padStart(2, "0")}</span>
        </div>
      </div>

      <div style={{ position: "absolute", left: 64, right: 64, top: 170, bottom: 150, display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
          <div
            style={{
              fontWeight: 900,
              fontSize: 150,
              lineHeight: 0.9,
              letterSpacing: "-0.06em",
              color: "transparent",
              WebkitTextStroke: `4px ${C.oliva2}`,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {String(lamina).padStart(2, "0")}
          </div>
          <div style={{ fontWeight: 800, fontSize: 33, letterSpacing: "0.05em", textTransform: "uppercase", color: C.verde, lineHeight: 1.15 }}>
            {d.titulo}
          </div>
        </div>

        <div
          style={{
            marginTop: 50,
            fontWeight: 800,
            fontSize: porLargo(d.pregunta, [
              [55, 92],
              [90, 80],
              [125, 68],
              [999, 58],
            ]),
            lineHeight: 1.12,
            letterSpacing: "-0.035em",
          }}
        >
          {d.pregunta}
        </div>

        <div
          style={{
            marginTop: 60,
            background: C.verde,
            color: C.blanco,
            borderRadius: 34,
            padding: "44px 46px",
            boxShadow: "0 24px 60px rgba(21,128,61,0.28)",
            fontWeight: 900,
            fontSize: porLargo(d.respuesta, [
              [24, 104],
              [42, 84],
              [66, 68],
              [999, 56],
            ]),
            lineHeight: 1.08,
            letterSpacing: "-0.04em",
          }}
        >
          {d.respuesta}
        </div>
      </div>

      <div style={{ position: "absolute", left: 64, right: 64, bottom: 64, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        {d.fuente ? (
          <div style={{ padding: "12px 22px", borderRadius: 14, background: C.papelAlt, fontWeight: 700, fontSize: 27, color: C.apagado }}>
            {d.fuente}
          </div>
        ) : (
          <span />
        )}
        <div style={{ display: "flex", gap: 10 }}>
          {datos.map((_, i) => (
            <div
              key={i}
              style={{ width: i === lamina - 1 ? 46 : 14, height: 14, borderRadius: 999, background: i === lamina - 1 ? C.verde : C.linea }}
            />
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};
