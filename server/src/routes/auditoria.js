const router = require('express').Router();
const { query } = require('../db');
const { requerirPermiso } = require('../middleware/auth');

// Historial general de actividades (solo administrador)
router.get('/', requerirPermiso('auditoria:leer'), async (req, res, next) => {
  try {
    const limite = Math.min(500, Math.max(1, parseInt(req.query.limit, 10) || 100));
    const entidad = ['Cliente', 'Usuario', 'Promocion', 'Atencion'].includes(req.query.entidad) ? req.query.entidad : null;
    const r = await query(
      `SELECT TOP (${limite}) a.AuditoriaID, a.Fecha, a.Accion, a.Entidad, a.EntidadID, a.Detalle, u.Nombre AS Usuario
       FROM Auditoria a LEFT JOIN Usuarios u ON u.UsuarioID = a.UsuarioID
       WHERE (@entidad IS NULL OR a.Entidad = @entidad)
       ORDER BY a.Fecha DESC`,
      { entidad }
    );
    res.json(r.recordset);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
