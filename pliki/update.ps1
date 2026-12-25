# Aktualizacja jednym kliknieciem: pobiera najnowsze wydanie Claudify, instaluje i uruchamia ponownie.
# Uruchamia go pomocnik (beat.ps1) po kliknieciu "Zaktualizuj" w aplikacji. Uwaga: ASCII (PowerShell 5.1).
#   .\update.ps1 [-Zip plik.zip]    (-Zip: instalacja z gotowej paczki, do testow)
param([string]$Zip, [int]$Volume = -1)
$ErrorActionPreference = 'Stop'
$work = Join-Path $env:TEMP "claudify-update-$PID"
$apps = "$env:APPDATA\Spotify\Apps"
try {
  New-Item -ItemType Directory $work | Out-Null
  if (-not $Zip) {
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    $ProgressPreference = 'SilentlyContinue'   # pasek postepu w PS 5.1 mocno spowalnia pobieranie
    $Zip = "$work\Claudify.zip"
    Invoke-WebRequest 'https://github.com/Goncik44/claudify/releases/latest/download/Claudify.zip' -OutFile $Zip -UseBasicParsing
  }
  Expand-Archive -LiteralPath $Zip -DestinationPath "$work\new"
  $mod = "$work\new\Claudify\pliki\spotmod.ps1"
  if (-not (Test-Path $mod)) { throw 'Paczka nie zawiera Claudify' }   # sprawdzamy, zanim cokolwiek ruszymy
  & $mod apply
} catch {
  $_ | Out-File "$env:APPDATA\Spotify\spotmod\update-error.log"
} finally {
  # gdyby instalacja padla w polowie: Spotify musi miec z czego wstac
  if (-not (Test-Path "$apps\xpui\index.html") -and (Test-Path "$apps\xpui.spa.orig")) {
    Remove-Item "$apps\xpui" -Recurse -Force -ErrorAction SilentlyContinue   # pusty folder wygralby z .spa
    if (-not (Test-Path "$apps\xpui.spa")) { Copy-Item "$apps\xpui.spa.orig" "$apps\xpui.spa" }
  }
  Remove-Item $work -Recurse -Force -ErrorAction SilentlyContinue
  # tylko gdy instalacja zdazyla zamknac Spotify
  if (-not (Get-Process Spotify -ErrorAction SilentlyContinue)) {
    if ($Volume -ge 0) {   # glosnosc sprzed aktualizacji
      foreach ($f in @(Get-ChildItem "$env:APPDATA\Spotify\prefs", "$env:APPDATA\Spotify\Users\*\prefs" -ErrorAction SilentlyContinue)) {
        $text = [IO.File]::ReadAllText($f.FullName)
        [IO.File]::WriteAllText($f.FullName, ($text -replace '(?m)^app\.player\.volume=\d+', "app.player.volume=$([int]($Volume * 655.35))"))
      }
    }
    $link = Join-Path ([Environment]::GetFolderPath('Desktop')) 'Claudify.lnk'
    if (Test-Path $link) { Start-Process explorer.exe "`"$link`"" } else { Start-Process "$env:APPDATA\Spotify\Spotify.exe" }
  }
}
