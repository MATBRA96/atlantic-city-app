const { query } = require('./db');

/**
 * Registra una acción en el historial.
 * @param {number} usuarioId  quien realizó la acción
 * @param {string} accion     CREAR | ACTUALIZAR | DESACTIVAR | REACTIVAR | ASIGNAR | LOGIN | ...
 * @param {string} entidad    Cliente | Usuario | Promocion | Atencion
 * @param {number} entidadId  id del registro afectado
 * @param {string} [detalle]  descripción breve (p. ej. campos modificados)
 */
async function auditar(usuarioId, accion, entidad, entidadId, detalle = null) {
  await query(
    `INSERT INTO Auditoria (UsuarioID, Accion, Entidad, EntidadID, Detalle)
     VALUES (@usuarioId, @accion, @entidad, @entidadId, @detalle)`,
    { usuarioId, accion, entidad, entidadId: entidadId ?? null, detalle: detalle ? detalle.slice(0, 500) : null }
  );
}

module.exports = { auditar };
