
'use strict';

// La interfaz se comunica con SQLite mediante preload e IPC.
const STOCK_BAJO = 3;
const STORAGE_ANTERIOR = 'inventario_productos_v1';
const CLAVE_MIGRACION = 'inventario_migracion_sqlite_v1';

// Elementos de la interfaz.
const form = document.querySelector('#producto-form');
const mensaje = document.querySelector('#mensaje');
const tabla = document.querySelector('#tabla-productos');
const buscar = document.querySelector('#buscar');
const botonGuardar = document.querySelector('#guardar');

let productos = [];
let codigoEnEdicion = null;

// Mostrar mensajes al usuario.
function avisar(texto, error = false) {
  mensaje.textContent = texto;
  mensaje.classList.toggle('error', error);
  mensaje.hidden = false;
}

// Navegar entre las tres pantallas.
function cambiarVista(vista) {
  document.querySelectorAll('.view').forEach(seccion => {
    seccion.hidden = seccion.id !== vista;
  });

  document.querySelectorAll('.nav-item').forEach(boton => {
    const activo = boton.dataset.view === vista;

    boton.classList.toggle('active', activo);

    if (activo) {
      boton.setAttribute('aria-current', 'page');
    } else {
      boton.removeAttribute('aria-current');
    }
  });

  mensaje.hidden = true;

  if (vista === 'consulta') {
    mostrarProductos();
  }

  if (vista === 'inicio') {
    mostrarResumen();
  }

  if (vista === 'registro') {
    document.querySelector('#codigo').focus();
  }
}

// Actualizar las estadísticas del inventario.
function mostrarResumen() {
  document.querySelector('#total-productos').textContent =
    productos.length;

  document.querySelector('#total-unidades').textContent =
    productos.reduce(
      (total, producto) => total + producto.cantidad,
      0
    );

  document.querySelector('#total-bajo').textContent =
    productos.filter(
      producto => producto.cantidad <= STOCK_BAJO
    ).length;
}

// Formato de precios en dólares.
const formatoDinero = new Intl.NumberFormat('es-EC', {
  style: 'currency',
  currency: 'USD'
});

// Crear celdas de forma segura.
function celda(fila, contenido) {
  const td = document.createElement('td');

  td.textContent = contenido ?? '';

  fila.appendChild(td);

  return td;
}

// Mostrar los productos en la tabla.
function mostrarProductos() {
  const filtro = buscar.value.trim().toLocaleLowerCase('es');

  const filtrados = productos.filter(producto =>
    producto.codigo.toLocaleLowerCase('es').includes(filtro) ||
    producto.nombre.toLocaleLowerCase('es').includes(filtro)
  );

  tabla.replaceChildren();

  for (const producto of filtrados) {
    const fila = document.createElement('tr');

    celda(fila, producto.codigo);
    celda(fila, producto.nombre);
    celda(fila, producto.categoria);
    celda(fila, producto.cantidad);
    celda(fila, formatoDinero.format(producto.precio));

    // Mostrar estado del stock.
    const estadoCelda = document.createElement('td');
    const estado = document.createElement('span');

    estado.className = 'status ' + (
      producto.cantidad === 0
        ? 'empty-stock'
        : producto.cantidad <= STOCK_BAJO
          ? 'low'
          : 'ok'
    );

    estado.textContent = producto.cantidad === 0
      ? 'Agotado'
      : producto.cantidad <= STOCK_BAJO
        ? 'Stock bajo'
        : 'Disponible';

    estadoCelda.appendChild(estado);
    fila.appendChild(estadoCelda);

    // Botones de acciones.
    const acciones = document.createElement('td');

    const editar = document.createElement('button');
    editar.type = 'button';
    editar.className = 'action-link';
    editar.textContent = 'Editar';
    editar.dataset.accion = 'editar';
    editar.dataset.codigo = producto.codigo;
    editar.setAttribute(
      'aria-label',
      `Editar ${producto.nombre}`
    );

    const eliminar = document.createElement('button');
    eliminar.type = 'button';
    eliminar.className = 'action-link delete';
    eliminar.textContent = 'Eliminar';
    eliminar.dataset.accion = 'eliminar';
    eliminar.dataset.codigo = producto.codigo;
    eliminar.setAttribute(
      'aria-label',
      `Eliminar ${producto.nombre}`
    );

    acciones.append(editar, eliminar);

    fila.appendChild(acciones);
    tabla.appendChild(fila);
  }

  document.querySelector('#sin-productos').hidden =
    filtrados.length > 0;
}

// Obtener productos almacenados en SQLite.
async function cargarProductos() {
  const lista = await window.api.listar();

  if (!Array.isArray(lista)) {
    throw new Error('No se pudo obtener el inventario.');
  }

  productos = lista;

  mostrarResumen();
  mostrarProductos();
}

// Limpiar el formulario.
function limpiarFormulario() {
  form.reset();

  codigoEnEdicion = null;

  botonGuardar.textContent = 'Guardar producto';

  document.querySelector('#registro-titulo').textContent =
    'Registrar producto';
}

// Cargar los datos de un producto para editarlo.
function editarProducto(codigo) {
  const producto = productos.find(
    p => p.codigo === codigo
  );

  if (!producto) {
    avisar('No se encontró el producto.', true);
    return;
  }

  codigoEnEdicion = codigo;

  for (const campo of [
    'codigo',
    'nombre',
    'categoria',
    'cantidad',
    'precio'
  ]) {
    form.elements[campo].value = producto[campo];
  }

  botonGuardar.textContent = 'Guardar cambios';

  document.querySelector('#registro-titulo').textContent =
    'Editar producto';

  cambiarVista('registro');
}

// Obtener los mensajes de validación.
function textoErrores(resultado) {
  return Array.isArray(resultado?.errores) &&
    resultado.errores.length
    ? resultado.errores.join(' ')
    : 'No se pudo completar la operación.';
}

// Eliminar un producto de SQLite.
async function eliminarProducto(codigo) {
  const producto = productos.find(
    p => p.codigo === codigo
  );

  if (!producto) return;

  const confirmar = confirm(
    `¿Eliminar el producto "${producto.nombre}"?`
  );

  if (!confirmar) return;

  try {
    const resultado = await window.api.eliminar(codigo);

    if (!resultado?.ok) {
      avisar(textoErrores(resultado), true);
      return;
    }

    await cargarProductos();

    avisar('Producto eliminado correctamente.');

  } catch (error) {
    console.error(error);

    avisar(
      'Ocurrió un error al eliminar el producto.',
      true
    );
  }
}

// Migrar productos guardados en el antiguo localStorage.
// Los datos anteriores se conservan.
async function migrarDatosAnteriores() {
  if (
    localStorage.getItem(CLAVE_MIGRACION) === '1'
  ) {
    return;
  }

  const guardados = localStorage.getItem(
    STORAGE_ANTERIOR
  );

  if (guardados === null) return;

  let anteriores;

  try {
    anteriores = JSON.parse(guardados);

    if (!Array.isArray(anteriores)) {
      throw new Error('Datos anteriores inválidos');
    }

  } catch (error) {
    console.error(error);

    avisar(
      'No fue posible leer el inventario anterior. No se ha borrado.',
      true
    );

    return;
  }

  const codigos = new Set(
    productos.map(p => p.codigo)
  );

  let importados = 0;
  let fallidos = 0;

  for (const producto of anteriores) {
    const codigo = String(
      producto?.codigo ?? ''
    ).trim().toUpperCase();

    if (codigos.has(codigo)) continue;

    try {
      const resultado = await window.api.agregar(
        producto
      );

      if (resultado?.ok) {
        codigos.add(codigo);
        importados++;
      } else {
        fallidos++;
      }

    } catch (error) {
      console.error(error);
      fallidos++;
    }
  }

  if (importados) {
    await cargarProductos();
  }

  if (fallidos === 0) {
    localStorage.setItem(
      CLAVE_MIGRACION,
      '1'
    );
  }

  if (fallidos) {
    avisar(
      `Se importaron ${importados} productos, pero ${fallidos} no pudieron importarse. Los datos anteriores siguen guardados.`,
      true
    );

  } else if (importados) {
    avisar(
      `Se recuperaron ${importados} productos de la versión anterior.`
    );
  }
}

// Eventos de navegación entre pantallas.
document.querySelectorAll('[data-view]').forEach(boton => {
  boton.addEventListener('click', () => {
    const destino = boton.dataset.view;

    if (destino === 'registro') {
      limpiarFormulario();
    }

    cambiarVista(destino);
  });
});

// Botón para limpiar el formulario.
document.querySelector('#limpiar').addEventListener(
  'click',
  () => {
    limpiarFormulario();
    mensaje.hidden = true;

    document.querySelector('#codigo').focus();
  }
);

// Buscar productos.
buscar.addEventListener('input', mostrarProductos);

// Acciones de editar y eliminar.
tabla.addEventListener('click', evento => {
  const boton = evento.target.closest(
    'button[data-accion]'
  );

  if (!boton) return;

  if (boton.dataset.accion === 'editar') {
    editarProducto(boton.dataset.codigo);
  }

  if (boton.dataset.accion === 'eliminar') {
    void eliminarProducto(boton.dataset.codigo);
  }
});

// Registrar o actualizar un producto.
form.addEventListener('submit', async evento => {
  evento.preventDefault();

  const datos = Object.fromEntries(
    new FormData(form).entries()
  );

  botonGuardar.disabled = true;

  try {
    let resultado;

    if (codigoEnEdicion === null) {
      // Registrar en SQLite.
      resultado = await window.api.agregar(datos);
    } else {
      // Actualizar en SQLite.
      resultado = await window.api.actualizar(
        codigoEnEdicion,
        datos
      );
    }

    if (!resultado?.ok) {
      avisar(textoErrores(resultado), true);
      return;
    }

    limpiarFormulario();

    await cargarProductos();

    cambiarVista('consulta');

    avisar('Producto guardado correctamente.');

  } catch (error) {
    console.error(error);

    avisar(
      'Ocurrió un error al guardar el producto.',
      true
    );

  } finally {
    botonGuardar.disabled = false;
  }
});

// Inicializar la interfaz y cargar SQLite.
async function iniciarInterfaz() {
  if (!window.api) {
    avisar(
      'No se encontró la conexión segura con Electron (preload.js).',
      true
    );

    return;
  }

  try {
    await cargarProductos();

    await migrarDatosAnteriores();

  } catch (error) {
    console.error(error);

    avisar(
      'No se pudo cargar el inventario. Revisa la conexión y vuelve a cargar.',
      true
    );
  }
}

// Iniciar la aplicación.
void iniciarInterfaz();
