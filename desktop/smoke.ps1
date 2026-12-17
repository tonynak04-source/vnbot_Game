# Runs on an isolated GitHub worker. Never install a runtime on the player's machine.
param([string] $OutputDir = 'dist', [switch] $InstallOnRunner)
$ErrorActionPreference = 'Stop'

if ($InstallOnRunner) {
    if ($env:GITHUB_ACTIONS -ne 'true' -or $env:RUNNER_ENVIRONMENT -ne 'github-hosted') {
        throw 'Automatic runtime provisioning is for disposable GitHub-hosted runners only.'
    }
    $suffix = 'Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}'
    $installed = @("HKLM:\SOFTWARE\WOW6432Node\$suffix", "HKCU:\SOFTWARE\$suffix") |
        ForEach-Object { (Get-ItemProperty $_ -Name pv -ErrorAction SilentlyContinue).pv } |
        Where-Object { $_ -and $_ -ne '0.0.0.0' }
    if (-not $installed) {
        $bootstrap = Join-Path $env:RUNNER_TEMP 'MicrosoftEdgeWebview2Setup.exe'
        Invoke-WebRequest 'https://go.microsoft.com/fwlink/p/?LinkId=2124703' -OutFile $bootstrap
        $signature = Get-AuthenticodeSignature -FilePath $bootstrap
        if ($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notmatch '(^|, )CN=Microsoft Corporation(,|$)') {
            throw 'Unverified Microsoft WebView2 installer'
        }
        $setup = Start-Process -FilePath $bootstrap -ArgumentList '/silent', '/install' -Wait -PassThru
        if ($setup.ExitCode -ne 0) { throw "WebView2 runtime install failed: $($setup.ExitCode)" }
    }
}

# Exercise the EXE extracted from the ZIP, in a path with spaces, without dev files.
$testDir = Join-Path ([System.IO.Path]::GetTempPath()) ('Test VNBot ' + [guid]::NewGuid().ToString('N'))
$zip = Join-Path $OutputDir 'VNBot-Mo-Trang-Windows-x64.zip'
Expand-Archive -LiteralPath $zip -DestinationPath $testDir
$file = Join-Path $testDir 'VNBot-Mo-Trang.exe'
if ((Get-FileHash -Algorithm SHA256 $file).Hash -ne (Get-FileHash -Algorithm SHA256 (Join-Path $OutputDir 'VNBot-Mo-Trang.exe')).Hash) {
    throw 'Extracted executable does not match the build.'
}
$log = Join-Path ([System.IO.Path]::GetTempPath()) 'VNBot-Mo-Trang-smoke.log'
$image = [System.IO.Path]::ChangeExtension($log, 'png')
$lateImage = Join-Path ([System.IO.Path]::GetTempPath()) 'VNBot-Mo-Trang-late-smoke.png'
$lateRequired = [bool](Select-String -LiteralPath (Join-Path $OutputDir 'SHA256SUMS.txt') -Pattern '  VNBot-Mo-Trang-That-Vuc-Offline\.zip$' -Quiet)
$begin = [DateTime]::UtcNow
$process = Start-Process -FilePath $file -WorkingDirectory $testDir -ArgumentList '--smoke' -PassThru
try {
    if (-not $process.WaitForExit(100000)) {
        $process.Kill()
        throw 'WebView2 smoke timed out (100 seconds).'
    }
    if ($process.ExitCode -ne 0) { throw "WebView2 exited with code $($process.ExitCode)." }
    if (-not (Test-Path $image) -or (Get-Item $image).Length -lt 2048 -or (Get-Item $image).LastWriteTimeUtc -lt $begin) { throw 'Missing game screenshot.' }
    if (-not (Select-String -LiteralPath $log -Pattern '^"ok"$' -Quiet)) { throw 'No successful play result.' }
    if ($lateRequired) {
        if (-not (Test-Path $lateImage) -or (Get-Item $lateImage).Length -lt 2048 -or (Get-Item $lateImage).LastWriteTimeUtc -lt $begin) {
            throw 'Missing Kinh Thanh Tro screenshot.'
        }
        if (-not (Select-String -LiteralPath $log -Pattern '^"late map and inventory"$' -Quiet)) { throw 'No late chapter play result.' }
    }
} finally {
    if (Test-Path $log) {
        Get-Content $log
        Copy-Item $log $OutputDir
    }
    if (Test-Path $image) { Copy-Item $image $OutputDir }
    if ($lateRequired -and (Test-Path $lateImage) -and (Get-Item $lateImage).LastWriteTimeUtc -ge $begin) { Copy-Item $lateImage $OutputDir }
}
