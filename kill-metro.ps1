# Script para matar processos Node que podem estar usando a porta 8081
Write-Host "Procurando processos Node usando a porta 8081..." -ForegroundColor Yellow

$processes = Get-NetTCPConnection -LocalPort 8081 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique

if ($processes) {
    foreach ($pid in $processes) {
        $proc = Get-Process -Id $pid -ErrorAction SilentlyContinue
        if ($proc) {
            Write-Host "Encerrando processo: $($proc.ProcessName) (PID: $pid)" -ForegroundColor Yellow
            Stop-Process -Id $pid -Force -ErrorAction SilentlyContinue
        }
    }
    Write-Host "✓ Processos encerrados" -ForegroundColor Green
} else {
    Write-Host "Nenhum processo encontrado na porta 8081" -ForegroundColor Green
}

# Também mata processos Metro/Expo
Get-Process -Name node -ErrorAction SilentlyContinue | Where-Object {
    $_.CommandLine -like "*metro*" -or $_.CommandLine -like "*expo*"
} | ForEach-Object {
    Write-Host "Encerrando processo Metro/Expo: PID $($_.Id)" -ForegroundColor Yellow
    Stop-Process -Id $_.Id -Force -ErrorAction SilentlyContinue
}

Write-Host "`nPronto! Agora você pode iniciar o Metro bundler novamente." -ForegroundColor Green
