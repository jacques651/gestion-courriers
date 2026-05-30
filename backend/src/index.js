const express = require('express');
const cors = require('cors');
const { Client } = require('pg');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const WebSocket = require('ws');

const app = express();
const PORT = 5000;
const JWT_SECRET = 'cabinet_secret_key_2025';

// Configuration multer pour l'upload des fichiers
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(__dirname, '../uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|pdf|doc|docx/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);
  
  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error('Seuls les fichiers PDF, DOC, DOCX, JPG, PNG sont autorisés'));
  }
};

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
  fileFilter: fileFilter
});

const db = new Client({
  host: 'localhost',
  port: 5432,
  user: 'postgres',
  password: '1234',
  database: 'courriers_db',
});

db.connect()
  .then(() => console.log('✅ Connecté à PostgreSQL'))
  .catch(err => console.error('❌ Erreur DB:', err.message));

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// ========== MIDDLEWARE ==========

function verifierToken(req, res, next) {
  const token = req.headers['authorization'];
  if (!token) return res.status(401).json({ error: 'Accès refusé' });

  try {
    const decoded = jwt.verify(token.replace('Bearer ', ''), JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Token invalide' });
  }
}

function verifierAdmin(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Accès réservé aux administrateurs' });
  }
  next();
}

// ========== ROUTES PUBLIQUES ==========

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Cabinet API fonctionne' });
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  
  try {
    const result = await db.query('SELECT * FROM utilisateur WHERE email = $1', [email]);
    const user = result.rows[0];
    
    if (!user || !user.actif) {
      return res.status(401).json({ error: 'Identifiants invalides' });
    }
    
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ error: 'Identifiants invalides' });
    }
    
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );
    
    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        nom: user.nom,
        prenom: user.prenom,
        role: user.role
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ========== ROUTES UTILISATEURS ==========

app.get('/api/users', verifierToken, async (req, res) => {
  try {
    const result = await db.query('SELECT id, email, nom, prenom, role, actif FROM utilisateur');
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ========== ROUTES ADMINISTRATION ==========

app.get('/api/admin/users', verifierToken, verifierAdmin, async (req, res) => {
  try {
    const result = await db.query('SELECT id, email, nom, prenom, role, actif, created_at FROM utilisateur ORDER BY created_at DESC');
    res.json(result.rows);
  } catch (error) {
    console.error('Erreur admin/users:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/admin/users', verifierToken, verifierAdmin, async (req, res) => {
  const { email, password, nom, prenom, role, telephone } = req.body;
  
  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await db.query(
      `INSERT INTO utilisateur (email, password, nom, prenom, role, telephone, actif)
       VALUES ($1, $2, $3, $4, $5, $6, true)
       RETURNING id, email, nom, prenom, role`,
      [email, hashedPassword, nom, prenom, role, telephone]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    if (error.code === '23505') {
      res.status(400).json({ error: 'Cet email existe déjà' });
    } else {
      console.error('Erreur admin/users POST:', error);
      res.status(500).json({ error: error.message });
    }
  }
});

app.put('/api/admin/users/:id', verifierToken, verifierAdmin, async (req, res) => {
  const { id } = req.params;
  const { email, nom, prenom, role, actif, telephone } = req.body;
  
  try {
    const result = await db.query(
      `UPDATE utilisateur 
       SET email = $1, nom = $2, prenom = $3, role = $4, actif = $5, telephone = $6, updated_at = NOW()
       WHERE id = $7
       RETURNING id, email, nom, prenom, role, actif`,
      [email, nom, prenom, role, actif, telephone, id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Utilisateur non trouvé' });
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Erreur admin/users PUT:', error);
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/admin/users/:id', verifierToken, verifierAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    if (parseInt(id) === req.user.id) {
      return res.status(400).json({ error: 'Vous ne pouvez pas supprimer votre propre compte' });
    }
    const result = await db.query('DELETE FROM utilisateur WHERE id = $1 RETURNING id', [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Utilisateur non trouvé' });
    res.json({ message: 'Utilisateur supprimé avec succès' });
  } catch (error) {
    console.error('Erreur admin/users DELETE:', error);
    res.status(500).json({ error: error.message });
  }
});

// ========== ROUTES COURRIERS ==========

app.post('/api/courriers', verifierToken, upload.single('piece_jointe'), async (req, res) => {
  const { type, confidential, expediteur, destinataire, objet, urgence, contenu, dossier_id } = req.body;
  
  try {
    const annee = new Date().getFullYear();
    const prefix = confidential === 'true' ? 'CONF-' : '';
    const typePrefix = type === 'ENT' ? 'ENT' : 'SOR';
    
    const countResult = await db.query(`SELECT COUNT(*) FROM courrier WHERE numero LIKE $1`, [`%${annee}%`]);
    const count = parseInt(countResult.rows[0].count) + 1;
    const numero = `${prefix}${typePrefix}-${annee}-${count.toString().padStart(3, '0')}`;
    
    let piece_jointe_url = null;
    if (req.file) piece_jointe_url = `/uploads/${req.file.filename}`;
    
    const result = await db.query(
      `INSERT INTO courrier (numero, type, confidential, expediteur, destinataire, objet, urgence, contenu, statut, dossier_id, created_by, piece_jointe_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'Nouveau', $9, $10, $11)
       RETURNING *`,
      [numero, type, confidential === 'true', expediteur, destinataire, objet, urgence, contenu, dossier_id || null, req.user.id, piece_jointe_url]
    );
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Erreur création courrier:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/courriers', verifierToken, async (req, res) => {
  try {
    let query = `SELECT c.*, u.nom as agent_nom, u.prenom as agent_prenom 
                 FROM courrier c
                 LEFT JOIN utilisateur u ON u.id = c.created_by
                 WHERE c.deleted_at IS NULL`;
    const params = [];
    let paramCount = 0;
    
    if (req.query.type) { paramCount++; params.push(req.query.type); query += ` AND c.type = $${paramCount}`; }
    if (req.query.urgence) { paramCount++; params.push(req.query.urgence); query += ` AND c.urgence = $${paramCount}`; }
    if (req.query.statut) { paramCount++; params.push(req.query.statut); query += ` AND c.statut = $${paramCount}`; }
    
    if (req.user.role !== 'admin' && req.user.role !== 'directeur') {
      query += ` AND (c.confidential = false OR ${req.user.id} = ANY(c.lu_par))`;
    }
    
    query += ' ORDER BY c.created_at DESC';
    const result = await db.query(query, params);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/courriers/:id/download', verifierToken, async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.query('SELECT piece_jointe_url FROM courrier WHERE id = $1 AND deleted_at IS NULL', [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Courrier non trouvé' });
    
    const pieceJointeUrl = result.rows[0].piece_jointe_url;
    if (!pieceJointeUrl) return res.status(404).json({ error: 'Aucune pièce jointe disponible' });
    
    const filePath = path.join(__dirname, '../', pieceJointeUrl);
    if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'Fichier non trouvé' });
    res.download(filePath);
  } catch (error) {
    console.error('Erreur téléchargement:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/courriers/:id', verifierToken, async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.query(`SELECT c.*, u.nom as agent_nom, u.prenom as agent_prenom
      FROM courrier c LEFT JOIN utilisateur u ON u.id = c.created_by
      WHERE c.id = $1 AND c.deleted_at IS NULL`, [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Courrier non trouvé' });
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/courriers/:id', verifierToken, upload.single('piece_jointe'), async (req, res) => {
  const { id } = req.params;
  const { type, confidential, expediteur, destinataire, objet, urgence, statut, contenu, dossier_id } = req.body;
  
  try {
    const checkResult = await db.query('SELECT * FROM courrier WHERE id = $1 AND deleted_at IS NULL', [id]);
    if (checkResult.rows.length === 0) return res.status(404).json({ error: 'Courrier non trouvé' });
    
    let piece_jointe_url = checkResult.rows[0].piece_jointe_url;
    if (req.file) {
      if (piece_jointe_url) {
        const oldFilePath = path.join(__dirname, '../', piece_jointe_url);
        if (fs.existsSync(oldFilePath)) fs.unlinkSync(oldFilePath);
      }
      piece_jointe_url = `/uploads/${req.file.filename}`;
    }
    
    const result = await db.query(
      `UPDATE courrier SET type = $1, confidential = $2, expediteur = $3, destinataire = $4, 
         objet = $5, urgence = $6, statut = $7, contenu = $8, dossier_id = $9, 
         piece_jointe_url = $10, updated_at = NOW()
       WHERE id = $11 AND deleted_at IS NULL RETURNING *`,
      [type, confidential === 'true', expediteur, destinataire, objet, urgence, statut, contenu, dossier_id, piece_jointe_url, id]
    );
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Erreur modification courrier:', error);
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/courriers/:id', verifierToken, verifierAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    const checkResult = await db.query('SELECT * FROM courrier WHERE id = $1 AND deleted_at IS NULL', [id]);
    if (checkResult.rows.length === 0) return res.status(404).json({ error: 'Courrier non trouvé' });
    
    const courrier = checkResult.rows[0];
    if (courrier.piece_jointe_url) {
      const filePath = path.join(__dirname, '../', courrier.piece_jointe_url);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }
    await db.query('UPDATE courrier SET deleted_at = NOW() WHERE id = $1', [id]);
    res.json({ message: 'Courrier supprimé avec succès' });
  } catch (error) {
    console.error('Erreur suppression courrier:', error);
    res.status(500).json({ error: error.message });
  }
});

// ========== ROUTES DOSSIERS ==========

app.post('/api/dossiers', verifierToken, async (req, res) => {
  const { titre, description, categorie, priorite, statut, date_echeance } = req.body;
  try {
    const annee = new Date().getFullYear();
    const resultCount = await db.query('SELECT COUNT(*) FROM dossier WHERE EXTRACT(YEAR FROM created_at) = $1 AND deleted_at IS NULL', [annee]);
    const count = parseInt(resultCount.rows[0].count) + 1;
    const numero = `DOS-${annee}-${count.toString().padStart(3, '0')}`;
    const result = await db.query(
      `INSERT INTO dossier (numero, titre, description, categorie, priorite, statut, date_echeance, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [numero, titre, description, categorie, priorite || 'Normale', statut || 'Nouveau', date_echeance, req.user.id]
    );
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/dossiers', verifierToken, async (req, res) => {
  try {
    const result = await db.query(`
      SELECT d.*, COUNT(DISTINCT c.id) as nb_courriers, u.nom as agent_nom, u.prenom as agent_prenom
      FROM dossier d
      LEFT JOIN courrier c ON c.dossier_id = d.id AND c.deleted_at IS NULL
      LEFT JOIN utilisateur u ON u.id = d.created_by
      WHERE d.deleted_at IS NULL
      GROUP BY d.id, u.nom, u.prenom
      ORDER BY d.created_at DESC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/dossiers/:id', verifierToken, async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.query(`
      SELECT d.*, COALESCE(json_agg(c.*) FILTER (WHERE c.id IS NOT NULL), '[]') as courriers,
             u.nom as agent_nom, u.prenom as agent_prenom
      FROM dossier d
      LEFT JOIN courrier c ON c.dossier_id = d.id AND c.deleted_at IS NULL
      LEFT JOIN utilisateur u ON u.id = d.created_by
      WHERE d.id = $1 AND d.deleted_at IS NULL
      GROUP BY d.id, u.nom, u.prenom
    `, [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Dossier non trouvé' });
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/dossiers/:id', verifierToken, async (req, res) => {
  const { id } = req.params;
  const { titre, description, categorie, priorite, statut, date_echeance } = req.body;
  try {
    const checkResult = await db.query('SELECT * FROM dossier WHERE id = $1 AND deleted_at IS NULL', [id]);
    if (checkResult.rows.length === 0) return res.status(404).json({ error: 'Dossier non trouvé' });
    const result = await db.query(
      `UPDATE dossier SET titre = $1, description = $2, categorie = $3, priorite = $4, 
         statut = $5, date_echeance = $6, updated_at = NOW()
       WHERE id = $7 AND deleted_at IS NULL RETURNING *`,
      [titre, description, categorie, priorite, statut, date_echeance, id]
    );
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/dossiers/:id', verifierToken, verifierAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    const checkResult = await db.query('SELECT * FROM dossier WHERE id = $1 AND deleted_at IS NULL', [id]);
    if (checkResult.rows.length === 0) return res.status(404).json({ error: 'Dossier non trouvé' });
    await db.query('UPDATE dossier SET deleted_at = NOW() WHERE id = $1', [id]);
    await db.query('UPDATE courrier SET dossier_id = NULL WHERE dossier_id = $1', [id]);
    res.json({ message: 'Dossier supprimé avec succès' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ========== ROUTES RENDEZ-VOUS ==========

app.post('/api/rendez-vous', verifierToken, async (req, res) => {
  const { titre, description, type, statut, priorite, date_debut, date_fin, lieu, motif, notes, personne_id } = req.body;
  try {
    const annee = new Date().getFullYear();
    const resultCount = await db.query('SELECT COUNT(*) FROM rendez_vous WHERE EXTRACT(YEAR FROM created_at) = $1', [annee]);
    const count = parseInt(resultCount.rows[0].count) + 1;
    const reference = `RDV-${annee}-${count.toString().padStart(3, '0')}`;
    
    const result = await db.query(
      `INSERT INTO rendez_vous (reference, titre, description, type, statut, priorite, date_debut, date_fin, lieu, motif, notes, personne_id, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
       RETURNING *`,
      [reference, titre, description, type, statut || 'programme', priorite || 'Normale', date_debut, date_fin, lieu, motif, notes, personne_id || null, req.user.id]
    );
    
    // Créer une notification
    const usersToNotify = await db.query(`SELECT id FROM utilisateur WHERE role IN ('admin', 'directeur') AND actif = true`);
    for (const user of usersToNotify.rows) {
      await createNotification(
        user.id, 'rendez_vous', result.rows[0].id,
        `Nouveau rendez-vous: ${titre}`,
        `${type} prévu le ${new Date(date_debut).toLocaleDateString('fr-FR')}`,
        priorite === 'Haute' ? 'Haute' : 'Normale',
        `/rendezvous/${result.rows[0].id}`
      );
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Erreur création rendez-vous:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/rendez-vous', verifierToken, async (req, res) => {
  try {
    const result = await db.query(`
      SELECT r.*, p.nom as personne_nom, p.prenom as personne_prenom, p.civilite as personne_civilite,
             p.fonction as personne_fonction, p.structure as personne_structure,
             p.email as personne_email, p.telephone as personne_telephone,
             u.nom as created_nom, u.prenom as created_prenom
      FROM rendez_vous r
      LEFT JOIN personnes p ON p.id = r.personne_id AND p.deleted_at IS NULL
      LEFT JOIN utilisateur u ON u.id = r.created_by
      WHERE r.deleted_at IS NULL
      ORDER BY r.date_debut DESC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/rendez-vous/:id', verifierToken, async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.query('SELECT * FROM rendez_vous WHERE id = $1 AND deleted_at IS NULL', [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Rendez-vous non trouvé' });
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/rendez-vous/:id', verifierToken, async (req, res) => {
  const { id } = req.params;
  const { titre, description, type, statut, priorite, date_debut, date_fin, lieu, motif, notes, personne_id } = req.body;
  try {
    const result = await db.query(
      `UPDATE rendez_vous SET titre = $1, description = $2, type = $3, statut = $4, priorite = $5,
         date_debut = $6, date_fin = $7, lieu = $8, motif = $9, notes = $10, personne_id = $11, updated_at = NOW()
       WHERE id = $12 AND deleted_at IS NULL RETURNING *`,
      [titre, description, type, statut, priorite, date_debut, date_fin, lieu, motif, notes, personne_id, id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Rendez-vous non trouvé' });
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/rendez-vous/:id', verifierToken, verifierAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    await db.query('UPDATE rendez_vous SET deleted_at = NOW() WHERE id = $1', [id]);
    res.json({ message: 'Rendez-vous supprimé' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ========== ROUTES PERSONNES ==========

app.post('/api/personnes', verifierToken, async (req, res) => {
  const { civilite, nom, prenom, fonction, structure, email, telephone, adresse, notes } = req.body;
  try {
    const result = await db.query(
      `INSERT INTO personnes (civilite, nom, prenom, fonction, structure, email, telephone, adresse, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
      [civilite, nom, prenom, fonction, structure, email, telephone, adresse, notes]
    );
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/personnes', verifierToken, async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM personnes WHERE deleted_at IS NULL ORDER BY nom ASC');
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/personnes/:id', verifierToken, async (req, res) => {
  const { id } = req.params;
  const { civilite, nom, prenom, fonction, structure, email, telephone, adresse, notes } = req.body;
  try {
    const result = await db.query(
      `UPDATE personnes SET civilite = $1, nom = $2, prenom = $3, fonction = $4, structure = $5,
         email = $6, telephone = $7, adresse = $8, notes = $9, updated_at = NOW()
       WHERE id = $10 RETURNING *`,
      [civilite, nom, prenom, fonction, structure, email, telephone, adresse, notes, id]
    );
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/personnes/:id', verifierToken, verifierAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    await db.query('UPDATE personnes SET deleted_at = NOW() WHERE id = $1', [id]);
    res.json({ message: 'Personne supprimée' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ========== ROUTES HISTORIQUE (AUDIT) ==========

app.get('/api/historique', verifierToken, verifierAdmin, async (req, res) => {
  try {
    const result = await db.query(`
      SELECT h.*, u.email, u.nom, u.prenom
      FROM historique h
      LEFT JOIN utilisateur u ON u.id = h.utilisateur_id
      ORDER BY h.timestamp DESC
      LIMIT 100
    `);
    res.json(result.rows);
  } catch (error) {
    console.error('Erreur historique:', error);
    res.status(500).json({ error: error.message });
  }
});

// ========== ROUTES NOTIFICATIONS ==========

// WebSocket pour notifications en temps réel
const wss = new WebSocket.Server({ port: 5002 });
const clients = new Map();

wss.on('connection', (ws, req) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const token = url.searchParams.get('token');
  
  if (token) {
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      clients.set(decoded.id, ws);
      ws.on('close', () => clients.delete(decoded.id));
    } catch (error) {
      ws.close();
    }
  }
});

function sendRealtimeNotification(userId, notification) {
  const client = clients.get(userId);
  if (client && client.readyState === WebSocket.OPEN) {
    client.send(JSON.stringify({ type: 'notification', notification }));
  }
}

async function createNotification(utilisateurId, type, referenceId, titre, message, priorite = 'Normale', actionUrl = null) {
  try {
    const result = await db.query(
      `INSERT INTO notifications (utilisateur_id, type, reference_id, titre, message, priorite, action_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [utilisateurId, type, referenceId, titre, message, priorite, actionUrl]
    );
    const notification = result.rows[0];
    sendRealtimeNotification(utilisateurId, notification);
    return notification;
  } catch (error) {
    console.error('Erreur création notification:', error);
    return null;
  }
}

app.get('/api/notifications', verifierToken, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT * FROM notifications WHERE utilisateur_id = $1 ORDER BY date_creation DESC LIMIT 50`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/notifications/:id/read', verifierToken, async (req, res) => {
  const { id } = req.params;
  try {
    await db.query(
      `UPDATE notifications SET est_lu = true, est_lu_date = NOW() WHERE id = $1 AND utilisateur_id = $2`,
      [id, req.user.id]
    );
    res.json({ message: 'Notification marquée comme lue' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/notifications/read-all', verifierToken, async (req, res) => {
  try {
    await db.query(
      `UPDATE notifications SET est_lu = true, est_lu_date = NOW() WHERE utilisateur_id = $1 AND est_lu = false`,
      [req.user.id]
    );
    res.json({ message: 'Toutes les notifications marquées comme lues' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/notifications/:id', verifierToken, async (req, res) => {
  const { id } = req.params;
  try {
    await db.query(`DELETE FROM notifications WHERE id = $1 AND utilisateur_id = $2`, [id, req.user.id]);
    res.json({ message: 'Notification supprimée' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/notifications/unread/count', verifierToken, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT COUNT(*) FROM notifications WHERE utilisateur_id = $1 AND est_lu = false`,
      [req.user.id]
    );
    res.json({ count: parseInt(result.rows[0].count) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/notifications/preferences', verifierToken, async (req, res) => {
  try {
    const result = await db.query(`SELECT * FROM preferences_notifications WHERE utilisateur_id = $1`, [req.user.id]);
    if (result.rows.length === 0) {
      const defaultPrefs = await db.query(
        `INSERT INTO preferences_notifications (utilisateur_id) VALUES ($1) RETURNING *`,
        [req.user.id]
      );
      return res.json(defaultPrefs.rows[0]);
    }
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/notifications/preferences', verifierToken, async (req, res) => {
  const { notifications_courriers, notifications_dossiers, notifications_rendez_vous, notifications_system, notification_email, notification_push, sound_enabled, desktop_notifications } = req.body;
  try {
    const result = await db.query(
      `UPDATE preferences_notifications 
       SET notifications_courriers = $1, notifications_dossiers = $2, notifications_rendez_vous = $3,
           notifications_system = $4, notification_email = $5, notification_push = $6,
           sound_enabled = $7, desktop_notifications = $8, updated_at = NOW()
       WHERE utilisateur_id = $9 RETURNING *`,
      [notifications_courriers, notifications_dossiers, notifications_rendez_vous, notifications_system, notification_email, notification_push, sound_enabled, desktop_notifications, req.user.id]
    );
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ========== DÉMARRAGE DU SERVEUR ==========

app.listen(PORT, () => {
  console.log(`\n🚀 Serveur démarré sur http://localhost:${PORT}`);
  console.log(`📊 Health: http://localhost:${PORT}/api/health`);
  console.log(`🔐 Login: POST http://localhost:${PORT}/api/auth/login`);
  console.log(`📝 API protégée: nécessite token Bearer\n`);
  console.log(`🔔 WebSocket sur le port 5002 pour les notifications\n`);
});