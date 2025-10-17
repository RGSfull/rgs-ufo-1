# scripts/cleanup-chat-legacy.ps1
$ErrorActionPreference = "SilentlyContinue"

Write-Host "=== KILL-SHOT: mazání starých chat rout ===" -ForegroundColor Cyan

# 1) Kill running node dev processes (safe in dev; adjust if you have other node tasks)
Get-Process node -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue

# 2) Remove legacy [id] segment and old ClientPage.tsx
if (Test-Path .\app\chat\[id]) {
  Write-Host "Removing legacy folder app/chat/[id]" -ForegroundColor Yellow
  attrib -r -s -h .\app\chat\[id] /s /d | Out-Null
  Remove-Item -Recurse -Force .\app\chat\[id]
}
if (Test-Path .\app\chat\ClientPage.tsx) {
  Write-Host "Removing legacy app/chat/ClientPage.tsx" -ForegroundColor Yellow
  Remove-Item -Force .\app\chat\ClientPage.tsx
}

# 3) Remove any other stray dynamic segments besides [peerId]
$badSegments = Get-ChildItem -Recurse -Directory .\app\chat -ErrorAction SilentlyContinue | Where-Object { $_.Name -match '^\[.*\]$' -and $_.Name -ne '[peerId]' }
if ($badSegments) {
  Write-Host "Found unexpected dynamic segments:" -ForegroundColor Red
  $badSegments | ForEach-Object {
    Write-Host " -> Deleting: $($_.FullName)" -ForegroundColor Red
    Remove-Item -Recurse -Force $_.FullName
  }
}

# 4) Clean build caches
Write-Host "Cleaning build caches (.next, dist, .turbo)" -ForegroundColor Cyan
Remove-Item -Recurse -Force .next, dist, .turbo -ErrorAction SilentlyContinue

# 5) Print final tree
Write-Host "`n=== Aktuální app/chat ===" -ForegroundColor Green
Get-ChildItem -Recurse .\app\chat | Select-Object FullName

# 6) Grep for stale references ([id], ClientPage)
Write-Host "`n=== Grep: stopy po [id] / ClientPage ===" -ForegroundColor Green
Select-String -Path (Get-ChildItem -Recurse -Include *.ts,*.tsx | Select-Object -ExpandProperty FullName) -Pattern "/chat/\[id\]","params:\s*{\s*id:","ClientPage" -AllMatches |
  Select-Object Filename, LineNumber, Line | Format-Table -AutoSize

Write-Host "`nHotovo. Spusť pak: pnpm tsc --noEmit  a následně  pnpm dev" -ForegroundColor Cyan
