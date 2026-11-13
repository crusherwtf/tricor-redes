import React from "react";
import { Composition, Still } from "remotion";
import { Bienvenida, BienvenidaProps, tiemposBienvenida } from "./piezas/Bienvenida";
import { Carrusel, CarruselProps } from "./piezas/Carrusel";
import { Dato, DatoProps, tiemposDato } from "./piezas/Dato";
import { Orto, OrtoProps, tiemposOrto } from "./piezas/Orto";
import { Perfil } from "./piezas/Perfil";
import { Quiz, QuizProps, tiemposQuiz } from "./piezas/Quiz";
import { cargarFuentes } from "./ui/fuentes";
import { ALTO, ANCHO, FPS } from "./ui/tema";

cargarFuentes();

const fotogramas = (s: number) => Math.round(s * FPS);

// Muestras: solo para ver las plantillas en el estudio. El motor pasa las props reales.
const QUIZ: QuizProps = {
  modo: "oficial",
  etiqueta: "Examen oficial · 2025",
  gancho: "Cayó en el examen de 2025.",
  tema: "Tema 8 · Penal",
  enunciado: "¿Quiénes son responsables criminalmente de los delitos?",
  opciones: ["Los autores y los cómplices", "Solo los autores", "Los autores, los cómplices y los encubridores", "Los autores y los inductores"],
  correcta: 0,
  explicacion: "El Código Penal solo cita a autores y cómplices. Los encubridores no están.",
  segundos: 6,
  voz: null,
  musica: null,
};
const PSICO: QuizProps = {
  modo: "psico",
  etiqueta: "Psicotécnico · Series numéricas",
  gancho: "Tienes 9 segundos.",
  tema: "",
  enunciado: "Completa la serie: 38, 42, 44, 48, 54, 60, 62, ?",
  opciones: ["63", "68", "64", "69"],
  correcta: 1,
  explicacion: "Son números primos consecutivos más uno: 67 + 1 = 68.",
  segundos: 9,
  voz: null,
  musica: null,
};
const ORTO: OrtoProps = {
  etiqueta: "Ortografía · Concordancia",
  frase: "Los agentes fue avisados por radio de lo ocurrido.",
  marcables: ["agentes", "fue", "avisados", "ocurrido"],
  falta: "fue",
  correcta: "fueron",
  regla: "El verbo concuerda en número con el sujeto.",
  segundos: 7,
  musica: null,
};
const DATO: DatoProps = {
  tema: "Tema 22 · Armas y explosivos",
  titulo: "Polvorín superficial",
  pregunta: "¿Qué capacidad máxima tiene un polvorín superficial?",
  respuesta: "25.000 kilogramos netos",
  dato: "Es el tope de explosivo por cada polvorín superficial.",
  fuente: "Art. 58 RD 130/2017",
  musica: null,
};
const CARRUSEL: CarruselProps = {
  lamina: 0,
  tema: "Tema 8 · Penal",
  titular: "5 datos de Penal que caen",
  datos: [
    { titulo: "Responsables criminales", pregunta: "¿Quiénes son responsables criminalmente de los delitos?", respuesta: "Los autores y los cómplices", fuente: "Art. 27 CP" },
    { titulo: "Responsables criminales", pregunta: "¿Quiénes son responsables criminalmente de los delitos?", respuesta: "Los autores y los cómplices", fuente: "Art. 27 CP" },
    { titulo: "Responsables criminales", pregunta: "¿Quiénes son responsables criminalmente de los delitos?", respuesta: "Los autores y los cómplices", fuente: "Art. 27 CP" },
    { titulo: "Responsables criminales", pregunta: "¿Quiénes son responsables criminalmente de los delitos?", respuesta: "Los autores y los cómplices", fuente: "Art. 27 CP" },
    { titulo: "Responsables criminales", pregunta: "¿Quiénes son responsables criminalmente de los delitos?", respuesta: "Los autores y los cómplices", fuente: "Art. 27 CP" },
  ],
};
const BIENVENIDA: BienvenidaProps = { voz: null, musica: null };

export const Raiz: React.FC = () => (
  <>
    <Composition
      id="Quiz"
      component={Quiz}
      width={ANCHO}
      height={ALTO}
      fps={FPS}
      durationInFrames={600}
      defaultProps={QUIZ}
      calculateMetadata={({ props }) => ({ durationInFrames: fotogramas(tiemposQuiz(props).fin) })}
    />
    <Composition
      id="QuizPsico"
      component={Quiz}
      width={ANCHO}
      height={ALTO}
      fps={FPS}
      durationInFrames={600}
      defaultProps={PSICO}
      calculateMetadata={({ props }) => ({ durationInFrames: fotogramas(tiemposQuiz(props).fin) })}
    />
    <Composition
      id="Orto"
      component={Orto}
      width={ANCHO}
      height={ALTO}
      fps={FPS}
      durationInFrames={600}
      defaultProps={ORTO}
      calculateMetadata={({ props }) => ({ durationInFrames: fotogramas(tiemposOrto(props).fin) })}
    />
    <Composition
      id="Dato"
      component={Dato}
      width={ANCHO}
      height={ALTO}
      fps={FPS}
      durationInFrames={600}
      defaultProps={DATO}
      calculateMetadata={({ props }) => ({ durationInFrames: fotogramas(tiemposDato(props).fin) })}
    />
    <Composition
      id="Bienvenida"
      component={Bienvenida}
      width={ANCHO}
      height={ALTO}
      fps={FPS}
      durationInFrames={700}
      defaultProps={BIENVENIDA}
      calculateMetadata={({ props }) => ({ durationInFrames: fotogramas(tiemposBienvenida(props).fin) })}
    />
    <Still id="Perfil" component={Perfil} width={1080} height={1080} defaultProps={{ fondo: "tinta" as const }} />
    <Still id="Carrusel" component={Carrusel} width={1080} height={1350} defaultProps={CARRUSEL} />
  </>
);
