const express = require('express');
const db = require('../config/database');
const { verifierToken, verifierAdmin } = require('../middleware/auth');
const { logAudit } = require('../utils/logger');

const router = express.Router();

// GET - Liste des dossiers
router.get('/', verifierToken, async (req, res) => {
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

// GET - Détail d'un dossier
router.get('/:id', verifierToken, async (req, res) => {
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

// POST - Créer un dossier
router.post('/', verifierToken, async (req, res) => {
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
    
    await logAudit(req.user.id, 'CREATE', 'dossier', result.rows[0].id, 
      `Création du dossier ${numero}`, null, result.rows[0], req);
    
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT - Modifier un dossier
router.put('/:id', verifierToken, async (req, res) => {
  const { id } = req.params;
  const { titre, description, categorie, priorite, statut, date_echeance } = req.body;
  try {
    const oldDossier = await db.query('SELECT * FROM dossier WHERE id = $1 AND deleted_at IS NULL', [id]);
    if (oldDossier.rows.length === 0) return res.status(404).json({ error: 'Dossier non trouvé' });
    
    const result = await db.query(
      `UPDATE dossier SET titre = $1, description = $2, categorie = $3, priorite = $4, 
         statut = $5, date_echeance = $6, updated_at = NOW()
       WHERE id = $7 AND deleted_at IS NULL RETURNING *`,
      [titre, description, categorie, priorite, statut, date_echeance, id]
    );
    
    await logAudit(req.user.id, 'UPDATE', 'dossier', id, 
      `Modification du dossier ${oldDossier.rows[0].numero}`, oldDossier.rows[0], result.rows[0], req);
    
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE - Supprimer un dossier
router.delete('/:id', verifierToken, verifierAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    const oldDossier = await db.query('SELECT * FROM dossier WHERE id = $1 AND deleted_at IS NULL', [id]);
    if (oldDossier.rows.length === 0) return res.status(404).json({ error: 'Dossier non trouvé' });
    
    await db.query('UPDATE dossier SET deleted_at = NOW() WHERE id = $1', [id]);
    await db.query('UPDATE courrier SET dossier_id = NULL WHERE dossier_id = $1', [id]);
    
    await logAudit(req.user.id, 'DELETE', 'dossier', id, 
      `Suppression du dossier ${oldDossier.rows[0].numero}`, oldDossier.rows[0], null, req);
    
    res.json({ message: 'Dossier supprimé avec succès' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;