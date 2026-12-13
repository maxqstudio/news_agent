param(
  [string]$Name,
  [string]$Title = $Name,
  [string]$Hashtags = '',
  [string]$SearxngUrl = ''
)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
if (!(Test-Path 'project/project.json') -and [string]::IsNullOrWhiteSpace($Name)) {
  $Name = Read-Host 'Nama proyek berita'
  if (!$Name.Trim()) {throw 'Nama proyek wajib'}
  if (!$Title) {$Title=$Name}
}
if ([int](node -p 'process.versions.node.split(".")[0]') -lt 24) { throw 'Gunakan Node.js 24 atau lebih baru' }
npm.cmd --prefix video ci --no-audit --no-fund
if ($LASTEXITCODE -ne 0) { throw 'npm ci gagal' }

$cache = Join-Path $PSScriptRoot '.setup'
New-Item -ItemType Directory -Force -Path $cache,'video/.bin' | Out-Null
$bin = 'video/.bin/yt-dlp.exe'
if (!(Test-Path $bin)) {
  $tmp = Join-Path $cache 'yt-dlp.download'
  Invoke-WebRequest 'https://github.com/yt-dlp/yt-dlp/releases/download/2026.12.12/yt-dlp.exe' -OutFile $tmp -UseBasicParsing
  if ((Get-FileHash $tmp -Algorithm SHA256).Hash -ne '4ECF269CF8D492DF9A1E5C8B52658A2B531BB18CB7739045229707FA3D8C76B6') {throw 'Checksum yt-dlp salah'}
  Copy-Item -LiteralPath $tmp -Destination $bin
}

$skills = (Get-Content -Raw 'skills-lock.json' | ConvertFrom-Json).skills
$repo = Join-Path $cache 'remotion-skills'
foreach ($entry in $skills.PSObject.Properties) {
  $dest = Join-Path '.agents/skills' $entry.Name
  if (Test-Path "$dest/SKILL.md") {continue}
  if (!(Test-Path "$repo/.git")) {
    git clone --no-checkout https://github.com/remotion-dev/skills.git $repo
    if ($LASTEXITCODE -ne 0) {throw 'Download skill Remotion gagal'}
  }
  $revision = $entry.Value.commit
  $source = Split-Path -Parent $entry.Value.skillPath
  git -C $repo checkout $revision -- ($source.Replace('\','/'))
  if ($LASTEXITCODE -ne 0) {throw "Skill gagal diambil $source"}
  Copy-Item -LiteralPath (Join-Path $repo $source) -Destination $dest -Recurse
}
if (!(Test-Path 'project/project.json')) {
  if ($Hashtags) {node video/news_agent.mjs setup $Name $Title $Hashtags}
  else {node video/news_agent.mjs setup $Name $Title}
} else {
  node video/news_agent.mjs setup
}
if ($LASTEXITCODE -ne 0) {throw 'Periksa konfigurasi proyek'}
if ($SearxngUrl) {
  node video/news_agent.mjs searxng $SearxngUrl
  if ($LASTEXITCODE -ne 0) {throw 'Periksa URL SearXNG'}
}
node video/news_agent.mjs doctor
if ($LASTEXITCODE -ne 0) {throw 'Periksa instalasi tools'}
