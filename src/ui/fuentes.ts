import { continueRender, delayRender, staticFile } from "remotion";

const PESOS: [number, string][] = [
  [400, "Regular"],
  [500, "Medium"],
  [600, "SemiBold"],
  [700, "Bold"],
  [800, "ExtraBold"],
  [900, "Black"],
];

let pedido = false;

// Inter va empaquetada (la misma de la app): así el render es idéntico en el Mac y en la nube.
export const cargarFuentes = () => {
  if (pedido || typeof document === "undefined") return;
  pedido = true;
  const espera = delayRender("Cargando Inter");
  Promise.all(
    PESOS.map(([peso, nombre]) => {
      const cara = new FontFace("Inter", `url(${staticFile(`fuentes/Inter-${nombre}.ttf`)})`, {
        weight: String(peso),
        style: "normal",
      });
      return cara.load().then((c) => (document.fonts as unknown as { add: (x: FontFace) => void }).add(c));
    }),
  )
    .then(() => continueRender(espera))
    .catch((e) => {
      console.error("No se pudo cargar Inter", e);
      continueRender(espera);
    });
};
