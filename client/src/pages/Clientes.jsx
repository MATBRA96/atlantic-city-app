import { useEffect, useState } from 'react';
import { api, descargar } from '../api.js';
import { fmtFecha, nombreCompleto } from '../utils.js';
import Modal from '../components/Modal.jsx';
import Estado from '../components/Estado.jsx';

const FORM_VACIO = {
  tipoDocumento: 'DNI', nombres: '', apellidos: '', documento: '', fechaNacimiento: '',
  email: '', telefono: '', direccion: '', categoriaId: '',
};

export default function Clientes({ token, permisos }) {
  const puede = (p) => permisos.includes(p);
  // Vendedor: puede registrar y editar, pero solo datos de contacto y sin desactivar
  const soloContacto = puede('clientes:escribir') && !puede('clientes:desactivar');
  const [datos, setDatos] = useState({ data: [], total: 0, page: 1, pageSize: 20 });
  const [categorias, setCategorias] = useState([]);
  const [q, setQ] = useState('');
  const [categoriaId, setCategoriaId] = useState('');
  const [estado, setEstado] = useState('activos');
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null);      // formulario de alta/edición
  const [ficha, setFicha] = useState(null);    // cliente seleccionado para ver
  const [mensaje, setMensaje] = useState({ tipo: '', texto: '' });

  const cargar = async () => {
    const params = new URLSearchParams({ q, page, pageSize: 20, estado, ...(categoriaId ? { categoriaId } : {}) });
    try { setDatos(await api(`/clientes?${params}`, { token })); }
    catch (e) { setMensaje({ tipo: 'error', texto: e.message }); }
  };

  useEffect(() => { cargar(); }, [q, categoriaId, estado, page]);
  useEffect(() => { api('/categorias', { token }).then(setCategorias).catch(() => {}); }, []);

  async function abrirEdicion(id) {
    const c = await api(`/clientes/${id}`, { token });
    setForm({
      id: c.ClienteID, tipoDocumento: c.TipoDocumento, nombres: c.Nombres, apellidos: c.Apellidos || '',
      documento: c.Documento, fechaNacimiento: c.FechaNacimiento ? String(c.FechaNacimiento).slice(0, 10) : '',
      email: c.Email || '', telefono: c.Telefono || '', direccion: c.Direccion || '', categoriaId: c.CategoriaID,
    });
  }

  async function guardar(e) {
    e.preventDefault();
    try {
      const { id, ...cuerpo } = form;
      if (id) {
        const r = await api(`/clientes/${id}`, { method: 'PUT', token, body: cuerpo });
        setMensaje({ tipo: 'ok', texto: r.cambios?.length ? `Cambios guardados: ${r.cambios.join(', ')}` : 'No hubo cambios' });
      } else {
        await api('/clientes', { method: 'POST', token, body: cuerpo });
        setMensaje({ tipo: 'ok', texto: 'Cliente registrado correctamente' });
      }
      setForm(null);
      cargar();
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message });
    }
  }

  async function cambiarActivo(c) {
    const activar = !c.Activo;
    const pregunta = activar
      ? `¿Reactivar a ${nombreCompleto(c)}?`
      : `¿Desactivar a ${nombreCompleto(c)}? Su historial se conserva.`;
    if (!window.confirm(pregunta)) return;
    try {
      if (activar) await api(`/clientes/${c.ClienteID}/reactivar`, { method: 'POST', token });
      else await api(`/clientes/${c.ClienteID}`, { method: 'DELETE', token });
      setFicha(null);
      cargar();
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message });
    }
  }

  async function exportar() {
    const params = new URLSearchParams({ estado, ...(categoriaId ? { categoriaId } : {}) });
    try { await descargar(`/reportes/clientes.csv?${params}`, token, `clientes-${estado}.csv`); }
    catch (err) { setMensaje({ tipo: 'error', texto: err.message }); }
  }

  const totalPaginas = Math.max(1, Math.ceil(datos.total / datos.pageSize));
  const soloLectura = !puede('clientes:escribir');

  return (
    <section>
      <div className="barra-acciones">
        <div className="filtros">
          <input placeholder="Buscar por nombre, documento o correo" value={q}
            onChange={(e) => { setPage(1); setQ(e.target.value); }} />
          <select value={categoriaId} onChange={(e) => { setPage(1); setCategoriaId(e.target.value); }}>
            <option value="">Todas las categorías</option>
            {categorias.map((c) => <option key={c.CategoriaID} value={c.CategoriaID}>{c.Nombre}</option>)}
          </select>
          <select value={estado} onChange={(e) => { setPage(1); setEstado(e.target.value); }}>
            <option value="activos">Activos</option>
            <option value="inactivos">Inactivos</option>
            <option value="todos">Todos</option>
          </select>
        </div>
        <div className="botones">
          {puede('reportes:exportar') && <button className="secundario" onClick={exportar}>⬇ Exportar CSV</button>}
          {puede('clientes:escribir') && <button onClick={() => setForm({ ...FORM_VACIO })}>+ Nuevo cliente</button>}
        </div>
      </div>

      {mensaje.texto && <p className={`aviso ${mensaje.tipo}`}>{mensaje.texto}</p>}
      {soloLectura && <p className="suave">Solo puede consultar la información de clientes.</p>}

      <div className="tabla-wrap">
        <table>
          <thead>
            <tr><th>Nombre</th><th>Documento</th><th>Correo</th><th>Teléfono</th><th>Categoría</th><th>Estado</th><th></th></tr>
          </thead>
          <tbody>
            {datos.data.map((c) => (
              <tr key={c.ClienteID} className="fila-clic" onClick={() => setFicha(c)}>
                <td>{nombreCompleto(c)}</td>
                <td>{c.TipoDocumento} {c.Documento}</td>
                <td>{c.Email}</td>
                <td>{c.Telefono}</td>
                <td><Estado texto={c.Categoria} tipo={c.Categoria.toLowerCase()} /></td>
                <td><Estado texto={c.Activo ? 'Activo' : 'Inactivo'} tipo={c.Activo ? 'activo' : 'inactivo'} /></td>
                <td className="acciones-fila" onClick={(e) => e.stopPropagation()}>
                  {puede('clientes:escribir') && (
                    <button className="secundario pequeno" onClick={() => abrirEdicion(c.ClienteID)}>Editar</button>
                  )}
                </td>
              </tr>
            ))}
            {datos.data.length === 0 && <tr><td colSpan="7" className="suave">Sin resultados</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="paginacion">
        <button className="secundario" disabled={page <= 1} onClick={() => setPage(page - 1)}>Anterior</button>
        <span>Página {page} de {totalPaginas}</span>
        <button className="secundario" disabled={page >= totalPaginas} onClick={() => setPage(page + 1)}>Siguiente</button>
      </div>

      {ficha && (
        <FichaCliente
          cliente={ficha}
          token={token}
          permisos={permisos}
          onCerrar={() => setFicha(null)}
          onEditar={() => { const id = ficha.ClienteID; setFicha(null); abrirEdicion(id); }}
          onCambiarActivo={() => cambiarActivo(ficha)}
        />
      )}

      {form && (
        <Modal titulo={form.id ? 'Editar cliente' : 'Nuevo cliente'} onCerrar={() => setForm(null)} ancho={720}>
          <form onSubmit={guardar}>
            <div className="grid">
              <label>Tipo de documento *
                <select value={form.tipoDocumento} disabled={soloContacto} onChange={(e) => setForm({ ...form, tipoDocumento: e.target.value })}>
                  <option value="DNI">DNI</option>
                  <option value="RUC">RUC</option>
                  <option value="CE">Carné de extranjería</option>
                  <option value="PASAPORTE">Pasaporte</option>
                </select>
              </label>
              <label>Número de documento *
                <input required value={form.documento} disabled={soloContacto} onChange={(e) => setForm({ ...form, documento: e.target.value })} />
              </label>
              <label>Nombres *
                <input required value={form.nombres} disabled={soloContacto} onChange={(e) => setForm({ ...form, nombres: e.target.value })} />
              </label>
              <label>Apellidos
                <input value={form.apellidos} disabled={soloContacto} onChange={(e) => setForm({ ...form, apellidos: e.target.value })} />
              </label>
              <label>Fecha de nacimiento
                <input type="date" value={form.fechaNacimiento} disabled={soloContacto} onChange={(e) => setForm({ ...form, fechaNacimiento: e.target.value })} />
              </label>
              <label>Categoría *
                <select required value={form.categoriaId} disabled={soloContacto} onChange={(e) => setForm({ ...form, categoriaId: e.target.value })}>
                  <option value="">Seleccione…</option>
                  {categorias.map((c) => <option key={c.CategoriaID} value={c.CategoriaID}>{c.Nombre}</option>)}
                </select>
              </label>
              <label>Correo
                <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </label>
              <label>Teléfono
                <input value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value })} />
              </label>
              <label className="ancho-completo">Dirección
                <input value={form.direccion} onChange={(e) => setForm({ ...form, direccion: e.target.value })} />
              </label>
            </div>
            {soloContacto && <p className="suave">Como vendedor solo puede modificar los datos de contacto.</p>}
            <div className="acciones">
              <button type="submit">Guardar</button>
              <button type="button" className="secundario" onClick={() => setForm(null)}>Cancelar</button>
            </div>
          </form>
        </Modal>
      )}
    </section>
  );
}

// Ficha del cliente: datos, atención (observaciones) e historial de cambios
function FichaCliente({ cliente, token, permisos, onCerrar, onEditar, onCambiarActivo }) {
  const puede = (p) => permisos.includes(p);
  const [pestana, setPestana] = useState('datos');
  const [atenciones, setAtenciones] = useState([]);
  const [historial, setHistorial] = useState([]);
  const [nueva, setNueva] = useState({ tipo: 'OBSERVACION', texto: '' });
  const [error, setError] = useState('');

  const cargarAtenciones = () =>
    api(`/atencion?clienteId=${cliente.ClienteID}`, { token }).then(setAtenciones).catch((e) => setError(e.message));

  useEffect(() => {
    cargarAtenciones();
    if (puede('auditoria:leer')) {
      api(`/clientes/${cliente.ClienteID}/historial`, { token }).then(setHistorial).catch(() => {});
    }
  }, [cliente.ClienteID]);

  async function registrar(e) {
    e.preventDefault();
    try {
      await api('/atencion', { method: 'POST', token, body: { clienteId: cliente.ClienteID, ...nueva } });
      setNueva({ tipo: 'OBSERVACION', texto: '' });
      cargarAtenciones();
    } catch (err) { setError(err.message); }
  }

  const campos = [
    ['Documento', `${cliente.TipoDocumento} ${cliente.Documento}`],
    ['Fecha de nacimiento', fmtFecha(cliente.FechaNacimiento)],
    ['Correo', cliente.Email || '—'],
    ['Teléfono', cliente.Telefono || '—'],
    ['Dirección', cliente.Direccion || '—'],
    ['Categoría', cliente.Categoria],
    ['Registrado', fmtFecha(cliente.CreadoEn)],
    ['Última actualización', fmtFecha(cliente.ActualizadoEn)],
  ];

  return (
    <Modal titulo={nombreCompleto(cliente)} onCerrar={onCerrar} ancho={760}>
      <div className="pestanas">
        <button className={pestana === 'datos' ? 'activa' : ''} onClick={() => setPestana('datos')}>Datos</button>
        <button className={pestana === 'atencion' ? 'activa' : ''} onClick={() => setPestana('atencion')}>Atención</button>
        {puede('auditoria:leer') && (
          <button className={pestana === 'historial' ? 'activa' : ''} onClick={() => setPestana('historial')}>Historial</button>
        )}
      </div>

      {pestana === 'datos' && (
        <div>
          <dl className="ficha">
            {campos.map(([k, v]) => (<div key={k}><dt>{k}</dt><dd>{v}</dd></div>))}
          </dl>
          <div className="acciones">
            {puede('clientes:escribir') && <button onClick={onEditar}>Editar</button>}
            {puede('clientes:desactivar') && (
              <button className={cliente.Activo ? 'peligro' : 'secundario'} onClick={onCambiarActivo}>
                {cliente.Activo ? 'Desactivar' : 'Reactivar'}
              </button>
            )}
          </div>
        </div>
      )}

      {pestana === 'atencion' && (
        <div>
          {puede('observaciones:escribir') && (
            <form className="formulario-linea" onSubmit={registrar}>
              <select value={nueva.tipo} onChange={(e) => setNueva({ ...nueva, tipo: e.target.value })}>
                <option value="OBSERVACION">Observación</option>
                <option value="CONSULTA">Consulta</option>
                <option value="SOLICITUD">Solicitud</option>
              </select>
              <textarea required minLength={3} placeholder="Escriba la observación…" value={nueva.texto}
                onChange={(e) => setNueva({ ...nueva, texto: e.target.value })} />
              <button type="submit">Registrar</button>
            </form>
          )}
          {error && <p className="aviso error">{error}</p>}
          <ul className="lista-actividad">
            {atenciones.map((a) => (
              <li key={a.AtencionID}>
                <Estado texto={a.Tipo} tipo={a.Tipo.toLowerCase()} /> {a.Texto}
                <span className="suave tiempo">{a.Empleado} · {fmtFecha(a.FechaRegistro)}</span>
              </li>
            ))}
            {atenciones.length === 0 && <li className="suave">Sin atenciones registradas</li>}
          </ul>
        </div>
      )}

      {pestana === 'historial' && (
        <ul className="lista-actividad">
          {historial.map((h, i) => (
            <li key={i}>
              <strong>{h.Usuario || 'Sistema'}</strong> · {h.Accion.toLowerCase()}
              {h.Detalle && <span className="suave"> — {h.Detalle}</span>}
              <span className="suave tiempo">{fmtFecha(h.Fecha)}</span>
            </li>
          ))}
          {historial.length === 0 && <li className="suave">Sin cambios registrados</li>}
        </ul>
      )}
    </Modal>
  );
}
