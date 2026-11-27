
'use strict';

// Acceso a datos del sistema Control de Inventario.
// SQLite se utiliza únicamente desde el proceso principal.

const path = require('node:path');
const { app } = require('electron');
const Database = require('better-sqlite3');

let db;

// Inicializar la base de datos.
function iniciar() {
  const ruta = path.join(app.getPath('userData'), 'inventario.db');

  db = new Database(ruta);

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
}

// Consultar todos los productos.
function listar() {
  return db.prepare(`
    SELECT id, codigo, nombre, categoria, cantidad, precio
    FROM productos
    ORDER BY nombre COLLATE NOCASE
  `).all();
}

// Registrar un producto.
function agregar({ codigo, nombre, categoria, cantidad, precio }) {
  return db.prepare(`
    INSERT INTO productos
      (codigo, nombre, categoria, cantidad, precio)
    VALUES (?, ?, ?, ?, ?)
  `).run(codigo, nombre, categoria, cantidad, precio);
}

// Actualizar un producto existente.
function actualizar(codigoOriginal, { codigo, nombre, categoria, cantidad, precio }) {
  return db.prepare(`
    UPDATE productos
    SET codigo = ?,
        nombre = ?,
        categoria = ?,
        cantidad = ?,
        precio = ?
    WHERE codigo = ?
  `).run(
    codigo,
    nombre,
    categoria,
    cantidad,
    precio,
    codigoOriginal
  ).changes;
}

// Eliminar un producto.
function eliminar(codigo) {
  return db.prepare(`
    DELETE FROM productos
    WHERE codigo = ?
  `).run(codigo).changes;
}

// Cerrar la conexión.
function cerrar() {
  if (db && db.open) {
    db.close();
  }
}

module.exports = {
  iniciar,
  listar,
  agregar,
  actualizar,
  eliminar,
  cerrar
};
