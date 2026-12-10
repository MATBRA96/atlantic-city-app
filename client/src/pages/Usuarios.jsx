import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { fmtFecha } from '../utils.js';
import Modal from '../components/Modal.jsx';
import Estado from '../components/Estado.jsx';

const NUEVO = { nombre: '', email: '', password: '', rolId: '' };

export default function Usuarios({ token, usuarioActual }) {
  const [usuarios, setUsuarios] = useState([]);
  const [roles, setRoles] = useState([]);
  const [form, setForm] = useState(null);     // alta o edición
  const [clave, setClave] = useState(null);   // restablecer contraseña
  const [mensaje, setMensaje] = useState({ tipo: '', texto: '' });

  const cargar = () => api('/usuarios', { token }).then(setUsuarios).catch((e) => setMensaje({ tipo: 'error', texto: e.message }));
  useEffect(() => {
    cargar();
    api('/usuarios/roles', { token }).then(setRoles).catch(() => {});
  }, []);

  async function guardar(e) {
    e.preventDefault();
    try {
      if (form.id) {
        const { id, ...cuerpo } = form;
        await api(`/usuarios/${id}`, { method: 'PUT', token, body: { ...cuerpo, rolId: Number(cuerpo.rolId) } });
        setMensaje({ tipo: 'ok', texto: 'Cuenta actualizada' });
      } else {
        await api('/usuarios', { method: 'POST', token, body: { ...form, rolId: Number(form.rolId) } });
        setMensaje({ tipo: 'ok', texto: 'Usuario creado correctamente' });
      }
      setForm(null);
      cargar();
    } catch (err) { setMensaje({ tipo: 'error', texto: err.message }); }
  }

  async function restablecer(e) {
    e.preventDefault();
    try {
      await api(`/usuarios/${clave.id}/password`, { method: 'POST', token, body: { password: clave.password } });
      setClave(null);
      setMensaje({ tipo: 'ok', texto: 'Contraseña restablecida' });
    } catch (err) { setMensaje({ tipo: 'error', texto: err.message }); }
  }

  const abrirEdicion = (u) => setForm({
    id: u.UsuarioID, nombre: u.Nombre, email: u.Email, rolId: u.RolID, activo: u.Activo,
  });

  return (
    <section>
      <div className="barra-acciones">
        <p className="suave">Cree cuentas, asigne roles y desactive usuarios que ya no trabajen en Atlantic City.</p>
        <button onClick={() => setForm({ ...NUEVO })}>+ Nuevo usuario</button>
      </div>

      {mensaje.texto && <p className={`aviso ${mensaje.tipo}`}>{mensaje.texto}</p>}

      <div className="tabla-wrap">
        <table>
          <thead>
            <tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Último acceso</th><th>Estado</th><th></th></tr>
          </thead>
          <tbody>
            {usuarios.map((u) => (
              <tr key={u.UsuarioID}>
                <td>{u.Nombre}</td>
                <td>{u.Email}</td>
                <td><Estado texto={u.Rol} tipo="rol" /></td>
                <td>{fmtFecha(u.UltimoAcceso)}</td>
                <td><Estado texto={u.Activo ? 'Activa' : 'Desactivada'} tipo={u.Activo ? 'activo' : 'inactivo'} /></td>
                <td className="acciones-fila">
                  <button className="secundario pequeno" onClick={() => abrirEdicion(u)}>Editar</button>
                  <button className="secundario pequeno" onClick={() => setClave({ id: u.UsuarioID, nombre: u.Nombre, password: '' })}>Clave</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {form && (
        <Modal titulo={form.id ? 'Editar usuario' : 'Nuevo usuario'} onCerrar={() => setForm(null)} ancho={560}>
          <form onSubmit={guardar}>
            <label>Nombre completo *
              <input required value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
            </label>
            <label>Correo electrónico *
              <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </label>
            {!form.id && (
              <label>Contraseña inicial * (mínimo 8 caracteres)
                <input type="password" required minLength={8} value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })} />
              </label>
            )}
            <label>Rol *
              <select required value={form.rolId} onChange={(e) => setForm({ ...form, rolId: e.target.value })}>
                <option value="">Seleccione…</option>
                {roles.map((r) => <option key={r.RolID} value={r.RolID}>{r.Nombre}</option>)}
              </select>
            </label>
            {form.id && (
              <label className="casilla">
                <input type="checkbox" checked={form.activo}
                  disabled={form.id === usuarioActual.id}
                  onChange={(e) => setForm({ ...form, activo: e.target.checked })} />
                Cuenta activa (puede iniciar sesión)
              </label>
            )}
            <div className="acciones">
              <button type="submit">Guardar</button>
              <button type="button" className="secundario" onClick={() => setForm(null)}>Cancelar</button>
            </div>
          </form>
        </Modal>
      )}

      {clave && (
        <Modal titulo={`Restablecer contraseña de ${clave.nombre}`} onCerrar={() => setClave(null)} ancho={460}>
          <form onSubmit={restablecer}>
            <label>Nueva contraseña (mínimo 8 caracteres)
              <input type="password" required minLength={8} value={clave.password}
                onChange={(e) => setClave({ ...clave, password: e.target.value })} />
            </label>
            <div className="acciones">
              <button type="submit">Restablecer</button>
              <button type="button" className="secundario" onClick={() => setClave(null)}>Cancelar</button>
            </div>
          </form>
        </Modal>
      )}
    </section>
  );
}
