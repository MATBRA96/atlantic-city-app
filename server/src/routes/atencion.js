const router = require('express').Router();
const { query } = require('../db');
const { requerirPermiso } = require('../middleware/auth');
const { validarAtencion, validarEstadoAtencion, esEntero } = require('../validators');
const { auditar } = require('../auditoria');

// Listado: ?clienteId=  &estado=PENDIENTE|RESUELTO
router.get('/', requerirPermiso('atencion:leer'), async (req, res, next) => {
  try {
    const clienteId = esEntero(req.query.clienteId) ? Number(req.query.clienteId) : null;
    const estado = ['PENDIENTE', 'RESUELTO'].includes(req.query.estado) ? req.query.estado : null;
    const r = await query(
      `SELECT at.AtencionID, at.ClienteID, c.Nombres + ' ' + ISNULL(c.Apellidos, '') AS Cliente,
              at.Tipo, at.Texto, at.Estado, at.FechaRegistro, at.FechaCierre, u.Nombre AS Empleado
       FROM Atencion at
       JOIN Clientes c ON c.ClienteID = at.ClienteID
       JOIN Usuarios u ON u.UsuarioID = at.UsuarioID
       WHERE (@clienteId IS NULL OR at.ClienteID = @clienteId)
         AND (@estado IS NULL OR at.Estado = @estado)
       ORDER BY at.FechaRegistro DESC`,
      { clienteId, estado }
    );
    res.json(r.recordset);
  } catch (err) {
    next(err);
  }
});

router.post('/', requerirPermiso('observaciones:escribir'), async (req, res, next) => {
  try {
    const errores = validarAtencion(req.body);
    if (errores.length) return res.status(400).json({ errores });
    const clienteId = Number(req.body.clienteId);
    const existe = await query('SELECT 1 FROM Clientes WHERE ClienteID = @clienteId AND Activo = 1', { clienteId });
    if (!existe.recordset[0]) return res.status(404).json({ error: 'Cliente no encontrado' });

    const ins = await query(
      `INSERT INTO Atencion (ClienteID, UsuarioID, Tipo, Texto)
       OUTPUT INSERTED.AtencionID
       VALUES (@clienteId, @usuarioId, @tipo, @texto)`,
      { clienteId, usuarioId: req.usuario.sub, tipo: req.body.tipo, texto: req.body.texto.trim() }
    );
    const id = ins.recordset[0].AtencionID;
    await auditar(req.usuario.sub, 'CREAR', 'Atencion', id, `${req.body.tipo} sobre cliente ${clienteId}`);
    res.status(201).json({ id });
  } catch (err) {
    next(err);
  }
});

// Marcar una solicitud como pendiente o resuelta
router.patch('/:id/estado', requerirPermiso('observaciones:escribir'), async (req, res, next) => {
  try {
    if (!esEntero(req.params.id)) return res.status(400).json({ error: 'Id no válido' });
    const errores = validarEstadoAtencion(req.body.estado);
    if (errores.length) return res.status(400).json({ errores });
    const id = Number(req.params.id);
    const upd = await query(
      `UPDATE Atencion SET Estado = @estado,
         FechaCierre = CASE WHEN @estado = 'RESUELTO' THEN SYSUTCDATETIME() ELSE NULL END
       WHERE AtencionID = @id`,
      { id, estado: req.body.estado }
    );
    if (upd.rowsAffected[0] === 0) return res.status(404).json({ error: 'Registro no encontrado' });
    await auditar(req.usuario.sub, 'ACTUALIZAR', 'Atencion', id, `Estado: ${req.body.estado}`);
    return res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
