import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { fmtFecha } from '../utils.js';
import Estado from '../components/Estado.jsx';

export default function Atencion({ token, permisos }) {
  const [lista, setLista] = useState([]);
  const [estado, setEstado] = useState('PENDIENTE');
  const [error, setError] = useState('');

  const cargar = () => {
    const params = estado ? `?estado=${estado}` : '';
    api(`/atencion${params}`, { token }).then(setLista).catch((e) => setError(e.message));
  };
  useEffect(cargar, [estado]);

  async function cambiarEstado(a) {
    const nuevo = a.Estado === 'PENDIENTE' ? 'RESUELTO' : 'PENDIENTE';
    try {
      await api(`/atencion/${a.AtencionID}/estado`, { method: 'PATCH', token, body: { estado: nuevo } });
      cargar();
    } catch (err) { setError(err.message); }
  }

  return (
    <section>
      <div className="barra-acciones">
        <div className="pestanas">
          <button className={estado === 'PENDIENTE' ? 'activa' : ''} onClick={() => setEstado('PENDIENTE')}>Pendientes</button>
          <button className={estado === 'RESUELTO' ? 'activa' : ''} onClick={() => setEstado('RESUELTO')}>Resueltas</button>
          <button className={estado === '' ? 'activa' : ''} onClick={() => setEstado('')}>Todas</button>
        </div>
      </div>
      {error && <p className="aviso error">{error}</p>}
      <div className="tabla-wrap">
        <table>
          <thead>
            <tr><th>Fecha</th><th>Cliente</th><th>Tipo</th><th>Detalle</th><th>Empleado</th><th>Estado</th><th></th></tr>
          </thead>
          <tbody>
            {lista.map((a) => (
              <tr key={a.AtencionID}>
                <td>{fmtFecha(a.FechaRegistro)}</td>
                <td>{a.Cliente}</td>
                <td><Estado texto={a.Tipo} tipo={a.Tipo.toLowerCase()} /></td>
                <td className="texto-largo">{a.Texto}</td>
                <td>{a.Empleado}</td>
                <td><Estado texto={a.Estado} tipo={a.Estado.toLowerCase()} /></td>
                <td>
                  {permisos.includes('observaciones:escribir') && (
                    <button className="secundario pequeno" onClick={() => cambiarEstado(a)}>
                      {a.Estado === 'PENDIENTE' ? 'Marcar resuelta' : 'Reabrir'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {lista.length === 0 && <tr><td colSpan="7" className="suave">No hay registros en esta vista</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}
