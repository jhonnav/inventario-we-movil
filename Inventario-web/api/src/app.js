// Define la API REST: rutas, validación y códigos de estado HTTP.
const express = require('express');
const cors = require('cors');

const db = require('./db');
const { validarProducto } = require('./validaciones');

// Orígenes permitidos por CORS: se configuran con la variable CORS_ORIGINS
// (separados por comas). Por defecto: Angular y Expo web en el computador.
const ORIGENES_LOCALES = 'http://localhost:4200,http://localhost:8081';
const ORIGENES = (process.env.CORS_ORIGINS ?? ORIGENES_LOCALES)
  .split(',')
  .map(origen => origen.trim())
  .filter(Boolean);

const app = express();

app.use(cors({ origin: ORIGENES }));
app.use(express.json());

const normalizarCodigo = valor =>
  String(valor ?? '').trim().toUpperCase();

const codigoValido = codigo =>
  codigo.length > 0 && codigo.length <= 30;

const responderError = (res, estado, mensaje) =>
  res.status(estado).json({ errores: [mensaje] });

// GET /api/salud — la plataforma comprueba que la API está activa
app.get('/api/salud', (_req, res) => {
  res.status(200).json({ estado: 'ok' });
});

// GET — Listar productos
app.get('/api/productos', async (_req, res) => {
  res.status(200).json(await db.listar());
});

// GET — Consultar un producto
app.get('/api/productos/:codigo', async (req, res) => {
  const codigo = normalizarCodigo(req.params.codigo);

  if (!codigoValido(codigo)) {
    return responderError(res, 400, 'El código del producto no es válido.');
  }

  const producto = await db.obtener(codigo);

  if (!producto) {
    return responderError(res, 404, 'Producto no encontrado.');
  }

  return res.status(200).json(producto);
});

// POST — Registrar productos
app.post('/api/productos', async (req, res) => {
  const { valido, errores, datos } = validarProducto(req.body);

  if (!valido) {
    return res.status(400).json({ errores });
  }

  await db.agregar(datos);

  return res.status(201).json(await db.obtener(datos.codigo));
});

// PUT — Actualizar productos
app.put('/api/productos/:codigo', async (req, res) => {
  const codigoOriginal = normalizarCodigo(req.params.codigo);

  if (!codigoValido(codigoOriginal)) {
    return responderError(res, 400, 'El código del producto no es válido.');
  }

  const { valido, errores, datos } = validarProducto(req.body);

  if (!valido) {
    return res.status(400).json({ errores });
  }

  const cambios = await db.actualizar(codigoOriginal, datos);

  if (cambios === 0) {
    return responderError(res, 404, 'Producto no encontrado.');
  }

  return res.status(200).json(await db.obtener(datos.codigo));
});

// DELETE — Eliminar productos
app.delete('/api/productos/:codigo', async (req, res) => {
  const codigo = normalizarCodigo(req.params.codigo);

  if (!codigoValido(codigo)) {
    return responderError(res, 400, 'El código del producto no es válido.');
  }

  const eliminados = await db.eliminar(codigo);

  if (!eliminados) {
    return responderError(res, 404, 'Producto no encontrado.');
  }

  return res.status(204).end();
});

// Manejo general de errores. Express 5 envía aquí los errores de rutas async.
app.use((error, _req, res, _next) => {
  if (error.duplicado) {
    return responderError(res, 409, 'Ya existe un producto con ese código.');
  }

  if (error.status >= 400 && error.status < 500) {
    return responderError(res, error.status, 'La solicitud no es válida.');
  }

  console.error('Error interno:', error.message);

  return responderError(res, 500, 'Error interno del servidor.');
});

module.exports = app;
