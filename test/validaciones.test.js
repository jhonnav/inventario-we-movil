
'use strict';

// Pruebas unitarias del sistema Control de Inventario.
// Se utiliza el módulo de pruebas integrado en Node.js.

const { test } = require('node:test');
const assert = require('node:assert/strict');

const { validarProducto } = require('../src/validaciones');

// Datos de referencia para las pruebas.
const productoValido = {
  codigo: 'P001',
  nombre: 'Teclado',
  categoria: 'Electrónica',
  cantidad: 10,
  precio: 15.50
};

// Prueba 1: producto válido.
test('acepta un producto con datos válidos', () => {
  const resultado = validarProducto(productoValido);

  assert.equal(resultado.valido, true);
  assert.deepEqual(resultado.errores, []);
});

// Prueba 2: código obligatorio.
test('rechaza un producto sin código', () => {
  const resultado = validarProducto({
    ...productoValido,
    codigo: ''
  });

  assert.equal(resultado.valido, false);
  assert.ok(resultado.errores.some(
    error => error.includes('código')
  ));
});

// Prueba 3: nombre obligatorio.
test('rechaza un producto sin nombre', () => {
  const resultado = validarProducto({
    ...productoValido,
    nombre: ''
  });

  assert.equal(resultado.valido, false);
  assert.ok(resultado.errores.some(
    error => error.includes('nombre')
  ));
});

// Prueba 4: categoría válida.
test('rechaza una categoría inexistente', () => {
  const resultado = validarProducto({
    ...productoValido,
    categoria: 'Categoría incorrecta'
  });

  assert.equal(resultado.valido, false);
  assert.ok(resultado.errores.some(
    error => error.includes('categoría')
  ));
});

// Prueba 5: cantidad correcta.
test('rechaza cantidades negativas o decimales', () => {
  const negativo = validarProducto({
    ...productoValido,
    cantidad: -5
  });

  const decimal = validarProducto({
    ...productoValido,
    cantidad: 2.5
  });

  assert.equal(negativo.valido, false);
  assert.equal(decimal.valido, false);
});

// Prueba 6: precio correcto.
test('rechaza precios negativos o con más de dos decimales', () => {
  const negativo = validarProducto({
    ...productoValido,
    precio: -10
  });

  const decimal = validarProducto({
    ...productoValido,
    precio: '12.345'
  });

  assert.equal(negativo.valido, false);
  assert.equal(decimal.valido, false);
});

// Prueba 7: normalización de datos.
test('normaliza espacios y mayúsculas del código', () => {
  const resultado = validarProducto({
    ...productoValido,
    codigo: ' p002 ',
    nombre: ' Monitor Samsung '
  });

  assert.equal(resultado.valido, true);
  assert.equal(resultado.datos.codigo, 'P002');
  assert.equal(resultado.datos.nombre, 'Monitor Samsung');
});
