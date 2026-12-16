<#
.SYNOPSIS
  Teste de fumaça do app de verdade: abre o GitCourse num perfil temporário, abre o
  desafio 03, verifica (deve reprovar com dicas), mostra a resposta, lê o grafo, confere o
  broker e o ajudante de credenciais, e fecha sozinho.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File build\smoke-test.ps1 -Exe dist\GitCourse-1.2.0-win-x64.exe -Restart -TestReset
  powershell -ExecutionPolicy Bypass -File build\smoke-test.ps1 -Dev     # runtime montado + repositório
#>
param(
  [string]$Exe,
  [switch]$Dev,
  [switch]$Restart,
  [switch]$TestReset,
  [int]$TimeoutSec = 300,
  [switch]$Keep
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
if (-not $Exe -and -not $Dev) { throw 'Use -Exe <GitCourse.exe> ou -Dev.' }

if ($TestReset -and -not ($Exe -and $Restart)) { throw 'Use -TestReset com -Exe e -Restart.' }
$tmp = Join-Path $env:TEMP ("gitcourse-smoke-" + [guid]::NewGuid().ToString('N').Substring(0, 8))
$homeDir = Join-Path $tmp 'home'
$labs = Join-Path $tmp 'labs'
$report = Join-Path $tmp 'smoke.json'
New-Item -ItemType Directory -Force $homeDir, $labs | Out-Null
if ($Restart -and -not $Exe) { throw 'Use -Restart com -Exe.' }
if ($Restart) { $env:GITCOURSE_SMOKE_PREPARE_RESUME = '1' }
$env:GITCOURSE_SMOKE_TEST = $report
$env:GITCOURSE_HOME_ROOT = $homeDir
$env:GITCOURSE_LABS_ROOT = $labs
$env:GITCOURSE_HOME = $homeDir
$env:GITCOURSE_LABS = $labs

$started = Get-Date
if ($Exe) {
  $Exe = (Resolve-Path $Exe).Path
  Write-Host "Abrindo $Exe (extração no primeiro uso)…"
  $p = Start-Process -FilePath $Exe -WindowStyle Hidden -PassThru -Wait
  if ($p.ExitCode -ne 0) { throw "O launcher saiu com código $($p.ExitCode). Veja $homeDir\logs\launcher.log" }
  Write-Host ("Launcher terminou em {0:N0} s" -f ((Get-Date) - $started).TotalSeconds)
} else {
  & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $root 'build\dev.ps1') -HomeDir $homeDir -LabsDir $labs
}

while (-not (Test-Path $report)) {
  if (((Get-Date) - $started).TotalSeconds -gt $TimeoutSec) { throw "Sem relatório depois de $TimeoutSec s (veja $homeDir)." }
  Start-Sleep -Seconds 2
}
Start-Sleep -Seconds 1
$r = Get-Content $report -Raw -Encoding UTF8 | ConvertFrom-Json
Write-Host ("Relatório em {0:N0} s: {1} módulos" -f ((Get-Date) - $started).TotalSeconds, $r.modules)
foreach ($s in $r.steps) {
  $mark = if ($s.ok) { 'ok  ' } else { 'FAIL' }
  $detail = if ($s.ok) { ($s.value | ConvertTo-Json -Compress -Depth 4) } else { $s.error }
  Write-Host "  $mark $($s.name)  $detail"
}

if ($Restart -and -not $r.errors.Count) {
  Write-Host 'Reabrindo o executável no mesmo perfil temporário'
  $env:GITCOURSE_SMOKE_RESUME = '1'
  $env:GITCOURSE_SMOKE_TEST = Join-Path $tmp 'retomada.json'
  $p = Start-Process -FilePath $Exe -WindowStyle Hidden -PassThru -Wait
  if ($p.ExitCode -ne 0) { throw "Erro ao reabrir o curso ($($p.ExitCode))." }
  $r = Get-Content $env:GITCOURSE_SMOKE_TEST -Raw -Encoding UTF8 | ConvertFrom-Json
  foreach ($s in $r.steps) { Write-Host "$($s.name) - $($s.ok) $($s.error)" }
  if ($r.steps.Count -ne 2) { throw 'A segunda abertura não conferiu os dados salvos.' }
}
if ($TestReset -and -not $r.errors.Count) {
  # Only the temporary profile of this test run. Use the same cleanup code as
  # the launcher, without giving the distributed application a silent reset mode.
  $scratch = (Resolve-Path -LiteralPath $tmp).Path
  if ((Split-Path -Parent $scratch) -ne (Resolve-Path -LiteralPath $env:TEMP).Path -or
      (Split-Path -Leaf $scratch) -notmatch '^gitcourse-smoke-[0-9a-f]{8}$') { throw 'Pasta temporária inválida.' }
  $versions = @(Get-ChildItem -LiteralPath $homeDir -Directory -Filter 'v*')
  if ($versions.Count -ne 1) { throw 'O teste esperava uma única versão no perfil temporário.' }
  $version = $versions[0].Name.Substring(1)
  $testSource = Get-Content -LiteralPath (Join-Path $root 'launcher\GitCourse.cs') -Raw -Encoding UTF8
  $testSource += @'

public static class ResetTest {
    public static void Run(string root, string version) {
        var data = new GitCourse.VersionData(Path.Combine(root,"home"), Path.Combine(root,"labs"), version);
        if (!File.Exists(Path.Combine(data.Labs,"01-meu-primeiro-repositorio","pizza.md"))) throw new Exception("Faltou a receita do teste.");
        data.Clear();
        data.Prepare();
        if (Directory.GetFileSystemEntries(data.Home).Length != 1 || Directory.GetFileSystemEntries(data.Labs).Length != 1)
            throw new Exception("Dados da turma anterior encontrados.");
    }
}
'@
  Add-Type -TypeDefinition $testSource -ReferencedAssemblies 'System','System.Core','System.IO.Compression','System.IO.Compression.FileSystem','System.Windows.Forms','System.Drawing'
  [ResetTest]::Run($scratch, $version)
  Write-Host 'Perfil temporário restaurado. Conferindo a primeira tela novamente.'
  Remove-Item Env:GITCOURSE_SMOKE_RESUME, Env:GITCOURSE_SMOKE_PREPARE_RESUME -ErrorAction SilentlyContinue
  $env:GITCOURSE_SMOKE_TEST = Join-Path $tmp 'restauracao.json'
  $p = Start-Process -FilePath $Exe -WindowStyle Hidden -PassThru -Wait
  if ($p.ExitCode -ne 0) { throw "Erro ao reabrir após a restauração ($($p.ExitCode))." }
  $r = Get-Content $env:GITCOURSE_SMOKE_TEST -Raw -Encoding UTF8 | ConvertFrom-Json
  if (-not $r.steps[0].ok -or (Test-Path -LiteralPath (Join-Path $labs "v$version\labs\01-meu-primeiro-repositorio"))) { throw 'O curso não voltou ao início.' }
  Write-Host 'OK: a versão reabriu do início e sem o laboratório da turma anterior.'
}
# Wait for the window to close itself; then clean up processes that use the temporary profile.
$deadline = (Get-Date).AddSeconds(30)
do {
  $left = @(Get-CimInstance Win32_Process -Filter "Name = 'VSCodium.exe'" | Where-Object { $_.CommandLine -and $_.CommandLine.Contains($tmp) })
  if (-not $left) { break }
  Start-Sleep -Seconds 1
} while ((Get-Date) -lt $deadline)
foreach ($x in $left) { Stop-Process -Id $x.ProcessId -Force -ErrorAction SilentlyContinue }
if (-not $Keep) {
  Start-Sleep -Seconds 2
  $scratch = (Resolve-Path -LiteralPath $tmp).Path
  if ((Split-Path -Parent $scratch) -ne (Resolve-Path -LiteralPath $env:TEMP).Path -or
      (Split-Path -Leaf $scratch) -notmatch '^gitcourse-smoke-[0-9a-f]{8}$') { throw 'Pasta temporária inválida.' }
  Remove-Item -LiteralPath $scratch -Recurse -Force -ErrorAction SilentlyContinue
} else {
  Write-Host "Mantido: $tmp"
}
Remove-Item Env:GITCOURSE_SMOKE_TEST, Env:GITCOURSE_SMOKE_RESUME, Env:GITCOURSE_SMOKE_PREPARE_RESUME, Env:GITCOURSE_HOME_ROOT, Env:GITCOURSE_LABS_ROOT, Env:GITCOURSE_HOME, Env:GITCOURSE_LABS -ErrorAction SilentlyContinue
if ($r.errors.Count) { throw "Falhou: $($r.errors -join ', ')" }
Write-Host 'Teste de fumaça: tudo certo.' -ForegroundColor Green
