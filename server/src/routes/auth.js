const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../db');
const { autenticar } = require('../middleware/auth');
const { permisosDelRol } = require('../permisos');
const { auditar } = require('../auditoria');

router.post('/login', async (req, res, next) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = req.body?.password;
    if (!email || typeof password !== 'string') {
      return res.status(400).json({ error: 'Correo y contraseña son obligatorios' });
    }
    const r = await query(
      `SELECT u.UsuarioID, u.Nombre, u.Email, u.PasswordHash, u.Activo, ro.Nombre AS Rol
       FROM Usuarios u JOIN Roles ro ON ro.RolID = u.RolID WHERE u.Email = @email`,
      { email }
    );
    const u = r.recordset[0];
    const ok = u && u.Activo && (await bcrypt.compare(password, u.PasswordHash));
    if (!ok) return res.status(401).json({ error: 'Credenciales inválidas o cuenta desactivada' });

    await query('UPDATE Usuarios SET UltimoAcceso = SYSUTCDATETIME() WHERE UsuarioID = @id', { id: u.UsuarioID });
    await auditar(u.UsuarioID, 'LOGIN', 'Usuario', u.UsuarioID);

    const payload = { sub: u.UsuarioID, nombre: u.Nombre, rol: u.Rol };
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '8h' });
    return res.json({
      token,
      usuario: { id: u.UsuarioID, nombre: u.Nombre, email: u.Email, rol: u.Rol, permisos: permisosDelRol(u.Rol) },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/me', autenticar, (req, res) => {
  const { sub, nombre, rol } = req.usuario;
  res.json({ usuario: { id: sub, nombre, rol, permisos: permisosDelRol(rol) } });
});

module.exports = router;
