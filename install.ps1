# Windows entry point. Keep file selection and uninstall behavior in one place.
[CmdletBinding()]
param(
  [ValidateSet('codex', 'claude', 'agents', 'antigravity')]
  [string]$Target = 'codex',
  [string]$Dest = '',
  [switch]$Force,
  [switch]$Uninstall,
  [switch]$Repair,
  [switch]$RequireReady,
  [switch]$PurgePrefs
)
$ErrorActionPreference = 'Stop'
$parameters = @('--target', $Target)
if ($Dest) { $parameters += @('--dest', $Dest) }
if ($Force) { $parameters += '--force' }
if ($Uninstall) { $parameters += '--uninstall' }
if ($Repair) { $parameters += '--repair' }
if ($RequireReady) { $parameters += '--require-ready' }
if ($PurgePrefs) { $parameters += '--purge-prefs' }
& node (Join-Path $PSScriptRoot 'install.cjs') @parameters
exit $LASTEXITCODE
