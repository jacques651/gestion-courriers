const bcrypt = require('bcryptjs');
const { Client } = require('pg');

async function createAdmin() {
  const db = new Client({
    host: 'localhost',
    port: 5432,
    user: 'postgres',
    password: '1234',
    database: 'courriers_db',
  });

  await db.connect();
  
  const hashedPassword = await bcrypt.hash('admin123', 10);
  console.log('Hash généré:', hashedPassword);
  
  await db.query(
    "INSERT INTO utilisateur (email, password, nom, prenom, role, actif) VALUES ($1, $2, 'Admin', 'Systeme', 'admin', true) ON CONFLICT (email) DO UPDATE SET password = $2",
    ['admin@cabinet.fr', hashedPassword]
  );
  
  console.log('✅ Admin créé avec succès !');
  console.log('📧 Email: admin@cabinet.fr');
  console.log('🔑 Mot de passe: admin123');
  
  const result = await db.query('SELECT id, email, role FROM utilisateur WHERE email = $1', ['admin@cabinet.fr']);
  console.log('Vérification:', result.rows[0]);
  
  await db.end();
}

createAdmin().catch(console.error);