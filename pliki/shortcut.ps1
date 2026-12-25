# Skroty na pulpicie i w menu Start (wyszukiwarka Windows): "Spotify" zamieniany na "Claudify",
# ktory startuje Spotify razem z pomocnikiem audio.
#   .\shortcut.ps1 install | restore
param([Parameter(Mandatory)][ValidateSet('install','restore')]$Cmd)
$ErrorActionPreference = 'Stop'
$helper  = "$env:APPDATA\Spotify\spotmod"
$desktop = [Environment]::GetFolderPath('Desktop')
$old     = Join-Path $desktop 'Spotify (mod).lnk'
# miejsce skrotu -> nazwa kopii oryginalu
$places = @(
  @{ dir = $desktop; backup = Join-Path $helper 'Spotify-original.lnk' }
  @{ dir = [Environment]::GetFolderPath('Programs'); backup = Join-Path $helper 'Spotify-start.lnk' }
)
if (Test-Path $old) { Remove-Item $old }

if ($Cmd -eq 'restore') {
  foreach ($p in $places) {
    $brand = Join-Path $p.dir 'Claudify.lnk'
    if (Test-Path $brand) { Remove-Item $brand }
    if (Test-Path $p.backup) { Copy-Item $p.backup (Join-Path $p.dir 'Spotify.lnk') -Force }
  }
  'Przywrocono oryginalne skroty Spotify'
  return
}

New-Item -ItemType Directory $helper -Force | Out-Null
Copy-Item "$PSScriptRoot\beat.ps1" "$helper\beat.ps1" -Force
Copy-Item "$PSScriptRoot\claudify.ico" "$helper\claudify.ico" -Force
Copy-Item "$PSScriptRoot\update.ps1" "$helper\update.ps1" -Force
$shell = New-Object -ComObject WScript.Shell
foreach ($p in $places) {
  $link = Join-Path $p.dir 'Spotify.lnk'
  # kopie robimy tylko z oryginalu, zeby drugie uruchomienie jej nie nadpisalo naszym skrotem
  if ((Test-Path $link) -and $shell.CreateShortcut($link).Arguments -notlike '*beat.ps1*') { Copy-Item $link $p.backup -Force }
  $sc = $shell.CreateShortcut((Join-Path $p.dir 'Claudify.lnk'))
  # conhost --headless: inaczej Windows 11 pokazuje okno terminala mimo -WindowStyle Hidden
  $sc.TargetPath = "$env:SystemRoot\System32\conhost.exe"
  $sc.Arguments = "--headless `"$PSHOME\powershell.exe`" -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$helper\beat.ps1`" -Spotify"
  $sc.WorkingDirectory = $helper
  $sc.IconLocation = "$helper\claudify.ico,0"
  $sc.Description = 'Spotify z modem Claudify'
  $sc.WindowStyle = 7
  $sc.Save()
  # stary skrot "Spotify" znika (oryginal zostaje w kopii)
  if (Test-Path $link) { Remove-Item $link }
}
'Skroty Claudify na pulpicie i w menu Start gotowe'
