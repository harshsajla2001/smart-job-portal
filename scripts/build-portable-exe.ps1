$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

Write-Host "=== 1. Building Next.js Standalone Bundle ===" -ForegroundColor Cyan
$env:NEXT_STANDALONE = "true"
npx prisma generate | Out-Null
npm run build
if ($LASTEXITCODE -ne 0) { throw "Next.js standalone build failed." }

$DistDir = Join-Path $Root "dist\SmartHire-Portable"
if (Test-Path $DistDir) { Remove-Item -Recurse -Force $DistDir }
New-Item -ItemType Directory -Force -Path $DistDir | Out-Null

Write-Host "=== 2. Assembling Portable App Directory ===" -ForegroundColor Cyan
$AppDir = Join-Path $DistDir "app"
Copy-Item -Recurse -Force (Join-Path $Root ".next\standalone") $AppDir

New-Item -ItemType Directory -Force -Path (Join-Path $AppDir ".next\static") | Out-Null
Copy-Item -Recurse -Force (Join-Path $Root ".next\static\*") (Join-Path $AppDir ".next\static")

if (Test-Path (Join-Path $Root "public")) {
  Copy-Item -Recurse -Force (Join-Path $Root "public") (Join-Path $AppDir "public")
}
if (Test-Path (Join-Path $Root "storage")) {
  Copy-Item -Recurse -Force (Join-Path $Root "storage") (Join-Path $DistDir "storage")
}
Copy-Item -Force (Join-Path $Root "docker-compose.yml") (Join-Path $DistDir "docker-compose.yml")

if (Test-Path (Join-Path $Root ".env")) {
  Copy-Item -Force (Join-Path $Root ".env") (Join-Path $DistDir ".env")
} else {
  Copy-Item -Force (Join-Path $Root ".env.example") (Join-Path $DistDir ".env")
}

Write-Host "=== 3. Bundling Node.js Runtime & Compiling SmartHire.exe ===" -ForegroundColor Cyan
$NodePath = (Get-Command node).Source
Copy-Item -Force $NodePath (Join-Path $DistDir "node.exe")

$CscPath = "C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if (-not (Test-Path $CscPath)) { throw "C# compiler not found at $CscPath" }

& $CscPath /nologo /optimize+ /out:"$DistDir\SmartHire.exe" "$Root\desktop\SmartHireLauncher.cs"
if ($LASTEXITCODE -ne 0) { throw "Failed to compile SmartHire.exe" }

@"
SmartHire — Portable Windows Package
====================================

How to Run:
1. Ensure MySQL is reachable via DATABASE_URL in .env:
   - Option A (Easiest for sharing with your professor):
     Set DATABASE_URL in .env to a hosted cloud MySQL database
     (e.g., Aiven / TiDB Cloud / Railway) already migrated & seeded.
   - Option B (Local PC with Docker Desktop):
     Keep DATABASE_URL="mysql://root:password@localhost:3306/smart_job_portal"
     and SmartHire.exe will automatically start docker-compose.yml.

2. Double-click SmartHire.exe.
   It starts the bundled Next.js server, checks MySQL, and opens your browser!

Demo Credentials:
- Candidate : aarav.sharma@example.com / Candidate@123
- Recruiter : ananya.verma@technova.io / Recruiter@123
- Admin     : admin@smarthire.dev      / Admin@12345
"@ | Out-File -FilePath (Join-Path $DistDir "HOW_TO_RUN.txt") -Encoding utf8

Write-Host "=== 4. Creating Shareable ZIP Archive ===" -ForegroundColor Cyan
$ZipPath = Join-Path $Root "dist\SmartHire-Portable-Windows.zip"
if (Test-Path $ZipPath) { Remove-Item -Force $ZipPath }
tar.exe -a -c -f $ZipPath -C $DistDir .
if ($LASTEXITCODE -ne 0) { throw "Failed to create ZIP archive." }

Write-Host "DONE! Portable package created at:" -ForegroundColor Green
Write-Host "  EXE Folder : $DistDir\SmartHire.exe"
Write-Host "  Share ZIP  : $ZipPath"
