import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { fmtFecha, nombreCompleto } from '../utils.js';
import Estado from '../components/Estado.jsx';

export default function Dashboard({ token }) {
  const [r, setR] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/reportes/resumen', { token }).then(setR).catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!r) return <p className="suave">Cargando…</p>;

  const maximo = Math.max(1, ...r.porCategoria.map((c) => c.total));
  const indicadores = [
    { texto: 'Clientes activos', valor: r.clientesActivos, icono: '👥', color: 'azul' },
    { texto: 'Clientes inactivos', valor: r.clientesInactivos, icono: '🚫', color: 'gris' },
    { texto: 'Usuarios activos', valor: `${r.usuariosActivos} / ${r.usuariosTotal}`, icono: '🧑‍💼', color: 'verde' },
    { texto: 'Atenciones pendientes', valor: r.atencionesPendientes, icono: '💬', color: 'naranja' },
    { texto: 'Promociones vigentes', valor: r.promocionesVigentes, icono: '🏷️', color: 'morado' },
  ];

  return (
    <section>
      <div className="indicadores">
        {indicadores.map((i) => (
          <div key={i.texto} className={`tarjeta indicador ${i.color}`}>
            <span className="indicador-icono" aria-hidden="true">{i.icono}</span>
            <div>
              <span className="suave">{i.texto}</span>
              <strong>{i.valor}</strong>
            </div>
          </div>
        ))}
      </div>

      <div className="dos-columnas">
        <div className="tarjeta">
          <h3>Clientes por categoría</h3>
          {r.porCategoria.map((c) => (
            <div key={c.categoria} className="barra-fila">
              <span className="barra-etiqueta">{c.categoria}</span>
              <div className="barra-fondo">
                <div className="barra-valor" style={{ width: `${(c.total / maximo) * 100}%` }} />
              </div>
              <span className="barra-numero">{c.total}</span>
            </div>
          ))}
        </div>

        <div className="tarjeta">
          <h3>Actividad reciente</h3>
          <ul className="lista-actividad">
            {r.actividadReciente.map((a, i) => (
              <li key={i}>
                <strong>{a.Usuario || 'Sistema'}</strong> · {a.Accion.toLowerCase()} {a.Entidad.toLowerCase()}
                {a.Detalle && <span className="suave"> ({a.Detalle})</span>}
                <span className="suave tiempo">{fmtFecha(a.Fecha)}</span>
              </li>
            ))}
            {r.actividadReciente.length === 0 && <li className="suave">Sin actividad todavía</li>}
          </ul>
        </div>
      </div>

      <div className="tarjeta">
        <h3>Últimos clientes registrados</h3>
        <div className="tabla-wrap">
          <table>
            <thead><tr><th>Nombre</th><th>Categoría</th><th>Registrado</th></tr></thead>
            <tbody>
              {r.ultimosClientes.map((c) => (
                <tr key={c.ClienteID}>
                  <td>{nombreCompleto(c)}</td>
                  <td><Estado texto={c.Categoria} tipo={c.Categoria.toLowerCase()} /></td>
                  <td>{fmtFecha(c.CreadoEn)}</td>
                </tr>
              ))}
              {r.ultimosClientes.length === 0 && <tr><td colSpan="3" className="suave">Aún no hay clientes</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
