<#
.SYNOPSIS
  Gera o GitCourse.exe: baixa os componentes fixados, monta o runtime, testa, empacota e compila.

.DESCRIPTION
  Só precisa do Windows 10/11 e do PowerShell que já vêm com ele: o launcher é compilado
  com o csc.exe do .NET Framework 4.x (parte do Windows). Nada é instalado.

  Etapas (sem parâmetros, roda todas):
    -Stage    baixa e confere (SHA-256) VSCodium, Portable Git e GitHub CLI e monta
              build\.stage\runtime com a extensão, as ferramentas e o curso
    -Test     testes da extensão (Node do VSCodium) e dos laboratórios (Git Bash empacotado)
    -Package  compacta o runtime e compila dist\GitCourse-<versão>-win-x64.exe

  Assinatura (opcional): defina GITCOURSE_SIGN_PFX (arquivo .pfx) e GITCOURSE_SIGN_PASSWORD;
  o signtool.exe do Windows SDK precisa estar no PATH ou em GITCOURSE_SIGNTOOL.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File build\build.ps1
  powershell -ExecutionPolicy Bypass -File build\build.ps1 -Stage -Test
#>
param(
  [switch]$Stage,
  [switch]$Test,
  [switch]$Package,
  [string]$Version
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
Add-Type -AssemblyName System.IO.Compression.FileSystem

if (-not ($Stage -or $Test -or $Package)) { $Stage = $true; $Test = $true; $Package = $true }

$root = Split-Path -Parent $PSScriptRoot
$build = Join-Path $root 'build'
$cache = Join-Path $build '.cache'
$stageDir = Join-Path $build '.stage'
$runtime = Join-Path $stageDir 'runtime'
$outDir = Join-Path $build '.out'
$dist = Join-Path $root 'dist'
$lock = Get-Content (Join-Path $build 'toolchain.lock.json') -Raw -Encoding UTF8 | ConvertFrom-Json
if (-not $Version) {
  $Version = (Get-Content (Join-Path $root 'extension\package.json') -Raw -Encoding UTF8 | ConvertFrom-Json).version
}

function Step($text) { Write-Host "`n== $text" -ForegroundColor Cyan }
function Info($text) { Write-Host "   $text" }

function Get-Component($name) {
  $c = $lock.components.$name
  New-Item -ItemType Directory -Force $cache | Out-Null
  $file = Join-Path $cache $c.file
  if (-not (Test-Path $file)) {
    Info "baixando $($c.file)"
    $tmp = "$file.part"
    Invoke-WebRequest -Uri $c.url -OutFile $tmp -UseBasicParsing
    Move-Item -Force $tmp $file
  }
  $hash = (Get-FileHash -Algorithm SHA256 $file).Hash.ToLowerInvariant()
  if ($hash -ne $c.sha256) {
    Remove-Item -Force $file
    throw "SHA-256 de $($c.file) não confere: esperado $($c.sha256), obtido $hash. Arquivo apagado."
  }
  Info "$name $($c.version) ok (sha256 $($hash.Substring(0, 12))…)"
  return $file
}

function Reset-Dir($dir) {
  if (Test-Path $dir) { Remove-Item -Recurse -Force $dir }
  New-Item -ItemType Directory -Force $dir | Out-Null
}

function Copy-Tree($from, $to, [string[]]$exclude = @()) {
  New-Item -ItemType Directory -Force $to | Out-Null
  $rc = @($from, $to, '/E', '/NFL', '/NDL', '/NJH', '/NJS', '/NP', '/R:1', '/W:1')
  if ($exclude.Count) { $rc += '/XD'; $rc += $exclude }
  & robocopy @rc | Out-Null
  if ($LASTEXITCODE -ge 8) { throw "robocopy falhou ($LASTEXITCODE): $from -> $to" }
  $global:LASTEXITCODE = 0
}

function Assert-LF($dir, $patterns) {
  $bad = Get-ChildItem -Path $dir -Recurse -File -Include $patterns | Where-Object {
    [IO.File]::ReadAllText($_.FullName).Contains("`r")
  }
  if ($bad) { throw "Arquivos com CRLF (quebram no Git Bash): $($bad.FullName -join ', '). Veja .gitattributes." }
}

# Build the course stylesheet into the bundled editor only. Verify the original
# resource first, then record the hash of the final CSS in the product manifest.
function Add-CourseStyles($editor) {
  $app = Join-Path $editor 'resources\app'
  $resource = 'vs/workbench/workbench.desktop.main.css'
  $css = Join-Path $app "out/$resource"
  $product = Join-Path $app 'product.json'
  $manifest = [IO.File]::ReadAllText($product)
  $sha = [Security.Cryptography.SHA256]::Create()
  try {
    $original = [Convert]::ToBase64String($sha.ComputeHash([IO.File]::ReadAllBytes($css))).TrimEnd('=')
    if (-not $manifest.Contains('"' + $resource + '": "' + $original + '"')) {
      throw "O CSS do VSCodium não confere com o manifesto do pacote."
    }
    $utf8 = [Text.UTF8Encoding]::new($false)
    $styles = [IO.File]::ReadAllText((Join-Path $root 'runtime\workbench.css'))
    [IO.File]::AppendAllText($css, [Environment]::NewLine + $styles, $utf8)
    $final = [Convert]::ToBase64String($sha.ComputeHash([IO.File]::ReadAllBytes($css))).TrimEnd('=')
    [IO.File]::WriteAllText($product, $manifest.Replace($original, $final), $utf8)
  } finally { $sha.Dispose() }
}

# ------------------------------------------------------------------ stage
if ($Stage) {
  Step "Componentes fixados (build\toolchain.lock.json)"
  $codiumZip = Get-Component 'vscodium'
  $gitSfx = Get-Component 'portablegit'
  $ghZip = Get-Component 'gh'

  Step "Montando o runtime em $runtime"
  Reset-Dir $runtime

  $editor = Join-Path $runtime 'editor'
  [IO.Compression.ZipFile]::ExtractToDirectory($codiumZip, $editor)
  if (Test-Path (Join-Path $editor 'data')) { throw 'O zip do VSCodium tem uma pasta data (modo portátil): o perfil ficaria dentro do runtime.' }
  $keep = @($lock.keepLocales)
  Get-ChildItem (Join-Path $editor 'locales') -Filter *.pak | Where-Object { $keep -notcontains $_.BaseName } | Remove-Item -Force
  Info "VSCodium $($lock.components.vscodium.version) (locales: $($keep -join ', '))"

  Add-CourseStyles $editor
  $builtin = Join-Path $editor 'resources\app\extensions\gitcourse'
  Copy-Tree (Join-Path $root 'extension') $builtin @('test', 'node_modules')
  Info 'extensão do curso (embutida no VSCodium)'

  $git = Join-Path $runtime 'tools\git'
  New-Item -ItemType Directory -Force $git | Out-Null
  $p = Start-Process -FilePath $gitSfx -ArgumentList @("-o`"$git`"", '-y') -Wait -PassThru -WindowStyle Hidden
  if ($p.ExitCode -ne 0 -or -not (Test-Path (Join-Path $git 'usr\bin\bash.exe'))) { throw "Falha ao extrair o Portable Git ($($p.ExitCode))" }
  # O post-install só cria /dev/shm e copia hosts/services do Windows de quem gerou o pacote: não é necessário.
  Remove-Item -Force -ErrorAction SilentlyContinue (Join-Path $git 'post-install.bat')
  Remove-Item -Recurse -Force -ErrorAction SilentlyContinue (Join-Path $git 'etc\post-install')
  foreach ($d in 'dev\shm', 'dev\mqueue', 'tmp') { New-Item -ItemType Directory -Force (Join-Path $git $d) | Out-Null }
  Info "Portable Git $($lock.components.portablegit.version)"

  $gh = Join-Path $runtime 'tools\gh'
  [IO.Compression.ZipFile]::ExtractToDirectory($ghZip, $gh)
  Info "GitHub CLI $($lock.components.gh.version)"

  Copy-Tree (Join-Path $root 'runtime\bin') (Join-Path $runtime 'tools\bin')
  Assert-LF (Join-Path $runtime 'tools\bin') @('*')
  Info 'ferramentas do curso (code, gh, git-credential-gitcourse)'

  $course = Join-Path $runtime 'course'
  New-Item -ItemType Directory -Force (Join-Path $course 'docs') | Out-Null
  foreach ($d in 'chapters', 'scripts', 'styles') { Copy-Tree (Join-Path $root $d) (Join-Path $course $d) }
  Copy-Item (Join-Path $root 'course.yml') $course
  Copy-Item (Join-Path $root 'LICENSE') $course
  foreach ($f in 'gabarito.md', 'autenticacao-github.md', 'guia-do-professor.md', 'ementa.md', 'instalacao.md') { Copy-Item (Join-Path $root "docs\$f") (Join-Path $course 'docs') }
  Assert-LF (Join-Path $course 'scripts') @('*.sh')
  Info 'conteúdo do curso'

  New-Item -ItemType Directory -Force (Join-Path $runtime 'profile-defaults') | Out-Null
  Copy-Item (Join-Path $root 'extension\settings\managed.json') (Join-Path $runtime 'profile-defaults\settings.json')

  $lic = Join-Path $runtime 'LICENSES'
  New-Item -ItemType Directory -Force $lic | Out-Null
  Copy-Item (Join-Path $editor 'resources\app\LICENSE.txt') (Join-Path $lic 'VSCodium-LICENSE.txt')
  Copy-Item (Join-Path $editor 'resources\app\ThirdPartyNotices.txt') (Join-Path $lic 'VSCodium-ThirdPartyNotices.txt')
  Copy-Item (Join-Path $git 'LICENSE.txt') (Join-Path $lic 'Git-for-Windows-LICENSE.txt')
  Copy-Item (Join-Path $gh 'LICENSE') (Join-Path $lic 'GitHub-CLI-LICENSE.txt')
  Copy-Item (Join-Path $root 'LICENSE') (Join-Path $lic 'GitCourse-LICENSE.txt')
  Get-ChildItem (Join-Path $root 'extension\vendor\licenses') | ForEach-Object { Copy-Item $_.FullName (Join-Path $lic $_.Name) }
  $notice = @(
    '# Componentes de terceiros do GitCourse', '',
    'O GitCourse inclui os componentes abaixo com suas licenças originais. A versão distribuída do VSCodium inclui a extensão do curso e ajustes de estilo na barra de título e no rodapé.', ''
  )
  foreach ($n in $lock.components.PSObject.Properties) {
    $c = $n.Value
    $notice += "- **$($n.Name) $($c.version)** — $($c.license). Código-fonte: $($c.source). Pacote: $($c.url) (SHA-256 $($c.sha256))"
  }
  foreach ($n in $lock.vendored.PSObject.Properties) { $notice += "- **$($n.Name) $($n.Value.version)** — $($n.Value.license), em $($n.Value.path)" }
  $notice += '', 'O Git for Windows inclui software sob a GPL v2; o código-fonte correspondente está em https://github.com/git-for-windows (tag da versão acima).'
  Set-Content -Encoding UTF8 (Join-Path $lic 'THIRD-PARTY-NOTICES.md') $notice
  Info 'licenças e avisos de terceiros'

  $versionInfo = [ordered]@{
    version = $Version
    built = (Get-Date).ToUniversalTime().ToString('s') + 'Z'
    vscodium = $lock.components.vscodium.version
    portablegit = $lock.components.portablegit.version
    gh = $lock.components.gh.version
  }
  $versionInfo | ConvertTo-Json | Set-Content -Encoding UTF8 (Join-Path $runtime 'version.json')
  $size = (Get-ChildItem $runtime -Recurse -File -Force | Measure-Object -Property Length -Sum)
  Info ("runtime: {0:N0} arquivos, {1:N0} MB" -f $size.Count, ($size.Sum / 1MB))
}

# ------------------------------------------------------------------ test
if ($Test) {
  if (-not (Test-Path (Join-Path $runtime 'editor\VSCodium.exe'))) { throw 'Runtime não montado: rode com -Stage antes.' }
  Step 'Isolamento de versões e restauração em pastas temporárias'
  $testExe = Join-Path $build '.stage\VersionDataTests.exe'
  & $lock.launcherCompiler /nologo /target:exe /platform:x64 /codepage:65001 /main:VersionDataTests "/out:$testExe" `
    /r:System.IO.Compression.dll /r:System.IO.Compression.FileSystem.dll /r:System.Windows.Forms.dll /r:System.Drawing.dll `
    "$root\launcher\GitCourse.cs" "$root\tests\VersionDataTests.cs"
  if ($LASTEXITCODE -ne 0) { throw 'Falha ao compilar o teste de versões' }
  & $testExe
  if ($LASTEXITCODE -ne 0) { throw 'Falha no isolamento de versões' }

  Step 'Testes da extensão (Node do VSCodium)'
  $env:ELECTRON_RUN_AS_NODE = '1'
  $env:GITCOURSE_GIT_DIR = Join-Path $runtime 'tools\git'
  & (Join-Path $runtime 'editor\VSCodium.exe') (Join-Path $root 'extension\test\run.js')
  $code = $LASTEXITCODE
  Remove-Item Env:ELECTRON_RUN_AS_NODE, Env:GITCOURSE_GIT_DIR
  if ($code -ne 0) { throw "Testes da extensão falharam ($code)" }

  Step 'Testes dos laboratórios (Git Bash empacotado)'
  & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $root 'tests\rodar.ps1') -GitDir (Join-Path $runtime 'tools\git')
  if ($LASTEXITCODE -ne 0) { throw "Testes dos laboratórios falharam ($LASTEXITCODE)" }
}

# ------------------------------------------------------------------ package
if ($Package) {
  if (-not (Test-Path (Join-Path $runtime 'editor\VSCodium.exe'))) { throw 'Runtime não montado: rode com -Stage antes.' }
  Step 'Pacote (payload.zip)'
  Reset-Dir $outDir
  $payload = Join-Path $outDir 'payload.zip'
  [IO.Compression.ZipFile]::CreateFromDirectory($runtime, $payload, [IO.Compression.CompressionLevel]::Optimal, $false)
  # O editor pode gravar arquivos de cache enquanto o pacote é gerado.
  # Conte apenas os arquivos que o instalador vai extrair do ZIP pronto.
  $archive = [IO.Compression.ZipFile]::OpenRead($payload)
  try {
    $files = $archive.Entries | Where-Object { $_.FullName -notmatch '[\\/]$' } | Measure-Object -Property Length -Sum
  } finally { $archive.Dispose() }
  $sha = (Get-FileHash -Algorithm SHA256 $payload).Hash.ToLowerInvariant()
  $manifest = [ordered]@{ version = $Version; sha256 = $sha; files = $files.Count; bytes = [long]$files.Sum }
  $manifest | ConvertTo-Json | Set-Content -Encoding UTF8 (Join-Path $outDir 'payload.json')
  Info ("{0:N0} arquivos, {1:N0} MB -> {2:N0} MB compactados" -f $files.Count, ($files.Sum / 1MB), ((Get-Item $payload).Length / 1MB))

  Step 'Launcher (csc.exe do .NET Framework, parte do Windows)'
  $csc = $lock.launcherCompiler
  if (-not (Test-Path $csc)) { throw "csc.exe não encontrado em $csc" }
  New-Item -ItemType Directory -Force $dist | Out-Null
  $exe = Join-Path $dist "GitCourse-$Version-win-x64.exe"
  $launcher = Join-Path $root 'launcher'
  & $csc /nologo /target:winexe /platform:x64 /optimize+ /codepage:65001 /utf8output `
    "/out:$exe" "/win32icon:$launcher\gitcourse.ico" "/win32manifest:$launcher\app.manifest" `
    "/resource:$payload,GitCourse.payload.zip" "/resource:$outDir\payload.json,GitCourse.payload.json" `
    /r:System.IO.Compression.dll /r:System.IO.Compression.FileSystem.dll /r:System.Windows.Forms.dll /r:System.Drawing.dll `
    "$launcher\GitCourse.cs"
  if ($LASTEXITCODE -ne 0) { throw "csc.exe falhou ($LASTEXITCODE)" }

  if ($env:GITCOURSE_SIGN_PFX) {
    Step 'Assinatura'
    $signtool = if ($env:GITCOURSE_SIGNTOOL) { $env:GITCOURSE_SIGNTOOL } else { 'signtool.exe' }
    & $signtool sign /fd SHA256 /td SHA256 /tr http://timestamp.digicert.com /f $env:GITCOURSE_SIGN_PFX /p $env:GITCOURSE_SIGN_PASSWORD $exe
    if ($LASTEXITCODE -ne 0) { throw 'signtool falhou' }
    & $signtool verify /pa $exe
    if ($LASTEXITCODE -ne 0) { throw 'assinatura inválida' }
  } else {
    Info 'sem assinatura (defina GITCOURSE_SIGN_PFX para assinar)'
  }

  $exeHash = (Get-FileHash -Algorithm SHA256 $exe).Hash.ToLowerInvariant()
  Set-Content -Encoding ASCII "$exe.sha256" "$exeHash  $(Split-Path -Leaf $exe)"
  Step 'Pronto'
  Info ("{0} ({1:N0} MB)" -f $exe, ((Get-Item $exe).Length / 1MB))
  Info "SHA-256 $exeHash"
}
