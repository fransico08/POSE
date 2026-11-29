[CmdletBinding()]
param(
    [string]$PsqlPath = 'C:\Program Files\PostgreSQL\18\bin\psql.exe',
    [string]$HostName = '127.0.0.1',
    [int]$Port = 54331,
    [string]$Database = 'pose_w15_v14_v15_rehearsal',
    [string]$UserName = 'pose_w15_rehearsal_admin',
    [string]$ExpectedDataDirectory = 'E:\POSE\Lab\POSE-W15-PUBLISH\backend\target\w15-v15-rehearsal-postgres',
    [string]$OutputPath = (Join-Path $PSScriptRoot 'ai07_review_queue.csv'),
    [switch]$SelfTest
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$ExpectedRawSha256 = 'E3E7F189B58A3512E8FB40CEDD9E4D7DD6BC988703ACC258AFF20D810C89134A'
$RawPath = Join-Path $PSScriptRoot 'ai07_signal_predictions_raw.csv'
$Intent = @('ASK_PRICE','ASK_INFO','BOOKING','PURCHASE_READY','COMPLAINT','SUPPORT','OTHER')
$Sentiment = @('POSITIVE','NEUTRAL','NEGATIVE')

function Assert-True { param([bool]$Condition,[string]$Message) if (-not $Condition) { throw $Message } }
function Get-StringSet { param($Rows,[string]$Property) return @($Rows | ForEach-Object { [string]$_.$Property } | Sort-Object -Unique) }
function Invoke-PsqlText {
    param([string]$Sql)
    $file = New-TemporaryFile; $errorFile = New-TemporaryFile
    try {
        Set-Content -LiteralPath $file.FullName -Value $Sql -Encoding UTF8
        $output = @(& $PsqlPath -X -W -v ON_ERROR_STOP=1 -qAt -h $HostName -p $Port -U $UserName -d $Database -f $file.FullName 2> $errorFile.FullName)
        $code = $LASTEXITCODE; $stderr = @(Get-Content -LiteralPath $errorFile.FullName)
        if ($code -ne 0) { throw "psql failed exit=$code stderr=$($stderr -join ' | ')" }
        return @($output)
    }
    finally { Remove-Item -LiteralPath $file.FullName,$errorFile.FullName -Force -ErrorAction SilentlyContinue }
}
function Get-CanonicalQueueFields { param($Row)
    [pscustomobject][ordered]@{
        organization_id = $Row.organization_id; organization_code = $Row.organization_code; signal_id = $Row.signal_id
        lead_id = $Row.lead_id; conversation_id = $Row.conversation_id; message_id = $Row.message_id
        occurred_at = $Row.occurred_at; message_content = $Row.message_content; prior_context = $Row.prior_context
        signal_type = $Row.signal_type; predicted_value = $Row.predicted_value; confidence = $Row.confidence
        evidence_text = $Row.evidence_text; source = $Row.source; status = $Row.status; invocation_id = $Row.invocation_id
        provider = $Row.provider; model_version = $Row.model_version; created_at = $Row.created_at
        review_action = ''; corrected_value = ''; reviewer_identity = ''; decision_approved_at = ''; decision_rationale = ''
    }
}

if ($SelfTest) {
    Assert-True ($Intent -contains 'ASK_INFO') 'Intent taxonomy self-test failed.'
    Assert-True ($Sentiment -contains 'NEUTRAL') 'Sentiment taxonomy self-test failed.'
    Write-Output 'W15_REVIEW_QUEUE_SELFTEST=PASS'; return
}
if (-not (Test-Path -LiteralPath $PsqlPath -PathType Leaf)) { throw "Missing psql: $PsqlPath" }
if (Test-Path -LiteralPath $OutputPath) { throw "Refuse overwrite: $OutputPath" }
Assert-True ((Get-FileHash -LiteralPath $RawPath -Algorithm SHA256).Hash.ToUpperInvariant() -ceq $ExpectedRawSha256) 'Raw prediction SHA-256 mismatch.'
$raw = @(Import-Csv -LiteralPath $RawPath -Encoding UTF8)
Assert-True ($raw.Count -eq 386) "Raw expected=386 actual=$($raw.Count)."
Assert-True ((Get-StringSet $raw 'id').Count -eq 386) 'Raw signal IDs are not unique.'
Assert-True ((Get-StringSet $raw 'message_id').Count -eq 197) 'Raw messages expected=197.'
Assert-True (@($raw | Where-Object { $_.source -cne 'AI' -or $_.status -cne 'PROPOSED' -or -not $_.lead_id -or $_.customer_id }).Count -eq 0) 'Raw snapshot scope mismatch.'

$normalizedExpectedDirectory = $ExpectedDataDirectory.Replace('\','/')
$identitySql = @"
BEGIN TRANSACTION READ ONLY;
SELECT current_database() || '|' || current_user || '|' || coalesce(inet_server_addr()::text,'') || '|' || inet_server_port() || '|' || replace(current_setting('data_directory'), chr(92), '/') || '|' || current_setting('server_version_num');
ROLLBACK;
"@
$identity = @(Invoke-PsqlText -Sql $identitySql | Where-Object { $_ -match '\|' })
Assert-True ($identity.Count -eq 1) 'Target identity must return exactly one row.'
$parts = ([string]$identity[0]).Split('|')
Assert-True ($parts.Count -eq 6) 'Target identity field count mismatch.'
Assert-True ($parts[0] -ceq $Database) "database expected=$Database actual=$($parts[0])"
Assert-True ($parts[1] -ceq $UserName) "user expected=$UserName actual=$($parts[1])"
Assert-True ($parts[2] -in @('127.0.0.1','127.0.0.1/32')) "host expected=127.0.0.1 actual=$($parts[2])"
Assert-True ($parts[3] -eq [string]$Port) "port expected=$Port actual=$($parts[3])"
Assert-True ($parts[4] -ceq $normalizedExpectedDirectory) "data_directory mismatch actual=$($parts[4])"
Assert-True ([int]$parts[5] -ge 180000 -and [int]$parts[5] -lt 190000) "PostgreSQL 18 required actual=$($parts[5])"

$query = @"
BEGIN TRANSACTION READ ONLY;
SELECT
  s.organization_id, o.code AS organization_code, s.id AS signal_id, s.lead_id,
  c.id AS conversation_id, s.message_id, m.occurred_at, m.content AS message_content,
  prior.prior_context, s.signal_type, s.value AS predicted_value, s.confidence,
  s.evidence_text, s.source, s.status, s.invocation_id, i.provider,
  coalesce(s.model_version, i.model) AS model_version, s.created_at
FROM customer_signals s
JOIN organizations o ON o.id=s.organization_id
JOIN conversation_messages m ON m.organization_id=s.organization_id AND m.id=s.message_id
JOIN conversations c ON c.organization_id=m.organization_id AND c.id=m.conversation_id
LEFT JOIN ai_invocations i ON i.organization_id=s.organization_id AND i.id=s.invocation_id
LEFT JOIN LATERAL (
  SELECT string_agg(context_row.content, E'\n---\n' ORDER BY context_row.occurred_at, context_row.id) AS prior_context
  FROM (
    SELECT pm.content, pm.occurred_at, pm.id
    FROM conversation_messages pm
    WHERE pm.organization_id=m.organization_id
      AND pm.conversation_id=m.conversation_id
      AND (pm.occurred_at, pm.id) < (m.occurred_at, m.id)
    ORDER BY pm.occurred_at DESC, pm.id DESC
    LIMIT 3
  ) context_row
) prior ON TRUE
WHERE s.source='AI' AND s.status='PROPOSED'
ORDER BY s.organization_id, m.occurred_at, m.id, s.signal_type, s.id;
ROLLBACK;
"@
$sqlFile = New-TemporaryFile; $tempCsv = New-TemporaryFile; $errorFile = New-TemporaryFile
try {
    Set-Content -LiteralPath $sqlFile.FullName -Value $query -Encoding UTF8
    Write-Host 'Nhập mật khẩu target 127.0.0.1:54331 khi psql yêu cầu; script không lưu mật khẩu.'
    & $PsqlPath -X -W -v ON_ERROR_STOP=1 --csv -q -h $HostName -p $Port -U $UserName -d $Database -f $sqlFile.FullName -o $tempCsv.FullName 2> $errorFile.FullName
    $exitCode = $LASTEXITCODE; $stderr = @(Get-Content -LiteralPath $errorFile.FullName)
    if ($exitCode -ne 0) { throw "psql queue export failed exit=$exitCode stderr=$($stderr -join ' | ')" }
    $queue = @(Import-Csv -LiteralPath $tempCsv.FullName -Encoding UTF8)
    Assert-True ($queue.Count -eq 386) "Queue expected=386 actual=$($queue.Count)."
    Assert-True ((Get-StringSet $queue 'signal_id').Count -eq 386) 'Queue signal IDs are not unique.'
    Assert-True ((Get-StringSet $queue 'message_id').Count -eq 197) 'Queue messages expected=197.'
    Assert-True (@($queue | Where-Object { $_.source -cne 'AI' -or $_.status -cne 'PROPOSED' -or -not $_.lead_id -or $_.provider -eq '' -or $_.model_version -eq '' }).Count -eq 0) 'Queue provenance or status mismatch.'
    $expectedIds = Get-StringSet $raw 'id'; $actualIds = Get-StringSet $queue 'signal_id'
    Assert-True (($expectedIds -join '|') -ceq ($actualIds -join '|')) 'Queue signal IDs differ from raw snapshot.'
    foreach ($row in $queue) {
        $expected = @($raw | Where-Object { $_.id -eq $row.signal_id })
        Assert-True ($expected.Count -eq 1) "Unexpected queue signal=$($row.signal_id)"
        Assert-True ($expected[0].organization_id -ceq $row.organization_id -and $expected[0].message_id -ceq $row.message_id -and $expected[0].signal_type -ceq $row.signal_type -and $expected[0].value -ceq $row.predicted_value) "Raw mismatch signal=$($row.signal_id)"
        if ($row.signal_type -ceq 'INTENT') { Assert-True ($Intent -contains $row.predicted_value) "Invalid INTENT signal=$($row.signal_id)" }
        elseif ($row.signal_type -ceq 'SENTIMENT') { Assert-True ($Sentiment -contains $row.predicted_value) "Invalid SENTIMENT signal=$($row.signal_id)" }
        else { throw "Invalid signal type=$($row.signal_type)" }
    }
    @($queue | ForEach-Object { Get-CanonicalQueueFields $_ }) | Export-Csv -LiteralPath $OutputPath -NoTypeInformation -Encoding UTF8
    Write-Output "W15_REVIEW_QUEUE=PASS|signals=386|messages=197|output=$OutputPath"
}
finally { Remove-Item -LiteralPath $sqlFile.FullName,$tempCsv.FullName,$errorFile.FullName -Force -ErrorAction SilentlyContinue }
