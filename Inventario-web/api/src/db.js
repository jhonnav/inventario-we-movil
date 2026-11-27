// Elige la base de datos según el entorno:
// - En la nube y con Docker Compose: PostgreSQL, cuando existe DATABASE_URL.
// - En el computador: SQLite integrado en Node.js.
// Ambos módulos ofrecen las mismas funciones.
module.exports = process.env.DATABASE_URL
  ? require('./db-postgres')
  : require('./db-sqlite');
