param(
    [ValidateRange(1, 65535)]
    [int]$BackendPort = 8000,
    [ValidateRange(1, 65535)]
    [int]$FrontendPort = 5173
)

$ErrorActionPreference = "Stop"

$backendDirectory = Join-Path $PSScriptRoot "backend"
$frontendDirectory = Join-Path $PSScriptRoot "frontend"
$backendPython = Join-Path $backendDirectory ".venv\Scripts\python.exe"
$frontendModules = Join-Path $frontendDirectory "node_modules"

if (-not (Test-Path $backendPython)) {
    throw "Backend virtual environment not found. Create it and install backend\requirements.txt first."
}

if (-not (Test-Path $frontendModules)) {
    throw "Frontend dependencies not found. Run 'npm install' from the frontend directory first."
}

$lanAddress = Get-NetIPConfiguration |
    Where-Object { $_.IPv4DefaultGateway -and $_.IPv4Address } |
    ForEach-Object { $_.IPv4Address } |
    Where-Object { $_.IPAddress -notmatch "^(127|169\.254)\." } |
    Select-Object -First 1 -ExpandProperty IPAddress

if (-not $lanAddress) {
    throw "Could not find a LAN IPv4 address. Connect to Wi-Fi or Ethernet and try again."
}

if ($BackendPort -eq $FrontendPort) {
    throw "Backend and frontend must use different ports."
}

$frontendOrigin = "http://${lanAddress}:$FrontendPort"
$apiBaseUrl = "http://${lanAddress}:$BackendPort/api"
$corsOrigins = "http://localhost:$FrontendPort,http://127.0.0.1:$FrontendPort,$frontendOrigin"

function Get-PortListeners {
    param([int]$Port)

    return @(Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue)
}

function Test-NetworkBinding {
    param(
        [object[]]$Listeners,
        [string]$Address
    )

    foreach ($listener in $Listeners) {
        if ($listener.LocalAddress -in @("0.0.0.0", "::", $Address)) {
            return $true
        }
    }
    return $false
}

$powerShellExecutable = (Get-Command powershell.exe -ErrorAction Stop).Source
$backendListeners = Get-PortListeners -Port $BackendPort
if ($backendListeners.Count -gt 0) {
    if (-not (Test-NetworkBinding -Listeners $backendListeners -Address $lanAddress)) {
        throw "Backend port $BackendPort is already bound to localhost. Stop that server or choose another port with -BackendPort."
    }

    try {
        $health = Invoke-RestMethod -Uri "$apiBaseUrl/health" -TimeoutSec 3
    }
    catch {
        throw "Backend port $BackendPort is in use, but its health check failed. Stop that service or choose another port. $($_.Exception.Message)"
    }
    if ($health.status -ne "ok") {
        throw "Backend port $BackendPort is responding, but it does not appear to be this project's API."
    }
    try {
        $corsCheck = Invoke-WebRequest `
            -UseBasicParsing `
            -Uri "$apiBaseUrl/health" `
            -Method Options `
            -Headers @{
                Origin = $frontendOrigin
                "Access-Control-Request-Method" = "GET"
            } `
            -TimeoutSec 3
    }
    catch {
        throw "The running backend does not allow browser access from $frontendOrigin. Stop it and restart with this launcher."
    }
    if ($corsCheck.Headers["Access-Control-Allow-Origin"] -ne $frontendOrigin) {
        throw "The running backend CORS settings do not allow $frontendOrigin. Stop it and restart with this launcher."
    }
    Write-Host "Backend is already available at $apiBaseUrl."
}
else {
    $backendCommand = "& '$backendPython' -m uvicorn app.main:app --reload --host 0.0.0.0 --port $BackendPort"
    $backendArguments = "-NoExit -Command `"$backendCommand`""
    $previousCorsOrigins = $env:CORS_ORIGINS
    try {
        $env:CORS_ORIGINS = $corsOrigins
        $backendProcess = Start-Process `
            -FilePath $powerShellExecutable `
            -ArgumentList $backendArguments `
            -WorkingDirectory $backendDirectory `
            -PassThru
    }
    finally {
        if ($null -eq $previousCorsOrigins) {
            Remove-Item Env:CORS_ORIGINS -ErrorAction SilentlyContinue
        }
        else {
            $env:CORS_ORIGINS = $previousCorsOrigins
        }
    }
    Write-Host "Started backend terminal (process $($backendProcess.Id))."
}

$frontendListeners = Get-PortListeners -Port $FrontendPort
if ($frontendListeners.Count -gt 0) {
    if (-not (Test-NetworkBinding -Listeners $frontendListeners -Address $lanAddress)) {
        throw "Frontend port $FrontendPort is already bound to localhost. Stop that server or choose another port with -FrontendPort."
    }
    try {
        $page = Invoke-WebRequest -UseBasicParsing -Uri "$frontendOrigin/" -TimeoutSec 3
    }
    catch {
        throw "Frontend port $FrontendPort is in use but is not serving a page at $frontendOrigin."
    }
    if ($page.StatusCode -ne 200) {
        throw "Frontend port $FrontendPort did not return a successful response."
    }
    Write-Host "Frontend is already available at $frontendOrigin."
}
else {
    $frontendCommand = "npm run dev -- --host 0.0.0.0 --strictPort --port $FrontendPort"
    $frontendArguments = "-NoExit -Command `"$frontendCommand`""
    $previousApiBaseUrl = $env:VITE_API_BASE_URL
    try {
        $env:VITE_API_BASE_URL = $apiBaseUrl
        $frontendProcess = Start-Process `
            -FilePath $powerShellExecutable `
            -ArgumentList $frontendArguments `
            -WorkingDirectory $frontendDirectory `
            -PassThru
    }
    finally {
        if ($null -eq $previousApiBaseUrl) {
            Remove-Item Env:VITE_API_BASE_URL -ErrorAction SilentlyContinue
        }
        else {
            $env:VITE_API_BASE_URL = $previousApiBaseUrl
        }
    }
    Write-Host "Started frontend terminal (process $($frontendProcess.Id))."
}

Write-Host "Open $frontendOrigin when the frontend is ready."
Write-Host "API health: $apiBaseUrl/health"
