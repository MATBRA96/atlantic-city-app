export default function Modal({ titulo, onCerrar, ancho = 640, children }) {
  return (
    <div className="velo-modal" onClick={onCerrar}>
      <div className="modal" style={{ maxWidth: ancho }} role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <div className="modal-cabecera">
          <h3>{titulo}</h3>
          <button className="icono-btn" onClick={onCerrar} aria-label="Cerrar">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}
