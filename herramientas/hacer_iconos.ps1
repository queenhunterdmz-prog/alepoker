# Genera los íconos PNG de ALEPOKER (192, 512, maskable y Apple) con System.Drawing
Add-Type -AssemblyName System.Drawing
$out = Join-Path (Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)) 'public'
$spade = 'M50 5C40 24 8 38 8 60c0 13 10 22 22 22 7 0 13-3 17-8-1 10-5 16-13 22h32c-8-6-12-12-13-22 4 5 10 8 17 8 12 0 22-9 22-22C92 38 60 24 50 5z'

function Add-Spade($path, [double]$x, [double]$y, [double]$k) {
  # pica construida con curvas (equivalente al path SVG)
  $p = New-Object System.Drawing.Drawing2D.GraphicsPath
  $pt = { param($a, $b) New-Object System.Drawing.PointF ([float]($x + $a * $k)), ([float]($y + $b * $k)) }
  $p.AddBezier((& $pt 50 5), (& $pt 40 24), (& $pt 8 38), (& $pt 8 60))
  $p.AddBezier((& $pt 8 60), (& $pt 8 73), (& $pt 18 82), (& $pt 30 82))
  $p.AddBezier((& $pt 30 82), (& $pt 37 82), (& $pt 43 79), (& $pt 47 74))
  $p.AddBezier((& $pt 47 74), (& $pt 46 84), (& $pt 42 90), (& $pt 34 96))
  $p.AddLine((& $pt 34 96), (& $pt 66 96))
  $p.AddBezier((& $pt 66 96), (& $pt 58 90), (& $pt 54 84), (& $pt 53 74))
  $p.AddBezier((& $pt 53 74), (& $pt 57 79), (& $pt 63 82), (& $pt 70 82))
  $p.AddBezier((& $pt 70 82), (& $pt 82 82), (& $pt 92 73), (& $pt 92 60))
  $p.AddBezier((& $pt 92 60), (& $pt 92 38), (& $pt 60 24), (& $pt 50 5))
  $p.CloseFigure()
  return $p
}

function New-Icon([int]$size, [string]$file, [double]$pad) {
  $bmp = New-Object System.Drawing.Bitmap $size, $size
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = 'AntiAlias'; $g.TextRenderingHint = 'AntiAliasGridFit'
  # fondo grafito con luz arriba
  $g.Clear([System.Drawing.Color]::FromArgb(8, 11, 16))
  $glow = New-Object System.Drawing.Drawing2D.GraphicsPath
  $glow.AddEllipse(-$size * 0.3, -$size * 0.55, $size * 1.6, $size * 1.3)
  $pg = New-Object System.Drawing.Drawing2D.PathGradientBrush $glow
  $pg.CenterColor = [System.Drawing.Color]::FromArgb(36, 52, 76); $pg.SurroundColors = @([System.Drawing.Color]::FromArgb(8, 11, 16))
  $g.FillRectangle($pg, 0, 0, $size, $size)
  # placa dorada redondeada
  $s = $size * (0.56 - $pad); $x0 = ($size - $s) / 2; $y0 = $size * (0.16 + $pad * 0.6); $r = $s * 0.26
  $rr = New-Object System.Drawing.Drawing2D.GraphicsPath
  $rr.AddArc($x0, $y0, $r, $r, 180, 90); $rr.AddArc($x0 + $s - $r, $y0, $r, $r, 270, 90)
  $rr.AddArc($x0 + $s - $r, $y0 + $s - $r, $r, $r, 0, 90); $rr.AddArc($x0, $y0 + $s - $r, $r, $r, 90, 90); $rr.CloseFigure()
  $gold = New-Object System.Drawing.Drawing2D.LinearGradientBrush (New-Object System.Drawing.PointF 0, $y0), (New-Object System.Drawing.PointF 0, ($y0 + $s)), ([System.Drawing.Color]::FromArgb(255, 215, 122)), ([System.Drawing.Color]::FromArgb(217, 146, 26))
  $g.FillPath($gold, $rr)
  $k = $s * 0.0058
  $sp = Add-Spade $null ($x0 + $s / 2 - 50 * $k) ($y0 + $s / 2 - 52 * $k) $k
  $g.FillPath((New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(36, 21, 0))), $sp)
  # palabra ALE (dorado) + POKER (blanco)
  $fs = [float]($size * (0.118 - $pad * 0.25))
  $font = New-Object System.Drawing.Font 'Segoe UI Black', $fs, ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
  $fmt = [System.Drawing.StringFormat]::GenericTypographic
  $w1 = $g.MeasureString('ALE', $font, 1000, $fmt).Width; $w2 = $g.MeasureString('POKER', $font, 1000, $fmt).Width
  $tx = ($size - $w1 - $w2) / 2; $ty = $y0 + $s + $size * 0.05
  $g.DrawString('ALE', $font, (New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(245, 183, 46))), [float]$tx, [float]$ty, $fmt)
  $g.DrawString('POKER', $font, [System.Drawing.Brushes]::White, [float]($tx + $w1), [float]$ty, $fmt)
  $g.Dispose()
  $bmp.Save((Join-Path $out $file), [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}

New-Icon 512 'icon-512.png' 0
New-Icon 192 'icon-192.png' 0
New-Icon 512 'icon-maskable.png' 0.08
New-Icon 180 'apple-touch-icon.png' 0
'iconos listos'
