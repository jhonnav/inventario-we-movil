
'use strict';

// Puente seguro entre la interfaz y el proceso principal.
// La interfaz no accede directamente a Node.js ni a SQLite.

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {

  // Consultar todos los productos.
  listar: () => ipcRenderer.invoke('productos:listar'),

  // Registrar un nuevo producto.
  agregar: (producto) =>
    ipcRenderer.invoke('productos:agregar', producto),

  // Actualizar los datos de un producto existente.
  actualizar: (codigoOriginal, producto) =>
    ipcRenderer.invoke(
      'productos:actualizar',
      codigoOriginal,
      producto
    ),

  // Eliminar un producto mediante su código.
  eliminar: (codigo) =>
    ipcRenderer.invoke('productos:eliminar', codigo)

});
