# Contrato entre el motor (`motor/`) y las plantillas (`src/`)

El motor elige el contenido, genera la voz si toca, escribe `props.json` y llama a Remotion.
Las plantillas solo pintan lo que reciben: no consultan nada.

## Composiciones (ids de Remotion) y sus props

Todas son 1080×1920 a 30 fps salvo `Carrusel` (1080×1350, imagen fija).
La duración la calcula cada composición con `calculateMetadata` a partir de las props.

### `Quiz` — pregunta tipo test con cuenta atrás (reel)

```ts
{
  modo: "oficial" | "trampa" | "psico" | "ingles",
  etiqueta: string,      // "Examen oficial · 2025", "Psicotécnico · Series numéricas", "Inglés · Examen oficial 2024"
  gancho: string,        // frase de arranque, ≤ 34 caracteres: "Cayó en el examen de 2025."
  tema: string,          // "Tema 8 · Penal" ("" si no aplica)
  enunciado: string,     // ≤ 190 caracteres
  opciones: string[],    // exactamente 4, cada una ≤ 95 caracteres
  correcta: number,      // 0..3
  explicacion: string,   // ≤ 170 caracteres; "" si no hay
  segundos: number,      // cuenta atrás: 6 (oficial, trampa, inglés) o 9 (psico)
  voz: null | {
    pregunta:  { src: string, dur: number },   // src relativo a public/, dur en segundos
    respuesta: { src: string, dur: number } | null
  },
  musica: string | null  // relativo a public/ ("audio/base.mp3") o null
}
```

### `Orto` — «¿Dónde está la falta?» (reel, sin voz)

```ts
{
  etiqueta: string,       // "Ortografía · Tilde diacrítica"
  frase: string,          // ≤ 90 caracteres
  marcables: string[],    // 4 segmentos literales de la frase
  falta: string | null,   // segmento erróneo (uno de marcables) o null si la frase es correcta
  correcta: string | null,// cómo se escribe bien
  regla: string,          // ≤ 110 caracteres
  segundos: number,       // 7
  musica: string | null
}
```

### `Dato` — dato clave en formato tarjeta (reel, sin voz)

```ts
{
  tema: string,       // "Tema 22 · Armas y explosivos"
  titulo: string,     // ≤ 40
  pregunta: string,   // ≤ 150
  respuesta: string,  // ≤ 90
  dato: string,       // frase de remate ≤ 130 ("" si repite la respuesta)
  fuente: string,     // "Art. 58 RD 130/2017" (solo se ve, nunca se lee) o ""
  musica: string | null
}
```

### `Carrusel` — imagen fija 1080×1350; se renderiza una vez por lámina

```ts
{
  lamina: number,     // 0 = portada, 1..n = datos, n+1 = cierre
  tema: string,       // "Tema 8 · Penal"
  titular: string,    // portada: "Penal: 5 datos clave"
  datos: { titulo: string, pregunta: string, respuesta: string, fuente: string }[]  // 4 o 5
}
```

### `Bienvenida` — pieza de estreno (reel, hecha a mano; props fijas)

## Carpeta de salida

`cola/AAAA-MM-DD-<tipo>/` con:

- `props.json` (las props de arriba),
- `reel.mp4` (reels) o `l1.jpg … lN.jpg` (carrusel),
- `caption.txt`,
- `meta.json`: `{ fecha, tipo, formato: "reel" | "carrusel", video?: "reel.mp4", laminas?: ["l1.jpg", …], portada_ms?: number, caption, ids: [...] }`.

## Tipos del calendario (hora de Madrid)

| Día | tipo | Composición | Voz |
|---|---|---|---|
| lunes | `oficial` | Quiz (modo oficial) | no (opcional con `REDES_CON_VOZ=1`) |
| martes | `dato` | Dato | no |
| miércoles | `psico` | Quiz (modo psico) | no |
| jueves | `orto` | Orto | no |
| viernes | `trampa` | Quiz (modo trampa) | no (opcional con `REDES_CON_VOZ=1`) |
| sábado | `carrusel` | Carrusel | no |
| domingo | `ingles` | Quiz (modo ingles) | no |

Momento de la portada (`portada_ms`): Quiz 3200, Orto 2600, Dato 2400.
