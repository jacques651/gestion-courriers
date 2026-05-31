const express = require('express');
const db = require('../config/database');
const { verifierToken } = require('../middleware/auth');

const router = express.Router();

router.get('/recherche/courriers', verifierToken, async (req, res) => {
  try {
    const { q, type, statut, urgence, confidential, date_debut, date_fin, expediteur, destinataire,
            page = 1, limit = 20, sort_by = 'created_at', sort_order = 'DESC' } = req.query;

    let query = `
      SELECT c.*, u1.nom as created_nom, u1.prenom as created_prenom,
             u2.nom as agent_nom, u2.prenom as agent_prenom
      FROM courrier c
      LEFT JOIN utilisateur u1 ON u1.id = c.created_by
      LEFT JOIN utilisateur u2 ON u2.id = c.assigne_a_id
      WHERE c.deleted_at IS NULL
    `;
    
    const params = [];
    let paramCount = 0;

    if (q) {
      paramCount++;
      params.push(`%${q}%`);
      query += ` AND (c.numero ILIKE $${paramCount} OR c.objet ILIKE $${paramCount} 
                OR c.contenu ILIKE $${paramCount} OR c.expediteur ILIKE $${paramCount})`;
    }
    if (type) { paramCount++; params.push(type); query += ` AND c.type = $${paramCount}`; }
    if (statut) { paramCount++; params.push(statut); query += ` AND c.statut = $${paramCount}`; }
    if (urgence) { paramCount++; params.push(urgence); query += ` AND c.urgence = $${paramCount}`; }
    if (confidential === 'true') { query += ` AND c.confidential = true`; }
    if (expediteur) { paramCount++; params.push(`%${expediteur}%`); query += ` AND c.expediteur ILIKE $${paramCount}`; }
    if (destinataire) { paramCount++; params.push(`%${destinataire}%`); query += ` AND c.destinataire ILIKE $${paramCount}`; }
    if (date_debut) { paramCount++; params.push(date_debut); query += ` AND DATE(c.created_at) >= $${paramCount}`; }
    if (date_fin) { paramCount++; params.push(date_fin); query += ` AND DATE(c.created_at) <= $${paramCount}`; }

    const countQuery = query.replace(/SELECT c\.\*, .+ FROM/, 'SELECT COUNT(*) as total FROM');
    const countResult = await db.query(countQuery, params);
    const total = parseInt(countResult.rows[0].total);

    const offset = (parseInt(page) - 1) * parseInt(limit);
    paramCount++; params.push(parseInt(limit));
    paramCount++; params.push(offset);
    query += ` ORDER BY c.${sort_by} ${sort_order} LIMIT $${paramCount-1} OFFSET $${paramCount}`;
    
    const result = await db.query(query, params);
    
    res.json({
      data: result.rows,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, totalPages: Math.ceil(total / parseInt(limit)) }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/recherche/filtres', verifierToken, async (req, res) => {
  try {
    const [types, statuts, urgences, expediteurs, destinataires] = await Promise.all([
      db.query('SELECT DISTINCT type FROM courrier WHERE deleted_at IS NULL ORDER BY type'),
      db.query('SELECT DISTINCT statut FROM courrier WHERE deleted_at IS NULL ORDER BY statut'),
      db.query('SELECT DISTINCT urgence FROM courrier WHERE deleted_at IS NULL ORDER BY urgence'),
      db.query('SELECT DISTINCT expediteur FROM courrier WHERE deleted_at IS NULL AND expediteur IS NOT NULL AND expediteur != \'\' ORDER BY expediteur LIMIT 50'),
      db.query('SELECT DISTINCT destinataire FROM courrier WHERE deleted_at IS NULL AND destinataire IS NOT NULL AND destinataire != \'\' ORDER BY destinataire LIMIT 50')
    ]);
    
    res.json({
      types: types.rows.map(r => r.type),
      statuts: statuts.rows.map(r => r.statut),
      urgences: urgences.rows.map(r => r.urgence),
      expediteurs: expediteurs.rows.map(r => r.expediteur),
      destinataires: destinataires.rows.map(r => r.destinataire)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;