const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { query } = require('../db');
const { requerirPermiso } = require('../middleware/auth');
const { validarUsuario, validarPassword, esEntero } = require('../validators');
const { auditar } = require('../auditoria');

router.use(requerirPermiso('usuarios:administrar'));

router.get('/roles', async (_req, res, next) => {
  try {
    const r = await query('SELECT RolID, Nombre FROM Roles ORDER BY Nombre');
    res.json(r.recordset);
  } catch (err) {
    next(err);
  }
});

router.get('/', async (_req, res, next) => {
  try {
    const r = await query(`
      SELECT u.UsuarioID, u.Nombre, u.Email, u.Activo, u.CreadoEn, u.UltimoAcceso, u.RolID, ro.Nombre AS Rol
      FROM Usuarios u JOIN Roles ro ON ro.RolID = u.RolID
      ORDER BY u.Activo DESC, u.Nombre`);
    res.json(r.recordset);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const errores = validarUsuario(req.body);
    if (errores.length) return res.status(400).json({ errores });
    const d = req.body;
    const email = d.email.trim().toLowerCase();
    const existe = await query('SELECT 1 FROM Usuarios WHERE Email = @email', { email });
    if (existe.recordset[0]) return res.status(409).json({ error: 'Ya existe una cuenta con ese correo' });

    const hash = await bcrypt.hash(d.password, 12);
    const r = await query(
      `INSERT INTO Usuarios (Nombre, Email, PasswordHash, RolID)
       OUTPUT INSERTED.UsuarioID VALUES (@nombre, @email, @hash, @rolId)`,
      { nombre: d.nombre.trim(), email, hash, rolId: Number(d.rolId) }
    );
    await auditar(req.usuario.sub, 'CREAR', 'Usuario', r.recordset[0].UsuarioID, `Cuenta: ${email}`);
    res.status(201).json({ id: r.recordset[0].UsuarioID });
  } catch (err) {
    next(err);
  }
});

// Editar nombre, rol y estado de la cuenta
router.put('/:id', async (req, res, next) => {
  try {
    if (!esEntero(req.params.id)) return res.status(400).json({ error: 'Id no válido' });
    const id = Number(req.params.id);
    const errores = validarUsuario(req.body, { conPassword: false });
    if (typeof req.body.activo !== 'boolean') errores.push('Indique si la cuenta está activa');
    if (errores.length) return res.status(400).json({ errores });

    // Protección: el administrador no puede quitarse sus propios privilegios ni desactivarse
    if (id === req.usuario.sub) {
      const actual = await query('SELECT RolID FROM Usuarios WHERE UsuarioID = @id', { id });
      const cambiaRol = actual.recordset[0] && Number(actual.recordset[0].RolID) !== Number(req.body.rolId);
      if (!req.body.activo || cambiaRol) {
        return res.status(400).json({ error: 'No puede desactivar su propia cuenta ni cambiar su propio rol' });
      }
    }

    const upd = await query(
      `UPDATE Usuarios SET Nombre = @nombre, Email = @email, RolID = @rolId, Activo = @activo
       WHERE UsuarioID = @id`,
      {
        id, nombre: req.body.nombre.trim(), email: req.body.email.trim().toLowerCase(),
        rolId: Number(req.body.rolId), activo: req.body.activo ? 1 : 0,
      }
    );
    if (upd.rowsAffected[0] === 0) return res.status(404).json({ error: 'Usuario no encontrado' });
    await auditar(req.usuario.sub, 'ACTUALIZAR', 'Usuario', id, `Activo: ${req.body.activo}, rol: ${req.body.rolId}`);
    return res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// Restablecer contraseña por el administrador
router.post('/:id/password', async (req, res, next) => {
  try {
    if (!esEntero(req.params.id)) return res.status(400).json({ error: 'Id no válido' });
    const errores = validarPassword(req.body.password);
    if (errores.length) return res.status(400).json({ errores });
    const hash = await bcrypt.hash(req.body.password, 12);
    const id = Number(req.params.id);
    const upd = await query('UPDATE Usuarios SET PasswordHash = @hash WHERE UsuarioID = @id', { id, hash });
    if (upd.rowsAffected[0] === 0) return res.status(404).json({ error: 'Usuario no encontrado' });
    await auditar(req.usuario.sub, 'ACTUALIZAR', 'Usuario', id, 'Contraseña restablecida');
    return res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
