// Guarda el token de Instagram de @tricor.es que el dueño ha copiado al portapapeles.
// Nunca lo imprime: lo valida contra la API, comprueba que es de la cuenta correcta y lo
// guarda en tricor.redes_kv (clave «token») y en ~/.tricor-ig-token.json (permisos 600).
// Uso: node motor/guardar-token-portapapeles.mjs
import { execFileSync } from 'node:child_process';
import { guardarToken } from './util.mjs';

const CUENTA = 'tricor.es';
const GRAPH = 'https://graph.instagram.com/v23.0';

const token = execFileSync('pbpaste', { encoding: 'utf8' }).trim();
if (!/^[A-Za-z0-9_-]{60,}$/.test(token)) {
  console.error(`El portapapeles no parece un token de Instagram (${token.length} caracteres). Copia el token y repite.`);
  process.exit(1);
}

const yo = await fetch(`${GRAPH}/me?fields=user_id,username,account_type&access_token=${encodeURIComponent(token)}`).then(r => r.json());
if (yo.error) { console.error(`Instagram rechaza el token: ${yo.error.message}`); process.exit(1); }
if (yo.username !== CUENTA) { console.error(`El token es de @${yo.username}, no de @${CUENTA}. No lo guardo.`); process.exit(1); }

// El del panel ya es de larga duración (60 días); se intenta refrescar para confirmar su caducidad.
let final = token, caduca = 60 * 24 * 3600;
try {
  const r = await fetch(`https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(token)}`).then(r => r.json());
  if (r.access_token) { final = r.access_token; caduca = r.expires_in ?? caduca; }
} catch { /* se queda el original */ }

await guardarToken(final, caduca);
execFileSync('pbcopy', { input: '' }); // vacía el portapapeles
console.log(`Token de @${yo.username} guardado (cuenta ${yo.account_type}, id ${yo.user_id}, caduca en ${Math.round(caduca / 86400)} días). Portapapeles vaciado.`);
