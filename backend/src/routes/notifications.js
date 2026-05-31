const express = require('express');
const db = require('../config/database');
const { verifierToken } = require('../middleware/auth');
const { envoyerNotification } = require('../utils/notifications');

const router = express.Router();

// GET - Récupérer les notifications de l'utilisateur
router.get('/notifications', verifierToken, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT * FROM notifications WHERE utilisateur_id = $1 ORDER BY date_creation DESC LIMIT 50`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT - Marquer une notification comme lue
router.put('/notifications/:id/read', verifierToken, async (req, res) => {
  const { id } = req.params;
  try {
    await db.query(
      `UPDATE notifications SET est_lu = true, est_lu_date = NOW() WHERE id = $1 AND utilisateur_id = $2`,
      [id, req.user.id]
    );
    res.json({ message: 'Notification marquée comme lue' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT - Marquer toutes les notifications comme lues
router.put('/notifications/read-all', verifierToken, async (req, res) => {
  try {
    await db.query(
      `UPDATE notifications SET est_lu = true, est_lu_date = NOW() WHERE utilisateur_id = $1 AND est_lu = false`,
      [req.user.id]
    );
    res.json({ message: 'Toutes les notifications marquées comme lues' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE - Supprimer une notification
router.delete('/notifications/:id', verifierToken, async (req, res) => {
  const { id } = req.params;
  try {
    await db.query(`DELETE FROM notifications WHERE id = $1 AND utilisateur_id = $2`, [id, req.user.id]);
    res.json({ message: 'Notification supprimée' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET - Compter les notifications non lues
router.get('/notifications/unread/count', verifierToken, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT COUNT(*) FROM notifications WHERE utilisateur_id = $1 AND est_lu = false`,
      [req.user.id]
    );
    res.json({ count: parseInt(result.rows[0].count) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET - Préférences de notification
router.get('/notifications/preferences', verifierToken, async (req, res) => {
  try {
    const result = await db.query(`SELECT * FROM preferences_notifications WHERE utilisateur_id = $1`, [req.user.id]);
    if (result.rows.length === 0) {
      const defaultPrefs = await db.query(
        `INSERT INTO preferences_notifications (utilisateur_id) VALUES ($1) RETURNING *`,
        [req.user.id]
      );
      return res.json(defaultPrefs.rows[0]);
    }
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT - Mettre à jour les préférences
router.put('/notifications/preferences', verifierToken, async (req, res) => {
  const { 
    notifications_courriers, notifications_dossiers, notifications_rendez_vous, 
    notifications_system, notification_email, notification_push, sound_enabled,
    sound_volume, desktop_notifications, quiet_hours_enabled, quiet_hours_start,
    quiet_hours_end, notification_duration
  } = req.body;
  
  try {
    const result = await db.query(
      `UPDATE preferences_notifications 
       SET notifications_courriers = $1, notifications_dossiers = $2, 
           notifications_rendez_vous = $3, notifications_system = $4, 
           notification_email = $5, notification_push = $6, sound_enabled = $7,
           sound_volume = COALESCE($8, sound_volume, 50), desktop_notifications = $9,
           quiet_hours_enabled = COALESCE($10, quiet_hours_enabled, false),
           quiet_hours_start = COALESCE($11, quiet_hours_start, '22:00'),
           quiet_hours_end = COALESCE($12, quiet_hours_end, '08:00'),
           notification_duration = COALESCE($13, notification_duration, 5),
           updated_at = NOW()
       WHERE utilisateur_id = $14 RETURNING *`,
      [
        notifications_courriers, notifications_dossiers, notifications_rendez_vous,
        notifications_system, notification_email, notification_push, sound_enabled,
        sound_volume || 50, desktop_notifications, quiet_hours_enabled || false,
        quiet_hours_start || '22:00', quiet_hours_end || '08:00',
        notification_duration || 5, req.user.id
      ]
    );
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Erreur sauvegarde préférences:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST - Tester les notifications
router.post('/notifications/test', verifierToken, async (req, res) => {
  try {
    await envoyerNotification(req.user.id, {
      type: 'test',
      reference_id: 0,
      titre: '🧪 Test réussi !',
      message: 'Votre système de notifications fonctionne parfaitement !',
      priorite: 'Normale',
      action_url: '/dashboard'
    });
    res.json({ message: 'Notification de test envoyée' });
  } catch (error) {
    console.error('Erreur test notification:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;