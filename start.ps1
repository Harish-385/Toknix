param(
    [switch]$BackendOnly
)

$Root = $PSScriptRoot
$Python = Join-Path $Root "venv\Scripts\python.exe"
$BackendDir = Join-Path $Root "backend"
$FrontendDir = Join-Path $Root "frontend"

if (-not (Test-Path $Python)) {
    Write-Error "Virtual environment not found at $Python"
    exit 1
}

Write-Host "Starting Toknix FastAPI backend on http://localhost:8000 ..." -ForegroundColor Green
$BackendProc = Start-Process -FilePath $Python `
    -ArgumentList "-m", "uvicorn", "app.main:app", "--app-dir", "`"$BackendDir`"", "--reload", "--port", "8000" `
    -PassThru -NoNewWindow

if ($BackendOnly) {
    try {
        Wait-Process -Id $BackendProc.Id
    } finally {
        if (-not $BackendProc.HasExited) { Stop-Process -Id $BackendProc.Id -Force }
    }
    exit 0
}

try {
    Write-Host "Starting Toknix Vite frontend on http://localhost:5173 ..." -ForegroundColor Cyan
    Push-Location $FrontendDir
    npm run dev
} finally {
    Pop-Location
    if ($BackendProc -and -not $BackendProc.HasExited) {
        Write-Host "Stopping backend..." -ForegroundColor Yellow
        Stop-Process -Id $BackendProc.Id -Force
    }
}
