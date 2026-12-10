import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { fmtFecha } from '../utils.js';

export default function Auditoria({ token }) {
  const [lista, setLista] = useState([]);
  const [entidad, setEntidad] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const params = new URLSearchParams({ limit: 200, ...(entidad ? { entidad } : {}) });
    api(`/auditoria?${params}`, { token }).then(setLista).catch((e) => setError(e.message));
  }, [entidad]);

  return (
    <section>
      <div className="barra-acciones">
        <p className="suave">Registro de quién hizo qué y cuándo. Solo visible para el administrador.</p>
        <select value={entidad} onChange={(e) => setEntidad(e.target.value)}>
          <option value="">Todas las entidades</option>
          <option value="Cliente">Clientes</option>
          <option value="Usuario">Usuarios</option>
          <option value="Atencion">Atención</option>
          <option value="Promocion">Promociones</option>
        </select>
      </div>
      {error && <p className="aviso error">{error}</p>}
      <div className="tabla-wrap">
        <table>
          <thead><tr><th>Fecha</th><th>Usuario</th><th>Acción</th><th>Entidad</th><th>Id</th><th>Detalle</th></tr></thead>
          <tbody>
            {lista.map((a) => (
              <tr key={a.AuditoriaID}>
                <td>{fmtFecha(a.Fecha)}</td>
                <td>{a.Usuario || 'Sistema'}</td>
                <td>{a.Accion}</td>
                <td>{a.Entidad}</td>
                <td>{a.EntidadID ?? '—'}</td>
                <td className="texto-largo">{a.Detalle || '—'}</td>
              </tr>
            ))}
            {lista.length === 0 && <tr><td colSpan="6" className="suave">Sin registros</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}
