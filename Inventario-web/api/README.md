Tecnologías

Node.js

Express

SQLite integrado (node:sqlite)

CORS

Estructura principal

src/server.js: inicia el servidor HTTP.

src/app.js: define las rutas REST y sus respuestas.

src/db.js: elige PostgreSQL (si existe DATABASE_URL) o SQLite.

src/db-sqlite.js: acceso a datos con SQLite.

src/db-postgres.js: acceso a datos con PostgreSQL.

src/validaciones.js: valida los datos de los productos.

test/api.test.js: pruebas de integración de la API.

inventario.db: base de datos SQLite generada automáticamente.

Instalación y ejecución

Requisito: Node.js 22.13 o superior.

Instalar dependencias:

npm install

Iniciar el servidor:

npm run dev

La API estará disponible en:

http://localhost:3000/api/productos

Endpoints

Método

Ruta

Función

GET

/api/salud

Comprobar que la API está activa

GET

/api/productos

Listar productos

GET

/api/productos/:codigo

Consultar producto

POST

/api/productos

Registrar producto

PUT

/api/productos/:codigo

Actualizar producto

DELETE

/api/productos/:codigo

Eliminar producto

Pruebas

Ejecutar las pruebas de integración:

npm test

Las pruebas utilizan SQLite en memoria para evitar modificaciones en la base de datos principal.