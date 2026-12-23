# Descarga las RSS de los podcasts de Natasha y genera web/data/podcasts.js
# Uso:  powershell -ExecutionPolicy Bypass -File scripts\actualizar-podcasts.ps1

$ErrorActionPreference = 'Stop'
$feeds = [ordered]@{
  'voz-fantasia' = 'https://anchor.fm/s/106506bec/podcast/rss'
  'laberinto'    = 'https://anchor.fm/s/10e239614/podcast/rss'
  'pnnld'        = 'https://anchor.fm/s/10e0529cc/podcast/rss'
  'lilas'        = 'https://anchor.fm/s/1164529ac/podcast/rss'
}

function Get-Child($node, $name) { $node.ChildNodes | Where-Object { $_.LocalName -eq $name } | Select-Object -First 1 }

$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)   # carpeta web/
$out = Join-Path $root 'data\podcasts.js'
New-Item -ItemType Directory -Force (Split-Path $out) | Out-Null

# Miniaturas locales de los episodios (las de la RSS pesan hasta 4 MB cada una)
Add-Type -AssemblyName System.Drawing
$thumbs = Join-Path $root 'img\eps'
New-Item -ItemType Directory -Force $thumbs | Out-Null
$jpeg = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$calidad = New-Object System.Drawing.Imaging.EncoderParameters 1
$calidad.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, [long]85)
$md5 = [System.Security.Cryptography.MD5]::Create()
function Get-Miniatura($url) {
  if (-not $url) { return '' }
  $id = -join ($md5.ComputeHash([Text.Encoding]::UTF8.GetBytes($url)) | Select-Object -First 8 | ForEach-Object { $_.ToString('x2') })
  $dest = Join-Path $thumbs "$id.jpg"
  if (-not (Test-Path $dest)) {
    $tmp = [System.IO.Path]::GetTempFileName()
    try {
      Invoke-WebRequest -Uri $url -OutFile $tmp -UseBasicParsing
      $src = [System.Drawing.Image]::FromFile($tmp)
      $b = New-Object System.Drawing.Bitmap 200, 200
      $g = [System.Drawing.Graphics]::FromImage($b)
      $g.InterpolationMode = 'HighQualityBicubic'
      $lado = [Math]::Min($src.Width, $src.Height)
      $g.DrawImage($src, (New-Object System.Drawing.Rectangle 0, 0, 200, 200), (New-Object System.Drawing.Rectangle ([int](($src.Width - $lado) / 2)), ([int](($src.Height - $lado) / 2)), $lado, $lado), 'Pixel')
      $g.Dispose(); $src.Dispose()
      $b.Save($dest, $jpeg, $calidad); $b.Dispose()
    } catch { Write-Warning "No se pudo descargar la imagen $url"; return '' }
    finally { Remove-Item $tmp -ErrorAction SilentlyContinue }
  }
  return "img/eps/$id.jpg"
}

$all = [ordered]@{}
foreach ($key in $feeds.Keys) {
  $raw = (Invoke-WebRequest -Uri $feeds[$key] -UseBasicParsing).Content
  if ($raw -is [byte[]]) { $raw = [System.Text.Encoding]::UTF8.GetString($raw) }
  [xml]$x = $raw
  $c = $x.rss.channel
  $img = Get-Child $c 'image'
  $cover = if ($img.href) { $img.href } elseif ($img.url) { $img.url } else { '' }
  $eps = @()
  foreach ($it in $c.item) {
    $ii = Get-Child $it 'image'
    $eps += [ordered]@{
      title    = ($it.title.InnerText -replace '\s+', ' ').Trim()
      date     = [TimeZoneInfo]::ConvertTimeBySystemTimeZoneId(([datetime]$it.pubDate).ToUniversalTime(), 'Romance Standard Time').ToString('yyyy-MM-dd')   # dia en Madrid
      duration = (Get-Child $it 'duration').InnerText
      audio    = $it.enclosure.url
      image    = if ($ii) { Get-Miniatura $ii.href } else { '' }
      season   = (Get-Child $it 'season').InnerText
      episode  = (Get-Child $it 'episode').InnerText
      type     = (Get-Child $it 'episodeType').InnerText
    }
  }
  if ($eps.Count -eq 0) { throw "La RSS de $key ha llegado vacia: no se toca la web" }
  $all[$key] = [ordered]@{ title = (Get-Child $c 'title').InnerText.Trim(); cover = $cover; link = $c.link[0]; episodes = $eps }
  Write-Host "$key : $($eps.Count) episodios"
}

$json = $all | ConvertTo-Json -Depth 6
$content = "// Generado automáticamente por scripts/actualizar-podcasts.ps1 — no editar a mano`nwindow.PODCASTS = $json;`n"
[System.IO.File]::WriteAllText($out, $content, (New-Object System.Text.UTF8Encoding($false)))
Write-Host "Escrito $out"
