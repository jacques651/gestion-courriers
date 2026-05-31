const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../config/database');
const { verifierToken, verifierAdmin } = require('../middleware/auth');
const { logAudit } = require('../utils/logger');

const router = express.Router();

// ========== ROUTES DE BASE ==========

// GET - Liste des utilisateurs (pour tout le monde)
router.get('/', verifierToken, async (req, res) => {
  try {
    const result = await db.query('SELECT id, email, nom, prenom, role, actif FROM utilisateur');
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ========== ROUTES ADMIN (sans le /users dans le chemin) ==========

// GET - Admin - Liste complète
router.get('/admin', verifierToken, verifierAdmin, async (req, res) => {
  try {
    const result = await db.query('SELECT id, email, nom, prenom, role, actif, telephone, created_at FROM utilisateur ORDER BY created_at DESC');
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST - Admin - Créer un utilisateur
router.post('/admin', verifierToken, verifierAdmin, async (req, res) => {
  const { email, password, nom, prenom, role, telephone, actif } = req.body;
  
  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await db.query(
      `INSERT INTO utilisateur (email, password, nom, prenom, role, telephone, actif)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, email, nom, prenom, role, actif`,
      [email, hashedPassword, nom, prenom, role, telephone, actif !== undefined ? actif : true]
    );
    
    await logAudit(req.user.id, 'CREATE', 'utilisateur', result.rows[0].id, 
      `Création de l'utilisateur ${email}`, null, result.rows[0], req);
    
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

// PUT - Admin - Modifier un utilisateur
router.put('/admin/:id', verifierToken, verifierAdmin, async (req, res) => {
  const { id } = req.params;
  const { email, nom, prenom, role, actif, telephone } = req.body;
  
  try {
    const oldUser = await db.query('SELECT * FROM utilisateur WHERE id = $1', [id]);
    
    const result = await db.query(
      `UPDATE utilisateur 
       SET email = $1, nom = $2, prenom = $3, role = $4, actif = $5, telephone = $6, updated_at = NOW()
       WHERE id = $7
       RETURNING id, email, nom, prenom, role, actif`,
      [email, nom, prenom, role, actif, telephone, id]
    );
    
    if (result.rows.length === 0) return res.status(404).json({ error: 'Utilisateur non trouvé' });
    
    await logAudit(req.user.id, 'UPDATE', 'utilisateur', id, 
      `Modification de l'utilisateur ${email}`, oldUser.rows[0], result.rows[0], req);
    
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE - Admin - Supprimer un utilisateur
router.delete('/admin/:id', verifierToken, verifierAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    if (parseInt(id) === req.user.id) {
      return res.status(400).json({ error: 'Vous ne pouvez pas supprimer votre propre compte' });
    }
    
    const oldUser = await db.query('SELECT * FROM utilisateur WHERE id = $1', [id]);
    const result = await db.query('DELETE FROM utilisateur WHERE id = $1 RETURNING id', [id]);
    
    if (result.rows.length === 0) return res.status(404).json({ error: 'Utilisateur non trouvé' });
    
    await logAudit(req.user.id, 'DELETE', 'utilisateur', id, 
      `Suppression de l'utilisateur ${oldUser.rows[0].email}`, oldUser.rows[0], null, req);
    
    res.json({ message: 'Utilisateur supprimé avec succès' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ========== ROUTES ADMIN (avec /users dans le chemin - pour compatibilité frontend) ==========

// GET - Admin - Liste complète (alias)
router.get('/admin/users', verifierToken, verifierAdmin, async (req, res) => {
  try {
    const result = await db.query('SELECT id, email, nom, prenom, role, actif, telephone, created_at FROM utilisateur ORDER BY created_at DESC');
    res.json(result.rows);
  } catch (error) {
    console.error('Erreur admin/users:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST - Admin - Créer un utilisateur (alias)
router.post('/admin/users', verifierToken, verifierAdmin, async (req, res) => {
  const { email, password, nom, prenom, role, telephone, actif } = req.body;
  
  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await db.query(
      `INSERT INTO utilisateur (email, password, nom, prenom, role, telephone, actif)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, email, nom, prenom, role, actif`,
      [email, hashedPassword, nom, prenom, role, telephone, actif !== undefined ? actif : true]
    );
    
    await logAudit(req.user.id, 'CREATE', 'utilisateur', result.rows[0].id, 
      `Création de l'utilisateur ${email}`, null, result.rows[0], req);
    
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

// PUT - Admin - Modifier un utilisateur (alias)
router.put('/admin/users/:id', verifierToken, verifierAdmin, async (req, res) => {
  const { id } = req.params;
  const { email, nom, prenom, role, actif, telephone } = req.body;
  
  try {
    const oldUser = await db.query('SELECT * FROM utilisateur WHERE id = $1', [id]);
    
    const result = await db.query(
      `UPDATE utilisateur 
       SET email = $1, nom = $2, prenom = $3, role = $4, actif = $5, telephone = $6, updated_at = NOW()
       WHERE id = $7
       RETURNING id, email, nom, prenom, role, actif`,
      [email, nom, prenom, role, actif, telephone, id]
    );
    
    if (result.rows.length === 0) return res.status(404).json({ error: 'Utilisateur non trouvé' });
    
    await logAudit(req.user.id, 'UPDATE', 'utilisateur', id, 
      `Modification de l'utilisateur ${email}`, oldUser.rows[0], result.rows[0], req);
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Erreur admin/users PUT:', error);
    res.status(500).json({ error: error.message });
  }
});

// DELETE - Admin - Supprimer un utilisateur (alias)
router.delete('/admin/users/:id', verifierToken, verifierAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    if (parseInt(id) === req.user.id) {
      return res.status(400).json({ error: 'Vous ne pouvez pas supprimer votre propre compte' });
    }
    
    const oldUser = await db.query('SELECT * FROM utilisateur WHERE id = $1', [id]);
    const result = await db.query('DELETE FROM utilisateur WHERE id = $1 RETURNING id', [id]);
    
    if (result.rows.length === 0) return res.status(404).json({ error: 'Utilisateur non trouvé' });
    
    await logAudit(req.user.id, 'DELETE', 'utilisateur', id, 
      `Suppression de l'utilisateur ${oldUser.rows[0].email}`, oldUser.rows[0], null, req);
    
    res.json({ message: 'Utilisateur supprimé avec succès' });
  } catch (error) {
    console.error('Erreur admin/users DELETE:', error);
    res.status(500).json({ error: error.message });
  }
});

// ========== ROUTES PERMISSIONS ==========

// PUT - Admin - Mettre à jour les permissions d'un utilisateur
router.put('/admin/users/:userId/permissions', verifierToken, verifierAdmin, async (req, res) => {
  const { userId } = req.params;
  const { permissions } = req.body;
  
  try {
    // Créer la table si elle n'existe pas
    await db.query(`
      CREATE TABLE IF NOT EXISTS user_permissions (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES utilisateur(id) ON DELETE CASCADE,
        fonctionnalite VARCHAR(50) NOT NULL,
        lecture BOOLEAN DEFAULT false,
        ecriture BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT NOW(),
        UNIQUE(user_id, fonctionnalite)
      )
    `);
    
    // Supprimer les anciennes permissions
    await db.query('DELETE FROM user_permissions WHERE user_id = $1', [userId]);
    
    // Ajouter les nouvelles permissions
    for (const perm of permissions) {
      await db.query(
        `INSERT INTO user_permissions (user_id, fonctionnalite, lecture, ecriture) 
         VALUES ($1, $2, $3, $4)`,
        [userId, perm.fonctionnalite, perm.lecture, perm.ecriture]
      );
    }
    
    await logAudit(req.user.id, 'UPDATE', 'permissions', userId, 
      `Mise à jour des permissions pour l'utilisateur ${userId}`, null, { permissions }, req);
    
    res.json({ message: 'Permissions mises à jour avec succès' });
  } catch (error) {
    console.error('Erreur permissions:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET - Admin - Récupérer les permissions d'un utilisateur
router.get('/admin/users/:userId/permissions', verifierToken, verifierAdmin, async (req, res) => {
  const { userId } = req.params;
  
  try {
    // Créer la table si elle n'existe pas
    await db.query(`
      CREATE TABLE IF NOT EXISTS user_permissions (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES utilisateur(id) ON DELETE CASCADE,
        fonctionnalite VARCHAR(50) NOT NULL,
        lecture BOOLEAN DEFAULT false,
        ecriture BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT NOW(),
        UNIQUE(user_id, fonctionnalite)
      )
    `);
    
    const result = await db.query(
      'SELECT fonctionnalite, lecture, ecriture FROM user_permissions WHERE user_id = $1',
      [userId]
    );
    
    res.json(result.rows);
  } catch (error) {
    console.error('Erreur récupération permissions:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;