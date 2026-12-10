param(
    [string]$PackageRoot = 'D:\POSE-data\POSE_CRM_DATA_V2_FINAL',
    [string]$PgBin = 'C:\Program Files\PostgreSQL\18\bin',
    [ValidatePattern('^[0-9A-Fa-f]{64}$')]
    [string]$ExpectedSha256 = '37994087124A2E38707B3C29853D58B9C0A0BCED959F7DC1875FD921340E48A6',
    # Chi dung cho kiem thu cuc bo tren container tam (127.0.0.1, cong != 5432/54329/54330).
    [switch]$AllowLocalTestHost
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$psql = Join-Path $PgBin 'psql.exe'
$pgRestore = Join-Path $PgBin 'pg_restore.exe'

foreach ($tool in @($psql, $pgRestore)) {
    if (-not (Test-Path -LiteralPath $tool)) {
        throw "Khong tim thay cong cu PostgreSQL tai: $tool"
    }
}

$backupFile = Join-Path $PackageRoot 'release\POSE_CRM_DB_v2_FINAL.backup'
$verifyV2Sql = Join-Path $PackageRoot 'verify_v2.sql'
$foundationVerifySql = Join-Path $repoRoot 'database\verify-foundation-v2.sql'

foreach ($required in @($backupFile, $verifyV2Sql, $foundationVerifySql)) {
    if (-not (Test-Path -LiteralPath $required)) {
        throw "Khong tim thay file bat buoc: $required"
    }
}

$actualSha256 = (Get-FileHash -LiteralPath $backupFile -Algorithm SHA256).Hash.ToUpperInvariant()
$expectedUpper = $ExpectedSha256.ToUpperInvariant()
if ($actualSha256 -ne $expectedUpper) {
    throw "SHA-256 khong khop cho $backupFile (expected=$expectedUpper, actual=$actualSha256)."
}
Write-Host "SHA-256 verified: $actualSha256"

# Doc External Database URL tu bien moi truong hoac prompt an; khong bao gio in URL/mat khau.
$rawUrl = $env:POSE_RENDER_EXTERNAL_DATABASE_URL
$fromPrompt = [string]::IsNullOrWhiteSpace($rawUrl)
if ($fromPrompt) {
    $secure = Read-Host 'Render External Database URL (khong hien ra man hinh)' -AsSecureString
    $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    try {
        $rawUrl = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
    } finally {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
        $secure.Dispose()
    }
}
if ([string]::IsNullOrWhiteSpace($rawUrl)) {
    throw 'Chua cung cap Render External Database URL.'
}

try {
    $uri = [Uri]$rawUrl.Trim()
} catch {
    throw 'Dinh dang External Database URL khong hop le (mong doi postgres:// hoac postgresql://).'
}

if ($uri.Scheme -notin @('postgres', 'postgresql')) {
    throw "Scheme URL khong hop le: $($uri.Scheme). Chi chap nhan postgres:// hoac postgresql://."
}

$dbHost = $uri.Host
$dbPort = if ($uri.Port -gt 0) { $uri.Port } else { 5432 }
$dbName = $uri.AbsolutePath.TrimStart('/')
if ([string]::IsNullOrWhiteSpace($dbHost) -or [string]::IsNullOrWhiteSpace($dbName)) {
    throw 'External Database URL thieu host hoac ten database.'
}

if ($AllowLocalTestHost) {
    if ($dbHost -ne '127.0.0.1') {
        throw "Che do -AllowLocalTestHost chi chap nhan 127.0.0.1 (hien tai: $dbHost)."
    }
    if ($dbPort -in @(5432, 54329, 54330)) {
        throw "Tu choi cong $dbPort de bao ve PostgreSQL server/cluster test/dev tren may."
    }
    Write-Host "Che do kiem thu cuc bo: ket noi 127.0.0.1:${dbPort}/${dbName}"
} else {
    if ($dbHost -notmatch '(?i)\.render\.com$') {
        throw "Tu choi host '$dbHost'. Script chi chap nhan Render Postgres (*.render.com), chan localhost, 5432 cuc bo va Supabase."
    }
    Write-Host "Da xac nhan host Render: $dbHost (database: $dbName)"
}

$userInfo = $uri.UserInfo
$colonIdx = $userInfo.IndexOf(':')
if ($colonIdx -lt 1) {
    throw 'External Database URL thieu user hoac password.'
}
$dbUser = [Uri]::UnescapeDataString($userInfo.Substring(0, $colonIdx))
$dbPassword = [Uri]::UnescapeDataString($userInfo.Substring($colonIdx + 1))

$savedEnv = @{}
foreach ($k in @('PGHOST', 'PGPORT', 'PGDATABASE', 'PGUSER', 'PGPASSWORD', 'PGSSLMODE')) {
    $savedEnv[$k] = [Environment]::GetEnvironmentVariable($k, 'Process')
}

try {
    $env:PGHOST = $dbHost
    $env:PGPORT = "$dbPort"
    $env:PGDATABASE = $dbName
    $env:PGUSER = $dbUser
    $env:PGPASSWORD = $dbPassword
    $env:PGSSLMODE = if ($AllowLocalTestHost) { 'prefer' } else { 'require' }

    # Tu choi ghi de neu DB da co du lieu organizations.
    $orgTable = (& $psql -v ON_ERROR_STOP=1 -Atqc "SELECT to_regclass('public.organizations') IS NOT NULL;").Trim()
    if ($LASTEXITCODE -ne 0) {
        throw "Khong ket noi duoc toi database ${dbHost}:${dbPort}/${dbName} (ma loi $LASTEXITCODE)."
    }
    if ($orgTable -eq 't') {
        $orgCount = [int](& $psql -v ON_ERROR_STOP=1 -Atqc "SELECT count(*) FROM public.organizations;").Trim()
        if ($LASTEXITCODE -ne 0) {
            throw "Khong doc duoc so dong public.organizations (ma loi $LASTEXITCODE)."
        }
        if ($orgCount -gt 0) {
            throw "Database '$dbName' da co du lieu (organizations=$orgCount). Tu choi ghi de."
        }
        Write-Host 'Schema public da ton tai nhung chua co du lieu (organizations=0); tao lai schema public rong truoc khi restore...'
        & $psql -v ON_ERROR_STOP=1 -c 'DROP SCHEMA public CASCADE; CREATE SCHEMA public;' | Out-Host
        if ($LASTEXITCODE -ne 0) {
            throw "Khong tao lai duoc schema public rong (ma loi $LASTEXITCODE)."
        }
    }

    Write-Host "Dang nap POSE_CRM_DB_v2_FINAL.backup vao $dbName..."
    & $pgRestore --no-owner --no-privileges --exit-on-error -d $dbName $backupFile | Out-Host
    if ($LASTEXITCODE -ne 0) {
        throw "pg_restore that bai voi ma loi $LASTEXITCODE."
    }

    Write-Host 'Dang chay verify_v2.sql...'
    Push-Location $PackageRoot
    try {
        & $psql -v ON_ERROR_STOP=1 -f $verifyV2Sql | Out-Host
        if ($LASTEXITCODE -ne 0) {
            throw "verify_v2.sql that bai voi ma loi $LASTEXITCODE."
        }
    } finally {
        Pop-Location
    }

    Write-Host 'Dang chay verify-foundation-v2.sql...'
    & $psql -v ON_ERROR_STOP=1 -f $foundationVerifySql | Out-Host
    if ($LASTEXITCODE -ne 0) {
        throw "verify-foundation-v2.sql that bai voi ma loi $LASTEXITCODE."
    }

    Write-Host 'Hoan tat nap goi V2. Hay Restart pose-crm-backend tren Render de Flyway baseline V1 va migrate len V18.'
} finally {
    $rawUrl = $null
    $dbPassword = $null
    foreach ($k in $savedEnv.Keys) {
        [Environment]::SetEnvironmentVariable($k, $savedEnv[$k], 'Process')
    }
}
