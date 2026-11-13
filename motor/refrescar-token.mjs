// Renueva el token de larga duración de Instagram (caduca a los 60 días). El token vive en
// Supabase (tricor.redes_kv, clave 'token'), así que quien lo renueve, lo renueva para todos.
import { leerToken, guardarToken } from './util.mjs';

const token = await leerToken();
if (!token) { console.error('SIN_TOKEN: nada que refrescar.'); process.exit(2); }

const res = await fetch(`https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${token}`);
const json = await res.json();
if (json.error) {
  // Un token de menos de 24 h aún no se puede refrescar: no es un fallo real.
  console.error(`No se pudo refrescar: ${JSON.stringify(json.error)}`);
  process.exit(json.error.message?.includes('24 hours') ? 0 : 1);
}
await guardarToken(json.access_token, json.expires_in);
console.log(`Token refrescado ✓ (caduca en ${Math.round(json.expires_in / 86400)} días)`);
