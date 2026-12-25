# spotmod: tiny Spicetify-like patcher.  Usage: .\spotmod.ps1 apply | restore
param([Parameter(Mandatory)][ValidateSet('apply','restore')]$Cmd)
$ErrorActionPreference = 'Stop'
$apps = "$env:APPDATA\Spotify\Apps"
$spa  = "$apps\xpui.spa"
$out  = "$apps\xpui"          # Spotify prefers this folder over the .spa
$here = $PSScriptRoot
$helper = "$env:APPDATA\Spotify\spotmod"   # kopia beat.ps1 (folder projektu moze zniknac)

if (-not (Test-Path $spa) -and -not (Test-Path "$spa.orig")) { throw "Nie znaleziono $spa (desktopowy Spotify zainstalowany?)" }
Get-Process Spotify -ErrorAction SilentlyContinue | Stop-Process -Force
# pomocnik z poprzedniej instalacji trzyma swoj folder i port, wiec tez go zamykamy
Get-CimInstance Win32_Process -Filter "Name='powershell.exe' OR Name='conhost.exe'" |
  Where-Object { $_.CommandLine -like '*\Spotify\spotmod\beat.ps1*' } |
  ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
Start-Sleep 1
if (Test-Path $out) { Remove-Item $out -Recurse -Force }
# Spotify laduje folder xpui tylko gdy nie ma xpui.spa: oryginal trzymamy jako .orig
$orig = "$spa.orig"
if (Test-Path $spa) { Move-Item $spa $orig -Force }   # swiezy .spa (np. po aktualizacji Spotify) wygrywa ze starym .orig
if ($Cmd -eq 'restore') {
  Move-Item $orig $spa -Force
  & "$here\updates.ps1" allow
  & "$here\shortcut.ps1" restore   # przed usunieciem $helper: tam lezy kopia oryginalu
  if (Test-Path $helper) { Remove-Item $helper -Recurse -Force }
  'Przywrocono oryginalny xpui.spa'; return
}
$spa = $orig

New-Item -ItemType Directory $out | Out-Null
# .NET ZipFile odrzuca wpisy tego archiwum, bsdtar nie; cmd bo PS 5.1 traktuje ostrzezenie tar na stderr jako blad
cmd /c "%SystemRoot%\System32\tar.exe -xf `"$spa`" -C `"$out`" 2>nul"   # tar Windows: inny (np. z Gita) nie czyta ZIP
if (-not (Test-Path "$out\index.html")) { throw 'Rozpakowanie xpui.spa nie powiodlo sie' }

# kopiuj mod + pluginy, wygeneruj manifest (loader nie umie listowac katalogow)
Copy-Item "$here\mod" "$out\mod" -Recurse
Copy-Item "$here\plugins" "$out\mod\plugins" -Recurse
Copy-Item "$here\themes" "$out\mod\themes" -Recurse
$plugins = @(Get-ChildItem "$here\plugins" -Filter *.js | ForEach-Object Name)
# motyw = themes\<id>.css, pierwsza linia: /* Nazwa; #tlo; #akcent */ (do przycisku w ustawieniach)
$themes = @(Get-ChildItem "$here\themes" -Filter *.css | ForEach-Object {
  $m = [regex]::Match((Get-Content $_.FullName -TotalCount 1 -Encoding utf8), '^/\*\s*(.+?);\s*(#\w+);\s*(#\w+)\s*\*/')
  @{ id = $_.BaseName; name = $(if ($m.Success) { $m.Groups[1].Value } else { $_.BaseName }); colors = @($(if ($m.Success) { $m.Groups[2].Value, $m.Groups[3].Value } else { '#222', '#888' })) }
})
@{ plugins = $plugins; themes = $themes } | ConvertTo-Json -Compress -Depth 4 | Set-Content "$out\mod\manifest.json" -Encoding utf8

# wstrzyknij loader.js do index.html (motyw i reszte laduje sam loader)
$idx = Get-Content "$out\index.html" -Raw -Encoding utf8
$idx = $idx.Replace('</head>', '<style id="sm-pre">html,body{background:#030611!important}</style></head>')   # bez szarego okna na starcie
$idx = $idx.Replace('<body>', '<body><script src="/mod/boot.js"></script>')   # ekran startowy Claudify, przed aplikacja
$idx = $idx.Replace('<script defer="defer" src="/xpui-snapshot.js">', '<script type="sm/later" src="/xpui-snapshot.js">')   # aplikacja rusza po pierwszej klatce (boot.js)
$idx = $idx.Replace('</body>', '<script type="sm/later" src="/mod/loader.js"></script></body>')
if ($idx -notlike '*/mod/boot.js*' -or $idx -notlike '*/mod/loader.js*') {
  Remove-Item $out -Recurse -Force; Move-Item $orig "$apps\xpui.spa" -Force
  throw 'Ta wersja Spotify ma inna budowe i mod do niej nie pasuje. Spotify zostal bez zmian.'
}
Set-Content "$out\index.html" $idx -Encoding utf8 -NoNewline

# pomocnik audio + podmiana skrotow Spotify na pulpicie i w menu Start
& "$here\shortcut.ps1" install

# aktualizacja Spotify usuwa mod, wiec ja blokujemy (cofniecie: updates.ps1 allow)
& "$here\updates.ps1" block

"Zastosowano. Pluginy: $($plugins -join ', '). Uruchom Spotify skrotem z pulpitu."

