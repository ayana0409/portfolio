<#
.SYNOPSIS
  Compresses 4K/2K NASA Earth textures (Day, Night, Specular, Clouds) to GPU-ready .ktx2 (UASTC + Zstd).

.DESCRIPTION
  Requires KTX-Software (`toktx`) installed and available in PATH:
  https://github.com/KhronosGroup/KTX-Software/releases

  Output .ktx2 files are automatically detected and prioritized by EarthOrbitalCanvas.jsx via KTX2Loader.
#>

param(
  [string]$TextureDir = "public\textures\earth"
)

$ErrorActionPreference = "Stop"

if (-not (Get-Command toktx -ErrorAction SilentlyContinue)) {
  Write-Error "toktx not found in PATH. Install KTX-Software from https://github.com/KhronosGroup/KTX-Software/releases"
  exit 1
}

$maps = @(
  @{ Name = "earth_day";      ColorSpace = "srgb"   },
  @{ Name = "earth_night";    ColorSpace = "srgb"   },
  @{ Name = "earth_specular"; ColorSpace = "linear" },
  @{ Name = "earth_clouds";   ColorSpace = "linear" }
)

foreach ($map in $maps) {
  $basePath = Join-Path $TextureDir $map.Name
  $src = @("$basePath.png", "$basePath.webp", "$basePath.jpg", "$basePath.jpeg") |
    Where-Object { Test-Path $_ } |
    Select-Object -First 1

  if (-not $src) {
    Write-Warning "Skipping $($map.Name): no source image (.png/.webp/.jpg) found in $TextureDir"
    continue
  }

  $dst = "$basePath.ktx2"
  Write-Host "Compressing $src -> $dst (UASTC + Zstd, $($map.ColorSpace))..."

  $args = @(
    "--t2",
    "--encode", "uastc",
    "--uastc_quality", "2",
    "--zcmp", "18",
    "--genmipmap",
    "--assign_oetf", $map.ColorSpace,
    $dst,
    $src
  )

  & toktx @args
  if ($LASTEXITCODE -ne 0) {
    Write-Error "toktx failed on $src"
    exit $LASTEXITCODE
  }
}

Write-Host "Done! Compressed .ktx2 textures:"
Get-ChildItem -Path $TextureDir -Filter "*.ktx2" | Select-Object Name, @{Name="SizeKB";Expression={[math]::Round($_.Length / 1KB, 1)}}
