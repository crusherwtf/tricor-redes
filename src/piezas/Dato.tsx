import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import {
  Barrido,
  Cabecera,
  Cierre,
  Contador,
  DUR_CIERRE,
  Efecto,
  Entra,
  Musica,
  Papel,
  Tinta,
  Titular,
  seg,
} from "../ui/base";
import { Etiqueta, Trico } from "../ui/marca";
import { C, MODO, lineas, porLargo } from "../ui/tema";

export type DatoProps = {
  tema: string;
  titulo: string;
  pregunta: string;
  respuesta: string;
  dato: string;
  fuente: string;
  musica: string | null;
};

const SEGUNDOS = 3;

export const tiemposDato = (p: DatoProps) => {
  const tPregunta = 1.9;
  const tCrono = tPregunta + Math.max(2.0, p.pregunta.length / 24);
  const tReveal = tCrono + SEGUNDOS;
  const tCierre = tReveal + 2.8 + (p.respuesta.length + p.dato.length) / 22;
  return { tPregunta, tCrono, tReveal, tCierre, fin: tCierre + DUR_CIERRE };
};

export const Dato: React.FC<DatoProps> = (p) => {
  const f = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = tiemposDato(p);
  const fPregunta = seg(t.tPregunta, fps);
  const fCrono = seg(t.tCrono, fps);
  const fReveal = seg(t.tReveal, fps);
  const fCierre = seg(t.tCierre, fps);
  const revelado = f >= fReveal;
  const rev = spring({ frame: f - fReveal, fps, config: { damping: 13, stiffness: 160, mass: 0.8 } });

  // Tamaños de partida y encaje en la zona segura (como en Quiz).
  const basePregunta = porLargo(p.pregunta, [
    [50, 104],
    [80, 90],
    [115, 78],
    [999, 66],
  ]);
  const baseRespuesta = porLargo(p.respuesta, [
    [20, 124],
    [38, 100],
    [62, 80],
    [999, 64],
  ]);
  const ANCHO_UTIL = 952;
  const alto = (k: number) =>
    60 + 60 + lineas(p.pregunta, basePregunta * k, ANCHO_UTIL, 0.56) * basePregunta * k * 1.12 + 56 +
    lineas(p.respuesta, baseRespuesta * k, ANCHO_UTIL - 92, 0.57) * baseRespuesta * k * 1.08 + 84 + 40 +
    Math.max(p.dato ? lineas(p.dato, 46 * k, ANCHO_UTIL - 330, 0.54) * 46 * k * 1.26 + 26 : 0, 300 * k) + (p.fuente ? 60 : 0);
  let k = 1;
  while (k > 0.6 && alto(k) > 1050) k -= 0.03;
  const pxPregunta = Math.round(basePregunta * k);
  const pxRespuesta = Math.round(baseRespuesta * k);

  return (
    <AbsoluteFill>
      {/* 1 · Gancho: de qué va el dato */}
      <Tinta>
        <Cabecera oscuro />
        <div style={{ position: "absolute", left: 64, right: 64, top: 410 }}>
          <Entra en={3} dy={24}>
            <Etiqueta texto="Dato clave" color={MODO.dato} oscuro px={29} />
          </Entra>
          <div style={{ marginTop: 46 }}>
            <Titular
              texto={p.titulo}
              en={6}
              px={porLargo(p.titulo, [
                [14, 158],
                [24, 132],
                [34, 110],
                [999, 94],
              ])}
              oscuro
            />
          </div>
          <Entra en={20} dy={20} estilo={{ marginTop: 36 }}>
            <div style={{ fontWeight: 700, fontSize: 36, color: C.verdeVivo, letterSpacing: "-0.01em" }}>{p.tema}</div>
          </Entra>
        </div>
        <div style={{ position: "absolute", right: 40, bottom: 400 }}>
          <Trico pose="lee" alto={500} desde={12} />
        </div>
      </Tinta>

      {/* 2 · Pregunta y respuesta */}
      <Barrido en={fPregunta}>
        <Papel>
          <Cabecera derecha={<Contador desde={fCrono} segundos={SEGUNDOS} lado={150} />} />
          <div style={{ position: "absolute", left: 64, right: 64, top: 372 }}>
            <Entra en={fPregunta + 3} dy={20}>
              <div style={{ display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
                <Etiqueta texto="Dato clave" color={MODO.dato} px={27} />
                <span style={{ fontWeight: 700, fontSize: 28, color: C.apagado, letterSpacing: "0.02em" }}>{p.tema}</span>
              </div>
            </Entra>

            <Entra en={fPregunta + 6} estilo={{ marginTop: 60 }}>
              <div
                style={{
                  fontWeight: 800,
                  fontSize: pxPregunta,
                  lineHeight: 1.12,
                  letterSpacing: "-0.035em",
                }}
              >
                {p.pregunta}
              </div>
            </Entra>

            {!revelado ? (
              <div style={{ marginTop: 56, display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
                <Entra en={fPregunta + 16} dy={18} estilo={{ paddingBottom: 60 }}>
                  <div style={{ fontWeight: 700, fontSize: 46, lineHeight: 1.15, color: C.apagado, letterSpacing: "-0.02em" }}>
                    Piénsalo antes
                    <br />
                    de que salga…
                  </div>
                </Entra>
                <div style={{ marginRight: 30 }}>
                  <Trico pose="piensa" alto={430} desde={fPregunta + 14} />
                </div>
              </div>
            ) : (
              <div style={{ marginTop: 56 }}>
                <div
                  style={{
                    transform: `scale(${0.86 + 0.14 * rev}) translateY(${(1 - rev) * 40}px)`,
                    transformOrigin: "0% 50%",
                    opacity: Math.min(1, rev * 2),
                    background: C.verde,
                    color: C.blanco,
                    borderRadius: 36,
                    padding: "42px 46px",
                    boxShadow: "0 24px 60px rgba(21,128,61,0.30)",
                    fontWeight: 900,
                    fontSize: pxRespuesta,
                    lineHeight: 1.08,
                    letterSpacing: "-0.04em",
                  }}
                >
                  {p.respuesta}
                </div>

                <div style={{ marginTop: 40, display: "flex", alignItems: "flex-end", gap: 24 }}>
                  <div style={{ flex: 1 }}>
                    {p.dato ? (
                      <Entra en={fReveal + 12} dy={26}>
                        <div style={{ fontWeight: 600, fontSize: Math.round(46 * k), lineHeight: 1.26, letterSpacing: "-0.02em" }}>{p.dato}</div>
                      </Entra>
                    ) : null}
                    {p.fuente ? (
                      <Entra en={fReveal + 16} dy={20} estilo={{ marginTop: 26 }}>
                        <div
                          style={{
                            display: "inline-block",
                            padding: "12px 22px",
                            borderRadius: 14,
                            background: C.papelAlt,
                            fontWeight: 700,
                            fontSize: 27,
                            color: C.apagado,
                          }}
                        >
                          {p.fuente}
                        </div>
                      </Entra>
                    ) : null}
                  </div>
                  <div style={{ flex: "none", marginRight: 30 }}>
                    <Trico pose="pulgar" alto={Math.round(300 * k)} desde={fReveal + 8} />
                  </div>
                </div>
              </div>
            )}
          </div>
        </Papel>
      </Barrido>

      <Cierre en={fCierre} pose="saluda" />

      <Musica src={p.musica} total={durationInFrames} />
      <Efecto en={fPregunta - 2} src="audio/carta.mp3" volumen={0.5} />
      {Array.from({ length: SEGUNDOS }, (_, i) => (
        <Efecto key={i} en={fCrono + i * fps} src="audio/toque.mp3" volumen={0.4} />
      ))}
      <Efecto en={fReveal} src="audio/acierto.mp3" volumen={0.6} />
      <Efecto en={fCierre - 2} src="audio/carta.mp3" volumen={0.45} />
    </AbsoluteFill>
  );
};
