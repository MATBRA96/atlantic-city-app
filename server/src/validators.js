// Validaciones puras (sin base de datos), probables con pruebas unitarias.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TELEFONO = /^\+?[0-9\s-]{6,15}$/;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const CODIGO = /^[A-Z0-9_-]{3,20}$/;
const TIPOS_DOCUMENTO = ['DNI', 'RUC', 'CE', 'PASAPORTE'];
const TIPOS_ATENCION = ['OBSERVACION', 'CONSULTA', 'SOLICITUD'];
const ESTADOS_ATENCION = ['PENDIENTE', 'RESUELTO'];

const texto = (v) => (typeof v === 'string' ? v.trim() : '');
const esEntero = (v) => Number.isInteger(Number(v)) && Number(v) > 0;

function validarDocumento(tipo, numero) {
  switch (tipo) {
    case 'DNI': return /^\d{8}$/.test(numero);
    case 'RUC': return /^\d{11}$/.test(numero);
    default: return /^[A-Za-z0-9]{6,12}$/.test(numero); // CE y pasaporte
  }
}

function validarCliente(d = {}) {
  const e = [];
  const tipo = d.tipoDocumento || 'DNI';
  const nombres = texto(d.nombres);
  if (!TIPOS_DOCUMENTO.includes(tipo)) e.push('Tipo de documento no válido');
  if (nombres.length < 2 || nombres.length > 100) e.push('Nombres: entre 2 y 100 caracteres');
  if (texto(d.apellidos).length > 100) e.push('Apellidos: máximo 100 caracteres');
  if (!validarDocumento(tipo, texto(d.documento)))
    e.push(`Número de documento no válido para ${tipo}`);
  if (d.email && !EMAIL.test(texto(d.email))) e.push('Correo electrónico no válido');
  if (d.telefono && !TELEFONO.test(texto(d.telefono))) e.push('Teléfono no válido');
  if (d.fechaNacimiento) {
    if (!FECHA.test(d.fechaNacimiento)) e.push('Fecha de nacimiento en formato AAAA-MM-DD');
    else if (d.fechaNacimiento > new Date().toISOString().slice(0, 10))
      e.push('La fecha de nacimiento no puede ser futura');
  }
  if (!esEntero(d.categoriaId)) e.push('La categoría del cliente es obligatoria');
  return e;
}

function validarPromocion(d = {}) {
  const e = [];
  const codigo = texto(d.codigo).toUpperCase();
  const titulo = texto(d.titulo);
  const valor = Number(d.valor);
  if (!CODIGO.test(codigo)) e.push('Código: 3 a 20 caracteres (letras, números, _ o -)');
  if (titulo.length < 3 || titulo.length > 120) e.push('Título: entre 3 y 120 caracteres');
  if (!['PORCENTAJE', 'MONTO'].includes(d.tipoDescuento)) e.push('Tipo de descuento no válido');
  if (!(valor > 0)) e.push('El valor debe ser mayor que cero');
  if (d.tipoDescuento === 'PORCENTAJE' && valor > 100) e.push('Un porcentaje no puede superar 100');
  if (!FECHA.test(d.fechaInicio || '') || !FECHA.test(d.fechaFin || '')) e.push('Fechas en formato AAAA-MM-DD');
  else if (d.fechaFin < d.fechaInicio) e.push('La fecha fin no puede ser anterior a la de inicio');
  return e;
}

function validarUsuario(d = {}, { conPassword = true } = {}) {
  const e = [];
  const nombre = texto(d.nombre);
  if (nombre.length < 2 || nombre.length > 100) e.push('Nombre: entre 2 y 100 caracteres');
  if (!EMAIL.test(texto(d.email))) e.push('Correo electrónico no válido');
  if (conPassword && (typeof d.password !== 'string' || d.password.length < 8))
    e.push('La contraseña debe tener al menos 8 caracteres');
  if (!esEntero(d.rolId)) e.push('El rol es obligatorio');
  return e;
}

function validarPassword(nueva) {
  return typeof nueva === 'string' && nueva.length >= 8 && nueva.length <= 100
    ? []
    : ['La nueva contraseña debe tener entre 8 y 100 caracteres'];
}

function validarAtencion(d = {}) {
  const e = [];
  if (!esEntero(d.clienteId)) e.push('Cliente no válido');
  if (!TIPOS_ATENCION.includes(d.tipo)) e.push('Tipo de atención no válido');
  const t = texto(d.texto);
  if (t.length < 3 || t.length > 1000) e.push('El texto debe tener entre 3 y 1000 caracteres');
  return e;
}

function validarEstadoAtencion(estado) {
  return ESTADOS_ATENCION.includes(estado) ? [] : ['Estado no válido'];
}

function validarAsignacion(ids) {
  if (!Array.isArray(ids) || ids.length === 0) return ['Indique al menos un cliente'];
  if (ids.length > 500) return ['Máximo 500 clientes por asignación'];
  if (!ids.every(esEntero)) return ['Los identificadores de cliente deben ser enteros positivos'];
  return [];
}

module.exports = {
  validarCliente, validarPromocion, validarUsuario, validarPassword, validarAtencion,
  validarEstadoAtencion, validarAsignacion, esEntero, TIPOS_DOCUMENTO,
};
