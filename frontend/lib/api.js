// Todas las peticiones pasan por el proxy /backend/* de next.config.mjs.
// Así el navegador habla con el mismo origen y mantiene la sesión y el CSRF.
const BASE = '/backend';

export async function getSesion() {
  const res = await fetch(`${BASE}/api/pruebas/auth/estado`);
  if (!res.ok) return { autenticado: false, usuario: '' };
  return res.json();
}

async function obtenerCsrf() {
  const res = await fetch(`${BASE}/api/pruebas/auth/csrf`);
  if (!res.ok) throw new Error('No se pudo obtener el token de seguridad.');
  return res.json();
}

export async function api(ruta, { method = 'GET', body, headers = {} } = {}) {
  const cabeceras = { ...headers };

  // Toda petición que modifica datos lleva el token CSRF de Spring Security.
  if (method !== 'GET') {
    const csrf = await obtenerCsrf();
    cabeceras['Content-Type'] = 'application/json';
    cabeceras[csrf.headerName] = csrf.token;
  }

  let res;
  try {
    res = await fetch(`${BASE}${ruta}`, { method, headers: cabeceras, body });
  } catch {
    throw new Error('No se pudo conectar con el backend.');
  }

  // Si la sesión expiró, Spring redirige al inicio y fetch termina en una página HTML.
  if (res.redirected) {
    window.location.href = '/login';
    throw new Error('Tu sesión expiró. Vuelve a iniciar sesión.');
  }

  if (res.status === 204) return null;

  const datos = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(datos.error ?? `Error ${res.status}`);
  return datos;
}

export async function iniciarSesion(username, password) {
  const csrf = await obtenerCsrf();
  const form = new URLSearchParams({
    username,
    password,
    [csrf.parameterName]: csrf.token,
  });

  try {
    await fetch(`${BASE}/login`, { method: 'POST', body: form, redirect: 'manual' });
  } catch {
    // Spring responde con una redirección; el estado real se consulta abajo.
  }

  return getSesion();
}

export async function cerrarSesion() {
  const csrf = await obtenerCsrf();
  const form = new URLSearchParams({ [csrf.parameterName]: csrf.token });

  try {
    await fetch(`${BASE}/logout`, { method: 'POST', body: form, redirect: 'manual' });
  } catch {
    // Spring responde con una redirección hacia /.
  }
}
