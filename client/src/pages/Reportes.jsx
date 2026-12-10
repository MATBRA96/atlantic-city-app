import { useEffect, useState } from 'react';
import { api, descargar } from '../api.js';

export default function Reportes({ token, permisos }) {
  const [mensuales, setMensuales] = useState([]);
  const [porEmpleado, setPorEmpleado] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [estado, setEstado] = useState('activos');
  const [categoriaId, setCategoriaId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api('/reportes/registros-mensuales', { token }).then(setMensuales).catch((e) => setError(e.message));
    if (permisos.includes('usuarios:administrar') || permisos.includes('reportes:leer')) {
      api('/reportes/por-empleado', { token }).then(setPorEmpleado).catch(() => {});
    }
    api('/categorias', { token }).then(setCategorias).catch(() => {});
  }, []);

  const maximo = Math.max(1, ...mensuales.map((m) => m.total));
  const puedeExportar = permisos.includes('reportes:exportar');

  async function exportar() {
    const params = new URLSearchParams({ estado, ...(categoriaId ? { categoriaId } : {}) });
    try { await descargar(`/reportes/clientes.csv?${params}`, token, `clientes-${estado}.csv`); }
    catch (err) { setError(err.message); }
  }

  return (
    <section>
      {error && <p className="aviso error">{error}</p>}

      {puedeExportar && (
        <div className="tarjeta">
          <h3>Exportar listado de clientes</h3>
          <p className="suave">El archivo CSV se abre directamente en Excel. Usa punto y coma como separador.</p>
          <div className="filtros">
            <select value={estado} onChange={(e) => setEstado(e.target.value)}>
              <option value="activos">Solo activos</option>
              <option value="inactivos">Solo inactivos</option>
              <option value="todos">Todos</option>
            </select>
            <select value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)}>
              <option value="">Todas las categorías</option>
              {categorias.map((c) => <option key={c.CategoriaID} value={c.CategoriaID}>{c.Nombre}</option>)}
            </select>
          </div>
          <button onClick={exportar}>⬇ Descargar CSV</button>
        </div>
      )}

      <div className="dos-columnas">
        <div className="tarjeta">
          <h3>Clientes registrados por mes</h3>
          {mensuales.length === 0 && <p className="suave">Aún no hay registros en los últimos 12 meses</p>}
          {mensuales.map((m) => (
            <div key={m.mes} className="barra-fila">
              <span className="barra-etiqueta">{m.mes}</span>
              <div className="barra-fondo">
                <div className="barra-valor" style={{ width: `${(m.total / maximo) * 100}%` }} />
              </div>
              <span className="barra-numero">{m.total}</span>
            </div>
          ))}
        </div>

        {porEmpleado.length > 0 && (
          <div className="tarjeta">
            <h3>Clientes registrados por empleado</h3>
            <table>
              <thead><tr><th>Empleado</th><th>Clientes</th></tr></thead>
              <tbody>
                {porEmpleado.map((e) => <tr key={e.Empleado}><td>{e.Empleado}</td><td>{e.Clientes}</td></tr>)}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
