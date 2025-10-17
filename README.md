# RGS][UFO — S-03 + Registrace (Next.js App Router)

Cumulative build: skeleton + S-02 (RBAC/API) + S-03 (Groups CRUD + modal) + **Registrace**
(klientská stránka zapisující data do .txt a přesměrování na Home).

## Start
```
cp .env.example .env
pnpm i
pnpm prisma:generate
pnpm db:push
pnpm seed
pnpm dev
```
Login seed: `gabriel@rgsufo.local / Passw0rd!`

## Nové
- `app/(public)/register/page.tsx` – formulář (jméno + email) → stáhne `registration_data.txt` → `push('/home')`.
- Middleware povoluje /register bez session.
- V loginu je odkaz na registraci.
