
'use strict';

// Reglas de validación para los productos del inventario.
// Este módulo será utilizado desde el proceso principal de Electron.

const CATEGORIAS = [
  'Electrónica',
  'Oficina',
  'Limpieza',
  'Otros'
];

function validarProducto(entrada) {
  const producto = entrada ?? {};
  const datos = {
    codigo: String(producto.codigo ?? '').trim().toUpperCase(),
    nombre: String(producto.nombre ?? '').trim(),
    categoria: String(producto.categoria ?? '').trim(),
    cantidad: Number(producto.cantidad),
    precio: Number(producto.precio)
  };

  const errores = [];

  // Validar código
  if (!datos.codigo || datos.codigo.length > 30) {
    errores.push('El código debe tener entre 1 y 30 caracteres.');
  }

  // Validar nombre
  if (!datos.nombre || datos.nombre.length > 100) {
    errores.push('El nombre debe tener entre 1 y 100 caracteres.');
  }

  // Validar categoría
  if (!CATEGORIAS.includes(datos.categoria)) {
    errores.push('Selecciona una categoría válida.');
  }

  // Validar cantidad
  const cantidadValida =
    ['number', 'string'].includes(typeof producto.cantidad) &&
    /^\d+$/.test(String(producto.cantidad).trim());

  if (
    !cantidadValida ||
    !Number.isSafeInteger(datos.cantidad) ||
    datos.cantidad < 0 ||
    datos.cantidad > 999999
  ) {
    errores.push('La cantidad debe ser un número entero entre 0 y 999999.');
  }

  // Validar precio
  const precioTexto = String(producto.precio ?? '').trim();

  if (
    !/^\d+(\.\d{1,2})?$/.test(precioTexto) ||
    !Number.isFinite(datos.precio) ||
    datos.precio > 99999999
  ) {
    errores.push('El precio debe ser válido, no negativo y tener máximo dos decimales.');
  }

  return {
    valido: errores.length === 0,
    errores,
    datos
  };
}

module.exports = { validarProducto };
