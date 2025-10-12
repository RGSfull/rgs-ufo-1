import { prisma } from '../lib/db'
import { hash } from 'argon2'

async function main() {
  const pass = await hash('Passw0rd!')

  // SUPEROWNER
  await prisma.user.upsert({
    where: { email: 'superowner@rgsufo.local' },
    update: {},
    create: {
      email: 'superowner@rgsufo.local',
      passwordHash: pass,
      globalRole: 'SUPEROWNER',
      displayName: 'Supreme Overseer',
    },
  })

  // Normální uživatel
  await prisma.user.upsert({
    where: { email: 'gabriel@rgsufo.local' },
    update: {},
    create: {
      email: 'gabriel@rgsufo.local',
      passwordHash: pass,
      globalRole: 'USER',
      displayName: 'Gabriel',
    },
  })

  console.log('✅ Seed hotov – uživatelé přidáni:')
  console.log('• superowner@rgsufo.local / Passw0rd!')
  console.log('• gabriel@rgsufo.local    / Passw0rd!')
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })