const router = require('express').Router();
const { query } = require('../db');
const { requerirPermiso } = require('../middleware/auth');

// Categorías de clientes (segmentos)
router.get('/', requerirPermiso('clientes:leer'), async (_req, res, next) => {
  try {
    const r = await query('SELECT CategoriaID, Nombre, Descripcion FROM CategoriasCliente ORDER BY Nombre');
    res.json(r.recordset);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
