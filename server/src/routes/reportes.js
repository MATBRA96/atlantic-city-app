const router = require('express').Router();
const { query } = require('../db');
const { requerirPermiso } = require('../middleware/auth');
const { esEntero } = require('../validators');

// Indicadores para el panel principal
router.get('/resumen', requerirPermiso('dashboard:leer'), async (_req, res, next) => {
  try {
    const [clientes, usuarios, promos, pendientes, porCategoria, ultimos, actividad] = await Promise.all([
      query(`SELECT SUM(CASE WHEN Activo = 1 THEN 1 ELSE 0 END) AS activos,
                    SUM(CASE WHEN Activo = 0 THEN 1 ELSE 0 END) AS inactivos FROM Clientes`),
      query(`SELECT COUNT(*) AS total, SUM(CASE WHEN Activo = 1 THEN 1 ELSE 0 END) AS activos FROM Usuarios`),
      query(`SELECT COUNT(*) AS total FROM Promociones
             WHERE Activa = 1 AND CAST(SYSUTCDATETIME() AS DATE) BETWEEN FechaInicio AND FechaFin`),
      query(`SELECT COUNT(*) AS total FROM Atencion WHERE Estado = 'PENDIENTE'`),
      query(`SELECT cat.Nombre AS categoria, COUNT(c.ClienteID) AS total
             FROM CategoriasCliente cat
             LEFT JOIN Clientes c ON c.CategoriaID = cat.CategoriaID AND c.Activo = 1
             GROUP BY cat.Nombre ORDER BY total DESC`),
      query(`SELECT TOP 5 c.ClienteID, c.Nombres, c.Apellidos, cat.Nombre AS Categoria, c.CreadoEn
             FROM Clientes c JOIN CategoriasCliente cat ON cat.CategoriaID = c.CategoriaID
             ORDER BY c.CreadoEn DESC`),
      query(`SELECT TOP 10 a.Fecha, a.Accion, a.Entidad, a.Detalle, u.Nombre AS Usuario
             FROM Auditoria a LEFT JOIN Usuarios u ON u.UsuarioID = a.UsuarioID
             ORDER BY a.Fecha DESC`),
    ]);
    res.json({
      clientesActivos: clientes.recordset[0].activos ?? 0,
      clientesInactivos: clientes.recordset[0].inactivos ?? 0,
      usuariosTotal: usuarios.recordset[0].total,
      usuariosActivos: usuarios.recordset[0].activos ?? 0,
      promocionesVigentes: promos.recordset[0].total,
      atencionesPendientes: pendientes.recordset[0].total,
      porCategoria: porCategoria.recordset,
      ultimosClientes: ultimos.recordset,
      actividadReciente: actividad.recordset,
    });
  } catch (err) {
    next(err);
  }
});

// Clientes registrados por mes (últimos 12 meses)
router.get('/registros-mensuales', requerirPermiso('reportes:leer'), async (_req, res, next) => {
  try {
    const r = await query(`
      SELECT FORMAT(CreadoEn, 'yyyy-MM') AS mes, COUNT(*) AS total
      FROM Clientes
      WHERE CreadoEn >= DATEADD(MONTH, -11, DATEFROMPARTS(YEAR(SYSUTCDATETIME()), MONTH(SYSUTCDATETIME()), 1))
      GROUP BY FORMAT(CreadoEn, 'yyyy-MM')
      ORDER BY mes`);
    res.json(r.recordset);
  } catch (err) {
    next(err);
  }
});

// Registros creados por cada empleado
router.get('/por-empleado', requerirPermiso('reportes:leer'), async (_req, res, next) => {
  try {
    const r = await query(`
      SELECT u.Nombre AS Empleado, COUNT(c.ClienteID) AS Clientes
      FROM Usuarios u LEFT JOIN Clientes c ON c.CreadoPor = u.UsuarioID
      GROUP BY u.Nombre ORDER BY Clientes DESC`);
    res.json(r.recordset);
  } catch (err) {
    next(err);
  }
});

const escaparCsv = (v) => {
  const s = v == null ? '' : v instanceof Date ? v.toISOString().slice(0, 10) : String(v);
  return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

// Exportación a CSV (Excel lo abre directamente; separador ";" y BOM para tildes en Perú)
router.get('/clientes.csv', requerirPermiso('reportes:exportar'), async (req, res, next) => {
  try {
    const estado = ['activos', 'inactivos', 'todos'].includes(req.query.estado) ? req.query.estado : 'activos';
    const categoriaId = esEntero(req.query.categoriaId) ? Number(req.query.categoriaId) : null;
    const r = await query(
      `SELECT c.ClienteID, c.Nombres, c.Apellidos, c.TipoDocumento, c.Documento, c.FechaNacimiento,
              c.Email, c.Telefono, c.Direccion, cat.Nombre AS Categoria,
              CASE WHEN c.Activo = 1 THEN 'Activo' ELSE 'Inactivo' END AS Estado, c.CreadoEn
       FROM Clientes c JOIN CategoriasCliente cat ON cat.CategoriaID = c.CategoriaID
       WHERE (@categoriaId IS NULL OR c.CategoriaID = @categoriaId)
         AND (@estado = 'todos' OR (@estado = 'activos' AND c.Activo = 1) OR (@estado = 'inactivos' AND c.Activo = 0))
       ORDER BY c.Apellidos, c.Nombres`,
      { categoriaId, estado }
    );
    const cabecera = ['ID', 'Nombres', 'Apellidos', 'Tipo doc.', 'Documento', 'Fecha nacimiento',
      'Correo', 'Teléfono', 'Dirección', 'Categoría', 'Estado', 'Fecha registro'];
    const filas = r.recordset.map((c) => [
      c.ClienteID, c.Nombres, c.Apellidos, c.TipoDocumento, c.Documento, c.FechaNacimiento,
      c.Email, c.Telefono, c.Direccion, c.Categoria, c.Estado, c.CreadoEn,
    ].map(escaparCsv).join(';'));
    const contenido = '\uFEFF' + [cabecera.join(';'), ...filas].join('\r\n');
    const nombre = `clientes-${new Date().toISOString().slice(0, 10)}.csv`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${nombre}"`);
    res.send(contenido);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
