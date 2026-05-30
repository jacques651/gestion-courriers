const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Création des utilisateurs...');

  await prisma.utilisateur.upsert({
    where: { email: 'admin@cabinet.fr' },
    update: {},
    create: {
      email: 'admin@cabinet.fr',
      password: bcrypt.hashSync('admin123', 10),
      nom: 'Admin',
      prenom: 'Système',
      role: 'admin',
      actif: true,
      telephone: '0102030405'
    }
  });
  console.log('✅ Admin créé');

  await prisma.utilisateur.upsert({
    where: { email: 'directeur@cabinet.fr' },
    update: {},
    create: {
      email: 'directeur@cabinet.fr',
      password: bcrypt.hashSync('directeur123', 10),
      nom: 'Directeur',
      prenom: 'Cabinet',
      role: 'directeur',
      actif: true,
      telephone: '0203040506'
    }
  });
  console.log('✅ Directeur créé');

  await prisma.utilisateur.upsert({
    where: { email: 'agent@cabinet.fr' },
    update: {},
    create: {
      email: 'agent@cabinet.fr',
      password: bcrypt.hashSync('agent123', 10),
      nom: 'Agent',
      prenom: 'Traitement',
      role: 'agent',
      actif: true,
      telephone: '0304050607'
    }
  });
  console.log('✅ Agent créé');

  console.log('\n📋 Identifiants de connexion :');
  console.log('admin@cabinet.fr / admin123 (admin)');
  console.log('directeur@cabinet.fr / directeur123 (directeur)');
  console.log('agent@cabinet.fr / agent123 (agent)');
}

main()
  .catch((e) => {
    console.error('❌ Erreur:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });