const express = require('express');
const db = require('../config/database');
const { verifierToken } = require('../middleware/auth');

const router = express.Router();

router.get('/statistiques/avancees', verifierToken, async (req, res) => {
  try {
    if (req.user.role !== 'directeur' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }

    const { periode = 'month' } = req.query;
    let dateCondition = periode === 'quarter' ? "created_at >= DATE_TRUNC('quarter', CURRENT_DATE)" :
                        periode === 'year' ? "created_at >= DATE_TRUNC('year', CURRENT_DATE)" :
                        "created_at >= DATE_TRUNC('month', CURRENT_DATE)";

    const volumeGlobal = await db.query(`
      SELECT COUNT(*) as total,
        COUNT(*) FILTER (WHERE type = 'ENT') as entrants,
        COUNT(*) FILTER (WHERE type = 'SOR') as sortants,
        COUNT(*) FILTER (WHERE confidential = true) as confidentiels,
        COUNT(*) FILTER (WHERE urgence = 'Critique') as critiques,
        COUNT(*) FILTER (WHERE urgence = 'Haute') as hautes
      FROM courrier WHERE deleted_at IS NULL AND ${dateCondition}
    `);

    const performanceAgents = await db.query(`
      SELECT u.id, u.nom, u.prenom, COUNT(c.id) as total_assignes,
        COUNT(c.id) FILTER (WHERE c.statut = 'Validé') as valides,
        ROUND(COUNT(c.id) FILTER (WHERE c.statut = 'Validé')::numeric / NULLIF(COUNT(c.id), 0) * 100, 2) as taux_succes,
        ROUND(AVG(EXTRACT(EPOCH FROM (c.date_traitement - c.date_affectation))/3600)::numeric, 2) as delai_moyen_heures
      FROM utilisateur u
      LEFT JOIN courrier c ON c.assigne_a_id = u.id AND c.deleted_at IS NULL AND ${dateCondition.replace('created_at', 'c.created_at')}
      WHERE u.role = 'agent' AND u.actif = true
      GROUP BY u.id ORDER BY taux_succes DESC
    `);

    const evolutionMensuelle = await db.query(`
      SELECT DATE_TRUNC('month', created_at) as mois, COUNT(*) as total,
        COUNT(*) FILTER (WHERE type = 'ENT') as entrants,
        COUNT(*) FILTER (WHERE type = 'SOR') as sortants,
        COUNT(*) FILTER (WHERE statut = 'Validé') as valides
      FROM courrier WHERE deleted_at IS NULL 
        AND created_at >= DATE_TRUNC('year', CURRENT_DATE) - INTERVAL '1 year'
      GROUP BY DATE_TRUNC('month', created_at) ORDER BY mois DESC LIMIT 12
    `);

    const topExpediteurs = await db.query(`
      SELECT expediteur, COUNT(*) as total,
        COUNT(*) FILTER (WHERE urgence = 'Critique') as critiques
      FROM courrier WHERE deleted_at IS NULL AND expediteur IS NOT NULL AND expediteur != ''
      GROUP BY expediteur ORDER BY total DESC LIMIT 10
    `);

    const delaisMoyens = await db.query(`
      SELECT ROUND(AVG(EXTRACT(EPOCH FROM (date_affectation - created_at))/24/3600)::numeric, 2) as affectation_jours,
        ROUND(AVG(EXTRACT(EPOCH FROM (date_traitement - date_affectation))/24/3600)::numeric, 2) as traitement_jours,
        ROUND(AVG(EXTRACT(EPOCH FROM (date_validation_directeur - created_at))/24/3600)::numeric, 2) as cycle_complet_jours
      FROM courrier WHERE deleted_at IS NULL AND date_affectation IS NOT NULL AND date_traitement IS NOT NULL AND ${dateCondition}
    `);

    const distributionStatuts = await db.query(`
      SELECT statut, COUNT(*) as total,
        ROUND(COUNT(*)::numeric / (SELECT COUNT(*) FROM courrier WHERE deleted_at IS NULL AND ${dateCondition}) * 100, 2) as pourcentage
      FROM courrier WHERE deleted_at IS NULL AND ${dateCondition}
      GROUP BY statut ORDER BY total DESC
    `);

    res.json({
      volumeGlobal: volumeGlobal.rows[0],
      performanceAgents: performanceAgents.rows,
      evolutionMensuelle: evolutionMensuelle.rows,
      topExpediteurs: topExpediteurs.rows,
      delaisMoyens: delaisMoyens.rows[0],
      distributionStatuts: distributionStatuts.rows,
      periode
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;