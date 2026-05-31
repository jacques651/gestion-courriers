const db = require('../config/database');

async function logAudit(utilisateurId, action, entite, entiteId, details = null, anciennesValeurs = null, nouvellesValeurs = null, req = null) {
  try {
    const userResult = await db.query(
      'SELECT nom, prenom, role FROM utilisateur WHERE id = $1',
      [utilisateurId]
    );
    const user = userResult.rows[0] || {};
    
    let ipAddress = null;
    let userAgent = null;
    if (req) {
      ipAddress = req.ip || req.connection?.remoteAddress || null;
      if (ipAddress && ipAddress.startsWith('::ffff:')) {
        ipAddress = ipAddress.substring(7);
      }
      userAgent = req.headers['user-agent'] || null;
    }
    
    let description = `${user.prenom || ''} ${user.nom || ''} a ${action.toLowerCase()} ${entite}`;
    if (details) description += `: ${details}`;
    
    await db.query(
      `INSERT INTO historique 
       (utilisateur_id, action, description, courrier_id, entite, entite_id, 
        details, ip_address, user_agent, anciennes_valeurs, nouvelles_valeurs, timestamp)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW())`,
      [
        utilisateurId,
        action,
        description,
        entite === 'courrier' ? entiteId : null,
        entite,
        entiteId,
        details,
        ipAddress,
        userAgent,
        anciennesValeurs,
        nouvellesValeurs
      ]
    );
  } catch (error) {
    console.error('Erreur log audit:', error);
  }
}

module.exports = { logAudit };