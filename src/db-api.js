'use strict';

// Acceso a datos a través de la API REST desplegada.
// Ofrece las mismas funciones que db.js (SQLite local).
const { URL_API } = require('./config');

// El plan gratuito de Render puede tardar en responder la primera petición.
const ESPERA_MAXIMA = 90000;

async function solicitar(ruta = '', opciones = {}) {
  let respuesta;

  try {
    respuesta = await fetch(URL_API + ruta, {
      ...opciones,
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(ESPERA_MAXIMA)
    });
  } catch (causa) {
    const error = new Error('No se pudo conectar con la API.', { cause: causa });
    error.errores = [error.message];
    throw error;
  }

  if (respuesta.status === 204) return null;

  const cuerpo = await respuesta.json().catch(() => null);

  if (!respuesta.ok) {
    const error = new Error(`La API respondió ${respuesta.status}.`);
    error.estado = respuesta.status;
    error.errores = cuerpo?.errores;
    throw error;
  }

  return cuerpo;
}

// Devuelve el número de productos afectados, igual que SQLite.
async function modificar(codigo, opciones) {
  try {
    await solicitar(`/${encodeURIComponent(codigo)}`, opciones);
    return 1;
  } catch (error) {
    if (error.estado === 404) return 0;
    throw error;
  }
}

module.exports = {
  iniciar() {},
  listar: () => solicitar(),
  agregar: (producto) =>
    solicitar('', { method: 'POST', body: JSON.stringify(producto) }),
  actualizar: (codigoOriginal, producto) =>
    modificar(codigoOriginal, { method: 'PUT', body: JSON.stringify(producto) }),
  eliminar: (codigo) => modificar(codigo, { method: 'DELETE' }),
  cerrar() {}
};
