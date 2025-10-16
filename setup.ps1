# --- RGS][UFO one-shot setup (PowerShell) ---

# 0) Do kořene projektu
Set-Location -Path $PSScriptRoot

# 1) package.json (pokud chybí)
if (!(Test-Path package.json)) {
  npm init -y | Out-Null
}

# 2) .gitignore (vytvoř/nahraď)
@"
# Build / deps
node_modules
.next
out
dist

# Env (secret)
.env
.env.local
.env.*.local

# Logs / system
*.log
npm-debug.log*
yarn-debug.log*
pnpm-debug.log*
.DS_Store
Thumbs.db

# Editors
.vscode/*
!.vscode/settings.json

# Artifacts
*.zip
*.tar.gz
.cache
"@ | Set-Content -Encoding UTF8 .gitignore

# 3) .env.example (jen pokud chybí)
if (!(Test-Path .env.example)) {
@"
# === RGS & UFO ENV EXAMPLE ===
NEXT_PUBLIC_APP_NAME=RGS-UFO
NEXT_PUBLIC_API_URL=http://localhost:3000
AUTH_SECRET=
NEXTAUTH_SECRET=
NEXTAUTH_URL=http://localhost:3000
DATABASE_URL=
OPENAI_API_KEY=
"@ | Set-Content -Encoding UTF8 .env.example
}

# 4) Přidej/aktualizuj scripts v package.json
$pkg = Get-Content package.json -Raw | ConvertFrom-Json
if (-not $pkg.scripts) { $pkg | Add-Member -NotePropertyName scripts -NotePropertyValue @{} }
$pkg.scripts.dev = "next dev"
$pkg.scripts.build = "next build"
$pkg.scripts.start = "next start"
$pkg.scripts.lint = "eslint ."
$pkg.scripts.typecheck = "tsc --noEmit"
$pkg.scripts.format = "prettier --write ."
$pkg | ConvertTo-Json -Depth 20 | Set-Content -Encoding UTF8 package.json

# 5) Závislosti
npm i next react react-dom tailwindcss postcss autoprefixer `
  | Out-Null
npm i -D typescript @types/node @types/react @types/react-dom eslint prettier eslint-config-next `
  | Out-Null

# 6) Tailwind a PostCSS config (vytvoř, když chybí)
if (!(Test-Path tailwind.config.ts)) {
@"
import type { Config } from "tailwindcss"
export default {
  darkMode: ["class"],
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: { colors: { rgsgold: "#b76e79" } } },
  plugins: []
} satisfies Config
"@ | Set-Content -Encoding UTF8 tailwind.config.ts
}
if (!(Test-Path postcss.config.mjs)) {
@"
export default { plugins: { tailwindcss: {}, autoprefixer: {} } }
"@ | Set-Content -Encoding UTF8 postcss.config.mjs
}

# 7) TS config (minimální, když chybí)
if (!(Test-Path tsconfig.json)) {
@"
{
  "compilerOptions": {
    "target": "ESNext",
    "lib": ["dom", "dom.iterable", "esnext"],
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "types": ["node"]
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx"],
  "exclude": ["node_modules"]
}
"@ | Set-Content -Encoding UTF8 tsconfig.json
}

# 8) next-env.d.ts (nutný pro typy Nextu)
if (!(Test-Path next-env.d.ts)) {
@"
/// <reference types=""next"" />
/// <reference types=""next/image-types/global"" />
"@ | Set-Content -Encoding UTF8 next-env.d.ts
}

# 9) Základní app struktura (pokud není)
if (!(Test-Path app)) { New-Item -ItemType Directory app | Out-Null }
if (!(Test-Path app\globals.css)) {
@"
@tailwind base;
@tailwind components;
@tailwind utilities;

:root{--bg:#0b0b0f;--fg:#e7e7ec;--rgsgold:#b76e79}
body{background:var(--bg);color:var(--fg);line-height:1.5}
"@ | Set-Content -Encoding UTF8 app\globals.css
}
if (!(Test-Path app\layout.tsx)) {
@"
export const metadata = { title: "RGS · UFO — Inner Circle" }
import "./globals.css"
export default function RootLayout({ children }:{children:React.ReactNode}){
  return (<html lang=""cs""><body>{children}</body></html>)
}
"@ | Set-Content -Encoding UTF8 app\layout.tsx
}
if (!(Test-Path app\page.tsx)) {
@"
export default function Page(){
  return (<main className=""min-h-screen grid place-items-center"">
    <div className=""p-8 rounded-2xl border border-neutral-800"">
      <h1 className=""text-2xl font-semibold uppercase"">RGS][UFO — Inner Circle</h1>
      <p className=""opacity-80 mt-2"">Základ běží. Přidej moduly a patch plán.</p>
    </div>
  </main>)
}
"@ | Set-Content -Encoding UTF8 app\page.tsx
}

# 10) Git init + první commit
if (!(Test-Path .git)) { git init | Out-Null }
git add .
git commit -m "chore: initial setup (Next+TS+Tailwind, env example, ignore)" | Out-Null

# 11) Dev server
npm run dev