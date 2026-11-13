# Tricor · motor de redes

Publica cada día una pieza de Tricor (app de oposiciones a Guardia Civil) en Instagram y TikTok.
Las plantillas de vídeo están en `src/` (Remotion); el contrato entre ambas partes, en `CONTRATO.md`.
Es un proyecto **independiente** del motor de BluCop: copia su arquitectura, pero no comparte
código, tablas ni estado. Todo va contra el esquema `tricor` de Supabase y el bucket `tricor-redes`
(SQL en `supabase/redes.sql`, pendiente de aplicar).

## Flujo

`motor.sh` → `motor/candado.mjs` (¿ya se publicó hoy?) → `motor/generar.mjs` (banco → voz → props →
render en `cola/AAAA-MM-DD-<tipo>/`) → `motor/publicar.mjs` (Instagram) → `motor/publicar-tiktok.mjs` (Buffer).

Calendario (hora de Madrid): lun `oficial`, mar `dato`, mié `psico`, jue `orto`, vie `trampa`,
sáb `carrusel`, dom `ingles`.

## Ensayar

```bash
# Solo elegir contenido (sin plantillas, sin voz, sin estado):
REDES_SIN_ESTADO=1 REDES_SOLO_PROPS=1 node motor/generar.mjs oficial

# Cadena completa sin publicar (renderiza, sin voz por defecto, no guarda estado):
REDES_ENSAYO=1 ./motor.sh [tipo]

# Validar una carpeta de cola sin llamar a Meta ni a Buffer:
REDES_ENSAYO=1 node motor/publicar.mjs cola/<carpeta>
REDES_ENSAYO=1 node motor/publicar-tiktok.mjs cola/<carpeta>
```

## Variables (entorno o `~/.zshenv`; nunca se imprimen)

| Variable | Para qué |
|---|---|
| `SUPABASE_SERVICE_KEY` | Leer el banco, el estado y subir medios |
| `ELEVENLABS_API_KEY` | Voz de oficial/trampa (sin ella, el reel sale mudo) |
| `TRICOR_VOZ_ID` | Voz de ElevenLabs (hoy una provisional de BluCop) |
| `BUFFER_API_KEY` | Publicar en TikTok |
| `TRICOR_BUFFER_CHANNEL_ID` | Canal de TikTok de Tricor (obligatoria: la cuenta de Buffer es compartida con BluCop) |
| `TRICOR_IG_TOKEN` | Respaldo del token de Meta (normalmente vive en `tricor.redes_kv`) |
| `TRICOR_IG_USER_ID` | Opcional; si falta se autodetecta |
| `REDES_ENSAYO` / `REDES_SOLO_PROPS` / `REDES_SIN_ESTADO` / `REDES_NO_GUARDAR_ESTADO` / `REDES_SIN_VOZ` / `REDES_CON_VOZ` | Modos de prueba |

## GitHub Actions

`publicar.yml` solo se lanza a mano de momento (el cron está comentado hasta el visto bueno del
dueño; `ensayo` va activado por defecto). `refrescar-token.yml` renueva el token de Meta los domingos.
