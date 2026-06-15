require('dotenv').config();

// Valores por defecto si no existe el archivo .env
process.env.JWT_SECRET = process.env.JWT_SECRET || 'secreto_por_defecto_cambiar_en_produccion';
process.env.JWT_EXPIRES = process.env.JWT_EXPIRES || '2h';

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const path = require('path');

require('./config/database'); // inicializa esquema
const { apiLimiter } = require('./middleware/rateLimit');

const authRoutes = require('./routes/authRoutes');
const eventoRoutes = require('./routes/eventoRoutes');
const ticketRoutes = require('./routes/ticketRoutes');

const app = express();

// --- Seguridad OWASP (Unidad 9) ---
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "https://unpkg.com", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      connectSrc: ["'self'"],
      imgSrc: ["'self'", "data:"],
    },
  },
}));
app.use(cors());
app.use(express.json({ limit: '10kb' }));
app.use('/api/', apiLimiter);

// --- Frontend estatico ---
app.use(express.static(path.join(__dirname, '..', 'public')));

// --- API ---
app.use('/api/auth', authRoutes);
app.use('/api/eventos', eventoRoutes);
app.use('/api/tickets', ticketRoutes);

app.get('/api/health', (req, res) => res.json({ status: 'ok', ts: new Date() }));

app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'Ruta no encontrada' });
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

const PORT = process.env.PORT || 3000;
if (require.main === module) {
  // Auto-seed: si no hay usuarios crea los datos de prueba automaticamente
  const Usuario = require('./models/Usuario');
  if (!Usuario.porEmail('admin@eventos.com')) {
    console.log('  Inicializando datos de prueba...');
    require('child_process').execSync('node ' + path.join(__dirname, 'seed.js'), { stdio: 'inherit' });
  }

  app.listen(PORT, () => {
    console.log(`\n  Servidor en http://localhost:${PORT}`);
    console.log(`  Frontend:   http://localhost:${PORT}`);
    console.log(`  API health: http://localhost:${PORT}/api/health\n`);
  });
}

module.exports = app;
