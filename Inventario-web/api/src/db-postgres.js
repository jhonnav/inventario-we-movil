// Acceso a datos con PostgreSQL (servicio gestionado en la nube o contenedor local).
const { Pool } = require('pg');

const UNIQUE_VIOLATION = '23505'; // código de PostgreSQL para un valor duplicado

// La cadena de conexión llega por variable de entorno: nunca se escribe en el código.
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// Evita que la API se cierre si se pierde una conexión inactiva.
pool.on('error', (error) =>
  console.error('Error de conexión con PostgreSQL:', error.message)
);

// precio es NUMERIC para guardar el dinero con exactitud. Como pg devuelve
// NUMERIC como texto, se convierte a número para que los clientes no cambien.
const COLUMNAS =
  'id, codigo, nombre, categoria, cantidad, precio::float8 AS precio';

const CREAR_TABLA = `
  CREATE TABLE IF NOT EXISTS productos (
    id SERIAL PRIMARY KEY,
    codigo TEXT NOT NULL UNIQUE,
    nombre TEXT NOT NULL,
    categoria TEXT NOT NULL,
    cantidad INTEGER NOT NULL CHECK (
      cantidad >= 0 AND cantidad <= 999999
    ),
    precio NUMERIC(10, 2) NOT NULL CHECK (
      precio >= 0 AND precio <= 99999999
    )
  )`;

// Crea la tabla si no existe. Si falla, se reintenta en la siguiente petición.
let tabla;
function preparar() {
  tabla ??= pool.query(CREAR_TABLA).catch((error) => {
    tabla = undefined;
    throw error;
  });
  return tabla;
}

preparar().catch((error) =>
  console.error('No se pudo preparar PostgreSQL:', error.message)
);

async function consultar(sql, valores) {
  await preparar();
  try {
    return await pool.query(sql, valores);
  } catch (error) {
    if (error.code === UNIQUE_VIOLATION) error.duplicado = true;
    throw error;
  }
}

async function listar() {
  const { rows } = await consultar(
    `SELECT ${COLUMNAS} FROM productos ORDER BY LOWER(nombre)`
  );
  return rows;
}

async function obtener(codigo) {
  const { rows } = await consultar(
    `SELECT ${COLUMNAS} FROM productos WHERE codigo = $1`,
    [codigo]
  );
  return rows[0];
}

async function agregar({ codigo, nombre, categoria, cantidad, precio }) {
  await consultar(
    `INSERT INTO productos (codigo, nombre, categoria, cantidad, precio)
     VALUES ($1, $2, $3, $4, $5)`,
    [codigo, nombre, categoria, cantidad, precio]
  );
}

async function actualizar(codigoOriginal, producto) {
  const { codigo, nombre, categoria, cantidad, precio } = producto;
  const { rowCount } = await consultar(
    `UPDATE productos
     SET codigo = $1, nombre = $2, categoria = $3,
         cantidad = $4, precio = $5
     WHERE codigo = $6`,
    [codigo, nombre, categoria, cantidad, precio, codigoOriginal]
  );
  return rowCount;
}

async function eliminar(codigo) {
  const { rowCount } = await consultar(
    'DELETE FROM productos WHERE codigo = $1',
    [codigo]
  );
  return rowCount;
}

async function cerrar() {
  await pool.end();
}

module.exports = {
  listar, obtener, agregar, actualizar, eliminar, cerrar
};
