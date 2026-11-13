import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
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
import { C, MODO, lineas, pxQueCabe } from "../ui/tema";

export type OrtoProps = {
  etiqueta: string;
  frase: string;
  marcables: string[];
  falta: string | null;
  correcta: string | null;
  regla: string;
  segundos: number;
  musica: string | null;
};

export const tiemposOrto = (p: OrtoProps) => {
  const tFrase = 1.9;
  const tCrono = tFrase + 1.6;
  const tReveal = tCrono + p.segundos;
  const tCierre = tReveal + 3.4 + p.regla.length / 24;
  return { tFrase, tCrono, tReveal, tCierre, fin: tCierre + DUR_CIERRE };
};

type Trozo = { texto: string; marca: number | null };

// Parte la frase en trozos; los marcables (segmentos literales) llevan su índice.
const trocear = (frase: string, marcables: string[]): Trozo[] => {
  const hallados: { ini: number; fin: number; i: number }[] = [];
  let desde = 0;
  // Se buscan en orden de aparición para no pisar dos veces la misma palabra.
  const orden = marcables
    .map((m, i) => ({ m, i, pos: frase.indexOf(m) }))
    .filter((x) => x.pos >= 0)
    .sort((a, b) => a.pos - b.pos);
  for (const { m, i } of orden) {
    const pos = frase.indexOf(m, desde);
    if (pos < 0) continue;
    hallados.push({ ini: pos, fin: pos + m.length, i });
    desde = pos + m.length;
  }
  const trozos: Trozo[] = [];
  let cursor = 0;
  for (const h of hallados) {
    if (h.ini > cursor) trozos.push({ texto: frase.slice(cursor, h.ini), marca: null });
    trozos.push({ texto: frase.slice(h.ini, h.fin), marca: h.i });
    cursor = h.fin;
  }
  if (cursor < frase.length) trozos.push({ texto: frase.slice(cursor), marca: null });
  return trozos;
};

export const Orto: React.FC<OrtoProps> = (p) => {
  const f = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = tiemposOrto(p);
  const fFrase = seg(t.tFrase, fps);
  const fCrono = seg(t.tCrono, fps);
  const fReveal = seg(t.tReveal, fps);
  const fCierre = seg(t.tCierre, fps);
  const revelado = f >= fReveal;
  const rev = spring({ frame: f - fReveal, fps, config: { damping: 18, stiffness: 150 } });
  const trozos = trocear(p.frase, p.marcables);
  const iFalta = p.falta ? p.marcables.indexOf(p.falta) : -1;
  // La frase, lo más grande que quepa en cinco líneas; la regla, en lo que quede hasta el pie.
  const px = pxQueCabe(p.frase, 952, 600, [136, 120, 106, 94, 84, 76], 1.36, 0.6);
  const altoFrase = lineas(p.frase, px, 952, 0.6) * px * 1.36;
  const huecoRegla = 1440 - (540 + altoFrase + 60 + 46);
  const pxRegla = pxQueCabe(p.regla, 952 - 330, Math.max(120, huecoRegla), [56, 50, 45, 40, 36, 32], 1.25, 0.54);
  const ambar = MODO.orto;

  return (
    <AbsoluteFill>
      {/* 1 · Gancho */}
      <Tinta>
        <Cabecera oscuro />
        <div style={{ position: "absolute", left: 64, right: 64, top: 410 }}>
          <Entra en={3} dy={24}>
            <Etiqueta texto={p.etiqueta} color={ambar} oscuro px={29} />
          </Entra>
          <div style={{ marginTop: 46 }}>
            <Titular texto="¿Dónde está la falta?" en={6} px={150} oscuro verdes={["falta"]} />
          </div>
          <Entra en={22} dy={20} estilo={{ marginTop: 40 }}>
            <div style={{ fontWeight: 600, fontSize: 38, color: C.apagadoOscuro, letterSpacing: "-0.015em", width: 560 }}>
              Una de las cuatro palabras marcadas está mal escrita.
            </div>
          </Entra>
        </div>
        <div style={{ position: "absolute", right: 40, bottom: 400 }}>
          <Trico pose="lee" alto={500} desde={12} />
        </div>
      </Tinta>

      {/* 2 · La frase */}
      <Barrido en={fFrase}>
        <Papel>
          <Cabecera derecha={<Contador desde={fCrono} segundos={p.segundos} lado={150} />} />
          <div style={{ position: "absolute", left: 64, right: 64, top: 372 }}>
            <Entra en={fFrase + 3} dy={20}>
              <Etiqueta texto={p.etiqueta} color={ambar} px={27} />
            </Entra>
          </div>
          {/* La frase ocupa el centro de la pantalla; la regla sale debajo. */}
          <div style={{ position: "absolute", left: 64, right: 64, top: 540 }}>
            <Entra en={fFrase + 6}>
              <div style={{ fontWeight: 900, fontSize: px, lineHeight: 1.36, letterSpacing: "-0.04em" }}>
                {trozos.map((tz, k) => {
                  if (tz.marca === null) return <span key={k}>{tz.texto}</span>;
                  const esFalta = tz.marca === iFalta;
                  const en = fFrase + 16 + tz.marca * 5;
                  const subraya = interpolate(f, [en, en + 9], [0, 1], LIMITE);
                  const base: React.CSSProperties = {
                    position: "relative",
                    display: "inline-block",
                    padding: "0 0.12em",
                    margin: "0 -0.04em",
                    borderRadius: 16,
                  };
                  if (revelado && esFalta) {
                    return (
                      <span key={k} style={{ ...base, background: C.errorSuave, color: C.error }}>
                        <span
                          style={{
                            textDecoration: "line-through",
                            textDecorationThickness: 7,
                            opacity: 1 - 0.25 * rev,
                          }}
                        >
                          {tz.texto}
                        </span>
                        {/* la forma correcta, encima */}
                        <span
                          style={{
                            position: "absolute",
                            left: "50%",
                            bottom: "92%",
                            transform: `translateX(-50%) translateY(${(1 - rev) * 30}px) scale(${0.7 + 0.3 * rev})`,
                            opacity: rev,
                            whiteSpace: "nowrap",
                            padding: "0.02em 0.28em",
                            borderRadius: 18,
                            background: C.verde,
                            color: C.blanco,
                            fontSize: "0.86em",
                            lineHeight: 1.25,
                            boxShadow: "0 14px 34px rgba(21,128,61,0.30)",
                          }}
                        >
                          {p.correcta}
                        </span>
                      </span>
                    );
                  }
                  return (
                    <span
                      key={k}
                      style={{
                        ...base,
                        background: `rgba(245,158,11,${(revelado ? 0.16 * (1 - rev) : 0.16) * subraya})`,
                        boxShadow: `inset 0 -7px 0 rgba(245,158,11,${(revelado ? 1 - rev : 1) * subraya})`,
                      }}
                    >
                      {tz.texto}
                    </span>
                  );
                })}
              </div>
            </Entra>

            {revelado ? (
              <div style={{ marginTop: 60, display: "flex", alignItems: "flex-end", gap: 24 }}>
                <div style={{ flex: 1 }}>
                  <Entra en={fReveal + 10} dy={26}>
                    <div style={{ fontWeight: 800, fontSize: 29, letterSpacing: "0.09em", color: C.verde }}>LA REGLA</div>
                  </Entra>
                  <Entra en={fReveal + 14} dy={26} estilo={{ marginTop: 14 }}>
                    <div
                      style={{
                        fontWeight: 600,
                        fontSize: pxRegla,
                        lineHeight: 1.25,
                        letterSpacing: "-0.015em",
                      }}
                    >
                      {p.regla}
                    </div>
                  </Entra>
                </div>
                <div style={{ flex: "none", marginRight: 40 }}>
                  <Trico pose="pulgar" alto={Math.round(Math.min(320, Math.max(220, huecoRegla)))} desde={fReveal + 8} />
                </div>
              </div>
            ) : null}
          </div>
        </Papel>
      </Barrido>

      <Cierre en={fCierre} pose="celebra" />

      <Musica src={p.musica} total={durationInFrames} />
      <Efecto en={fFrase - 2} src="audio/carta.mp3" volumen={0.5} />
      {Array.from({ length: p.segundos }, (_, i) => (
        <Efecto key={i} en={fCrono + i * fps} src="audio/toque.mp3" volumen={i >= p.segundos - 2 ? 0.55 : 0.3} />
      ))}
      <Efecto en={fReveal} src="audio/acierto.mp3" volumen={0.6} />
      <Efecto en={fCierre - 2} src="audio/carta.mp3" volumen={0.45} />
    </AbsoluteFill>
  );
};
