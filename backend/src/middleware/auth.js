const jwt = require('jsonwebtoken');
const JWT_SECRET = 'cabinet_secret_key_2025';

function verifierToken(req, res, next) {
  const token = req.headers['authorization'];
  if (!token) return res.status(401).json({ error: 'Accès refusé' });

  try {
    const decoded = jwt.verify(token.replace('Bearer ', ''), JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Token invalide' });
  }
}

function verifierAdmin(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Accès réservé aux administrateurs' });
  }
  next();
}

function verifierDirecteur(req, res, next) {
  if (req.user.role !== 'directeur' && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Accès réservé au directeur' });
  }
  next();
}

module.exports = { verifierToken, verifierAdmin, verifierDirecteur };