const express = require('express');
const db = require('../config/database');
const { verifierToken } = require('../middleware/auth');

const router = express.Router();

// Dashboard Directeur
router.get('/dashboard/directeur', verifierToken, async (req, res) => {
  try {
    if (req.user.role !== 'directeur' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }

    const stats = await db.query(`
      SELECT 
        COUNT(*) FILTER (WHERE statut = 'En attente') as en_attente,
        COUNT(*) FILTER (WHERE statut = 'En cours') as en_cours,
        COUNT(*) FILTER (WHERE statut = 'Traité') as traite,
        COUNT(*) FILTER (WHERE statut = 'Validé') as valide,
        COUNT(*) FILTER (WHERE DATE(created_at) = CURRENT_DATE) as aujourdhui,
        COUNT(*) as total,
        COUNT(DISTINCT assigne_a_id) as agents_actifs
      FROM courrier WHERE deleted_at IS NULL
    `);

    const parAgent = await db.query(`
      SELECT u.id, u.nom, u.prenom, COUNT(c.id) as total,
        COUNT(c.id) FILTER (WHERE c.statut = 'Traité') as traite,
        COUNT(c.id) FILTER (WHERE c.statut = 'En cours') as en_cours
      FROM utilisateur u
      LEFT JOIN courrier c ON c.assigne_a_id = u.id AND c.deleted_at IS NULL
      WHERE u.role = 'agent' AND u.actif = true
      GROUP BY u.id ORDER BY total DESC
    `);

    const tendance = await db.query(`
      SELECT DATE(created_at) as date, COUNT(*) as total
      FROM courrier
      WHERE created_at >= CURRENT_DATE - INTERVAL '7 days' AND deleted_at IS NULL
      GROUP BY DATE(created_at) ORDER BY date ASC
    `);

    const delaiMoyen = await db.query(`
      SELECT AVG(EXTRACT(EPOCH FROM (date_traitement - date_affectation))/3600) as heures_moyennes
      FROM courrier WHERE date_traitement IS NOT NULL AND date_affectation IS NOT NULL
    `);

    res.json({
      stats: stats.rows[0],
      parAgent: parAgent.rows,
      tendance: tendance.rows,
      delaiMoyen: delaiMoyen.rows[0]?.heures_moyennes || 0
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Dashboard Secrétaire
router.get('/dashboard/secretaire', verifierToken, async (req, res) => {
  try {
    if (req.user.role !== 'secretaire' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }

    const stats = await db.query(`
      SELECT COUNT(*) FILTER (WHERE statut = 'En attente') as en_attente,
        COUNT(*) FILTER (WHERE statut IN ('En cours', 'Traité', 'Validé')) as traites,
        COUNT(*) FILTER (WHERE DATE(created_at) = CURRENT_DATE) as aujourdhui,
        COUNT(*) as total
      FROM courrier WHERE created_by = $1 AND deleted_at IS NULL
    `, [req.user.id]);

    const derniersCourriers = await db.query(`
      SELECT c.*, u.nom as agent_nom, u.prenom as agent_prenom
      FROM courrier c
      LEFT JOIN utilisateur u ON u.id = c.assigne_a_id
      WHERE c.created_by = $1 AND c.deleted_at IS NULL
      ORDER BY c.created_at DESC LIMIT 10
    `, [req.user.id]);

    const types = await db.query(`
      SELECT type, COUNT(*) as total
      FROM courrier WHERE created_by = $1 AND deleted_at IS NULL
      GROUP BY type
    `, [req.user.id]);

    res.json({ stats: stats.rows[0], derniersCourriers: derniersCourriers.rows, types: types.rows });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Dashboard Agent
router.get('/dashboard/agent', verifierToken, async (req, res) => {
  try {
    if (req.user.role !== 'agent' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }

    const stats = await db.query(`
      SELECT COUNT(*) FILTER (WHERE statut = 'En cours') as en_cours,
        COUNT(*) FILTER (WHERE statut = 'Traité') as traites,
        COUNT(*) FILTER (WHERE DATE(created_at) = CURRENT_DATE) as recus_aujourdhui,
        COUNT(*) as total
      FROM courrier WHERE assigne_a_id = $1 AND deleted_at IS NULL
    `, [req.user.id]);

    const tachesEnCours = await db.query(`
      SELECT c.*, u.nom as expediteur_nom, u.prenom as expediteur_prenom, c.instruction_affectation
      FROM courrier c
      LEFT JOIN utilisateur u ON u.id = c.created_by
      WHERE c.assigne_a_id = $1 AND c.statut = 'En cours' AND c.deleted_at IS NULL
      ORDER BY c.date_affectation DESC LIMIT 5
    `, [req.user.id]);

    const performance = await db.query(`
      SELECT DATE_TRUNC('week', date_traitement) as semaine, COUNT(*) as traites
      FROM courrier
      WHERE assigne_a_id = $1 AND date_traitement IS NOT NULL
        AND date_traitement >= CURRENT_DATE - INTERVAL '30 days'
      GROUP BY DATE_TRUNC('week', date_traitement) ORDER BY semaine ASC
    `, [req.user.id]);

    res.json({ stats: stats.rows[0], tachesEnCours: tachesEnCours.rows, performance: performance.rows });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;