const sql = require('mssql');

const config = {
  server: process.env.DB_SERVER || 'localhost',
  database: process.env.DB_NAME || 'AtlanticCity',
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  port: Number(process.env.DB_PORT || 1433),
  options: {
    encrypt: process.env.DB_ENCRYPT === 'true',
    trustServerCertificate: process.env.DB_TRUST_CERT !== 'false',
  },
  pool: { max: 10, min: 0, idleTimeoutMillis: 30000 },
};

let poolPromise;

function getPool() {
  if (!poolPromise) {
    poolPromise = new sql.ConnectionPool(config).connect().catch((err) => {
      poolPromise = undefined; // permite reintentar si falla la conexión
      throw err;
    });
  }
  return poolPromise;
}

/**
 * Ejecuta una consulta parametrizada (protege contra inyección SQL).
 * @param {string} text   SQL con parámetros @nombre
 * @param {object} params valores: { nombre: valor }
 */
async function query(text, params = {}) {
  const pool = await getPool();
  const request = pool.request();
  for (const [key, value] of Object.entries(params)) {
    request.input(key, value === undefined ? null : value);
  }
  return request.query(text);
}

module.exports = { query, sql, getPool };
