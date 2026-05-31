const socketIo = require('socket.io');
const jwt = require('jsonwebtoken');
const db = require('./database');
const JWT_SECRET = 'cabinet_secret_key_2025';

const userSockets = new Map();

function configureSocket(server) {
  const io = socketIo(server, {
    cors: {
      origin: "http://localhost:3000",
      methods: ["GET", "POST"],
      credentials: true
    }
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error('Authentication error'));
    }
    
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      socket.userId = decoded.id;
      socket.userRole = decoded.role;
      next();
    } catch (err) {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`✅ Utilisateur connecté: ${socket.userId}`);
    userSockets.set(socket.userId, socket.id);
    
    socket.on('disconnect', () => {
      userSockets.delete(socket.userId);
    });
    
    socket.on('mark_read', async (notificationId) => {
      await db.query('UPDATE notifications SET est_lu = true WHERE id = $1 AND utilisateur_id = $2', [notificationId, socket.userId]);
      socket.emit('notification_read', { id: notificationId });
    });
  });

  return { io, userSockets };
}

module.exports = { configureSocket, userSockets };