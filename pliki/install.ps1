# Instalator Claudify (uruchamia go INSTALUJ.bat). Sprawdza Spotify, naklada mod i go uruchamia.
# Uwaga: ASCII bez polskich znakow (PowerShell 5.1).
$ErrorActionPreference = 'Stop'
$apps = "$env:APPDATA\Spotify\Apps"
try {
  if (-not (Test-Path "$env:APPDATA\Spotify\Spotify.exe")) {
    if (Get-AppxPackage *SpotifyMusic*) {
      Write-Host 'Masz Spotify z Microsoft Store, a tej wersji nie da sie modowac.' -ForegroundColor Yellow
      Write-Host 'Odinstaluj ja i zainstaluj Spotify ze strony spotify.com/download.'
    } else {
      Write-Host 'Nie widze Spotify. Zainstaluj je ze strony spotify.com/download, zaloguj sie i uruchom INSTALUJ.bat jeszcze raz.' -ForegroundColor Yellow
    }
    Start-Process 'https://www.spotify.com/download/windows/'
    exit 1
  }
  if (-not (Test-Path "$apps\xpui.spa") -and -not (Test-Path "$apps\xpui.spa.orig")) {
    throw 'Brak pliku xpui.spa. Jesli masz Spicetify albo inny mod, najpierw go usun (np. spicetify restore).'
  }
  & "$PSScriptRoot\spotmod.ps1" apply
  Start-Process explorer.exe "`"$([Environment]::GetFolderPath('Desktop'))\Claudify.lnk`""
  Write-Host ''
  Write-Host 'Gotowe. Claudify sie uruchamia, a skrot masz na pulpicie.' -ForegroundColor Green
} catch {
  Write-Host ''
  Write-Host "Nie udalo sie: $($_.Exception.Message)" -ForegroundColor Red
  exit 1
}
