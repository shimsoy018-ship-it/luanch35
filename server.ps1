$port = 8000
$path = Get-Location

Add-Type -AssemblyName System.Net.HttpListener
$listener = New-Object -TypeName System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$port/")
$listener.Start()

Write-Host "Server running at http://localhost:$port/"
Write-Host "Press Ctrl+C to stop"

while ($listener.IsListening) {
    try {
        $context = $listener.GetContext()
        $request = $context.Request
        $response = $context.Response
        
        # Proper path handling
        $urlPath = $request.Url.LocalPath
        if ($urlPath -eq "/") { $urlPath = "/index.html" }
        
        # Remove leading slash for Join-Path to work relative to current dir
        if ($urlPath.StartsWith("/")) { $urlPath = $urlPath.Substring(1) }
        
        # Replace slashes for Windows
        $relativePath = $urlPath.Replace('/', '\')
        $localPath = Join-Path $path $relativePath
        
        Write-Host "Request: $urlPath -> $localPath"
        
        if (Test-Path $localPath -PathType Leaf) {
            $content = [System.IO.File]::ReadAllBytes($localPath)
            $response.ContentLength64 = $content.Length
            
            $ext = [System.IO.Path]::GetExtension($localPath).ToLower()
            switch ($ext) {
                ".html" { $response.ContentType = "text/html; charset=utf-8" }
                ".css"  { $response.ContentType = "text/css; charset=utf-8" }
                ".js"   { $response.ContentType = "application/javascript; charset=utf-8" }
                ".json" { $response.ContentType = "application/json; charset=utf-8" }
                ".png"  { $response.ContentType = "image/png" }
                ".jpg"  { $response.ContentType = "image/jpeg" }
                ".ico"  { $response.ContentType = "image/x-icon" }
            }
            
            $response.OutputStream.Write($content, 0, $content.Length)
        } else {
            Write-Host "404 Not Found: $localPath"
            $response.StatusCode = 404
        }
    } catch {
        Write-Host "Error: $_"
        try { $response.StatusCode = 500 } catch {}
    } finally {
        if ($response) { $response.Close() }
    }
}
