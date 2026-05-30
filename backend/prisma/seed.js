const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Test connexion...');
  const count = await prisma.utilisateur.count();
  console.log('Nombre utilisateurs:', count);
}

main()
  .catch(e => console.error('Erreur:', e.message))
  .finally(() => prisma.$disconnect());