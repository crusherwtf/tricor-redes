#!/usr/bin/env bash
# Motor diario de redes de Tricor: genera la pieza del día y la publica en Instagram y TikTok.
# (bash, no zsh: los runners de GitHub Actions no traen zsh.)
# Todo el estado (token, contenido usado, registro) vive en Supabase (tricor.redes_kv).
#
#   ./motor.sh [tipo]      tipo opcional: oficial|trampa|psico|orto|dato|ingles|carrusel
#   REDES_ENSAYO=1 ./motor.sh   genera y renderiza pero NO publica, se salta el candado y no gasta estado
#
# Salida: 0 = publicado (o nada que hacer) · 2 = sin token de Instagram · otro = error.
set -u
cd "$(dirname "$0")"

echo "── Tricor redes · $(date '+%Y-%m-%d %H:%M') ──"

# Candado: si hoy ya hay publicación, fuera. En ensayo no aplica (no se publica, no hay duplicado).
# OJO: el código se captura ejecutando el comando SUELTO; tras un `if` $? ya no es el del comando.
if [ -z "${REDES_ENSAYO:-}" ]; then
  node motor/candado.mjs
  YA=$?
  if [ "$YA" -eq 0 ]; then exit 0; fi
else
  # Ensayo: sin tocar el estado y, por defecto, sin gastar caracteres de voz.
  export REDES_NO_GUARDAR_ESTADO=1
  if [ -z "${REDES_CON_VOZ:-}" ]; then export REDES_SIN_VOZ=1; fi
fi

CARPETA=$(node motor/generar.mjs ${1:+"$1"})
GEN=$?
if [ "$GEN" -ne 0 ] || [ -z "$CARPETA" ]; then
  echo "⚠️  No se pudo generar la pieza (código $GEN)."
  exit "$([ "$GEN" -ne 0 ] && echo "$GEN" || echo 1)"
fi
echo "Generado: $CARPETA"

if [ -n "${REDES_ENSAYO:-}" ]; then
  echo "ENSAYO: no se publica. Ficheros en $CARPETA"
  exit 0
fi

# Instagram primero; TikTok se intenta pase lo que pase y no altera el código de salida.
node motor/publicar.mjs "$CARPETA"
COD=$?
node motor/publicar-tiktok.mjs "$CARPETA" || echo "⚠️  TikTok falló (Instagram no se ve afectado)."

if [ "$COD" -ne 0 ]; then
  echo "⚠️  Instagram no se publicó (código $COD). La pieza está lista en: $CARPETA"
fi
exit "$COD"
