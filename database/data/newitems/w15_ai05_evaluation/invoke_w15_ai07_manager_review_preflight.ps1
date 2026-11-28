[CmdletBinding()]
param(
    [string]$BaseUrl = 'http://127.0.0.1:8085/api/v1',
    [string]$RawPath = (Join-Path $PSScriptRoot 'ai07_signal_predictions_raw.csv')
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$Managers = [ordered]@{
    '0b47be39-3b3c-5195-a4e2-8a29ffbadcf0' = @{ Code = 'EDU'; Email = 'edu.mgr@example.com' }
    '47dcbd1f-c1c3-5130-8596-58d76fd2676e' = @{ Code = 'REA'; Email = 'rea.mgr@example.com' }
    '001ba809-bda6-52d8-8645-5e4ba33533b4' = @{ Code = 'TECH'; Email = 'tech.mgr@example.com' }
    '83236f5d-2b8b-52bb-af64-ccde174487ab' = @{ Code = 'RET'; Email = 'ret.mgr@example.com' }
    'a477cbf4-afb4-5960-b165-41537f66ac13' = @{ Code = 'LOG'; Email = 'log.mgr@example.com' }
    '68809a13-d597-5c34-a5d8-0d18d9c6cc7a' = @{ Code = 'CLI'; Email = 'cli.mgr@example.com' }
}

function Get-ArrayResponse {
    param([Parameter(Mandatory)]$Response, [Parameter(Mandatory)][string]$Name)

    if ($Response -is [System.Array]) { return @($Response) }
    foreach ($property in @('items', 'data', 'content')) {
        $value = $Response.PSObject.Properties[$property]
        if ($null -ne $value -and $value.Value -is [System.Array]) { return @($value.Value) }
    }
    throw "$Name phải là JSON array hoặc wrapper có items/data/content là array."
}

function New-ManagerHeaders {
    param([Parameter(Mandatory)][hashtable]$Manager)

    $secure = Read-Host "Password for $($Manager.Email)" -AsSecureString
    $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    try {
        $password = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
        $payload = @{ organizationCode = $Manager.Code; email = $Manager.Email; password = $password } |
            ConvertTo-Json -Compress
        $login = Invoke-RestMethod -Method Post -Uri "$BaseUrl/auth/login" -ContentType 'application/json; charset=utf-8' -Body $payload
        if ([string]::IsNullOrWhiteSpace([string]$login.accessToken)) { throw 'Login không trả accessToken.' }
        return @{ Authorization = "Bearer $($login.accessToken)"; Accept = 'application/json'; 'Accept-Charset' = 'utf-8' }
    }
    finally {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
        Remove-Variable password -ErrorAction SilentlyContinue
    }
}

$raw = @(Import-Csv -LiteralPath $RawPath -Encoding UTF8)
if ($raw.Count -ne 386) { throw "Raw export expected=386 actual=$($raw.Count)." }
$keys = @($raw | ForEach-Object { "$($_.organization_id)|$($_.message_id)" } | Sort-Object -Unique)
if ($keys.Count -ne 197) { throw "Raw message expected=197 actual=$($keys.Count)." }
if (@($raw | Where-Object { $_.source -cne 'AI' -or $_.status -cne 'PROPOSED' -or -not $_.lead_id -or $_.customer_id }).Count -ne 0) {
    throw 'Raw export không phải chỉ AI/PROPOSED/LEAD như phạm vi review hiện tại.'
}

$totalSignals = 0; $totalMessages = 0; $totalLeads = 0
foreach ($organizationId in ($raw.organization_id | Sort-Object -Unique)) {
    if (-not $Managers.Contains($organizationId)) { throw "Thiếu Manager mapping: $organizationId" }
    $manager = $Managers[$organizationId]
    $headers = New-ManagerHeaders -Manager $manager
    $me = Invoke-RestMethod -Method Get -Uri "$BaseUrl/auth/me" -Headers $headers
    $roles = @($me.roles); $permissions = @($me.permissions)
    if ($roles -cnotcontains 'MANAGER') { throw "$($manager.Code): thiếu MANAGER." }
    foreach ($required in @('ai.signal.review', 'conversation.read', 'lead.read')) {
        if ($permissions -cnotcontains $required) { throw "$($manager.Code): thiếu $required." }
    }

    $tenant = @($raw | Where-Object { $_.organization_id -eq $organizationId })
    $expectedByLead = @{}
    foreach ($leadId in ($tenant.lead_id | Sort-Object -Unique)) {
        $expectedByLead[$leadId] = @($tenant | Where-Object { $_.lead_id -eq $leadId })
    }
    foreach ($leadId in $expectedByLead.Keys) {
        $query = "?subjectType=LEAD&subjectId=$leadId"
        $signals = Get-ArrayResponse -Response (Invoke-RestMethod -Method Get -Uri "$BaseUrl/ai/signals$query" -Headers $headers) -Name 'GET signals'
        $messages = Get-ArrayResponse -Response (Invoke-RestMethod -Method Get -Uri "$BaseUrl/ai/signals/messages$query" -Headers $headers) -Name 'GET signals/messages'
        $expected = @($expectedByLead[$leadId])
        if ($signals.Count -ne $expected.Count) { throw "$($manager.Code): $leadId signals expected=$($expected.Count) actual=$($signals.Count)." }
        $actualIds = @($signals | ForEach-Object { [string]$_.id } | Sort-Object -Unique)
        $expectedIds = @($expected | ForEach-Object { $_.id } | Sort-Object -Unique)
        if (($actualIds -join '|') -cne ($expectedIds -join '|')) { throw "$($manager.Code): $leadId signal IDs không khớp." }
        foreach ($signal in $signals) {
            foreach ($field in @('id', 'signalType', 'value', 'confidence', 'evidenceText', 'source', 'status', 'messageId')) {
                if ($null -eq $signal.PSObject.Properties[$field]) { throw "GET signals thiếu field $field." }
            }
            if ($signal.source -cne 'AI' -or $signal.status -cne 'PROPOSED') { throw "$($manager.Code): signal không còn AI/PROPOSED." }
        }
        $expectedMessageIds = @($expected.message_id | Sort-Object -Unique)
        $actualMessageIds = @($messages | ForEach-Object { [string]$_.id } | Sort-Object -Unique)
        foreach ($messageId in $expectedMessageIds) {
            if ($actualMessageIds -cnotcontains $messageId) { throw "$($manager.Code): $leadId thiếu message=$messageId." }
        }
        foreach ($message in $messages) {
            foreach ($field in @('id', 'occurredAt', 'preview')) {
                if ($null -eq $message.PSObject.Properties[$field]) { throw "GET signals/messages thiếu field $field." }
            }
        }
    }
    $signalCount = $tenant.Count; $messageCount = @($tenant.message_id | Sort-Object -Unique).Count; $leadCount = @($tenant.lead_id | Sort-Object -Unique).Count
    $totalSignals += $signalCount; $totalMessages += $messageCount; $totalLeads += $leadCount
    Write-Output "W15_MANAGER_REVIEW_SCOPE|tenant=$($manager.Code)|signals=$signalCount|messages=$messageCount|leads=$leadCount|PASS"
}
if ($totalSignals -ne 386 -or $totalMessages -ne 197 -or $totalLeads -ne 60) { throw "Aggregate mismatch signals=$totalSignals messages=$totalMessages leads=$totalLeads." }
Write-Output 'W15_MANAGER_REVIEW_SCOPE=PASS|tenants=6|signals=386|messages=197|leads=60'
