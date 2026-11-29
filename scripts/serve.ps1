# Prosty lokalny serwer statyczny (bez instalowania czegokolwiek): powershell -File scripts\serve.ps1
# Potem otwórz http://localhost:8123/ (atlas) albo http://localhost:8123/editor.html (edytor danych).
param([int]$Port = 8123)
$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$mime = @{ ".html" = "text/html; charset=utf-8"; ".js" = "text/javascript; charset=utf-8"; ".mjs" = "text/javascript; charset=utf-8"
  ".css" = "text/css; charset=utf-8"; ".json" = "application/json; charset=utf-8"; ".svg" = "image/svg+xml"; ".png" = "image/png"; ".md" = "text/plain; charset=utf-8" }
$listener = New-Object Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()
Write-Host "Serwer: http://localhost:$Port/  (Ctrl+C konczy)"
while ($listener.IsListening) {
  $ctx = $listener.GetContext()
  $path = [Uri]::UnescapeDataString($ctx.Request.Url.LocalPath)
  if ($path -eq "/") { $path = "/index.html" }
  $file = Join-Path $root ($path.TrimStart("/") -replace "/", "\")
  # tylko pliki wewnatrz folderu projektu
  if ((Test-Path $file -PathType Leaf) -and ((Resolve-Path $file).Path.StartsWith($root))) {
    $bytes = [IO.File]::ReadAllBytes($file)
    $type = $mime[[IO.Path]::GetExtension($file)]
    if ($type) { $ctx.Response.ContentType = $type }
    $ctx.Response.Headers.Add("Cache-Control", "no-store")
    $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
  } else { $ctx.Response.StatusCode = 404 }
  $ctx.Response.Close()
}
