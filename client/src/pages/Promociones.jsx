import { useEffect, useState } from 'react';
import { api } from '../api.js';

const VACIA = { codigo: '', titulo: '', descripcion: '', tipoDescuento: 'PORCENTAJE', valor: '', fechaInicio: '', fechaFin: '' };

export default function Promociones({ token, puedeEscribir }) {
  const [promos, setPromos] = useState([]);
  const [form, setForm] = useState(null);
  const [asignar, setAsignar] = useState({ id: null, clienteIds: '' });
  const [mensaje, setMensaje] = useState({ tipo: '', texto: '' });

  const cargar = () => api('/promociones', { token }).then(setPromos).catch((e) => setMensaje({ tipo: 'error', texto: e.message }));
  useEffect(() => { cargar(); }, []);

  async function crear(e) {
    e.preventDefault();
    try {
      await api('/promociones', { method: 'POST', token, body: { ...form, valor: Number(form.valor) } });
      setForm(null);
      setMensaje({ tipo: 'ok', texto: 'Promoción creada' });
      cargar();
    } catch (err) { setMensaje({ tipo: 'error', texto: err.message }); }
  }

  async function asignarClientes(e) {
    e.preventDefault();
    const clienteIds = asignar.clienteIds.split(/[\s,]+/).filter(Boolean).map(Number);
    try {
      const r = await api(`/promociones/${asignar.id}/asignar`, { method: 'POST', token, body: { clienteIds } });
      setAsignar({ id: null, clienteIds: '' });
      setMensaje({ tipo: 'ok', texto: `Promoción asignada a ${r.asignados} cliente(s)` });
      cargar();
    } catch (err) { setMensaje({ tipo: 'error', texto: err.message }); }
  }

  return (
    <section>
      <div className="cabecera-seccion">
        <h2>Promociones</h2>
        {puedeEscribir && <button onClick={() => setForm({ ...VACIA })}>+ Nueva promoción</button>}
      </div>
      {mensaje.texto && <p className={mensaje.tipo === 'error' ? 'error' : 'ok'}>{mensaje.texto}</p>}

      {form && (
        <form className="tarjeta formulario" onSubmit={crear}>
          <div className="grid">
            <label>Código *<input required value={form.codigo} onChange={(e) => setForm({ ...form, codigo: e.target.value })} /></label>
            <label>Título *<input required value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} /></label>
            <label>Tipo
              <select value={form.tipoDescuento} onChange={(e) => setForm({ ...form, tipoDescuento: e.target.value })}>
                <option value="PORCENTAJE">Porcentaje</option>
                <option value="MONTO">Monto fijo</option>
              </select>
            </label>
            <label>Valor *<input required type="number" step="0.01" min="0.01" value={form.valor} onChange={(e) => setForm({ ...form, valor: e.target.value })} /></label>
            <label>Inicio *<input required type="date" value={form.fechaInicio} onChange={(e) => setForm({ ...form, fechaInicio: e.target.value })} /></label>
            <label>Fin *<input required type="date" value={form.fechaFin} onChange={(e) => setForm({ ...form, fechaFin: e.target.value })} /></label>
          </div>
          <label>Descripción<textarea value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} /></label>
          <div className="acciones">
            <button type="submit">Guardar</button>
            <button type="button" className="secundario" onClick={() => setForm(null)}>Cancelar</button>
          </div>
        </form>
      )}

      {asignar.id && (
        <form className="tarjeta formulario" onSubmit={asignarClientes}>
          <label>IDs de clientes separados por coma
            <input required value={asignar.clienteIds} onChange={(e) => setAsignar({ ...asignar, clienteIds: e.target.value })} placeholder="Ej: 1, 4, 9" />
          </label>
          <div className="acciones">
            <button type="submit">Asignar</button>
            <button type="button" className="secundario" onClick={() => setAsignar({ id: null, clienteIds: '' })}>Cancelar</button>
          </div>
        </form>
      )}

      <div className="tabla-wrap">
        <table>
          <thead>
            <tr><th>Código</th><th>Título</th><th>Descuento</th><th>Vigencia</th><th>Asignados</th><th>Usadas</th><th></th></tr>
          </thead>
          <tbody>
            {promos.map((p) => (
              <tr key={p.PromocionID}>
                <td>{p.Codigo}</td>
                <td>{p.Titulo}</td>
                <td>{p.TipoDescuento === 'PORCENTAJE' ? `${p.Valor}%` : `S/ ${p.Valor}`}</td>
                <td>{p.FechaInicio?.slice(0, 10)} → {p.FechaFin?.slice(0, 10)}</td>
                <td>{p.Asignados}</td>
                <td>{p.Usadas}</td>
                <td>
                  {puedeEscribir && p.Activa && (
                    <button className="secundario" onClick={() => setAsignar({ id: p.PromocionID, clienteIds: '' })}>Asignar</button>
                  )}
                </td>
              </tr>
            ))}
            {promos.length === 0 && <tr><td colSpan="7" className="suave">No hay promociones registradas</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}
