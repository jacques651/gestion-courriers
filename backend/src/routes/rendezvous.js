const express = require('express');
const db = require('../config/database');
const { verifierToken, verifierAdmin } = require('../middleware/auth');
const { logAudit } = require('../utils/logger');
const { envoyerNotification } = require('../utils/notifications');

const router = express.Router();

// GET - Liste des rendez-vous
router.get('/', verifierToken, async (req, res) => {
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

// GET - Détail d'un rendez-vous
router.get('/:id', verifierToken, async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.query('SELECT * FROM rendez_vous WHERE id = $1 AND deleted_at IS NULL', [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Rendez-vous non trouvé' });
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST - Créer un rendez-vous
router.post('/', verifierToken, async (req, res) => {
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
    
    const usersToNotify = await db.query(`SELECT id FROM utilisateur WHERE role IN ('admin', 'directeur') AND actif = true`);
    for (const user of usersToNotify.rows) {
      await envoyerNotification(user.id, {
        type: 'rendez_vous',
        reference_id: result.rows[0].id,
        titre: `📅 Nouveau rendez-vous: ${titre}`,
        message: `${type} prévu le ${new Date(date_debut).toLocaleDateString('fr-FR')}`,
        priorite: priorite === 'Haute' ? 'Haute' : 'Normale',
        action_url: `/rendezvous/${result.rows[0].id}`
      });
    }
    
    await logAudit(req.user.id, 'CREATE', 'rendez_vous', result.rows[0].id, 
      `Création du rendez-vous ${reference}`, null, result.rows[0], req);
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Erreur création rendez-vous:', error);
    res.status(500).json({ error: error.message });
  }
});

// PUT - Modifier un rendez-vous
router.put('/:id', verifierToken, async (req, res) => {
  const { id } = req.params;
  const { titre, description, type, statut, priorite, date_debut, date_fin, lieu, motif, notes, personne_id } = req.body;
  try {
    const oldRdv = await db.query('SELECT * FROM rendez_vous WHERE id = $1 AND deleted_at IS NULL', [id]);
    if (oldRdv.rows.length === 0) return res.status(404).json({ error: 'Rendez-vous non trouvé' });
    
    const result = await db.query(
      `UPDATE rendez_vous SET titre = $1, description = $2, type = $3, statut = $4, priorite = $5,
         date_debut = $6, date_fin = $7, lieu = $8, motif = $9, notes = $10, personne_id = $11, updated_at = NOW()
       WHERE id = $12 AND deleted_at IS NULL RETURNING *`,
      [titre, description, type, statut, priorite, date_debut, date_fin, lieu, motif, notes, personne_id, id]
    );
    
    await logAudit(req.user.id, 'UPDATE', 'rendez_vous', id, 
      `Modification du rendez-vous ${oldRdv.rows[0].reference}`, oldRdv.rows[0], result.rows[0], req);
    
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE - Supprimer un rendez-vous
router.delete('/:id', verifierToken, verifierAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    const oldRdv = await db.query('SELECT * FROM rendez_vous WHERE id = $1 AND deleted_at IS NULL', [id]);
    if (oldRdv.rows.length === 0) return res.status(404).json({ error: 'Rendez-vous non trouvé' });
    
    await db.query('UPDATE rendez_vous SET deleted_at = NOW() WHERE id = $1', [id]);
    
    await logAudit(req.user.id, 'DELETE', 'rendez_vous', id, 
      `Suppression du rendez-vous ${oldRdv.rows[0].reference}`, oldRdv.rows[0], null, req);
    
    res.json({ message: 'Rendez-vous supprimé' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;