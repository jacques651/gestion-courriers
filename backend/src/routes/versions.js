const express = require('express');
const db = require('../config/database');
const { verifierToken, verifierAdmin } = require('../middleware/auth');
const { logAudit } = require('../utils/logger');

const router = express.Router();

// Récupérer l'historique des versions d'un courrier
router.get('/courriers/:id/versions', verifierToken, async (req, res) => {
  const { id } = req.params;
  
  try {
    // Vérifier que le courrier existe
    const courrier = await db.query('SELECT * FROM courrier WHERE id = $1 AND deleted_at IS NULL', [id]);
    if (courrier.rows.length === 0) {
      return res.status(404).json({ error: 'Courrier non trouvé' });
    }
    
    // Récupérer les versions
    const result = await db.query(
      `SELECT * FROM courrier_versions 
       WHERE courrier_id = $1 
       ORDER BY version_number DESC`,
      [id]
    );
    
    res.json(result.rows);
  } catch (error) {
    console.error('Erreur récupération versions:', error);
    res.status(500).json({ error: error.message });
  }
});

// Sauvegarder une nouvelle version
router.post('/courriers/:id/versions', verifierToken, async (req, res) => {
  const { id } = req.params;
  const { commentaire } = req.body;
  
  try {
    // Récupérer le courrier actuel
    const courrier = await db.query(
      'SELECT * FROM courrier WHERE id = $1 AND deleted_at IS NULL',
      [id]
    );
    
    if (courrier.rows.length === 0) {
      return res.status(404).json({ error: 'Courrier non trouvé' });
    }
    
    // Récupérer la dernière version
    const lastVersionResult = await db.query(
      'SELECT COALESCE(MAX(version_number), 0) as last_version FROM courrier_versions WHERE courrier_id = $1',
      [id]
    );
    const lastVersion = parseInt(lastVersionResult.rows[0].last_version);
    const newVersion = lastVersion + 1;
    
    // Sauvegarder la nouvelle version
    const result = await db.query(
      `INSERT INTO courrier_versions 
       (courrier_id, version_number, donnees, modified_by, modified_by_nom, modified_by_prenom, commentaire, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
       RETURNING *`,
      [
        id,
        newVersion,
        courrier.rows[0],
        req.user.id,
        req.user.nom,
        req.user.prenom,
        commentaire || `Version ${newVersion}`
      ]
    );
    
    await logAudit(req.user.id, 'VERSION', 'courrier', id, 
      `Création version ${newVersion} du courrier`, null, { version: newVersion }, req);
    
    res.json({
      message: 'Version sauvegardée avec succès',
      version: result.rows[0]
    });
  } catch (error) {
    console.error('Erreur sauvegarde version:', error);
    res.status(500).json({ error: error.message });
  }
});

// Restaurer une version spécifique
router.post('/courriers/:id/restaurer/:version', verifierToken, async (req, res) => {
  const { id, version } = req.params;
  
  try {
    // Vérifier que seule une personne autorisée peut restaurer
    if (req.user.role !== 'directeur' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Non autorisé' });
    }
    
    // Récupérer la version à restaurer
    const versionData = await db.query(
      'SELECT * FROM courrier_versions WHERE courrier_id = $1 AND version_number = $2',
      [id, version]
    );
    
    if (versionData.rows.length === 0) {
      return res.status(404).json({ error: 'Version non trouvée' });
    }
    
    const donnees = versionData.rows[0].donnees;
    
    // Restaurer le courrier
    const result = await db.query(
      `UPDATE courrier 
       SET type = $1,
           confidential = $2,
           expediteur = $3,
           destinataire = $4,
           objet = $5,
           urgence = $6,
           contenu = $7,
           statut = $8,
           dossier_id = $9,
           updated_at = NOW()
       WHERE id = $10 AND deleted_at IS NULL
       RETURNING *`,
      [
        donnees.type,
        donnees.confidential,
        donnees.expediteur,
        donnees.destinataire,
        donnees.objet,
        donnees.urgence,
        donnees.contenu,
        donnees.statut,
        donnees.dossier_id,
        id
      ]
    );
    
    // Sauvegarder la nouvelle version après restauration
    await db.query(
      `INSERT INTO courrier_versions 
       (courrier_id, version_number, donnees, modified_by, modified_by_nom, modified_by_prenom, commentaire, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())`,
      [
        id,
        versionData.rows[0].version_number + 1,
        result.rows[0],
        req.user.id,
        req.user.nom,
        req.user.prenom,
        `Restauré depuis la version ${version}`
      ]
    );
    
    await logAudit(req.user.id, 'RESTORE', 'courrier', id, 
      `Restauré à la version ${version}`, null, { version_restauree: version }, req);
    
    res.json({
      message: `Courrier restauré à la version ${version}`,
      courrier: result.rows[0]
    });
  } catch (error) {
    console.error('Erreur restauration:', error);
    res.status(500).json({ error: error.message });
  }
});

// Comparer deux versions
router.get('/courriers/:id/compare/:version1/:version2', verifierToken, async (req, res) => {
  const { id, version1, version2 } = req.params;
  
  try {
    const [v1, v2] = await Promise.all([
      db.query('SELECT * FROM courrier_versions WHERE courrier_id = $1 AND version_number = $2', [id, version1]),
      db.query('SELECT * FROM courrier_versions WHERE courrier_id = $1 AND version_number = $2', [id, version2])
    ]);
    
    if (v1.rows.length === 0 || v2.rows.length === 0) {
      return res.status(404).json({ error: 'Version non trouvée' });
    }
    
    const version1Data = v1.rows[0];
    const version2Data = v2.rows[0];
    
    // Calculer les différences
    const differences = [];
    const fields = ['type', 'expediteur', 'destinataire', 'objet', 'urgence', 'statut', 'contenu'];
    
    for (const field of fields) {
      if (version1Data.donnees[field] !== version2Data.donnees[field]) {
        differences.push({
          champ: field,
          ancienne: version1Data.donnees[field] || '(vide)',
          nouvelle: version2Data.donnees[field] || '(vide)'
        });
      }
    }
    
    res.json({
      version1: {
        numero: version1Data.version_number,
        date: version1Data.created_at,
        modifie_par: `${version1Data.modified_by_prenom} ${version1Data.modified_by_nom}`,
        commentaire: version1Data.commentaire
      },
      version2: {
        numero: version2Data.version_number,
        date: version2Data.created_at,
        modifie_par: `${version2Data.modified_by_prenom} ${version2Data.modified_by_nom}`,
        commentaire: version2Data.commentaire
      },
      differences
    });
  } catch (error) {
    console.error('Erreur comparaison:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;