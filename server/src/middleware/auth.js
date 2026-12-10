const jwt = require('jsonwebtoken');
const { tienePermiso } = require('../permisos');

function autenticar(req, res, next) {
  const cabecera = req.headers.authorization || '';
  const token = cabecera.startsWith('Bearer ') ? cabecera.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Token requerido' });
  try {
    req.usuario = jwt.verify(token, process.env.JWT_SECRET);
    return next();
  } catch {
    return res.status(401).json({ error: 'Sesión inválida o vencida' });
  }
}

function requerirPermiso(permiso) {
  return [
    autenticar,
    (req, res, next) => {
      if (!tienePermiso(req.usuario.rol, permiso)) {
        return res.status(403).json({ error: 'No tiene permiso para esta acción' });
      }
      return next();
    },
  ];
}

module.exports = { autenticar, requerirPermiso };
