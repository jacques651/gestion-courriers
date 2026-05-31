const express = require('express');
const db = require('../config/database');
const { verifierToken, verifierAdmin } = require('../middleware/auth');
const { logAudit } = require('../utils/logger');

const router = express.Router();

// GET - Liste des personnes
router.get('/', verifierToken, async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM personnes WHERE deleted_at IS NULL ORDER BY nom ASC');
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST - Créer une personne
router.post('/', verifierToken, async (req, res) => {
  const { civilite, nom, prenom, fonction, structure, email, telephone, adresse, notes } = req.body;
  try {
    const result = await db.query(
      `INSERT INTO personnes (civilite, nom, prenom, fonction, structure, email, telephone, adresse, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
      [civilite, nom, prenom, fonction, structure, email, telephone, adresse, notes]
    );
    
    await logAudit(req.user.id, 'CREATE', 'personne', result.rows[0].id, 
      `Création de la personne ${civilite} ${prenom} ${nom}`, null, result.rows[0], req);
    
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT - Modifier une personne
router.put('/:id', verifierToken, async (req, res) => {
  const { id } = req.params;
  const { civilite, nom, prenom, fonction, structure, email, telephone, adresse, notes } = req.body;
  try {
    const oldPersonne = await db.query('SELECT * FROM personnes WHERE id = $1 AND deleted_at IS NULL', [id]);
    if (oldPersonne.rows.length === 0) return res.status(404).json({ error: 'Personne non trouvée' });
    
    const result = await db.query(
      `UPDATE personnes SET civilite = $1, nom = $2, prenom = $3, fonction = $4, structure = $5,
         email = $6, telephone = $7, adresse = $8, notes = $9, updated_at = NOW()
       WHERE id = $10 RETURNING *`,
      [civilite, nom, prenom, fonction, structure, email, telephone, adresse, notes, id]
    );
    
    await logAudit(req.user.id, 'UPDATE', 'personne', id, 
      `Modification de la personne ${oldPersonne.rows[0].prenom} ${oldPersonne.rows[0].nom}`, 
      oldPersonne.rows[0], result.rows[0], req);
    
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE - Supprimer une personne
router.delete('/:id', verifierToken, verifierAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    const oldPersonne = await db.query('SELECT * FROM personnes WHERE id = $1 AND deleted_at IS NULL', [id]);
    if (oldPersonne.rows.length === 0) return res.status(404).json({ error: 'Personne non trouvée' });
    
    await db.query('UPDATE personnes SET deleted_at = NOW() WHERE id = $1', [id]);
    
    await logAudit(req.user.id, 'DELETE', 'personne', id, 
      `Suppression de la personne ${oldPersonne.rows[0].prenom} ${oldPersonne.rows[0].nom}`, 
      oldPersonne.rows[0], null, req);
    
    res.json({ message: 'Personne supprimée' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;