import { supabase } from './supabase';

const API = import.meta.env.VITE_API_URL;
const KEY_COLEGIO = 'kairos_colegio'; // colegio elegido por el coordinador de red

export const fechaHoy = () =>
  new Date().toLocaleDateString('en-CA', { timeZone: 'America/Tegucigalpa' });

export const fmt = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

// ── Sesión ──
// Un solo refresco a la vez, aunque varias peticiones lo necesiten.
let refreshEnCurso = null;
function refrescarToken() {
  refreshEnCurso ??= supabase.auth.refreshSession()
    .then(({ data }) => data?.session?.access_token ?? null)
    .catch(() => null)
    .finally(() => { refreshEnCurso = null; });
  return refreshEnCurso;
}

async function obtenerToken() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return null;
  const porVencer = session.expires_at * 1000 - Date.now() < 60000;
  return porVencer ? refrescarToken() : session.access_token;
}

// ── Petición ──
function construirUrl(path, params) {
  const limpios = Object.entries(params || {}).filter(([, v]) => v !== undefined && v !== null && v !== '');
  return `${API}${path}${limpios.length ? `?${new URLSearchParams(limpios)}` : ''}`;
}

async function enviar(url, { method, body, token, timeoutMs }) {
  const esForm = body instanceof FormData;
  const colegio = sessionStorage.getItem(KEY_COLEGIO);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, {
      method,
      signal: ctrl.signal,
      headers: {
        ...(esForm ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(colegio ? { 'X-Institucion-Id': colegio } : {}),
      },
      body: body && !esForm ? JSON.stringify(body) : body,
    });
  } finally {
    clearTimeout(timer);
  }
}

async function leer(res) {
  if (!(res.headers.get('content-type') || '').includes('application/json')) {
    throw new Error(`El servidor respondió algo que no es JSON (HTTP ${res.status}). Revisa que VITE_API_URL apunte al backend y termine en /api.`);
  }
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `Error ${res.status}`);
  return data;
}

export async function api(path, { method = 'GET', body, params, timeoutMs = 90000 } = {}) {
  if (!API) throw new Error('Falta VITE_API_URL en el .env (debe terminar en /api).');
  const url = construirUrl(path, params);
  const intentos = method === 'GET' ? 2 : 1; // solo se repite lo que no modifica datos

  for (let i = 1; ; i++) {
    try {
      let res = await enviar(url, { method, body, timeoutMs, token: await obtenerToken() });
      if (res.status === 401) {
        const token = await refrescarToken();
        if (!token) {
          await supabase.auth.signOut();
          throw new Error('Sesión expirada. Por favor, vuelve a iniciar sesión.');
        }
        res = await enviar(url, { method, body, timeoutMs, token });
      }
      return await leer(res);
    } catch (e) {
      const vencio = e.name === 'AbortError';
      const sinRed = e instanceof TypeError;
      if ((vencio || sinRed) && i < intentos) { await esperar(4000); continue; }
      if (vencio) throw new Error('El servidor tardó demasiado en responder. Si estaba dormido, intenta de nuevo en unos segundos.');
      if (sinRed) throw new Error('No se pudo conectar con el servidor. Revisa tu conexión e intenta de nuevo.');
      throw e;
    }
  }
}
