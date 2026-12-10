// Crea el primer usuario administrador. Ejecutar: npm run seed
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { query, getPool, sql } = require('../src/db');

(async () => {
  const { ADMIN_NOMBRE, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 8) {
    throw new Error('Defina ADMIN_EMAIL y ADMIN_PASSWORD (mínimo 8 caracteres) en .env');
  }
  const existe = await query('SELECT 1 FROM Usuarios WHERE Email = @email', { email: ADMIN_EMAIL.toLowerCase() });
  if (existe.recordset.length) {
    console.log('El administrador ya existe. No se hicieron cambios.');
  } else {
    const hash = await bcrypt.hash(ADMIN_PASSWORD, 12);
    await query(
      `INSERT INTO Usuarios (Nombre, Email, PasswordHash, RolID)
       SELECT @nombre, @email, @hash, RolID FROM Roles WHERE Nombre = 'Administrador'`,
      { nombre: ADMIN_NOMBRE || 'Administrador', email: ADMIN_EMAIL.toLowerCase(), hash }
    );
    console.log('Administrador creado:', ADMIN_EMAIL);
  }
  (await getPool()).close();
})().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
