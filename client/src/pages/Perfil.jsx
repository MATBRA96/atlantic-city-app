import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { fmtFecha } from '../utils.js';

export default function Perfil({ token, usuario, onNombreCambiado }) {
  const [perfil, setPerfil] = useState(null);
  const [nombre, setNombre] = useState(usuario.nombre);
  const [clave, setClave] = useState({ actual: '', nueva: '', repetir: '' });
  const [mensaje, setMensaje] = useState({ tipo: '', texto: '' });

  useEffect(() => { api('/perfil', { token }).then((p) => { setPerfil(p); setNombre(p.Nombre); }); }, []);

  async function guardarNombre(e) {
    e.preventDefault();
    try {
      await api('/perfil', { method: 'PUT', token, body: { nombre } });
      onNombreCambiado(nombre);
      setMensaje({ tipo: 'ok', texto: 'Nombre actualizado' });
    } catch (err) { setMensaje({ tipo: 'error', texto: err.message }); }
  }

  async function cambiarClave(e) {
    e.preventDefault();
    if (clave.nueva !== clave.repetir) return setMensaje({ tipo: 'error', texto: 'Las contraseñas nuevas no coinciden' });
    try {
      await api('/perfil/password', { method: 'PUT', token, body: { actual: clave.actual, nueva: clave.nueva } });
      setClave({ actual: '', nueva: '', repetir: '' });
      setMensaje({ tipo: 'ok', texto: 'Contraseña cambiada correctamente' });
    } catch (err) { setMensaje({ tipo: 'error', texto: err.message }); }
  }

  return (
    <section className="dos-columnas">
      <div className="tarjeta">
        <h3>Datos de la cuenta</h3>
        {perfil && (
          <dl className="ficha">
            <div><dt>Correo</dt><dd>{perfil.Email}</dd></div>
            <div><dt>Rol</dt><dd>{perfil.Rol}</dd></div>
            <div><dt>Último acceso</dt><dd>{fmtFecha(perfil.UltimoAcceso)}</dd></div>
          </dl>
        )}
        <form onSubmit={guardarNombre}>
          <label>Nombre
            <input required minLength={2} value={nombre} onChange={(e) => setNombre(e.target.value)} />
          </label>
          <button type="submit">Guardar nombre</button>
        </form>
      </div>

      <div className="tarjeta">
        <h3>Cambiar contraseña</h3>
        <form onSubmit={cambiarClave}>
          <label>Contraseña actual
            <input type="password" required value={clave.actual} onChange={(e) => setClave({ ...clave, actual: e.target.value })} />
          </label>
          <label>Nueva contraseña (mínimo 8 caracteres)
            <input type="password" required minLength={8} value={clave.nueva} onChange={(e) => setClave({ ...clave, nueva: e.target.value })} />
          </label>
          <label>Repetir nueva contraseña
            <input type="password" required minLength={8} value={clave.repetir} onChange={(e) => setClave({ ...clave, repetir: e.target.value })} />
          </label>
          <button type="submit">Cambiar contraseña</button>
        </form>
        {mensaje.texto && <p className={`aviso ${mensaje.tipo}`}>{mensaje.texto}</p>}
      </div>
    </section>
  );
}
