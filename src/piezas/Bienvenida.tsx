import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Barrido, Cabecera, Cierre, DUR_CIERRE, Efecto, Entra, LIMITE, Musica, Papel, Tinta, Titular, seg } from "../ui/base";
import { Etiqueta, Nombre, TrazosEntrando, Trico } from "../ui/marca";
import { C, MODO } from "../ui/tema";

export type BienvenidaProps = {
  // Una locución por plano (5); null = pieza sin voz.
  voz: { src: string; dur: number }[] | null;
  musica: string | null;
};

const SIN_VOZ = [1.7, 4.6, 6.0, 3.6, 1.6];
const AIRE = 0.35;

export const tiemposBienvenida = (p: BienvenidaProps) => {
  const d = (i: number) => (p.voz?.[i]?.dur ?? SIN_VOZ[i]) + AIRE;
  const t1 = 0;
  const t2 = t1 + Math.max(2.0, d(0));
  const t3 = t2 + Math.max(4.2, d(1));
  const t4 = t3 + Math.max(5.4, d(2));
  const t5 = t4 + Math.max(3.4, d(3));
  return { t: [t1, t2, t3, t4, t5], fin: t5 + Math.max(DUR_CIERRE + 0.4, d(4) + 1.2) };
};

const Movil: React.FC<{ src: string; ancho: number; en: number; giro?: number; dx?: number }> = ({ src, ancho, en, giro = 0, dx = 0 }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const m = spring({ frame: f - en, fps, config: { damping: 17, stiffness: 90, mass: 0.9 } });
  return (
    <div
      style={{
        width: ancho,
        transform: `translate(${dx}px, ${(1 - m) * 900}px) rotate(${giro * m}deg)`,
        borderRadius: ancho * 0.115,
        padding: ancho * 0.022,
        background: "#1B2A21",
        boxShadow: "0 50px 120px rgba(0,0,0,0.55), 0 0 0 2px rgba(255,255,255,0.08) inset",
      }}
    >
      <Img src={staticFile(src)} style={{ width: "100%", display: "block", borderRadius: ancho * 0.095 }} />
    </div>
  );
};

const FILAS: { icono: string; cifra: string; texto: string }[] = [
  { icono: "tests", cifra: "+14.000", texto: "preguntas de test" },
  { icono: "oficiales", cifra: "2021–2026", texto: "exámenes oficiales" },
  { icono: "psicos", cifra: "+43.000", texto: "psicotécnicos" },
  { icono: "ortografia", cifra: "Ortografía", texto: "e inglés, como en el examen" },
];

const SEMANA: { dia: string; que: string; color: string }[] = [
  { dia: "L", que: "Pregunta de examen", color: MODO.oficial },
  { dia: "M", que: "Dato clave", color: MODO.dato },
  { dia: "X", que: "Psicotécnico", color: MODO.psico },
  { dia: "J", que: "Ortografía", color: MODO.orto },
  { dia: "V", que: "La pregunta trampa", color: MODO.trampa },
  { dia: "S", que: "Repaso de un tema", color: MODO.dato },
  { dia: "D", que: "Inglés", color: MODO.ingles },
];

export const Bienvenida: React.FC<BienvenidaProps> = (p) => {
  const f = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const { t } = tiemposBienvenida(p);
  const F = t.map((s) => seg(s, fps));
  const d3 = (p.voz?.[2]?.dur ?? SIN_VOZ[2]) * fps;

  return (
    <AbsoluteFill>
      {/* 1 · Hola, soy Trico */}
      <Papel pie={false}>
        <div style={{ position: "absolute", left: 64, right: 64, top: 330 }}>
          <Titular texto="¡Hola!" en={2} px={280} />
          <div style={{ marginTop: 6 }}>
            <Titular texto="Soy Trico." en={14} px={170} verdes={["Trico"]} />
          </div>
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 330, display: "flex", justifyContent: "center" }}>
          <Trico pose="saluda" alto={760} desde={4} />
        </div>
      </Papel>

      {/* 2 · Esto es Tricor */}
      <Barrido en={F[1]}>
        <Tinta>
          <div style={{ position: "absolute", left: 64, right: 64, top: 250 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
              <TrazosEntrando lado={150} oscuro desde={F[1] + 6} grosor={11} />
              <Entra en={F[1] + 10} dy={0} dx={-30}>
                <Nombre px={150} oscuro />
              </Entra>
            </div>
            <div style={{ marginTop: 56 }}>
              <Titular
                texto="La oposición a Guardia Civil, en tu móvil y en tu ordenador."
                en={F[1] + 20}
                px={86}
                oscuro
                verdes={["Guardia", "Civil"]}
                alto={1.04}
              />
            </div>
          </div>
          <div style={{ position: "absolute", left: 96, top: 1010 }}>
            <Movil src="app/01_inicio.png" ancho={440} en={F[1] + 30} giro={-7} />
          </div>
          <div style={{ position: "absolute", left: 470, top: 930 }}>
            <Movil src="app/03_test_respondida.png" ancho={500} en={F[1] + 36} giro={5} />
          </div>
        </Tinta>
      </Barrido>

      {/* 3 · Lo que hay dentro */}
      <Barrido en={F[2]}>
        <Papel pie={false}>
          <Cabecera />
          <div style={{ position: "absolute", left: 64, right: 64, top: 390 }}>
            <Entra en={F[2] + 4} dy={20}>
              <div style={{ fontWeight: 800, fontSize: 30, letterSpacing: "0.09em", color: C.verde }}>LO QUE HAY DENTRO</div>
            </Entra>
            <div style={{ marginTop: 36, display: "flex", flexDirection: "column", gap: 28 }}>
              {FILAS.map((fila, i) => {
                const en = F[2] + 8 + Math.round([0, 0.3, 0.56, 0.72][i] * d3);
                return (
                  <Entra key={i} en={en} dy={50}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 30,
                        padding: "32px 36px",
                        borderRadius: 40,
                        background: C.blanco,
                        border: `2.5px solid ${C.linea}`,
                        boxShadow: "0 10px 26px rgba(14,31,21,0.05)",
                      }}
                    >
                      <Img src={staticFile(`marca/${fila.icono}.png`)} style={{ height: 172, width: 172, objectFit: "contain", flex: "none" }} />
                      <div>
                        <div style={{ fontWeight: 900, fontSize: i === 3 ? 96 : 110, lineHeight: 1, letterSpacing: "-0.05em", fontVariantNumeric: "tabular-nums" }}>
                          {fila.cifra}
                        </div>
                        <div style={{ marginTop: 10, fontWeight: 600, fontSize: 42, color: C.apagado, letterSpacing: "-0.015em" }}>{fila.texto}</div>
                      </div>
                    </div>
                  </Entra>
                );
              })}
            </div>
          </div>
        </Papel>
      </Barrido>

      {/* 4 · Aquí, cada día */}
      <Barrido en={F[3]}>
        <Tinta>
          <Cabecera oscuro />
          <div style={{ position: "absolute", left: 64, right: 64, top: 390 }}>
            <Titular texto="Y aquí, cada día, una nueva." en={F[3] + 5} px={118} oscuro verdes={["cada", "día,"]} />
            <div style={{ marginTop: 54, display: "flex", flexDirection: "column", gap: 15 }}>
              {SEMANA.map((s, i) => (
                <Entra key={i} en={F[3] + 16 + i * 4} dy={0} dx={-60}>
                  <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
                    <div
                      style={{
                        width: 92,
                        height: 92,
                        borderRadius: 26,
                        background: "rgba(255,255,255,0.07)",
                        border: `2px solid ${C.tintaLinea}`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: 900,
                        fontSize: 44,
                      }}
                    >
                      {s.dia}
                    </div>
                    <span style={{ width: 18, height: 18, borderRadius: 999, background: s.color }} />
                    <span style={{ fontWeight: 700, fontSize: 56, letterSpacing: "-0.03em" }}>{s.que}</span>
                  </div>
                </Entra>
              ))}
            </div>
          </div>
        </Tinta>
      </Barrido>

      {/* 5 · Tu plaza, más cerca */}
      <Cierre en={F[4]} pose="pulgar" />

      {/* Sonido */}
      <Musica
        src={p.musica}
        total={durationInFrames}
        voz={(p.voz ?? []).map((v, i) => [F[i] + 8, F[i] + 8 + Math.round(v.dur * fps)] as [number, number])}
      />
      {[1, 2, 3, 4].map((i) => (
        <Efecto key={i} en={F[i] - 2} src="audio/carta.mp3" volumen={0.45} />
      ))}
      {(p.voz ?? []).map((v, i) => (
        <Sequence key={i} from={F[i] + (i === 0 ? 6 : 8)} layout="none">
          <Audio src={staticFile(v.src)} />
        </Sequence>
      ))}
      {/* fundido final */}
      <AbsoluteFill
        style={{ background: C.tinta, opacity: interpolate(f, [durationInFrames - 8, durationInFrames - 1], [0, 1], LIMITE), pointerEvents: "none" }}
      />
    </AbsoluteFill>
  );
};
