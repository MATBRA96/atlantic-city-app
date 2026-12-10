const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { query } = require('../db');
const { autenticar } = require('../middleware/auth');
const { validarPassword } = require('../validators');
const { auditar } = require('../auditoria');

router.get('/', autenticar, async (req, res, next) => {
  try {
    const r = await query(
      `SELECT u.UsuarioID, u.Nombre, u.Email, u.UltimoAcceso, ro.Nombre AS Rol
       FROM Usuarios u JOIN Roles ro ON ro.RolID = u.RolID WHERE u.UsuarioID = @id`,
      { id: req.usuario.sub }
    );
    res.json(r.recordset[0]);
  } catch (err) {
    next(err);
  }
});

router.put('/', autenticar, async (req, res, next) => {
  try {
    const nombre = typeof req.body?.nombre === 'string' ? req.body.nombre.trim() : '';
    if (nombre.length < 2 || nombre.length > 100) {
      return res.status(400).json({ errores: ['Nombre: entre 2 y 100 caracteres'] });
    }
    await query('UPDATE Usuarios SET Nombre = @nombre WHERE UsuarioID = @id', { id: req.usuario.sub, nombre });
    return res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.put('/password', autenticar, async (req, res, next) => {
  try {
    const { actual, nueva } = req.body || {};
    const errores = validarPassword(nueva);
    if (errores.length) return res.status(400).json({ errores });
    const r = await query('SELECT PasswordHash FROM Usuarios WHERE UsuarioID = @id', { id: req.usuario.sub });
    if (!r.recordset[0] || !(await bcrypt.compare(actual || '', r.recordset[0].PasswordHash))) {
      return res.status(400).json({ error: 'La contraseña actual no es correcta' });
    }
    const hash = await bcrypt.hash(nueva, 12);
    await query('UPDATE Usuarios SET PasswordHash = @hash WHERE UsuarioID = @id', { id: req.usuario.sub, hash });
    await auditar(req.usuario.sub, 'ACTUALIZAR', 'Usuario', req.usuario.sub, 'Cambio de contraseña propio');
    return res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
