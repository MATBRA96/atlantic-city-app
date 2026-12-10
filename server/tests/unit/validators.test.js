const {
  validarCliente, validarPromocion, validarUsuario, validarPassword,
  validarAtencion, validarEstadoAtencion, validarAsignacion,
} = require('../../src/validators');

describe('validarCliente', () => {
  const valido = { nombres: 'Ana', apellidos: 'Pérez', tipoDocumento: 'DNI', documento: '12345678', email: 'ana@mail.com', categoriaId: 1 };

  test('acepta un cliente válido', () => {
    expect(validarCliente(valido)).toEqual([]);
  });

  test('acepta RUC de 11 dígitos cuando el tipo es RUC', () => {
    expect(validarCliente({ ...valido, tipoDocumento: 'RUC', documento: '20123456789' })).toEqual([]);
  });

  test('rechaza un DNI que no tiene 8 dígitos', () => {
    expect(validarCliente({ ...valido, documento: '1234' })).toContain('Número de documento no válido para DNI');
  });

  test('acepta carné de extranjería alfanumérico', () => {
    expect(validarCliente({ ...valido, tipoDocumento: 'CE', documento: 'AB123456' })).toEqual([]);
  });

  test('rechaza tipo de documento desconocido', () => {
    expect(validarCliente({ ...valido, tipoDocumento: 'LICENCIA' })).toContain('Tipo de documento no válido');
  });

  test('rechaza fecha de nacimiento futura', () => {
    const errores = validarCliente({ ...valido, fechaNacimiento: '2999-01-01' });
    expect(errores).toContain('La fecha de nacimiento no puede ser futura');
  });

  test('exige categoría', () => {
    expect(validarCliente({ ...valido, categoriaId: undefined })).toContain('La categoría del cliente es obligatoria');
  });
});

describe('validarPromocion', () => {
  const valida = {
    codigo: 'verano25', titulo: 'Descuento de verano', tipoDescuento: 'PORCENTAJE',
    valor: 15, fechaInicio: '2026-12-01', fechaFin: '2026-12-31',
  };

  test('acepta una promoción válida', () => {
    expect(validarPromocion(valida)).toEqual([]);
  });

  test('rechaza porcentaje mayor a 100', () => {
    expect(validarPromocion({ ...valida, valor: 120 })).toContain('Un porcentaje no puede superar 100');
  });

  test('rechaza fecha fin anterior a fecha inicio', () => {
    expect(validarPromocion({ ...valida, fechaFin: '2026-11-01' }))
      .toContain('La fecha fin no puede ser anterior a la de inicio');
  });
});

describe('validarUsuario y contraseñas', () => {
  test('exige contraseña de al menos 8 caracteres al crear', () => {
    const errores = validarUsuario({ nombre: 'Luis', email: 'luis@mail.com', password: '123', rolId: 3 });
    expect(errores).toContain('La contraseña debe tener al menos 8 caracteres');
  });

  test('al editar no exige contraseña', () => {
    expect(validarUsuario({ nombre: 'Luis', email: 'luis@mail.com', rolId: 3 }, { conPassword: false })).toEqual([]);
  });

  test('validarPassword rechaza claves cortas', () => {
    expect(validarPassword('corta')).toHaveLength(1);
    expect(validarPassword('Clave-segura-2026')).toEqual([]);
  });
});

describe('validarAtencion', () => {
  test('acepta una observación válida', () => {
    expect(validarAtencion({ clienteId: 3, tipo: 'OBSERVACION', texto: 'Pidió factura' })).toEqual([]);
  });

  test('rechaza un tipo que no existe', () => {
    expect(validarAtencion({ clienteId: 3, tipo: 'QUEJA', texto: 'Hola' })).toContain('Tipo de atención no válido');
  });

  test('valida el estado de una solicitud', () => {
    expect(validarEstadoAtencion('RESUELTO')).toEqual([]);
    expect(validarEstadoAtencion('CERRADO')).toHaveLength(1);
  });
});

describe('validarAsignacion', () => {
  test('rechaza listas vacías, no numéricas o demasiado grandes', () => {
    expect(validarAsignacion([])).toHaveLength(1);
    expect(validarAsignacion([1, 'x'])).toHaveLength(1);
    expect(validarAsignacion(Array.from({ length: 501 }, (_, i) => i + 1))).toHaveLength(1);
  });

  test('acepta una lista de ids válidos', () => {
    expect(validarAsignacion([1, 2, 3])).toEqual([]);
  });
});
