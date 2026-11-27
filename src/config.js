'use strict';

// URL de la API desplegada, por ejemplo:
// https://NOMBRE-DEL-SERVICIO.onrender.com/api/productos
// Si queda vacía, la aplicación de escritorio usa su SQLite local.
const URL_API = process.env.INVENTARIO_API_URL || '';

module.exports = { URL_API };
