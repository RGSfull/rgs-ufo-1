const required = ['DATABASE_URL','REDIS_URL','NEXTAUTH_URL','NEXTAUTH_SECRET']
const miss = required.filter(k=>!process.env[k as keyof NodeJS.ProcessEnv])
if(miss.length){ console.error('Chybí env:', miss.join(',')); process.exit(1) }
console.log('ENV OK')
