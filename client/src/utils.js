// Fechas en formato peruano. Las fechas sin hora (AAAA-MM-DD) se formatean sin conversión de zona horaria.
export function fmtFecha(valor) {
  if (!valor) return '—';
  if (typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    const [a, m, d] = valor.split('-');
    return `${d}/${m}/${a}`;
  }
  return new Date(valor).toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' });
}

export const nombreCompleto = (c) => `${c.Nombres} ${c.Apellidos || ''}`.trim();
