import { useEffect, useState } from 'react';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Clientes from './pages/Clientes.jsx';
import Atencion from './pages/Atencion.jsx';
import Promociones from './pages/Promociones.jsx';
import Reportes from './pages/Reportes.jsx';
import Usuarios from './pages/Usuarios.jsx';
import Auditoria from './pages/Auditoria.jsx';
import Perfil from './pages/Perfil.jsx';

const SESION_KEY = 'atlantic-city-sesion';
const MENU_KEY = 'atlantic-city-menu-colapsado';

// Cada opción del menú se muestra solo si el rol tiene el permiso indicado
const MENU = [
  { id: 'dashboard', texto: 'Dashboard', icono: '📊', permiso: 'dashboard:leer' },
  { id: 'clientes', texto: 'Clientes', icono: '👥', permiso: 'clientes:leer' },
  { id: 'atencion', texto: 'Atención al cliente', icono: '💬', permiso: 'atencion:leer' },
  { id: 'promociones', texto: 'Promociones', icono: '🏷️', permiso: 'promociones:leer' },
  { id: 'reportes', texto: 'Reportes', icono: '📈', permiso: 'reportes:leer' },
  { id: 'usuarios', texto: 'Usuarios', icono: '🧑‍💼', permiso: 'usuarios:administrar' },
  { id: 'auditoria', texto: 'Historial', icono: '🕘', permiso: 'auditoria:leer' },
  { id: 'perfil', texto: 'Mi perfil', icono: '👤', permiso: 'perfil:editar' },
];

export default function App() {
  const [sesion, setSesion] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem(SESION_KEY)); } catch { return null; }
  });
  const [colapsado, setColapsado] = useState(() => localStorage.getItem(MENU_KEY) === 'si');
  const [menuMovil, setMenuMovil] = useState(false); // solo en pantallas pequeñas
  const [vista, setVista] = useState(null);

  useEffect(() => { localStorage.setItem(MENU_KEY, colapsado ? 'si' : 'no'); }, [colapsado]);

  if (!sesion) {
    return (
      <Login
        onLogin={(s) => {
          sessionStorage.setItem(SESION_KEY, JSON.stringify(s));
          setSesion(s);
        }}
      />
    );
  }

  const { usuario, token } = sesion;
  const permisos = usuario.permisos;
  const puede = (permiso) => permisos.includes(permiso);
  const opciones = MENU.filter((o) => puede(o.permiso));
  const vistaActiva = opciones.find((o) => o.id === vista) ? vista : opciones[0]?.id;
  const actual = opciones.find((o) => o.id === vistaActiva);

  const salir = () => {
    sessionStorage.removeItem(SESION_KEY);
    setSesion(null);
  };

  // En pantallas pequeñas el botón abre/cierra el menú deslizante; en las grandes lo contrae a iconos
  const alternarMenu = () => {
    if (window.innerWidth < 768) setMenuMovil((v) => !v);
    else setColapsado((v) => !v);
  };

  const elegir = (id) => {
    setVista(id);
    setMenuMovil(false);
  };

  const clases = ['app', colapsado ? 'colapsado' : '', menuMovil ? 'menu-movil-abierto' : ''].join(' ');

  return (
    <div className={clases}>
      <aside className="menu" aria-label="Menú principal">
        <div className="menu-marca">
          <span className="logo">AC</span>
          <span className="menu-texto marca-texto">Atlantic City</span>
        </div>

        <nav>
          {opciones.map((o) => (
            <button
              key={o.id}
              className={`menu-item ${vistaActiva === o.id ? 'activo' : ''}`}
              onClick={() => elegir(o.id)}
              title={o.texto}
            >
              <span className="icono" aria-hidden="true">{o.icono}</span>
              <span className="menu-texto">{o.texto}</span>
            </button>
          ))}
        </nav>

        <div className="menu-pie">
          <div className="menu-texto usuario-info">
            <strong>{usuario.nombre}</strong>
            <span className="rol">{usuario.rol}</span>
          </div>
          <button className="menu-item salir" onClick={salir} title="Cerrar sesión">
            <span className="icono" aria-hidden="true">⏻</span>
            <span className="menu-texto">Cerrar sesión</span>
          </button>
        </div>
      </aside>

      {menuMovil && <div className="velo-menu" onClick={() => setMenuMovil(false)} />}

      <div className="contenido">
        <header className="topbar">
          <button className="hamburguesa" onClick={alternarMenu} aria-label="Mostrar u ocultar menú">☰</button>
          <h2>{actual?.texto}</h2>
        </header>
        <main>
          {vistaActiva === 'dashboard' && <Dashboard token={token} />}
          {vistaActiva === 'clientes' && <Clientes token={token} permisos={permisos} />}
          {vistaActiva === 'atencion' && <Atencion token={token} permisos={permisos} />}
          {vistaActiva === 'promociones' && <Promociones token={token} puedeEscribir={puede('promociones:escribir')} />}
          {vistaActiva === 'reportes' && <Reportes token={token} permisos={permisos} />}
          {vistaActiva === 'usuarios' && <Usuarios token={token} usuarioActual={usuario} />}
          {vistaActiva === 'auditoria' && <Auditoria token={token} />}
          {vistaActiva === 'perfil' && <Perfil token={token} usuario={usuario} onNombreCambiado={(nombre) => {
            const nueva = { ...sesion, usuario: { ...usuario, nombre } };
            sessionStorage.setItem(SESION_KEY, JSON.stringify(nueva));
            setSesion(nueva);
          }} />}
        </main>
      </div>
    </div>
  );
}
