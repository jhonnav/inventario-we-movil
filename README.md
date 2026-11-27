# Control de Inventario

Gestión de productos con una API REST y clientes web, móvil y de escritorio.

## Estructura

| Carpeta | Contenido |
|---|---|
| `Inventario-web/api` | API REST con Express (PostgreSQL o SQLite) |
| `Inventario-web/web` | Cliente web con Angular |
| `Inventario-web/movil` | Cliente móvil con Expo |
| `src` | Cliente de escritorio con Electron |

La API usa PostgreSQL si existe la variable `DATABASE_URL`. Si no existe, usa SQLite.

## URL de la API desplegada

`https://NOMBRE-DEL-SERVICIO.onrender.com/api/productos`

## API

| Método | Ruta | Función |
|---|---|---|
| GET | `/api/salud` | Comprobar que la API está activa |
| GET | `/api/productos` | Listar productos |
| GET | `/api/productos/:codigo` | Consultar un producto |
| POST | `/api/productos` | Registrar un producto |
| PUT | `/api/productos/:codigo` | Actualizar un producto |
| DELETE | `/api/productos/:codigo` | Eliminar un producto |

## Ejecución local (Node.js 22.13 o superior)

```
cd Inventario-web/api
npm install
npm test
npm run dev
```

## Docker Compose (API y PostgreSQL)

En PowerShell, desde `Inventario-web`:

```
copy .env.example .env
docker compose up --build
```

Antes de iniciar, cambiar la contraseña en `.env`. Los datos quedan en el volumen `datos`.
Comprobar en `http://localhost:3000/api/salud`.

## Despliegue en Render

1. Crear una base PostgreSQL y copiar la *Internal Database URL*.
2. Crear un *Web Service* desde este repositorio:
   - Language: `Docker`
   - Root Directory: `Inventario-web/api`
   - Health Check Path: `/api/salud`
   - Región: la misma de la base de datos
3. Variables de entorno:
   - `DATABASE_URL`: la Internal Database URL (secreta)
   - `CORS_ORIGINS`: `http://localhost:4200,http://localhost:8081`

Cada `git push` a la rama conectada inicia un nuevo despliegue.

## Clientes

- **Web:** cambiar la URL en `Inventario-web/web/src/app/Producto-api.ts` y ejecutar `npm install` y `npm start`.
- **Móvil:** en `Inventario-web/movil`, copiar `.env.example` como `.env`, escribir la URL y ejecutar `npx expo start --clear`.
- **Escritorio:** escribir la URL en `src/config.js` y ejecutar `npm install` y `npm start` en la raíz. Si la URL está vacía, usa SQLite local.
