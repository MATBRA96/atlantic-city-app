// Matriz de permisos por rol, basada en la propuesta de funciones del documento.
// Fuente única de verdad: el frontend recibe la lista de permisos desde el servidor.
const PERMISOS_POR_ROL = {
  Administrador: [
    'dashboard:leer',
    'clientes:leer', 'clientes:escribir', 'clientes:desactivar',
    'atencion:leer', 'observaciones:escribir',
    'reportes:leer', 'reportes:exportar',
    'promociones:leer', 'promociones:escribir',
    'usuarios:administrar', 'auditoria:leer', 'perfil:editar',
  ],
  Gerente: [
    'dashboard:leer', 'clientes:leer',
    'atencion:leer', 'observaciones:escribir',
    'reportes:leer', 'reportes:exportar',
  ],
  Vendedor: [
    'dashboard:leer', 'clientes:leer', 'clientes:escribir',
    'atencion:leer', 'observaciones:escribir', 'perfil:editar',
  ],
  Marketing: [
    'dashboard:leer', 'clientes:leer',
    'reportes:leer', 'reportes:exportar',
    'promociones:leer', 'promociones:escribir', 'perfil:editar',
  ],
  Consulta: ['dashboard:leer', 'clientes:leer', 'perfil:editar'],
  Usuario: ['perfil:editar'],
};

function permisosDelRol(rol) {
  return PERMISOS_POR_ROL[rol] || [];
}

function tienePermiso(rol, permiso) {
  return permisosDelRol(rol).includes(permiso);
}

module.exports = { PERMISOS_POR_ROL, permisosDelRol, tienePermiso };
