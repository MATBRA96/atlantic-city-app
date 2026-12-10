const { tienePermiso, permisosDelRol } = require('../../src/permisos');

describe('matriz de permisos (según el documento)', () => {
  test('Consulta solo puede leer clientes, sin modificar', () => {
    expect(tienePermiso('Consulta', 'clientes:leer')).toBe(true);
    expect(tienePermiso('Consulta', 'clientes:escribir')).toBe(false);
    expect(tienePermiso('Consulta', 'observaciones:escribir')).toBe(false);
  });

  test('Vendedor registra y edita clientes, pero no desactiva', () => {
    expect(tienePermiso('Vendedor', 'clientes:escribir')).toBe(true);
    expect(tienePermiso('Vendedor', 'clientes:desactivar')).toBe(false);
  });

  test('Gerente supervisa, exporta y observa, pero no registra ni desactiva clientes', () => {
    expect(tienePermiso('Gerente', 'reportes:exportar')).toBe(true);
    expect(tienePermiso('Gerente', 'clientes:escribir')).toBe(false);
    expect(tienePermiso('Gerente', 'clientes:desactivar')).toBe(false);
  });

  test('solo el Administrador gestiona usuarios y ve la auditoría', () => {
    ['Gerente', 'Vendedor', 'Marketing', 'Consulta', 'Usuario'].forEach((rol) => {
      expect(tienePermiso(rol, 'usuarios:administrar')).toBe(false);
      expect(tienePermiso(rol, 'auditoria:leer')).toBe(false);
    });
    expect(tienePermiso('Administrador', 'usuarios:administrar')).toBe(true);
  });

  test('el rol Usuario solo puede editar su perfil', () => {
    expect(permisosDelRol('Usuario')).toEqual(['perfil:editar']);
  });

  test('un rol desconocido no tiene permisos', () => {
    expect(permisosDelRol('Inexistente')).toEqual([]);
  });
});
