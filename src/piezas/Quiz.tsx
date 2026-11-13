import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import {
  Barrido,
  Cabecera,
  Cierre,
  Contador,
  DUR_CIERRE,
  Efecto,
  Entra,
  LIMITE,
  Musica,
  Papel,
  Tinta,
  Titular,
  seg,
} from "../ui/base";
import { Etiqueta, Trico } from "../ui/marca";
import { C, MODO, lineas, porLargo, pxQueCabe } from "../ui/tema";

export type QuizProps = {
  modo: "oficial" | "trampa" | "psico" | "ingles";
  etiqueta: string;
  gancho: string;
  tema: string;
  enunciado: string;
  opciones: string[];
  correcta: number;
  explicacion: string;
  segundos: number;
  voz: null | { pregunta: { src: string; dur: number }; respuesta: { src: string; dur: number } | null };
  musica: string | null;
};

const LETRAS = ["A", "B", "C", "D"];

export const tiemposQuiz = (p: QuizProps) => {
  const tPregunta = 1.7;
  const vozP = p.voz?.pregunta?.dur ?? 0;
  const tVoz = tPregunta + 0.35;
  const letras = p.enunciado.length + p.opciones.join("").length;
  const lectura = Math.min(9, Math.max(3.2, letras / 28));
  const tCrono = Math.max(tVoz + vozP + 0.25, tPregunta + lectura);
  const tReveal = tCrono + p.segundos;
  const vozR = p.voz?.respuesta?.dur ?? 0;
  const mantener = Math.max(vozR + 0.9, 2.4 + p.explicacion.length / 21);
  const tCierre = tReveal + mantener;
  return { tPregunta, tVoz, vozP, tCrono, tReveal, tVozR: tReveal + 0.4, vozR, tCierre, fin: tCierre + DUR_CIERRE };
};

// En el gancho se destacan las cifras y las palabras en mayúsculas; si no hay, la última.
const destacadas = (frase: string): string[] => {
  const palabras = frase.split(" ");
  const fuertes = palabras.filter((w) => /\d/.test(w) || (/^[A-ZÁÉÍÓÚÑ]{3,}[.,:!?]*$/.test(w) && w.length > 3));
  return fuertes.length ? fuertes : [palabras[palabras.length - 1]];
};

// «Completa la serie: 38, 42, 44, ?» → entradilla pequeña + cuerpo grande.
const partir = (enunciado: string): { entradilla: string; cuerpo: string } => {
  const i = enunciado.indexOf(":");
  if (i > 6 && i < 60) {
    const resto = enunciado.slice(i + 1).trim();
    if (resto.length >= 3 && resto.length <= 90) return { entradilla: enunciado.slice(0, i + 1), cuerpo: resto };
  }
  return { entradilla: "", cuerpo: enunciado };
};

const Visto: React.FC<{ lado: number; avance: number }> = ({ lado, avance }) => (
  <svg width={lado} height={lado} viewBox="0 0 24 24">
    <path
      d="M5 12.5l4.5 4.5L19 7.5"
      fill="none"
      stroke={C.verde}
      strokeWidth={3.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={`${22 * avance} 40`}
    />
  </svg>
);

export const Quiz: React.FC<QuizProps> = (p) => {
  const f = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = tiemposQuiz(p);
  const fPregunta = seg(t.tPregunta, fps);
  const fCrono = seg(t.tCrono, fps);
  const fReveal = seg(t.tReveal, fps);
  const fCierre = seg(t.tCierre, fps);
  const color = MODO[p.modo];

  const { entradilla, cuerpo } = partir(p.enunciado);
  const maxOp = Math.max(...p.opciones.map((o) => o.length));
  const rejilla = maxOp <= 14; // opciones cortas (series, sinónimos): 2 × 2 y en grande
  // Tamaños de partida (lo más grande que queda bien) y encaje: si el bloque no cabe en la
  // zona segura, se reduce todo a la vez hasta que quepa.
  const baseEnunciado = entradilla
    ? porLargo(cuerpo, [
        [22, 104],
        [40, 84],
        [60, 68],
        [999, 56],
      ])
    : porLargo(cuerpo, [
        [45, 96],
        [70, 84],
        [100, 72],
        [135, 62],
        [165, 54],
        [999, 48],
      ]);
  const baseOpcion = rejilla
    ? porLargo("x".repeat(maxOp), [
        [6, 92],
        [10, 72],
        [999, 56],
      ])
    : porLargo("x".repeat(maxOp), [
        [26, 50],
        [44, 43],
        [62, 38],
        [78, 34],
        [999, 31],
      ]);
  const baseHolgura = rejilla ? 46 : maxOp <= 26 ? 34 : maxOp <= 44 ? 28 : 22; // aire de cada tarjeta
  const ANCHO_UTIL = 952;
  const ALTO_UTIL = 1050; // de la etiqueta al pie «tricor.es»
  const altoBloque = (k: number) => {
    const pe = baseEnunciado * k;
    const po = baseOpcion * k;
    const h = baseHolgura * k;
    let alto = 60 + 34 + (entradilla ? 62 : 0) + lineas(cuerpo, pe, ANCHO_UTIL, 0.56) * pe * 1.13;
    // Con rejilla las cuatro opciones siguen a la vista al responder: se reserva sitio para el porqué.
    if (rejilla)
      alto +=
        48 + 2 * (Math.max(68, po * 1.2) + 2 * h + 5) + 20 +
        (p.explicacion ? 94 + lineas(p.explicacion, 38, ANCHO_UTIL, 0.54) * 38 * 1.24 : 0);
    else
      alto +=
        42 +
        3 * 18 +
        p.opciones.reduce((a, o) => a + Math.max(68, lineas(o, po, ANCHO_UTIL - 68 - 22 - 84 - h, 0.54) * po * 1.2) + 2 * h + 5, 0);
    return alto;
  };
  let k = 1;
  while (k > 0.6 && altoBloque(k) > ALTO_UTIL) k -= 0.03;
  const pxEnunciado = Math.round(baseEnunciado * k);
  const pxOpcion = Math.round(baseOpcion * k);
  const holgura = Math.round(baseHolgura * k);
  // Hueco que queda para la explicación: con rejilla las cuatro opciones siguen a la vista;
  // en lista, las tres falladas se pliegan y queda casi toda la pantalla.
  const altoLista =
    60 + 34 + (entradilla ? 62 : 0) + lineas(cuerpo, pxEnunciado, ANCHO_UTIL, 0.56) * pxEnunciado * 1.13 + 42 +
    Math.max(68, lineas(p.opciones[p.correcta] ?? "", pxOpcion, ANCHO_UTIL - 174 - holgura, 0.54) * pxOpcion * 1.2) + 2 * holgura + 5;
  const reservado = rejilla && p.explicacion ? 94 + lineas(p.explicacion, 38, ANCHO_UTIL, 0.54) * 38 * 1.24 : 0;
  const hueco = ALTO_UTIL - (rejilla ? altoBloque(k) - reservado : altoLista) - 44 - 50;
  const conTricoExp = hueco >= 240 && lineas(p.explicacion, 36, ANCHO_UTIL - 330, 0.54) * 36 * 1.24 <= hueco;
  const anchoExp = conTricoExp ? ANCHO_UTIL - 330 : ANCHO_UTIL;
  const pxExp = pxQueCabe(p.explicacion, anchoExp, Math.max(120, hueco), [54, 48, 43, 39, 36, 33, 30], 1.24, 0.54);

  const rev = spring({ frame: f - fReveal, fps, config: { damping: 20, stiffness: 150 } });
  const revelado = f >= fReveal;
  const pxGancho = porLargo(p.gancho, [
    [16, 156],
    [24, 132],
    [999, 112],
  ]);

  const tarjeta = (i: number) => {
    const esBuena = i === p.correcta;
    const en = fPregunta + 12 + i * 4;
    const fondo = esBuena && revelado ? C.verde : C.blanco;
    const apaga = !esBuena && revelado ? rev : 0;
    const pulso = esBuena && revelado ? 1 + 0.035 * Math.sin(Math.min(1, (f - fReveal) / 10) * Math.PI) : 1;
    return (
      <Entra
        key={i}
        en={en}
        dy={36}
        estilo={
          rejilla
            ? {}
            : {
                maxHeight: interpolate(apaga, [0, 1], [320, 0]),
                marginTop: i === 0 ? 0 : interpolate(apaga, [0, 1], [18, 0]),
                overflow: apaga > 0 ? "hidden" : undefined,
              }
        }
      >
        <div
          style={{
            opacity: rejilla ? 1 - 0.74 * apaga : 1 - apaga,
            transform: `scale(${pulso})`,
            display: "flex",
            alignItems: "center",
            justifyContent: rejilla ? "center" : "flex-start",
            gap: 22,
            padding: rejilla ? `${holgura}px 20px` : `${holgura}px 84px ${holgura}px ${holgura}px`,
            borderRadius: 30,
            background: fondo,
            border: `2.5px solid ${esBuena && revelado ? C.verde : C.linea}`,
            boxShadow:
              esBuena && revelado ? "0 18px 44px rgba(21,128,61,0.28)" : "0 6px 18px rgba(14,31,21,0.045)",
          }}
        >
          <div
            style={{
              flex: "none",
              width: 68,
              height: 68,
              borderRadius: 20,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: esBuena && revelado ? C.blanco : C.papelAlt,
              color: C.tinta,
              fontWeight: 900,
              fontSize: 34,
            }}
          >
            {esBuena && revelado ? <Visto lado={44} avance={interpolate(f, [fReveal + 2, fReveal + 12], [0, 1], LIMITE)} /> : LETRAS[i]}
          </div>
          <div
            style={{
              fontWeight: rejilla ? 800 : 600,
              fontSize: pxOpcion,
              lineHeight: 1.2,
              letterSpacing: rejilla ? "-0.03em" : "-0.012em",
              color: esBuena && revelado ? C.blanco : C.tinta,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {p.opciones[i]}
          </div>
        </div>
      </Entra>
    );
  };

  return (
    <AbsoluteFill>
      {/* 1 · Gancho */}
      <Tinta>
        <Cabecera oscuro />
        <div style={{ position: "absolute", left: 64, right: 64, top: 410 }}>
          <Entra en={3} dy={24}>
            <Etiqueta texto={p.etiqueta} color={color} oscuro px={29} />
          </Entra>
          <div style={{ marginTop: 46 }}>
            <Titular texto={p.gancho} en={6} px={pxGancho} oscuro verdes={destacadas(p.gancho)} />
          </div>
        </div>
        <div style={{ position: "absolute", right: 40, bottom: 400 }}>
          <Trico pose="piensa" alto={560} desde={10} />
        </div>
      </Tinta>

      {/* 2 · Pregunta, cuenta atrás y respuesta */}
      <Barrido en={fPregunta}>
        <Papel>
          <Cabecera
            derecha={
              <div style={{ opacity: interpolate(f, [fReveal + 4, fReveal + 14], [1, 0], LIMITE) }}>
                <Contador desde={fCrono} segundos={p.segundos} lado={150} />
              </div>
            }
          />
          <div style={{ position: "absolute", left: 64, right: 64, top: 372 }}>
            <Entra en={fPregunta + 3} dy={20}>
              <div style={{ display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
                <Etiqueta texto={p.etiqueta} color={color} px={27} />
                {p.tema ? (
                  <span style={{ fontWeight: 700, fontSize: 28, color: C.apagado, letterSpacing: "0.02em" }}>{p.tema}</span>
                ) : null}
              </div>
            </Entra>

            <Entra en={fPregunta + 6} estilo={{ marginTop: 34 }}>
              {entradilla ? (
                <div style={{ fontWeight: 700, fontSize: 40, color: C.apagado, letterSpacing: "-0.015em", marginBottom: 14 }}>
                  {entradilla}
                </div>
              ) : null}
              <div
                style={{
                  fontWeight: entradilla ? 900 : 800,
                  fontSize: pxEnunciado,
                  lineHeight: entradilla ? 1.08 : 1.13,
                  letterSpacing: entradilla ? "-0.04em" : "-0.03em",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {cuerpo}
              </div>
            </Entra>

            <div
              style={
                rejilla
                  ? { marginTop: 48, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }
                  : { marginTop: 42, display: "flex", flexDirection: "column" }
              }
            >
              {p.opciones.map((_, i) => tarjeta(i))}
            </div>

            {/* Tras la respuesta: por qué (o la pregunta al espectador), con Trico celebrando */}
            {revelado ? (
              <div style={{ marginTop: 44, display: "flex", alignItems: "flex-end", gap: 24 }}>
                <div style={{ flex: 1 }}>
                  <Entra en={fReveal + 8} dy={26}>
                    <div style={{ fontWeight: 800, fontSize: 29, letterSpacing: "0.09em", color: C.verde }}>
                      RESPUESTA · {LETRAS[p.correcta]}
                    </div>
                  </Entra>
                  {p.explicacion ? (
                    <Entra en={fReveal + 12} dy={26} estilo={{ marginTop: 16 }}>
                      <div
                        style={{
                          fontWeight: 600,
                          fontSize: pxExp,
                          lineHeight: 1.24,
                          letterSpacing: "-0.02em",
                        }}
                      >
                        {p.explicacion}
                      </div>
                    </Entra>
                  ) : (
                    <>
                      <Entra en={fReveal + 12} dy={26} estilo={{ marginTop: 14 }}>
                        <div style={{ fontWeight: 900, fontSize: 104, lineHeight: 1, letterSpacing: "-0.05em" }}>¿La acertaste?</div>
                      </Entra>
                      <Entra en={fReveal + 18} dy={20} estilo={{ marginTop: 18 }}>
                        <div style={{ fontWeight: 600, fontSize: 42, color: C.apagado, letterSpacing: "-0.02em" }}>
                          Cuéntamelo en los comentarios.
                        </div>
                      </Entra>
                    </>
                  )}
                </div>
                {p.explicacion && conTricoExp ? (
                  <div style={{ flex: "none", marginRight: 40 }}>
                    <Trico pose="celebra" alto={Math.min(330, Math.max(230, hueco))} desde={fReveal + 6} />
                  </div>
                ) : null}
              </div>
            ) : null}
            {revelado && !p.explicacion ? (
              <div style={{ marginTop: 30, display: "flex", justifyContent: "center" }}>
                <Trico pose="celebra" alto={430} desde={fReveal + 6} />
              </div>
            ) : null}
          </div>
        </Papel>
      </Barrido>

      {/* 3 · Cierre */}
      <Cierre en={fCierre} />

      {/* Sonido */}
      <Musica
        src={p.musica}
        total={durationInFrames}
        voz={[
          [seg(t.tVoz, fps), seg(t.tVoz + t.vozP, fps)],
          [seg(t.tVozR, fps), seg(t.tVozR + t.vozR, fps)],
        ]}
      />
      <Efecto en={fPregunta - 2} src="audio/carta.mp3" volumen={0.5} />
      {Array.from({ length: p.segundos }, (_, i) => (
        <Efecto key={i} en={fCrono + i * fps} src="audio/toque.mp3" volumen={i >= p.segundos - 2 ? 0.55 : 0.3} />
      ))}
      <Efecto en={fReveal} src="audio/acierto.mp3" volumen={0.6} />
      <Efecto en={fCierre - 2} src="audio/carta.mp3" volumen={0.45} />
      {p.voz?.pregunta ? (
        <Sequence from={seg(t.tVoz, fps)} layout="none">
          <Audio src={staticFile(p.voz.pregunta.src)} />
        </Sequence>
      ) : null}
      {p.voz?.respuesta ? (
        <Sequence from={seg(t.tVozR, fps)} layout="none">
          <Audio src={staticFile(p.voz.respuesta.src)} />
        </Sequence>
      ) : null}
    </AbsoluteFill>
  );
};
