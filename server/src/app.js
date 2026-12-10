const express = require('express');
const helmet = require('helmet');
const cors = require('cors');

const authRoutes = require('./routes/auth');
const clientesRoutes = require('./routes/clientes');
const atencionRoutes = require('./routes/atencion');
const promocionesRoutes = require('./routes/promociones');
const usuariosRoutes = require('./routes/usuarios');
const perfilRoutes = require('./routes/perfil');
const reportesRoutes = require('./routes/reportes');
const auditoriaRoutes = require('./routes/auditoria');
const categoriasRoutes = require('./routes/catalogos');

function crearApp() {
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : false }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/salud', (_req, res) => res.json({ ok: true }));
  app.use('/api/auth', authRoutes);
  app.use('/api/clientes', clientesRoutes);
  app.use('/api/atencion', atencionRoutes);
  app.use('/api/promociones', promocionesRoutes);
  app.use('/api/usuarios', usuariosRoutes);
  app.use('/api/perfil', perfilRoutes);
  app.use('/api/reportes', reportesRoutes);
  app.use('/api/auditoria', auditoriaRoutes);
  app.use('/api/categorias', categoriasRoutes);

  app.use((_req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));

  // 2627 / 2601 = violación de restricción única en SQL Server
  app.use((err, _req, res, _next) => {
    if (err.number === 2627 || err.number === 2601) {
      return res.status(409).json({ error: 'Registro duplicado' });
    }
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'JSON no válido' });
    }
    console.error(err);
    return res.status(500).json({ error: 'Error interno del servidor' });
  });

  return app;
}

module.exports = { crearApp };
