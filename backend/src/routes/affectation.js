const express = require('express');
const db = require('../config/database');
const { verifierToken, verifierDirecteur } = require('../middleware/auth');
const { logAudit } = require('../utils/logger');
const { envoyerNotification } = require('../utils/notifications');

const router = express.Router();

// Affecter un courrier à un agent
router.put('/courriers/:id/affecter', verifierToken, verifierDirecteur, async (req, res) => {
  const { id } = req.params;
  const { assigne_a_id, instruction } = req.body;
  
  try {
    const courrierCheck = await db.query('SELECT * FROM courrier WHERE id = $1 AND deleted_at IS NULL', [id]);
    if (courrierCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Courrier non trouvé' });
    }
    
    const result = await db.query(
      `UPDATE courrier 
       SET assigne_a_id = $1, 
           date_affectation = NOW(), 
           instruction_affectation = $2,
           statut = 'En cours',
           updated_at = NOW()
       WHERE id = $3 AND deleted_at IS NULL
       RETURNING *`,
      [assigne_a_id, instruction, id]
    );
    
    const agent = await db.query('SELECT id, email, nom, prenom FROM utilisateur WHERE id = $1', [assigne_a_id]);
    
    await envoyerNotification(assigne_a_id, {
      type: 'affectation',
      reference_id: id,
      titre: '📋 Nouveau courrier affecté',
      message: `Le courrier ${courrierCheck.rows[0].numero} vous a été affecté par ${req.user.prenom} ${req.user.nom}`,
      priorite: 'Haute',
      action_url: `/courriers/${id}`
    });
    
    await logAudit(req.user.id, 'AFFECTATION', 'courrier', id, 
      `Courrier affecté à l'agent ${agent.rows[0].prenom} ${agent.rows[0].nom}`, 
      null, { assigne_a_id, instruction }, req);
    
    res.json({ message: 'Courrier affecté avec succès', courrier: result.rows[0] });
  } catch (error) {
    console.error('Erreur affectation:', error);
    res.status(500).json({ error: error.message });
  }
});

// Récupérer les courriers affectés à l'agent connecté
router.get('/courriers/mes-taches', verifierToken, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT c.*, u.nom as expediteur_nom, u.prenom as expediteur_prenom,
              a.nom as agent_nom, a.prenom as agent_prenom
       FROM courrier c
       LEFT JOIN utilisateur u ON u.id = c.created_by
       LEFT JOIN utilisateur a ON a.id = c.assigne_a_id
       WHERE c.assigne_a_id = $1 AND c.deleted_at IS NULL
       ORDER BY c.date_affectation DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;