'use strict';

// Pruebas de integración de la API REST.
// Se utiliza SQLite en memoria para no modificar el inventario real.
process.env.DB_ARCHIVO = ':memory:';
delete process.env.DATABASE_URL; // las pruebas nunca usan PostgreSQL

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const app = require('../src/app');
const db = require('../src/db');

let servidor;
let url;

// Iniciar la API en un puerto disponible.
before(async () => {
  await new Promise((resolver) => {
    servidor = app.listen(0, '127.0.0.1', resolver);
  });

  url = `http://127.0.0.1:${servidor.address().port}/api/productos`;
});

// Cerrar el servidor y la base de datos al finalizar.
after(async () => {
  await new Promise((resolver, rechazar) => {
    servidor.close((error) =>
      error ? rechazar(error) : resolver()
    );
  });

  await db.cerrar();
});

// Datos de ejemplo para las pruebas.
const producto = {
  codigo: 'P001',
  nombre: 'Teclado',
  categoria: 'Electrónica',
  cantidad: 10,
  precio: 15.50
};

// Función para enviar solicitudes HTTP.
const enviar = (metodo, ruta, datos) => fetch(url + ruta, {
  method: metodo,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(datos)
});

// PRUEBA 1: Consultar el inventario vacío.
test('GET devuelve una lista vacía', async () => {
  const respuesta = await fetch(url);

  assert.equal(respuesta.status, 200);
  assert.deepEqual(await respuesta.json(), []);
});

// PRUEBA 2: Registrar un producto válido.
test('POST registra un producto válido', async () => {
  const respuesta = await enviar('POST', '', producto);

  assert.equal(respuesta.status, 201);

  const datos = await respuesta.json();
  assert.equal(datos.codigo, 'P001');
  assert.equal(datos.nombre, 'Teclado');
});

// PRUEBA 3: Rechazar datos inválidos.
test('POST rechaza datos inválidos', async () => {
  const respuesta = await enviar('POST', '', {
    codigo: '',
    nombre: '',
    categoria: 'No válida',
    cantidad: -5,
    precio: -10
  });

  assert.equal(respuesta.status, 400);

  const datos = await respuesta.json();
  assert.ok(datos.errores.length > 0);
});

// PRUEBA 4: Rechazar códigos duplicados.
test('POST rechaza un código duplicado', async () => {
  const respuesta = await enviar('POST', '', producto);

  assert.equal(respuesta.status, 409);
});

// PRUEBA 5: Consultar productos registrados.
test('GET devuelve los productos registrados', async () => {
  const respuesta = await fetch(url);

  assert.equal(respuesta.status, 200);

  const productos = await respuesta.json();

  assert.equal(productos.length, 1);
  assert.equal(productos[0].codigo, 'P001');
});

// PRUEBA 6: Actualizar un producto.
test('PUT actualiza un producto', async () => {
  const respuesta = await enviar('PUT', '/P001', {
    ...producto,
    cantidad: 20,
    precio: 18.50
  });

  assert.equal(respuesta.status, 200);

  const actualizado = await respuesta.json();

  assert.equal(actualizado.cantidad, 20);
  assert.equal(actualizado.precio, 18.50);
});

// PRUEBA 7: Actualizar producto inexistente.
test('PUT devuelve 404 si no existe', async () => {
  const respuesta = await enviar('PUT', '/NOEXISTE', producto);

  assert.equal(respuesta.status, 404);
});

// PRUEBA 8: Eliminar un producto.
test('DELETE elimina un producto', async () => {
  const respuesta = await fetch(`${url}/P001`, {
    method: 'DELETE'
  });

  assert.equal(respuesta.status, 204);
});

// PRUEBA 9: Eliminar producto inexistente.
test('DELETE devuelve 404 si no existe', async () => {
  const respuesta = await fetch(`${url}/P001`, {
    method: 'DELETE'
  });

  assert.equal(respuesta.status, 404);
});

// PRUEBA 10: Ruta de salud.
test('GET /api/salud responde 200 con estado ok', async () => {
  const respuesta = await fetch(url.replace('/productos', '/salud'));

  assert.equal(respuesta.status, 200);
  assert.deepEqual(await respuesta.json(), { estado: 'ok' });
});

// PRUEBA 11: Consultar un producto por código.
test('GET por código devuelve el producto o 404', async () => {
  await enviar('POST', '', { ...producto, codigo: 'P002' });

  const existente = await fetch(`${url}/p002`);
  assert.equal(existente.status, 200);
  assert.equal((await existente.json()).codigo, 'P002');

  const inexistente = await fetch(`${url}/NOEXISTE`);
  assert.equal(inexistente.status, 404);
});

// PRUEBA 12: Un JSON mal formado responde con el mismo formato de error.
test('POST rechaza un JSON mal formado', async () => {
  const respuesta = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{mal'
  });

  assert.equal(respuesta.status, 400);
  assert.ok((await respuesta.json()).errores.length > 0);
});
