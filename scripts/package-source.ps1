$ErrorActionPreference = 'Stop'
$projectRoot = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$artifactRoot = Join-Path $projectRoot 'artifacts'
New-Item -ItemType Directory -Path $artifactRoot -Force | Out-Null

# An explicit allowlist keeps private instructions, Git metadata, local state,
# generated indexes, dependencies and build output outside the source package.
$rootFiles = @('.gitignore', '.oxlintrc.json', 'README.md', 'CHANGELOG.md', 'TODO.md', 'THIRD_PARTY_NOTICES.md', 'package.json', 'package-lock.json', 'index.html', 'vite.config.ts', 'vitest.config.ts', 'playwright.config.ts', 'tsconfig.json', 'tsconfig.app.json', 'tsconfig.node.json', 'tsconfig.browser-tests.json', 'components.json')
$sourceFiles = @($rootFiles | ForEach-Object { Join-Path $projectRoot $_ } | Where-Object { Test-Path -LiteralPath $_ -PathType Leaf })
foreach ($directory in @('src', 'docs', 'e2e', 'scripts', 'public')) {
  $sourceDirectory = Join-Path $projectRoot $directory
  if (Test-Path -LiteralPath $sourceDirectory) {
    $sourceFiles += Get-ChildItem -LiteralPath $sourceDirectory -Recurse -File | Where-Object {
      $_.Extension -in @('.ts', '.tsx', '.css', '.svg', '.md', '.mjs', '.ps1', '.json', '.html', '.png', '.ico')
    } | ForEach-Object { $_.FullName }
  }
}
$sourceFiles = @($sourceFiles | Sort-Object -Unique)
Add-Type -AssemblyName System.IO.Compression
$archivePath = Join-Path $artifactRoot 'apex-command-centre-source.zip'
$archiveStream = [System.IO.File]::Open($archivePath, [System.IO.FileMode]::Create)
$archive = [System.IO.Compression.ZipArchive]::new($archiveStream, [System.IO.Compression.ZipArchiveMode]::Create)
$manifest = @()
try {
  foreach ($sourceFile in $sourceFiles) {
    $relative = [System.IO.Path]::GetRelativePath($projectRoot, $sourceFile).Replace('\', '/')
    if ($relative.StartsWith('../') -or $relative -match '(^|/)(\.env(?:\.[^/]*)?|AGENTS\.md|CONTRIBUTING\.md|\.codex|\.agents|\.git|node_modules|dist|graphify-out|\.obsidian)(/|$)') { throw "Excluded source path: $relative" }
    $entry = $archive.CreateEntry($relative, [System.IO.Compression.CompressionLevel]::Optimal)
    $outputStream = $entry.Open()
    $inputStream = [System.IO.File]::OpenRead($sourceFile)
    try { $inputStream.CopyTo($outputStream) } finally { $inputStream.Dispose(); $outputStream.Dispose() }
    $manifest += [PSCustomObject]@{ path = $relative; sha256 = (Get-FileHash -LiteralPath $sourceFile -Algorithm SHA256).Hash }
  }
} finally { $archive.Dispose(); $archiveStream.Dispose() }
$manifest | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $artifactRoot 'source-manifest.json') -Encoding utf8
$inspection = [System.IO.Compression.ZipFile]::OpenRead($archivePath)
try {
  if ($inspection.Entries.Count -ne $manifest.Count) { throw 'Archive entry count differs from manifest.' }
  foreach ($entry in $inspection.Entries) {
    $stream = $entry.Open()
    try { $hash = [Convert]::ToHexString([System.Security.Cryptography.SHA256]::HashData($stream)) } finally { $stream.Dispose() }
    if ($hash -ne ($manifest | Where-Object path -eq $entry.FullName).sha256) { throw "Archive hash mismatch: $($entry.FullName)" }
  }
} finally { $inspection.Dispose() }
Write-Output "Verified $($manifest.Count) source entries against SHA-256 manifest: $archivePath"
