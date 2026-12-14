require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { conectarDB } = require('./database/baseAgroBPA');

// Cargar modelos para registrar asociaciones y sincronizar tablas
require('./models/usuarios');
require('./models/fincas');
require('./models/lotes');
require('./models/cultivos');
require('./models/ciclos_cultivo');
require('./models/alertas');
require('./models/actividades');
require('./models/labores_agricolas');

const alertasRoutes = require('./routes/alertas');
const actividadesRoutes = require('./routes/actividades');
const laboresRoutes = require('./routes/labores_agricolas');
const fincasRoutes = require('./routes/fincas');
const lotesRoutes = require('./routes/lotes');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    servicio: 'agroBPA-backend',
    estado: 'activo',
    timestamp: new Date().toISOString()
  });
});

app.use('/api/alertas', alertasRoutes);
app.use('/api/actividades', actividadesRoutes);
app.use('/api/labores-agricolas', laboresRoutes);
app.use('/api/fincas', fincasRoutes);
app.use('/api/lotes', lotesRoutes);

app.use((req, res) => {
  res.status(404).json({
    ok: false,
    message: `Ruta no encontrada: ${req.method} ${req.originalUrl}`
  });
});

app.use((err, req, res, next) => {
  console.error('[Error]', err);
  const status = err.statusCode || 500;
  res.status(status).json({
    ok: false,
    message: err.message || 'Error interno del servidor.'
  });
});

async function iniciarServidor() {
  try {
    await conectarDB();
    console.log('Base de datos conectada y sincronizada correctamente.');
    app.listen(PORT, () => {
      console.log(`Servidor agroBPA escuchando en http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Error al iniciar el servidor:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  iniciarServidor();
}

module.exports = app;
