const router = require('express').Router();
const { query } = require('../db');
const { requerirPermiso } = require('../middleware/auth');
const { validarPromocion, validarAsignacion, esEntero } = require('../validators');
const { auditar } = require('../auditoria');

router.get('/', requerirPermiso('promociones:leer'), async (_req, res, next) => {
  try {
    const r = await query(`
      SELECT p.PromocionID, p.Codigo, p.Titulo, p.Descripcion, p.TipoDescuento, p.Valor,
             p.FechaInicio, p.FechaFin, p.Activa,
             (SELECT COUNT(*) FROM ClientePromocion cp WHERE cp.PromocionID = p.PromocionID) AS Asignados,
             (SELECT COUNT(*) FROM ClientePromocion cp WHERE cp.PromocionID = p.PromocionID AND cp.Usada = 1) AS Usadas
      FROM Promociones p
      ORDER BY p.FechaFin DESC`);
    res.json(r.recordset);
  } catch (err) {
    next(err);
  }
});

router.post('/', requerirPermiso('promociones:escribir'), async (req, res, next) => {
  try {
    const errores = validarPromocion(req.body);
    if (errores.length) return res.status(400).json({ errores });
    const d = req.body;
    const r = await query(
      `INSERT INTO Promociones (Codigo, Titulo, Descripcion, TipoDescuento, Valor, FechaInicio, FechaFin)
       OUTPUT INSERTED.PromocionID
       VALUES (@codigo, @titulo, @descripcion, @tipo, @valor, @inicio, @fin)`,
      {
        codigo: d.codigo.trim().toUpperCase(),
        titulo: d.titulo.trim(),
        descripcion: d.descripcion?.trim() || null,
        tipo: d.tipoDescuento,
        valor: Number(d.valor),
        inicio: d.fechaInicio,
        fin: d.fechaFin,
      }
    );
    const id = r.recordset[0].PromocionID;
    await auditar(req.usuario.sub, 'CREAR', 'Promocion', id);
    res.status(201).json({ id });
  } catch (err) {
    next(err);
  }
});

// Asigna una promoción a varios clientes sin duplicar asignaciones
router.post('/:id/asignar', requerirPermiso('promociones:escribir'), async (req, res, next) => {
  try {
    if (!esEntero(req.params.id)) return res.status(400).json({ error: 'Id no válido' });
    const ids = Array.isArray(req.body?.clienteIds) ? req.body.clienteIds.map(Number) : [];
    const errores = validarAsignacion(ids);
    if (errores.length) return res.status(400).json({ errores });

    const promoId = Number(req.params.id);
    const promo = await query('SELECT PromocionID FROM Promociones WHERE PromocionID = @id AND Activa = 1', { id: promoId });
    if (!promo.recordset[0]) return res.status(404).json({ error: 'Promoción no encontrada o inactiva' });

    for (const clienteId of [...new Set(ids)]) {
      await query(
        `IF NOT EXISTS (SELECT 1 FROM ClientePromocion WHERE ClienteID = @clienteId AND PromocionID = @promoId)
           INSERT INTO ClientePromocion (ClienteID, PromocionID) VALUES (@clienteId, @promoId)`,
        { clienteId, promoId }
      );
    }
    await auditar(req.usuario.sub, 'ASIGNAR', 'Promocion', promoId, `${ids.length} cliente(s)`);
    return res.json({ ok: true, asignados: new Set(ids).size });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
