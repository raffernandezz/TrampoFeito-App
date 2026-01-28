# Script para limpar cache do Metro e Expo no Windows
Write-Host "Limpando cache do Metro e Expo..." -ForegroundColor Yellow

# Limpar cache do Metro
if (Test-Path "node_modules\.cache") {
    Remove-Item -Recurse -Force "node_modules\.cache"
    Write-Host "✓ Cache do Metro removido" -ForegroundColor Green
}

# Limpar cache do Expo
if (Test-Path ".expo") {
    Remove-Item -Recurse -Force ".expo"
    Write-Host "✓ Cache do Expo removido" -ForegroundColor Green
}

# Limpar build do Android
if (Test-Path "android\app\build") {
    Remove-Item -Recurse -Force "android\app\build"
    Write-Host "✓ Build do Android removido" -ForegroundColor Green
}

# Limpar gradle cache
if (Test-Path "android\.gradle") {
    Remove-Item -Recurse -Force "android\.gradle"
    Write-Host "✓ Cache do Gradle removido" -ForegroundColor Green
}

Write-Host "`nCache limpo com sucesso! Agora execute: npm install" -ForegroundColor Green
