// Pruebas de integración de rutas, autenticación y permisos.
// La capa de base de datos se reemplaza por un doble (mock) para ejecutar sin SQL Server.
process.env.JWT_SECRET = 'test-secret';

jest.mock('../../src/db', () => ({ query: jest.fn() }));

const request = require('supertest');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../../src/db');
const { crearApp } = require('../../src/app');

const app = crearApp();
const tokenDe = (rol) => jwt.sign({ sub: 1, nombre: 'Test', rol }, process.env.JWT_SECRET);
const vacio = { recordset: [], rowsAffected: [0] };

beforeEach(() => {
  db.query.mockReset();
  db.query.mockResolvedValue(vacio); // auditoría y consultas no configuradas
});

describe('Autenticación', () => {
  test('login correcto devuelve token y permisos del rol', async () => {
    const hash = bcrypt.hashSync('clave-segura', 4);
    db.query.mockResolvedValueOnce({
      recordset: [{ UsuarioID: 1, Nombre: 'Ana', Email: 'ana@mail.com', PasswordHash: hash, Activo: true, Rol: 'Administrador' }],
    });
    const res = await request(app).post('/api/auth/login').send({ email: 'ana@mail.com', password: 'clave-segura' });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
    expect(res.body.usuario.permisos).toContain('usuarios:administrar');
  });

  test('contraseña incorrecta responde 401', async () => {
    const hash = bcrypt.hashSync('otra', 4);
    db.query.mockResolvedValueOnce({
      recordset: [{ UsuarioID: 1, Nombre: 'Ana', Email: 'ana@mail.com', PasswordHash: hash, Activo: true, Rol: 'Administrador' }],
    });
    const res = await request(app).post('/api/auth/login').send({ email: 'ana@mail.com', password: 'mala' });
    expect(res.status).toBe(401);
  });

  test('ruta protegida sin token responde 401', async () => {
    const res = await request(app).get('/api/clientes');
    expect(res.status).toBe(401);
  });
});

describe('Permisos por rol', () => {
  test('Consulta no puede crear clientes (403)', async () => {
    const res = await request(app)
      .post('/api/clientes')
      .set('Authorization', `Bearer ${tokenDe('Consulta')}`)
      .send({ nombres: 'Juan', documento: '87654321', categoriaId: 1 });
    expect(res.status).toBe(403);
  });

  test('Vendedor no puede desactivar clientes (403)', async () => {
    const res = await request(app)
      .delete('/api/clientes/5')
      .set('Authorization', `Bearer ${tokenDe('Vendedor')}`);
    expect(res.status).toBe(403);
  });
});

describe('Clientes', () => {
  test('crear cliente válido responde 201', async () => {
    db.query
      .mockResolvedValueOnce(vacio)                                   // sin duplicados
      .mockResolvedValueOnce({ recordset: [{ ClienteID: 7 }] });      // inserción
    const res = await request(app)
      .post('/api/clientes')
      .set('Authorization', `Bearer ${tokenDe('Vendedor')}`)
      .send({ nombres: 'Juan', documento: '87654321', categoriaId: 2 });
    expect(res.status).toBe(201);
    expect(res.body.id).toBe(7);
  });

  test('crear cliente duplicado responde 409', async () => {
    db.query.mockResolvedValueOnce({ recordset: [{ ClienteID: 3 }] });
    const res = await request(app)
      .post('/api/clientes')
      .set('Authorization', `Bearer ${tokenDe('Vendedor')}`)
      .send({ nombres: 'Juan', documento: '87654321', categoriaId: 2 });
    expect(res.status).toBe(409);
  });

  test('datos inválidos responden 400 con detalle de errores', async () => {
    const res = await request(app)
      .post('/api/clientes')
      .set('Authorization', `Bearer ${tokenDe('Vendedor')}`)
      .send({ nombres: 'J', documento: 'x', categoriaId: 1 });
    expect(res.status).toBe(400);
    expect(res.body.errores.length).toBeGreaterThan(0);
  });

  test('listado responde con paginación', async () => {
    db.query.mockResolvedValueOnce({
      recordset: [{ ClienteID: 1, Nombres: 'Ana', Total: 1 }],
    });
    const res = await request(app)
      .get('/api/clientes?q=ana&page=1&pageSize=10')
      .set('Authorization', `Bearer ${tokenDe('Consulta')}`);
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(1);
    expect(res.body.data[0]).not.toHaveProperty('Total');
  });
});

describe('Promociones', () => {
  test('asignar a promoción inexistente responde 404', async () => {
    db.query.mockResolvedValueOnce(vacio);
    const res = await request(app)
      .post('/api/promociones/99/asignar')
      .set('Authorization', `Bearer ${tokenDe('Marketing')}`)
      .send({ clienteIds: [1, 2] });
    expect(res.status).toBe(404);
  });
});

describe('Rol Usuario y perfil', () => {
  test('el rol Usuario no puede listar clientes (403)', async () => {
    const res = await request(app).get('/api/clientes').set('Authorization', `Bearer ${tokenDe('Usuario')}`);
    expect(res.status).toBe(403);
  });

  test('el rol Usuario sí puede consultar su perfil (200)', async () => {
    db.query.mockResolvedValueOnce({ recordset: [{ UsuarioID: 1, Nombre: 'Luis', Email: 'l@mail.com', Rol: 'Usuario' }] });
    const res = await request(app).get('/api/perfil').set('Authorization', `Bearer ${tokenDe('Usuario')}`);
    expect(res.status).toBe(200);
  });
});

describe('Administración de usuarios', () => {
  test('Gerente no puede gestionar usuarios (403)', async () => {
    const res = await request(app).get('/api/usuarios').set('Authorization', `Bearer ${tokenDe('Gerente')}`);
    expect(res.status).toBe(403);
  });

  test('Administrador puede listar usuarios (200)', async () => {
    db.query.mockResolvedValueOnce({ recordset: [{ UsuarioID: 1, Nombre: 'Ana', Activo: true, Rol: 'Administrador' }] });
    const res = await request(app).get('/api/usuarios').set('Authorization', `Bearer ${tokenDe('Administrador')}`);
    expect(res.status).toBe(200);
  });
});
