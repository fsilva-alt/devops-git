<#
.SYNOPSIS
  Abre o GitCourse em modo de desenvolvimento: o VSCodium do runtime montado (build\.stage),
  com a extensão, o conteúdo e as ferramentas lidos direto do repositório.

.DESCRIPTION
  Mudou um capítulo, um script ou a extensão? Feche a janela e rode de novo (ou use
  "Developer: Reload Window"). Os dados ficam em build\.dev-home, separados dos seus.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File build\dev.ps1            # usa build\.dev-home
  powershell -ExecutionPolicy Bypass -File build\dev.ps1 -Fresh     # começa do zero
#>
param(
  [switch]$Fresh,
  [string]$HomeDir,
  [string]$LabsDir,
  [switch]$NoDevExtension
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$runtime = Join-Path $root 'build\.stage\runtime'
$editor = Join-Path $runtime 'editor\VSCodium.exe'
if (-not (Test-Path $editor)) { throw 'Runtime não montado. Rode antes: build\build.ps1 -Stage' }

if (-not $HomeDir) { $HomeDir = Join-Path $root 'build\.dev-home' }
if (-not $LabsDir) { $LabsDir = Join-Path $HomeDir 'labs' }
if ($Fresh -and (Test-Path $HomeDir)) { Remove-Item -Recurse -Force $HomeDir }
$profileDir = Join-Path $HomeDir 'profile'
$userData = Join-Path $profileDir 'user-data'
$extensions = Join-Path $profileDir 'extensions'
foreach ($d in (Join-Path $userData 'User'), $extensions, $LabsDir, (Join-Path $profileDir 'gh')) { New-Item -ItemType Directory -Force $d | Out-Null }
$settings = Join-Path $userData 'User\settings.json'
if (-not (Test-Path $settings)) { Copy-Item (Join-Path $root 'extension\settings\managed.json') $settings }
$gitconfig = Join-Path $profileDir 'gitconfig'
if (-not (Test-Path $gitconfig)) { New-Item -ItemType File $gitconfig | Out-Null }

$git = Join-Path $runtime 'tools\git'
$vars = [ordered]@{
  GITCOURSE_VERSION     = 'dev'
  GITCOURSE_HOME        = $HomeDir
  GITCOURSE_RUNTIME     = $runtime
  GITCOURSE_COURSE      = $root
  GITCOURSE_LABS        = $LabsDir
  GITCOURSE_GIT_DIR     = $git
  GITCOURSE_TOOLS_BIN   = (Join-Path $root 'runtime\bin')
  GITCOURSE_GH_EXE      = (Join-Path $runtime 'tools\gh\bin\gh.exe')
  GITCOURSE_EDITOR_EXE  = $editor
  GITCOURSE_EDITOR_CLI  = (Join-Path $runtime 'editor\bin\codium')
  GITCOURSE_BROKER_FILE = (Join-Path $HomeDir 'auth\broker')
  LABS_DIR              = $LabsDir
  GIT_CONFIG_GLOBAL     = $gitconfig
  GIT_CONFIG_NOSYSTEM   = '1'
  GIT_CONFIG_COUNT      = '5'
  GIT_CONFIG_KEY_0      = 'credential.https://github.com.helper'
  GIT_CONFIG_VALUE_0    = 'gitcourse'
  GIT_CONFIG_KEY_1      = 'core.autocrlf'
  GIT_CONFIG_VALUE_1    = 'false'
  GIT_CONFIG_KEY_2      = 'core.fscache'
  GIT_CONFIG_VALUE_2    = 'true'
  GIT_CONFIG_KEY_3      = 'core.symlinks'
  GIT_CONFIG_VALUE_3    = 'false'
  GIT_CONFIG_KEY_4      = 'help.format'
  GIT_CONFIG_VALUE_4    = 'html'
  GH_CONFIG_DIR         = (Join-Path $profileDir 'gh')
  GH_NO_UPDATE_NOTIFIER = '1'
  VSCODE_PORTABLE       = $profileDir
}
foreach ($k in $vars.Keys) { Set-Item "Env:$k" $vars[$k] }
$env:PATH = @((Join-Path $root 'runtime\bin'), (Join-Path $root 'scripts'), (Join-Path $git 'cmd'), $env:PATH) -join ';'
Remove-Item Env:ELECTRON_RUN_AS_NODE -ErrorAction SilentlyContinue

$argv = @('--user-data-dir', "`"$userData`"", '--extensions-dir', "`"$extensions`"", '--disable-workspace-trust')
if (-not $NoDevExtension) { $argv += "--extensionDevelopmentPath=`"$(Join-Path $root 'extension')`"" }
$argv += "`"$LabsDir`""
Write-Host "GitCourse (dev): dados em $HomeDir, labs em $LabsDir"
Start-Process -FilePath $editor -ArgumentList $argv | Out-Null
