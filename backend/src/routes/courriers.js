const express = require('express');
const db = require('../config/database');
const { verifierToken, verifierAdmin } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { logAudit } = require('../utils/logger');
const { envoyerNotification } = require('../utils/notifications');

const router = express.Router();

// ========== ROUTES SPÉCIFIQUES (sans paramètre) ==========

// GET - Mes tâches (à placer AVANT /:id)
router.get('/mes-taches', verifierToken, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT 
        id, numero, type, objet, expediteur, destinataire, 
        urgence, confidential, statut, instruction_affectation,
        date_affectation, created_at
       FROM courrier 
       WHERE assigne_a_id = $1 
         AND deleted_at IS NULL
       ORDER BY date_affectation DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Erreur SQL mes-taches:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET - Instructions non lues (à placer AVANT /:id)
router.get('/instructions/non-lues', verifierToken, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT 
        c.id, c.courrier_id, c.message, c.type, 
        c.est_lu, c.created_at,
        cr.numero as courrier_numero,
        cr.objet as courrier_objet,
        u.nom as instructeur_nom,
        u.prenom as instructeur_prenom
       FROM commentaires c
       JOIN courrier cr ON cr.id = c.courrier_id
       JOIN utilisateur u ON u.id = c.utilisateur_id
       WHERE c.destinataire_id = $1 
         AND (c.est_lu = false OR c.est_lu IS NULL)
         AND c.type = 'instruction'
       ORDER BY c.created_at DESC
       LIMIT 50`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Erreur SQL instructions:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET - Liste des courriers
router.get('/', verifierToken, async (req, res) => {
  try {
    let query = `SELECT c.*, u.nom as agent_nom, u.prenom as agent_prenom 
                 FROM courrier c 
                 LEFT JOIN utilisateur u ON u.id = c.created_by 
                 WHERE c.deleted_at IS NULL`;
    const params = [];
    let paramCount = 0;
    
    if (req.query.type) { 
      paramCount++; 
      params.push(req.query.type); 
      query += ` AND c.type = $${paramCount}`; 
    }
    if (req.query.urgence) { 
      paramCount++; 
      params.push(req.query.urgence); 
      query += ` AND c.urgence = $${paramCount}`; 
    }
    if (req.query.statut) { 
      paramCount++; 
      params.push(req.query.statut); 
      query += ` AND c.statut = $${paramCount}`; 
    }
    
    query += ' ORDER BY c.created_at DESC';
    const result = await db.query(query, params);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST - Créer un courrier
router.post('/', verifierToken, upload.single('piece_jointe'), async (req, res) => {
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
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) 
       RETURNING *`,
      [numero, type, confidential === 'true', expediteur, destinataire, objet, urgence, contenu, 'Nouveau', dossier_id || null, req.user.id, piece_jointe_url]
    );
    
    await logAudit(req.user.id, 'CREATE', 'courrier', result.rows[0].id, 'Création du courrier ' + numero, null, result.rows[0], req);
    
    // NOTIFIER LES DIRECTEURS
    const directeurs = await db.query(
      `SELECT id FROM utilisateur WHERE role IN ('directeur', 'admin') AND actif = true`
    );
    
    for (const directeur of directeurs.rows) {
      await envoyerNotification(directeur.id, {
        type: 'courrier',
        reference_id: result.rows[0].id,
        titre: '📬 Nouveau courrier créé',
        message: `Le courrier ${numero} a été créé par ${req.user.prenom} ${req.user.nom}`,
        priorite: 'Normale',
        action_url: `/courriers/${result.rows[0].id}`
      });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Erreur création courrier:', error);
    res.status(500).json({ error: error.message });
  }
});

// ========== ROUTES COMMENTAIRES ==========

// POST - Ajouter un commentaire/instruction sur un courrier
router.post('/:id/commentaires', verifierToken, async (req, res) => {
  const { id } = req.params;
  const { message, destinataire_id, type } = req.body;
  
  try {
    // Vérifier que le courrier existe
    const courrier = await db.query('SELECT * FROM courrier WHERE id = $1 AND deleted_at IS NULL', [id]);
    if (courrier.rows.length === 0) {
      return res.status(404).json({ error: 'Courrier non trouvé' });
    }
    
    // Ajouter le commentaire
    const result = await db.query(
      `INSERT INTO commentaires (courrier_id, utilisateur_id, type, message, destinataire_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [id, req.user.id, type || 'commentaire', message, destinataire_id || null]
    );
    
    // Notifier le destinataire si spécifié
    if (destinataire_id && destinataire_id !== req.user.id) {
      await envoyerNotification(destinataire_id, {
        type: 'instruction',
        reference_id: id,
        titre: '📝 Nouvelle instruction',
        message: message.substring(0, 100),
        priorite: 'Haute',
        action_url: `/courriers/${id}`
      });
    }
    
    // Si c'est le directeur, notifier aussi l'agent assigné
    if (req.user.role === 'directeur' && courrier.rows[0].assigne_a_id && courrier.rows[0].assigne_a_id !== destinataire_id) {
      await envoyerNotification(courrier.rows[0].assigne_a_id, {
        type: 'instruction',
        reference_id: id,
        titre: '👨‍💼 Instruction du Directeur',
        message: message.substring(0, 100),
        priorite: 'Haute',
        action_url: `/courriers/${id}`
      });
    }
    
    // Récupérer le commentaire complet
    const commentaireComplet = await db.query(
      `SELECT c.*, u.nom, u.prenom, u.role,
              d.nom as destinataire_nom, d.prenom as destinataire_prenom
       FROM commentaires c
       LEFT JOIN utilisateur u ON u.id = c.utilisateur_id
       LEFT JOIN utilisateur d ON d.id = c.destinataire_id
       WHERE c.id = $1`,
      [result.rows[0].id]
    );
    
    res.json(commentaireComplet.rows[0]);
  } catch (error) {
    console.error('Erreur ajout commentaire:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET - Récupérer les commentaires d'un courrier
router.get('/:id/commentaires', verifierToken, async (req, res) => {
  const { id } = req.params;
  
  try {
    const result = await db.query(
      `SELECT c.*, u.nom, u.prenom, u.role,
              d.nom as destinataire_nom, d.prenom as destinataire_prenom
       FROM commentaires c
       LEFT JOIN utilisateur u ON u.id = c.utilisateur_id
       LEFT JOIN utilisateur d ON d.id = c.destinataire_id
       WHERE c.courrier_id = $1
       ORDER BY c.created_at ASC`,
      [id]
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Erreur récupération commentaires:', error);
    res.status(500).json({ error: error.message });
  }
});

// ========== ROUTES AVEC PARAMÈTRE (à placer APRÈS les routes spécifiques) ==========

// GET - Détail d'un courrier
router.get('/:id', verifierToken, async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.query(`SELECT * FROM courrier WHERE id = $1 AND deleted_at IS NULL`, [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Courrier non trouvé' });
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT - Modifier un courrier
router.put('/:id', verifierToken, upload.single('piece_jointe'), async (req, res) => {
  const { id } = req.params;
  const { type, confidential, expediteur, destinataire, objet, urgence, statut, contenu, dossier_id } = req.body;
  
  try {
    const checkResult = await db.query(`SELECT * FROM courrier WHERE id = $1 AND deleted_at IS NULL`, [id]);
    if (checkResult.rows.length === 0) return res.status(404).json({ error: 'Courrier non trouvé' });
    
    let piece_jointe_url = checkResult.rows[0].piece_jointe_url;
    if (req.file) {
      if (piece_jointe_url) {
        const fs = require('fs');
        const path = require('path');
        const oldFilePath = path.join(__dirname, '../../uploads', piece_jointe_url.split('/').pop());
        if (fs.existsSync(oldFilePath)) fs.unlinkSync(oldFilePath);
      }
      piece_jointe_url = `/uploads/${req.file.filename}`;
    }
    
    const result = await db.query(
      `UPDATE courrier 
       SET type = $1, confidential = $2, expediteur = $3, destinataire = $4, 
           objet = $5, urgence = $6, statut = $7, contenu = $8, 
           dossier_id = $9, piece_jointe_url = $10, updated_at = NOW() 
       WHERE id = $11 AND deleted_at IS NULL 
       RETURNING *`,
      [type, confidential === 'true', expediteur, destinataire, objet, urgence, statut, contenu, dossier_id, piece_jointe_url, id]
    );
    
    await logAudit(req.user.id, 'UPDATE', 'courrier', id, 'Modification du courrier ' + checkResult.rows[0].numero, checkResult.rows[0], result.rows[0], req);
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Erreur modification courrier:', error);
    res.status(500).json({ error: error.message });
  }
});

// DELETE - Supprimer un courrier
router.delete('/:id', verifierToken, verifierAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    const checkResult = await db.query(`SELECT * FROM courrier WHERE id = $1 AND deleted_at IS NULL`, [id]);
    if (checkResult.rows.length === 0) return res.status(404).json({ error: 'Courrier non trouvé' });
    
    await db.query(`UPDATE courrier SET deleted_at = NOW() WHERE id = $1`, [id]);
    
    await logAudit(req.user.id, 'DELETE', 'courrier', id, 'Suppression du courrier ' + checkResult.rows[0].numero, checkResult.rows[0], null, req);
    
    res.json({ message: 'Courrier supprimé avec succès' });
  } catch (error) {
    console.error('Erreur suppression courrier:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;