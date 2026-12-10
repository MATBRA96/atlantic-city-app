require('dotenv').config();
const { crearApp } = require('./app');

if (!process.env.JWT_SECRET) {
  console.error('Falta JWT_SECRET en el archivo .env');
  process.exit(1);
}

const port = process.env.PORT || 4000;
crearApp().listen(port, () => console.log(`API Atlantic City en http://localhost:${port}`));
