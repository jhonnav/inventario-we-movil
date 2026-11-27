// Acceso a datos con el SQLite integrado en Node.js (desarrollo local y pruebas).
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const archivo = process.env.DB_ARCHIVO ||
  path.join(__dirname, '..', 'inventario.db');

const db = new DatabaseSync(archivo);

db.exec(`
  CREATE TABLE IF NOT EXISTS productos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    codigo TEXT NOT NULL UNIQUE,
    nombre TEXT NOT NULL,
    categoria TEXT NOT NULL,
    cantidad INTEGER NOT NULL CHECK (
      cantidad >= 0 AND cantidad <= 999999
    ),
    precio REAL NOT NULL CHECK (
      precio >= 0 AND precio <= 99999999
    )
  )
`);

// Código de SQLite para un valor duplicado.
const SQLITE_CONSTRAINT_UNIQUE = 2067;

function marcarDuplicado(error) {
  if (error.errcode === SQLITE_CONSTRAINT_UNIQUE) error.duplicado = true;
  throw error;
}

// Las funciones son async para ofrecer la misma interfaz que PostgreSQL.
async function listar() {
  return db.prepare(`
    SELECT * FROM productos
    ORDER BY nombre COLLATE NOCASE
  `).all();
}

async function obtener(codigo) {
  return db.prepare(`
    SELECT * FROM productos WHERE codigo = ?
  `).get(codigo);
}

async function agregar({ codigo, nombre, categoria, cantidad, precio }) {
  try {
    db.prepare(`
      INSERT INTO productos
      (codigo, nombre, categoria, cantidad, precio)
      VALUES (?, ?, ?, ?, ?)
    `).run(codigo, nombre, categoria, cantidad, precio);
  } catch (error) {
    marcarDuplicado(error);
  }
}

async function actualizar(codigoOriginal, producto) {
  const { codigo, nombre, categoria, cantidad, precio } = producto;

  try {
    return Number(db.prepare(`
      UPDATE productos
      SET codigo = ?, nombre = ?, categoria = ?,
          cantidad = ?, precio = ?
      WHERE codigo = ?
    `).run(
      codigo, nombre, categoria, cantidad,
      precio, codigoOriginal
    ).changes);
  } catch (error) {
    marcarDuplicado(error);
  }
}

async function eliminar(codigo) {
  return db.prepare(`
    DELETE FROM productos WHERE codigo = ?
  `).run(codigo).changes;
}

async function cerrar() {
  db.close();
}

module.exports = {
  listar, obtener, agregar, actualizar, eliminar, cerrar
};