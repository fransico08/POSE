[CmdletBinding()]
param (
    [switch]$CheckOnly,
    [string]$Jar = (Join-Path $PSScriptRoot '..\target\pose-backend-0.1.0-SNAPSHOT.jar'),
    [string]$Psql = (Join-Path $env:ProgramFiles 'PostgreSQL\18\bin\psql.exe'),
    [ValidatePattern('^[1-9][0-9]{1,31}\z')]
    [string]$AppId
)

$ErrorActionPreference = 'Stop'
$dbUrl = $env:POSE_DATABASE_URL
if ($dbUrl -cnotmatch '^jdbc:postgresql://127\.0\.0\.1:54329/(pose_messenger_live_[A-Za-z0-9_]+)\z') {
    throw 'Cần chạy trong tab BE đang dùng bản sao pose_messenger_live_* trên 127.0.0.1:54329.'
}
$database = $Matches[1]
$dbUser = 'pose_auth_test'
$dbArgs = @('-X','-w','-qAt','-v','ON_ERROR_STOP=1','-h','127.0.0.1','-p','54329','-U',$dbUser,'-d',$database)
$cluster = & $Psql @dbArgs -c 'SHOW data_directory'
$expected = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\target\auth-postgres-test'))
if ($LASTEXITCODE -ne 0 -or !$cluster -or [IO.Path]::GetFullPath($cluster.Trim()) -ine $expected) {
    throw 'DB_GUARD=FAIL'
}
$pages = @(& $Psql @dbArgs -c "SELECT external_account_id FROM channel_accounts WHERE channel_type='MESSENGER' AND status='ACTIVE' AND secret_ref='POSE_CHANNEL_MESSENGER_APP_SECRET'")
if ($LASTEXITCODE -ne 0 -or $pages.Count -ne 1 -or $pages[0] -notmatch '^\d+$') {
    throw 'Cần đúng một Page demo ACTIVE với secret_ref của Messenger trong bản sao test.'
}
'DB_GUARD=PASS'
$version = $env:POSE_CHANNEL_MESSENGER_GRAPH_API_VERSION
if (!$version) { $version = 'v27.0' }
if ($version -cnotmatch '^v\d{1,3}\.\d\z') { throw 'GRAPH_VERSION=INVALID' }
if (!$CheckOnly -and !(Test-Path -LiteralPath $Jar -PathType Leaf)) { throw 'BACKEND_JAR=MISSING' }

function Read-HiddenValue([string]$label) {
    $inputValue = Read-Host $label -AsSecureString
    try { return [Net.NetworkCredential]::new('', $inputValue).Password.Trim() }
    finally { $inputValue.Dispose() }
}

function Get-InputIssue([string]$value) {
    if ([string]::IsNullOrWhiteSpace($value)) { return 'EMPTY' }
    if ($value -match '\$env:|Get-Clipboard|Set-Clipboard|Read-Host|\$poseSecret') { return 'COMMAND_TEXT' }
    if ($value -match '[\s<>]|^[*•●]+$') { return 'INVALID_TEXT' }
    if ($value -ceq $env:POSE_CHANNEL_MESSENGER_VERIFY_TOKEN) { return 'VERIFY_TOKEN' }
}

function Test-MetaCredential([string]$token, [string]$secret, [switch]$ForApp) {
    # Probe messaging access to the configured Page without requiring pages_read_engagement.
    $resource = "$($pages[0])/messenger_profile?fields=greeting"
    if ($ForApp) {
        # Only the app's own credential can read its webhook subscriptions.
        $resource = "$AppId/subscriptions?fields=object"
        $token = "$AppId|$secret"
    }
    $hmac = [Security.Cryptography.HMACSHA256]::new([Text.Encoding]::UTF8.GetBytes($secret))
    try {
        $proof = [BitConverter]::ToString($hmac.ComputeHash([Text.Encoding]::UTF8.GetBytes($token))).Replace('-','').ToLowerInvariant()
    } finally { $hmac.Dispose() }
    # Both credentials travel only in an Authorization header to the fixed Graph host.
    $handler = [Net.Http.HttpClientHandler]::new()
    $handler.AllowAutoRedirect = $false
    $client = [Net.Http.HttpClient]::new($handler)
    $response = $null
    try {
        $client.Timeout = [TimeSpan]::FromSeconds(15)
        $client.MaxResponseContentBufferSize = 65536
        $client.DefaultRequestHeaders.Authorization = [Net.Http.Headers.AuthenticationHeaderValue]::new('Bearer', $token)
        $response = $client.GetAsync("https://graph.facebook.com/$version/${resource}&appsecret_proof=$proof").GetAwaiter().GetResult()
        $data = $response.Content.ReadAsStringAsync().GetAwaiter().GetResult() | ConvertFrom-Json
        if ($response.IsSuccessStatusCode) {
            if ($data.data -is [array]) { return 'OK' }
            return 'GRAPH_UNEXPECTED_RESPONSE'
        }
        if (!$ForApp -and [string]$data.error.error_subcode -match '^\d{1,10}$') {
            Write-Host ("META_PAGE_ERROR_SUBCODE={0}" -f $data.error.error_subcode)
        }
        if ($ForApp -and ($data.error.code -in 101,102,104,190 -or $data.error.message -match 'appsecret_proof|app secret proof')) {
            return 'APP_CREDENTIAL_REJECTED'
        }
        if ($data.error.message -match 'appsecret_proof|app secret proof') { return 'PROOF_REJECTED' }
        if ($data.error.code -eq 190) { return 'PAGE_TOKEN_REJECTED' }
        if (!$ForApp -and $data.error.code -eq 100) {
            if ($data.error.message -match 'active access token|valid page access token|page access token is required') { return 'PAGE_TOKEN_REQUIRED' }
            if ($data.error.message -match 'unsupported get request|cannot be loaded due to missing permissions') { return 'PAGE_LOOKUP_UNAVAILABLE' }
        }
        return ('GRAPH_HTTP_{0}_CODE_{1}' -f [int]$response.StatusCode, [int]$data.error.code)
    } catch {
        return 'GRAPH_UNAVAILABLE'
    } finally {
        if ($response) { $response.Dispose() }
        $client.Dispose()
    }
}

function Test-MessengerPageToken([string]$token, [string]$secret) {
    $issue = Get-InputIssue $token
    if ($token -ceq $secret) { $issue = 'SAME_AS_APP_SECRET' }
    if ($issue) {
        Write-Host "PAGE_TOKEN_INPUT=$issue"
        return 'PAGE_TOKEN_INPUT_INVALID'
    }
    return (Test-MetaCredential -token $token -secret $secret)
}

Add-Type -AssemblyName System.Net.Http
$secret = ([string]$env:POSE_CHANNEL_MESSENGER_APP_SECRET).Trim()
$token = ([string]$env:POSE_CHANNEL_MESSENGER_PAGE_TOKEN).Trim()
$secretPrompt = 'Meta > Cài đặt ứng dụng > Thông tin cơ bản > Khóa bí mật của ứng dụng > Hiển thị. Dán App Secret vào đây'
$pagePrompt = 'Trong cùng ứng dụng > Cài đặt API Messenger > 2. Tạo mã truy cập, chọn đúng dòng Page demo. Dán Page Access Token vào đây'
$secretIssue = Get-InputIssue $secret
if (!$AppId -and $secret -and $secret -ceq $token) { $secretIssue = 'SAME_AS_PAGE_TOKEN' }
if ($secretIssue) {
    "APP_SECRET_INPUT=$secretIssue"
    if ($CheckOnly) { exit 1 }
    $secret = Read-HiddenValue $secretPrompt
}
if (Get-InputIssue $secret) { throw 'APP_SECRET_INPUT=INVALID' }
if ($AppId) {
    $appResult = Test-MetaCredential -secret $secret -ForApp
    "META_APP_SECRET=$appResult"
    if ($appResult -eq 'APP_CREDENTIAL_REJECTED' -and !$CheckOnly -and !$secretIssue) {
        $secret = Read-HiddenValue $secretPrompt
        if (Get-InputIssue $secret) { throw 'APP_SECRET_INPUT=INVALID' }
        $appResult = Test-MetaCredential -secret $secret -ForApp
        "META_APP_SECRET=$appResult"
    }
    if ($appResult -ne 'OK') { exit 1 }
}
$result = Test-MessengerPageToken $token $secret
"META_PAGE_PROOF=$result"
if ($result -eq 'PROOF_REJECTED' -and !$AppId) {
    'APP_ID_NEEDED: chạy lại với -AppId là ID ứng dụng demo để kiểm riêng App Secret.'
    exit 1
}
$retryPage = $result -in 'PAGE_TOKEN_INPUT_INVALID','PROOF_REJECTED','PAGE_TOKEN_REJECTED','PAGE_MISMATCH',
    'GRAPH_HTTP_400_CODE_100','PAGE_TOKEN_REQUIRED','PAGE_LOOKUP_UNAVAILABLE'
if (!$CheckOnly -and $retryPage) {
    if ($AppId) { $pagePrompt += ' (nhấn Enter nếu muốn chạy nhận tin trước)' }
    $token = Read-HiddenValue $pagePrompt
    $result = if ($token) { Test-MessengerPageToken $token $secret } else { 'PAGE_TOKEN_SKIPPED' }
    "META_PAGE_PROOF=$result"
}
if ($result -ne 'OK' -and ($CheckOnly -or !$AppId)) { exit 1 }
if ($CheckOnly) { return }
if (!$env:POSE_CHANNEL_MESSENGER_VERIFY_TOKEN -or !$env:POSE_JWT_SECRET_BASE64) {
    throw 'Cần chạy từ phiên BE có Verify Token và JWT secret.'
}
# Use the verified credentials for this child only, then restore the launching shell.
$previousSecret = $env:POSE_CHANNEL_MESSENGER_APP_SECRET
$previousToken = $env:POSE_CHANNEL_MESSENGER_PAGE_TOKEN
try {
    $env:POSE_CHANNEL_MESSENGER_APP_SECRET = $secret
    $replyArgs = @()
    if ($result -eq 'OK') {
        $env:POSE_CHANNEL_MESSENGER_PAGE_TOKEN = $token
        'MESSENGER_MODE=INBOUND_AND_REPLY'
    } else {
        # Inbound uses the independently verified App Secret. Disable outbound even if another config source supplies a token.
        $env:POSE_CHANNEL_MESSENGER_PAGE_TOKEN = $null
        $replyArgs = @('--POSE_CHANNEL_MESSENGER_PAGE_TOKEN=')
        'MESSENGER_MODE=INBOUND_ONLY'
    }
    $jarPath = (Resolve-Path -LiteralPath $Jar).Path
    # A separate Flyway URL opens its own JDBC connection. Pin both connections to the guarded test role.
    $dbOptions = @(
        "--spring.datasource.url=$dbUrl"
        "--spring.datasource.username=$dbUser"
        '--spring.datasource.password='
        "--spring.flyway.url=$dbUrl"
        "--spring.flyway.user=$dbUser"
        '--spring.flyway.password='
    )
    & java -jar $jarPath @dbOptions '--server.address=127.0.0.1' '--server.port=8080' '--pose.workflow.worker.enabled=true' @replyArgs
    if ($LASTEXITCODE -ne 0) {
        Write-Host "BACKEND_EXIT_CODE=$LASTEXITCODE"
        exit $LASTEXITCODE
    }
} finally {
    $env:POSE_CHANNEL_MESSENGER_APP_SECRET = $previousSecret
    $env:POSE_CHANNEL_MESSENGER_PAGE_TOKEN = $previousToken
}
