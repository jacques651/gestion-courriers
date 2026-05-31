const express = require('express');
const db = require('../config/database');
const { verifierToken, verifierAdmin } = require('../middleware/auth');

const router = express.Router();

router.get('/audit/logs', verifierToken, verifierAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 50, action, entite, utilisateur_id, date_debut, date_fin } = req.query;
    
    let query = `
      SELECT h.*, u.email as utilisateur_email, u.nom, u.prenom, u.role
      FROM historique h LEFT JOIN utilisateur u ON u.id = h.utilisateur_id WHERE 1=1
    `;
    const params = [];
    let paramCount = 0;
    
    if (action) { paramCount++; params.push(action); query += ` AND h.action = $${paramCount}`; }
    if (entite) { paramCount++; params.push(entite); query += ` AND h.entite = $${paramCount}`; }
    if (utilisateur_id) { paramCount++; params.push(utilisateur_id); query += ` AND h.utilisateur_id = $${paramCount}`; }
    if (date_debut) { paramCount++; params.push(date_debut); query += ` AND DATE(h.timestamp) >= $${paramCount}`; }
    if (date_fin) { paramCount++; params.push(date_fin); query += ` AND DATE(h.timestamp) <= $${paramCount}`; }
    
    const countQuery = query.replace(/SELECT h\.\*, .+ FROM/, 'SELECT COUNT(*) as total FROM');
    const countResult = await db.query(countQuery, params);
    const total = parseInt(countResult.rows[0].total);
    
    const offset = (parseInt(page) - 1) * parseInt(limit);
    paramCount++; params.push(parseInt(limit));
    paramCount++; params.push(offset);
    query += ` ORDER BY h.timestamp DESC LIMIT $${paramCount-1} OFFSET $${paramCount}`;
    
    const result = await db.query(query, params);
    
    res.json({
      data: result.rows,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, totalPages: Math.ceil(total / parseInt(limit)) }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/audit/stats', verifierToken, verifierAdmin, async (req, res) => {
  try {
    const stats = await db.query(`
      SELECT COUNT(*) as total_actions, COUNT(DISTINCT utilisateur_id) as utilisateurs_actifs,
        COUNT(*) FILTER (WHERE action = 'CREATE') as creations,
        COUNT(*) FILTER (WHERE action = 'UPDATE') as modifications,
        COUNT(*) FILTER (WHERE action = 'DELETE') as suppressions,
        COUNT(*) FILTER (WHERE DATE(timestamp) = CURRENT_DATE) as aujourdhui
      FROM historique WHERE timestamp >= CURRENT_DATE - INTERVAL '30 days'
    `);
    
    const topUsers = await db.query(`
      SELECT u.nom, u.prenom, u.role, COUNT(*) as actions
      FROM historique h JOIN utilisateur u ON u.id = h.utilisateur_id
      WHERE h.timestamp >= CURRENT_DATE - INTERVAL '30 days'
      GROUP BY u.id ORDER BY actions DESC LIMIT 10
    `);
    
    res.json({ stats: stats.rows[0], topUsers: topUsers.rows });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/audit/export', verifierToken, verifierAdmin, async (req, res) => {
  try {
    const { format = 'json', date_debut, date_fin } = req.query;
    
    let query = `
      SELECT h.*, u.email, u.nom, u.prenom
      FROM historique h LEFT JOIN utilisateur u ON u.id = h.utilisateur_id WHERE 1=1
    `;
    const params = [];
    let paramCount = 0;
    
    if (date_debut) { paramCount++; params.push(date_debut); query += ` AND DATE(h.timestamp) >= $${paramCount}`; }
    if (date_fin) { paramCount++; params.push(date_fin); query += ` AND DATE(h.timestamp) <= $${paramCount}`; }
    
    query += ` ORDER BY h.timestamp DESC LIMIT 10000`;
    const result = await db.query(query, params);
    
    if (format === 'csv') {
      const headers = ['ID', 'Utilisateur', 'Action', 'Entité', 'Description', 'Date'];
      const csvRows = [headers.join(',')];
      for (const row of result.rows) {
        csvRows.push([
          row.id, `${row.prenom || ''} ${row.nom || ''}`, row.action, row.entite || '-',
          (row.description || '').replace(/,/g, ';'), new Date(row.timestamp).toLocaleString('fr-FR')
        ].join(','));
      }
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=audit_logs_${new Date().toISOString().split('T')[0]}.csv`);
      res.send(csvRows.join('\n'));
    } else {
      res.json(result.rows);
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;