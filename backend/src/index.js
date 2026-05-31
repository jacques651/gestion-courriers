const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const http = require('http');
const db = require('./config/database');
const { configureSocket } = require('./config/socket');

// Import des routes
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const courrierRoutes = require('./routes/courriers');
const dossierRoutes = require('./routes/dossiers');
const rendezvousRoutes = require('./routes/rendezvous');
const personneRoutes = require('./routes/personnes');
const affectationRoutes = require('./routes/affectation');
const workflowRoutes = require('./routes/workflow');
const notificationRoutes = require('./routes/notifications');
const dashboardRoutes = require('./routes/dashboard');
const statistiqueRoutes = require('./routes/statistiques');
const rechercheRoutes = require('./routes/recherche');
const auditRoutes = require('./routes/audit');
const versionRoutes = require('./routes/versions');  // ← AJOUTER CETTE LIGNE

const app = express();
const PORT = 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Créer le dossier uploads
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/courriers', courrierRoutes);
app.use('/api/dossiers', dossierRoutes);
app.use('/api/rendez-vous', rendezvousRoutes);
app.use('/api/personnes', personneRoutes);
app.use('/api', affectationRoutes);
app.use('/api', workflowRoutes);
app.use('/api', notificationRoutes);
app.use('/api', dashboardRoutes);
app.use('/api', statistiqueRoutes);
app.use('/api', rechercheRoutes);
app.use('/api', auditRoutes);
app.use('/api', versionRoutes);  // ← AJOUTER CETTE LIGNE

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Cabinet API fonctionne' });
});

// Serveur HTTP + Socket.IO
const server = http.createServer(app);
configureSocket(server);

server.listen(PORT, () => {
  console.log(`\n🚀 Serveur démarré sur http://localhost:${PORT}`);
  console.log(`🔌 WebSocket Socket.IO actif`);
  console.log(`📊 Health: http://localhost:${PORT}/api/health`);
  console.log(`🔐 Login: POST http://localhost:${PORT}/api/auth/login\n`);
});

module.exports = app;