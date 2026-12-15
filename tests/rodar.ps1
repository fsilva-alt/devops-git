<#
.SYNOPSIS
  Roda a suíte de testes dos laboratórios (tests/solucoes.sh) no Git Bash do Windows.

.DESCRIPTION
  Por padrão usa o Portable Git preparado por build/build.ps1 (build/.stage/runtime/tools/git),
  que é o mesmo Git empacotado no GitCourse.exe. O PATH fica limpo: só o Git escolhido e o
  System32, para que um Git instalado no computador não interfira.

  Tudo acontece em pastas temporárias; a configuração do Git e os labs reais não mudam.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File tests\rodar.ps1
  powershell -ExecutionPolicy Bypass -File tests\rodar.ps1 -GitDir "C:\Program Files\Git"
#>
param([string]$GitDir)

$ErrorActionPreference = 'Stop'
$raiz = Split-Path -Parent $PSScriptRoot

if (-not $GitDir) {
  $candidatos = @(
    (Join-Path $raiz 'build\.stage\runtime\tools\git'),
    $(if ($env:GITCOURSE_RUNTIME) { Join-Path $env:GITCOURSE_RUNTIME 'tools\git' }),
    (Join-Path $env:ProgramFiles 'Git')
  ) | Where-Object { $_ -and (Test-Path (Join-Path $_ 'usr\bin\bash.exe')) }
  if (-not $candidatos) {
    throw 'Git Bash não encontrado. Rode build\build.ps1 -Stage (prepara o Portable Git) ou passe -GitDir.'
  }
  $GitDir = @($candidatos)[0]
}

$GitDir = (Resolve-Path -LiteralPath $GitDir).Path
$mingw = @('ucrt64', 'mingw64', 'clangarm64') | Where-Object { Test-Path (Join-Path $GitDir "$_\bin\git.exe") } | Select-Object -First 1
if (-not $mingw) { throw "git.exe não encontrado em $GitDir" }

$env:PATH = @(
  (Join-Path $GitDir "$mingw\bin"),
  (Join-Path $GitDir 'usr\bin'),
  (Join-Path $env:SystemRoot 'System32'),
  $env:SystemRoot
) -join ';'
$env:MSYSTEM = $mingw.ToUpper()
Remove-Item Env:GIT_CONFIG_GLOBAL, Env:LABS_DIR, Env:GIT_DIR, Env:GIT_WORK_TREE -ErrorAction SilentlyContinue

Write-Host "Git Bash: $GitDir"
& (Join-Path $GitDir 'usr\bin\bash.exe') --noprofile --norc (Join-Path $raiz 'tests\solucoes.sh')
exit $LASTEXITCODE
