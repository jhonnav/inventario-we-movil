
'use strict';

// Proceso principal de Electron.
// Controla la ventana, el menú, las validaciones y SQLite.

const {
  app,
  BrowserWindow,
  ipcMain,
  Menu,
  dialog
} = require('electron');

const path = require('node:path');

const { URL_API } = require('./config');

// Con URL configurada usa la API en la nube; si no, SQLite local.
const db = URL_API ? require('./db-api') : require('./db');
const { validarProducto } = require('./validaciones');

// Crear la ventana principal.
function crearVentana() {
  const ventana = new BrowserWindow({
    width: 1120,
    height: 750,
    minWidth: 820,
    minHeight: 590,
    autoHideMenuBar: false,

    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  ventana.loadFile(path.join(__dirname, 'index.html'));
}

// Crear el menú de la aplicación.
function crearMenu() {
  const plantilla = [
    {
      label: 'Archivo',
      submenu: [
        {
          label: 'Salir',
          role: 'quit'
        }
      ]
    },
    {
      label: 'Ver',
      submenu: [
        {
          label: 'Recargar',
          role: 'reload'
        },
        {
          label: 'Herramientas de desarrollo',
          role: 'toggleDevTools'
        }
      ]
    },
    {
      label: 'Ayuda',
      submenu: [
        {
          label: 'Acerca de',
          click: () => {
            dialog.showMessageBox({
              type: 'info',
              title: 'Acerca de',
              message: 'Control de Inventario',
              detail: 'Aplicación de escritorio desarrollada con Electron y SQLite. Proyecto APE-1.'
            });
          }
        }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(plantilla);
  Menu.setApplicationMenu(menu);
}

// Manejar errores de SQLite.
function manejarError(error) {
  console.error('Error en la base de datos:', error);

  if (Array.isArray(error.errores)) {
    return { ok: false, errores: error.errores };
  }

  if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
    return {
      ok: false,
      errores: ['Ya existe un producto con ese código.']
    };
  }

  return {
    ok: false,
    errores: ['No se pudo completar la operación.']
  };
}

// Registrar los canales IPC.
function registrarIPC() {

  // Consultar productos.
  ipcMain.handle('productos:listar', () => {
    return db.listar();
  });

  // Registrar un producto.
  ipcMain.handle('productos:agregar', async (_evento, producto) => {
    const { valido, errores, datos } = validarProducto(producto);

    if (!valido) {
      return { ok: false, errores };
    }

    try {
      await db.agregar(datos);
      return { ok: true };
    } catch (error) {
      return manejarError(error);
    }
  });

  // Actualizar un producto.
  ipcMain.handle(
    'productos:actualizar',
    async (_evento, codigoOriginal, producto) => {

      const codigoAnterior = String(codigoOriginal ?? '')
        .trim()
        .toUpperCase();

      if (!codigoAnterior) {
        return {
          ok: false,
          errores: ['No se indicó el producto que se desea actualizar.']
        };
      }

      const { valido, errores, datos } = validarProducto(producto);

      if (!valido) {
        return { ok: false, errores };
      }

      try {
        const cambios = await db.actualizar(codigoAnterior, datos);

        if (cambios === 0) {
          return {
            ok: false,
            errores: ['No se encontró el producto para actualizar.']
          };
        }

        return { ok: true };

      } catch (error) {
        return manejarError(error);
      }
    }
  );

  // Eliminar un producto.
  ipcMain.handle('productos:eliminar', async (_evento, codigo) => {

    const codigoProducto = String(codigo ?? '')
      .trim()
      .toUpperCase();

    if (!codigoProducto) {
      return {
        ok: false,
        errores: ['El código del producto no es válido.']
      };
    }

    try {
      const cambios = await db.eliminar(codigoProducto);

      if (cambios === 0) {
        return {
          ok: false,
          errores: ['No se encontró el producto para eliminar.']
        };
      }

      return { ok: true };

    } catch (error) {
      return manejarError(error);
    }
  });
}

// Iniciar la aplicación.
app.whenReady().then(() => {

  // Inicializar SQLite.
  db.iniciar();

  // Configurar las operaciones IPC.
  registrarIPC();

  // Crear el menú.
  crearMenu();

  // Mostrar la ventana.
  crearVentana();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      crearVentana();
    }
  });

}).catch(error => {
  console.error('Error al iniciar la aplicación:', error);
  app.quit();
});

// Cerrar la conexión al salir.
app.on('before-quit', () => {
  db.cerrar();
});

// Cerrar la aplicación cuando no haya ventanas.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
