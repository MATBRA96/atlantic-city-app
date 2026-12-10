// Indicador visual de estado (activo / inactivo / pendiente / resuelto)
export default function Estado({ texto, tipo }) {
  return <span className={`estado estado-${tipo}`}>{texto}</span>;
}
