const db = require('../config/database');
const { userSockets } = require('../config/socket');

const io = require('socket.io')();

async function envoyerNotification(utilisateurId, notification) {
  try {
    const result = await db.query(
      `INSERT INTO notifications (utilisateur_id, type, reference_id, titre, message, priorite, action_url, date_creation)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
       RETURNING *`,
      [
        utilisateurId,
        notification.type,
        notification.reference_id,
        notification.titre,
        notification.message,
        notification.priorite || 'Normale',
        notification.action_url
      ]
    );
    
    const newNotification = result.rows[0];
    const socketId = userSockets.get(utilisateurId);
    
    if (socketId) {
      io.to(socketId).emit('new_notification', newNotification);
      
      const countResult = await db.query(
        'SELECT COUNT(*) FROM notifications WHERE utilisateur_id = $1 AND est_lu = false',
        [utilisateurId]
      );
      io.to(socketId).emit('notification_count', parseInt(countResult.rows[0].count));
    }
    
    return newNotification;
  } catch (error) {
    console.error('Erreur envoi notification:', error);
    return null;
  }
}

module.exports = { envoyerNotification };