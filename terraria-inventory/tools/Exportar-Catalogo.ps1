param(
    [Parameter(Mandatory = $true)][string]$Terraria,
    [Parameter(Mandatory = $true)][string]$Saida,
    [switch]$AtualizarSite
)

$ErrorActionPreference = 'Stop'
$Terraria = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Terraria)
$Saida = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Saida)

if ([Environment]::Is64BitProcess) {
    $x86PowerShell = Join-Path $env:SystemRoot 'SysWOW64\WindowsPowerShell\v1.0\powershell.exe'
    $options = @('-NoProfile', '-File', $PSCommandPath, '-Terraria', $Terraria, '-Saida', $Saida)
    if ($AtualizarSite) { $options += '-AtualizarSite' }
    & $x86PowerShell @options
    exit $LASTEXITCODE
}

if (Test-Path -LiteralPath $Terraria -PathType Container) {
    $Terraria = Join-Path $Terraria 'Terraria.exe'
}
$Terraria = (Get-Item -LiteralPath $Terraria).FullName
if (Test-Path -LiteralPath $Saida) { throw "Escolha uma pasta de saida nova: $Saida" }

$xnaPath = Join-Path $env:SystemRoot 'Microsoft.NET\assembly\GAC_32\Microsoft.Xna.Framework'
$xna = Get-ChildItem -LiteralPath $xnaPath -Filter Microsoft.Xna.Framework.dll -Recurse -ErrorAction SilentlyContinue |
    Select-Object -First 1
if (!$xna) { throw 'Instale o Microsoft XNA Framework Redistributable 4.0 usado pelo Terraria para Windows.' }

Add-Type -Path (Join-Path $PSScriptRoot 'CatalogExporter.cs') -ReferencedAssemblies System.Drawing, System.Web.Extensions
$site = Split-Path -Parent $PSScriptRoot
$stage = "$Saida.tmp-$([Guid]::NewGuid().ToString('N'))"
try {
    [CatalogExporter]::Export($Terraria, $xna.FullName, $stage, $site)
    [IO.Directory]::Move($stage, $Saida)
    Write-Host "Exportado em $Saida"

    if ($AtualizarSite) {
        Get-ChildItem -LiteralPath (Join-Path $Saida 'sprites') -Filter 'Item_*.png' -File |
            Copy-Item -Destination (Join-Path $site 'sprites') -Force
        Copy-Item -LiteralPath (Join-Path $Saida 'items.json') -Destination $site -Force
        Write-Host "Catalogo do site atualizado em $site"
    }
} finally {
    if (Test-Path -LiteralPath $stage) {
        $resolvedStage = (Get-Item -LiteralPath $stage).FullName
        if ($resolvedStage -eq $stage) { Remove-Item -LiteralPath $resolvedStage -Recurse -Force }
    }
}
