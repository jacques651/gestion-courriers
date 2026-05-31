const express = require('express');
const db = require('../config/database');
const { verifierToken, verifierDirecteur } = require('../middleware/auth');
const { logAudit } = require('../utils/logger');
const { envoyerNotification } = require('../utils/notifications');

const router = express.Router();

// Marquer un courrier comme traité (par l'agent)
router.put('/courriers/:id/traiter', verifierToken, async (req, res) => {
  const { id } = req.params;
  const { commentaire_traitement } = req.body;
  
  try {
    const courrierCheck = await db.query(
      'SELECT * FROM courrier WHERE id = $1 AND assigne_a_id = $2 AND deleted_at IS NULL',
      [id, req.user.id]
    );
    
    if (courrierCheck.rows.length === 0) {
      return res.status(403).json({ error: 'Vous n\'êtes pas autorisé à traiter ce courrier' });
    }
    
    const result = await db.query(
      `UPDATE courrier 
       SET statut = 'Traité', 
           date_traitement = NOW(),
           observations = $2,
           updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id, commentaire_traitement]
    );
    
    const directeurs = await db.query(
      `SELECT id FROM utilisateur WHERE role IN ('directeur', 'admin') AND actif = true`
    );
    
    for (const directeur of directeurs.rows) {
      await envoyerNotification(directeur.id, {
        type: 'traitement',
        reference_id: id,
        titre: '✅ Courrier traité',
        message: `Le courrier ${courrierCheck.rows[0].numero} a été traité par ${req.user.prenom} ${req.user.nom}`,
        priorite: 'Normale',
        action_url: `/courriers/${id}`
      });
    }
    
    await logAudit(req.user.id, 'TRAITEMENT', 'courrier', id, 
      `Courrier marqué comme traité avec commentaire: ${commentaire_traitement || 'sans commentaire'}`, 
      courrierCheck.rows[0], result.rows[0], req);
    
    res.json({ message: 'Courrier marqué comme traité', courrier: result.rows[0] });
  } catch (error) {
    console.error('Erreur traitement:', error);
    res.status(500).json({ error: error.message });
  }
});

// Directeur valide un courrier traité
router.put('/courriers/:id/valider', verifierToken, verifierDirecteur, async (req, res) => {
  const { id } = req.params;
  const { commentaire_validation } = req.body;
  
  try {
    const courrierCheck = await db.query(
      'SELECT * FROM courrier WHERE id = $1 AND deleted_at IS NULL',
      [id]
    );
    
    if (courrierCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Courrier non trouvé' });
    }
    
    if (courrierCheck.rows[0].statut !== 'Traité') {
      return res.status(400).json({ error: 'Seul un courrier traité peut être validé' });
    }
    
    const result = await db.query(
      `UPDATE courrier 
       SET statut = 'Validé', 
           date_validation_directeur = NOW(),
           commentaire_validation = $2,
           valide_par_id = $3,
           updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id, commentaire_validation, req.user.id]
    );
    
    const agentId = courrierCheck.rows[0].assigne_a_id;
    if (agentId) {
      await envoyerNotification(agentId, {
        type: 'validation',
        reference_id: id,
        titre: '✅ Courrier validé',
        message: `Le courrier ${courrierCheck.rows[0].numero} a été validé par ${req.user.prenom} ${req.user.nom}`,
        priorite: 'Normale',
        action_url: `/courriers/${id}`
      });
    }
    
    await logAudit(req.user.id, 'VALIDATION', 'courrier', id, 
      `Courrier validé avec commentaire: ${commentaire_validation || 'sans commentaire'}`, 
      courrierCheck.rows[0], result.rows[0], req);
    
    res.json({ message: 'Courrier validé avec succès', courrier: result.rows[0] });
  } catch (error) {
    console.error('Erreur validation:', error);
    res.status(500).json({ error: error.message });
  }
});

// Directeur rejette un courrier traité
router.put('/courriers/:id/rejeter', verifierToken, verifierDirecteur, async (req, res) => {
  const { id } = req.params;
  const { motif_rejet } = req.body;
  
  try {
    const courrierCheck = await db.query(
      'SELECT * FROM courrier WHERE id = $1 AND deleted_at IS NULL',
      [id]
    );
    
    if (courrierCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Courrier non trouvé' });
    }
    
    const result = await db.query(
      `UPDATE courrier 
       SET statut = 'En cours', 
           date_rejet = NOW(),
           motif_rejet = $2,
           updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id, motif_rejet]
    );
    
    const agentId = courrierCheck.rows[0].assigne_a_id;
    if (agentId) {
      await envoyerNotification(agentId, {
        type: 'rejet',
        reference_id: id,
        titre: '⚠️ Courrier à reprendre',
        message: `Le courrier ${courrierCheck.rows[0].numero} a été rejeté. Motif: ${motif_rejet}`,
        priorite: 'Haute',
        action_url: `/courriers/${id}`
      });
    }
    
    await logAudit(req.user.id, 'REJET', 'courrier', id, 
      `Courrier rejeté avec motif: ${motif_rejet}`, 
      courrierCheck.rows[0], result.rows[0], req);
    
    res.json({ message: 'Courrier rejeté, il doit être repris', courrier: result.rows[0] });
  } catch (error) {
    console.error('Erreur rejet:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;