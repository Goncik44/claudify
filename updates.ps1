# Automatyczne aktualizacje Spotify: block | allow | status   (Spotify moze dzialac)
#   block - Spotify nie zapisze pobranej aktualizacji, wiec sie nie podmieni (aktualizacja usuwa mod)
#   allow - cofa blokade
# Dziala tylko na uprawnieniach folderu. Plikow programu nie ruszamy: Spotify.dll ma podpis
# i po kazdej zmianie Spotify w ogole sie nie wlacza.
# Uwaga: ASCII bez polskich znakow (PowerShell 5.1).
param([Parameter(Mandatory)][ValidateSet('block','allow','status')]$Cmd)
$ErrorActionPreference = 'Stop'
$parent = "$env:LOCALAPPDATA\Spotify"
$folder = "$parent\Update"      # tu Spotify zapisuje pobrana aktualizacje
$me     = '*' + [Security.Principal.WindowsIdentity]::GetCurrent().User.Value

function Set-Acl2 { icacls @args | Out-Null; if ($LASTEXITCODE) { throw "icacls nie powiodl sie: $args" } }
function Test-Write {
  $probe = Join-Path $folder 'claudify-test.tmp'
  try { [IO.File]::WriteAllText($probe, 'x'); Remove-Item $probe; $true } catch { $false }
}

switch ($Cmd) {
  'block' {
    New-Item -ItemType Directory $folder -Force | Out-Null
    # najpierw bez starych blokad, zeby ponowne uruchomienie nie dokladalo kolejnych
    Set-Acl2 $folder /remove:d $me
    Set-Acl2 $parent /remove:d $me
    # zapis i kasowanie w folderze; w folderze wyzej tylko kasowanie "cudzych" podfolderow,
    # bo inaczej Spotify moglby usunac Update i utworzyc go od nowa
    Set-Acl2 $folder /deny "${me}:(OI)(CI)(WD,AD,DE,DC)"
    Set-Acl2 $parent /deny "${me}:(DC)"
    if (Test-Write) { throw 'Blokada aktualizacji nie zadzialala' }
    'Aktualizacje Spotify zablokowane'
  }
  'allow' {
    if (Test-Path $parent) { Set-Acl2 $parent /remove:d $me }
    if (Test-Path $folder) {
      Set-Acl2 $folder /remove:d $me
      if (-not (Get-ChildItem $folder -Force)) { Remove-Item $folder }
    }
    'Aktualizacje Spotify znowu wlaczone'
  }
  'status' {
    if ((Test-Path $folder) -and -not (Test-Write)) { 'Aktualizacje: zablokowane' } else { 'Aktualizacje: wlaczone' }
  }
}
