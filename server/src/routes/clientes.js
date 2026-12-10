const router = require('express').Router();
const { query } = require('../db');
const { requerirPermiso } = require('../middleware/auth');
const { validarCliente, esEntero } = require('../validators');
const { auditar } = require('../auditoria');

const CAMPOS_CONTACTO = ['telefono', 'email', 'direccion'];
const SELECT_CLIENTE = `
  SELECT c.ClienteID, c.Nombres, c.Apellidos, c.TipoDocumento, c.Documento, c.FechaNacimiento,
         c.Email, c.Telefono, c.Direccion, c.CategoriaID, cat.Nombre AS Categoria,
         c.Activo, c.CreadoEn, c.ActualizadoEn
  FROM Clientes c JOIN CategoriasCliente cat ON cat.CategoriaID = c.CategoriaID`;

// Convierte la fila de la BD al mismo formato que envía el formulario (para comparar cambios)
function aFormulario(r) {
  const fecha = r.FechaNacimiento instanceof Date ? r.FechaNacimiento.toISOString().slice(0, 10) : r.FechaNacimiento;
  return {
    nombres: r.Nombres, apellidos: r.Apellidos || '', tipoDocumento: r.TipoDocumento,
    documento: r.Documento, email: r.Email || '', telefono: r.Telefono || '',
    direccion: r.Direccion || '', fechaNacimiento: fecha || '', categoriaId: String(r.CategoriaID),
  };
}

function camposModificados(antes, despues) {
  return Object.keys(despues).filter((k) => String(antes[k] ?? '') !== String(despues[k] ?? ''));
}

function datosDesdeBody(d) {
  return {
    nombres: d.nombres.trim(),
    apellidos: d.apellidos?.trim() || null,
    tipoDocumento: d.tipoDocumento || 'DNI',
    documento: d.documento.trim(),
    email: d.email ? d.email.trim().toLowerCase() : null,
    telefono: d.telefono?.trim() || null,
    direccion: d.direccion?.trim() || null,
    fechaNacimiento: d.fechaNacimiento || null,
    categoriaId: Number(d.categoriaId),
  };
}

// Listado: ?q=  &categoriaId=  &estado=activos|inactivos|todos  &page=  &pageSize=
router.get('/', requerirPermiso('clientes:leer'), async (req, res, next) => {
  try {
    const texto = (req.query.q || '').toString().trim().slice(0, 100);
    const like = texto ? `%${texto}%` : null;
    const categoriaId = esEntero(req.query.categoriaId) ? Number(req.query.categoriaId) : null;
    const estado = ['activos', 'inactivos', 'todos'].includes(req.query.estado) ? req.query.estado : 'activos';
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(req.query.pageSize, 10) || 20));

    const r = await query(
      `${SELECT_CLIENTE.replace('SELECT', 'SELECT COUNT(*) OVER() AS Total,')}
       WHERE (@like IS NULL OR c.Nombres LIKE @like OR c.Apellidos LIKE @like
              OR c.Documento LIKE @like OR c.Email LIKE @like)
         AND (@categoriaId IS NULL OR c.CategoriaID = @categoriaId)
         AND (@estado = 'todos' OR (@estado = 'activos' AND c.Activo = 1) OR (@estado = 'inactivos' AND c.Activo = 0))
       ORDER BY c.Apellidos, c.Nombres
       OFFSET @offset ROWS FETCH NEXT @pageSize ROWS ONLY`,
      { like, categoriaId, estado, offset: (page - 1) * pageSize, pageSize }
    );
    const total = r.recordset[0]?.Total ?? 0;
    res.json({ total, page, pageSize, data: r.recordset.map(({ Total, ...c }) => c) });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', requerirPermiso('clientes:leer'), async (req, res, next) => {
  try {
    if (!esEntero(req.params.id)) return res.status(400).json({ error: 'Id no válido' });
    const r = await query(`${SELECT_CLIENTE} WHERE c.ClienteID = @id`, { id: Number(req.params.id) });
    if (!r.recordset[0]) return res.status(404).json({ error: 'Cliente no encontrado' });
    return res.json(r.recordset[0]);
  } catch (err) {
    next(err);
  }
});

router.post('/', requerirPermiso('clientes:escribir'), async (req, res, next) => {
  try {
    const errores = validarCliente(req.body);
    if (errores.length) return res.status(400).json({ errores });
    const c = datosDesdeBody(req.body);

    const dup = await query(
      'SELECT ClienteID FROM Clientes WHERE Documento = @documento OR (@email IS NOT NULL AND Email = @email)',
      { documento: c.documento, email: c.email }
    );
    if (dup.recordset.length) {
      return res.status(409).json({ error: 'Ya existe un cliente con ese documento o correo' });
    }

    const ins = await query(
      `INSERT INTO Clientes (Nombres, Apellidos, TipoDocumento, Documento, FechaNacimiento, Email, Telefono,
                             Direccion, CategoriaID, CreadoPor)
       OUTPUT INSERTED.ClienteID
       VALUES (@nombres, @apellidos, @tipoDocumento, @documento, @fechaNacimiento, @email, @telefono,
               @direccion, @categoriaId, @usuarioId)`,
      { ...c, usuarioId: req.usuario.sub }
    );
    const id = ins.recordset[0].ClienteID;
    await auditar(req.usuario.sub, 'CREAR', 'Cliente', id, `Registro: ${c.nombres} ${c.apellidos || ''}`.trim());
    return res.status(201).json({ id });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', requerirPermiso('clientes:escribir'), async (req, res, next) => {
  try {
    if (!esEntero(req.params.id)) return res.status(400).json({ error: 'Id no válido' });
    const id = Number(req.params.id);
    const actual = await query(`${SELECT_CLIENTE} WHERE c.ClienteID = @id AND c.Activo = 1`, { id });
    if (!actual.recordset[0]) return res.status(404).json({ error: 'Cliente no encontrado' });

    // Vendedor: solo puede editar datos de contacto (requisito del documento)
    const soloContacto = req.usuario.rol === 'Vendedor';
    const body = soloContacto
      ? { ...aFormulario(actual.recordset[0]), ...Object.fromEntries(CAMPOS_CONTACTO.map((k) => [k, req.body[k] ?? ''])) }
      : req.body;

    const errores = validarCliente(body);
    if (errores.length) return res.status(400).json({ errores });
    const c = datosDesdeBody(body);

    const dup = await query(
      `SELECT ClienteID FROM Clientes WHERE ClienteID <> @id
       AND (Documento = @documento OR (@email IS NOT NULL AND Email = @email))`,
      { id, documento: c.documento, email: c.email }
    );
    if (dup.recordset.length) {
      return res.status(409).json({ error: 'Ya existe otro cliente con ese documento o correo' });
    }

    const cambios = camposModificados(aFormulario(actual.recordset[0]), {
      nombres: c.nombres, apellidos: c.apellidos || '', tipoDocumento: c.tipoDocumento, documento: c.documento,
      email: c.email || '', telefono: c.telefono || '', direccion: c.direccion || '',
      fechaNacimiento: c.fechaNacimiento || '', categoriaId: String(c.categoriaId),
    });

    await query(
      `UPDATE Clientes SET Nombres = @nombres, Apellidos = @apellidos, TipoDocumento = @tipoDocumento,
         Documento = @documento, FechaNacimiento = @fechaNacimiento, Email = @email, Telefono = @telefono,
         Direccion = @direccion, CategoriaID = @categoriaId, ActualizadoEn = SYSUTCDATETIME()
       WHERE ClienteID = @id`,
      { ...c, id }
    );
    if (cambios.length) {
      await auditar(req.usuario.sub, 'ACTUALIZAR', 'Cliente', id, `Campos modificados: ${cambios.join(', ')}`);
    }
    return res.json({ ok: true, cambios });
  } catch (err) {
    next(err);
  }
});

// Desactivación lógica: el historial se conserva
router.delete('/:id', requerirPermiso('clientes:desactivar'), async (req, res, next) => {
  try {
    if (!esEntero(req.params.id)) return res.status(400).json({ error: 'Id no válido' });
    const id = Number(req.params.id);
    const upd = await query('UPDATE Clientes SET Activo = 0 WHERE ClienteID = @id AND Activo = 1', { id });
    if (upd.rowsAffected[0] === 0) return res.status(404).json({ error: 'Cliente no encontrado' });
    await auditar(req.usuario.sub, 'DESACTIVAR', 'Cliente', id);
    return res.status(204).end();
  } catch (err) {
    next(err);
  }
});

router.post('/:id/reactivar', requerirPermiso('clientes:desactivar'), async (req, res, next) => {
  try {
    if (!esEntero(req.params.id)) return res.status(400).json({ error: 'Id no válido' });
    const id = Number(req.params.id);
    const upd = await query('UPDATE Clientes SET Activo = 1 WHERE ClienteID = @id AND Activo = 0', { id });
    if (upd.rowsAffected[0] === 0) return res.status(404).json({ error: 'Cliente no encontrado o ya activo' });
    await auditar(req.usuario.sub, 'REACTIVAR', 'Cliente', id);
    return res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// Historial de modificaciones de una ficha (solo administrador)
router.get('/:id/historial', requerirPermiso('auditoria:leer'), async (req, res, next) => {
  try {
    if (!esEntero(req.params.id)) return res.status(400).json({ error: 'Id no válido' });
    const r = await query(
      `SELECT a.Fecha, a.Accion, a.Detalle, u.Nombre AS Usuario
       FROM Auditoria a LEFT JOIN Usuarios u ON u.UsuarioID = a.UsuarioID
       WHERE a.Entidad = 'Cliente' AND a.EntidadID = @id
       ORDER BY a.Fecha DESC`,
      { id: Number(req.params.id) }
    );
    res.json(r.recordset);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
