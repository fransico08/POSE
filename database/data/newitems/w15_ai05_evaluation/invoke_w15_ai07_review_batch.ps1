[CmdletBinding()]
param(
    [Parameter(Mandatory)][ValidateScript({ Test-Path -LiteralPath $_ -PathType Leaf })][string]$QueuePath,
    [string]$BaseUrl = 'http://127.0.0.1:8085/api/v1',
    [switch]$Execute,
    [string]$ApprovalReference
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$Intent = @('ASK_PRICE','ASK_INFO','BOOKING','PURCHASE_READY','COMPLAINT','SUPPORT','OTHER')
$Sentiment = @('POSITIVE','NEUTRAL','NEGATIVE')
$Managers = @{ EDU=@{ Email='edu.mgr@example.com' }; REA=@{ Email='rea.mgr@example.com' }; TECH=@{ Email='tech.mgr@example.com' }; RET=@{ Email='ret.mgr@example.com' }; LOG=@{ Email='log.mgr@example.com' }; CLI=@{ Email='cli.mgr@example.com' } }
function Assert-Guid { param([string]$Value,[string]$Name) $id=[guid]::Empty; if(-not [guid]::TryParse($Value,[ref]$id)){throw "$Name is not UUID."}; return $id }
function Get-ArrayResponse { param($Response) if($Response -is [System.Array]){return @($Response)}; foreach($name in @('items','data','content')){if($null -ne $Response.PSObject.Properties[$name] -and $Response.$name -is [System.Array]){return @($Response.$name)}}; throw 'API response is not an array.' }
function New-Headers { param([string]$Code,[string]$Email)
  $secure=Read-Host "Password for $Email" -AsSecureString; $pointer=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
  try{$password=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer);$body=@{organizationCode=$Code;email=$Email;password=$password}|ConvertTo-Json -Compress;$login=Invoke-RestMethod -Method Post -Uri "$BaseUrl/auth/login" -ContentType 'application/json; charset=utf-8' -Body $body;if(-not $login.accessToken){throw 'Login missing accessToken.'};return @{Authorization="Bearer $($login.accessToken)";Accept='application/json';'Accept-Charset'='utf-8'}}
  finally{[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer);Remove-Variable password -ErrorAction SilentlyContinue}
}
if($Execute -and [string]::IsNullOrWhiteSpace($ApprovalReference)){throw 'Require -ApprovalReference with -Execute.'}
$rows=@(Import-Csv -LiteralPath $QueuePath -Encoding UTF8);$selected=@($rows|Where-Object{ -not [string]::IsNullOrWhiteSpace($_.review_action) })
if($selected.Count -eq 0){Write-Output 'W15_REVIEW_BATCH=NOT_RUN|approved_rows=0';return}
foreach($row in $selected){
  if($row.review_action -cnotin @('accept','edit','reject')){throw "Invalid review_action signal=$($row.signal_id)"}
  foreach($field in @('reviewer_identity','decision_approved_at','decision_rationale')){if([string]::IsNullOrWhiteSpace([string]$row.$field)){throw "Missing $field signal=$($row.signal_id)"}}
  Assert-Guid $row.signal_id 'signal_id'|Out-Null;Assert-Guid $row.lead_id 'lead_id'|Out-Null;Assert-Guid $row.message_id 'message_id'|Out-Null
  if($row.review_action -ceq 'edit'){$valid=if($row.signal_type -ceq 'INTENT'){$Intent}else{$Sentiment};if($valid -cnotcontains $row.corrected_value){throw "Invalid corrected_value signal=$($row.signal_id)"}}
}
if(-not $Execute){Write-Output "W15_REVIEW_BATCH=READY|approved_rows=$($selected.Count)|mutations=0";return}
foreach($group in ($selected|Group-Object organization_code)){
  $code=[string]$group.Name;if(-not $Managers.ContainsKey($code)){throw "Unknown organization_code=$code"};$headers=New-Headers -Code $code -Email $Managers[$code].Email
  foreach($row in $group.Group){
    $signals=Get-ArrayResponse (Invoke-RestMethod -Method Get -Uri "$BaseUrl/ai/signals?subjectType=LEAD&subjectId=$($row.lead_id)" -Headers $headers)
    $current=@($signals|Where-Object{[string]$_.id -ceq [string]$row.signal_id})
    if($current.Count -ne 1){throw "Signal not uniquely visible signal=$($row.signal_id)"}
    if($current[0].status -cne 'PROPOSED'){
      if(($row.review_action -ceq 'accept' -and $current[0].status -ceq 'ACCEPTED') -or ($row.review_action -ceq 'reject' -and $current[0].status -ceq 'REJECTED') -or ($row.review_action -ceq 'edit' -and $current[0].status -ceq 'EDITED' -and $current[0].value -ceq $row.corrected_value)){Write-Output "W15_REVIEW_BATCH|signal=$($row.signal_id)|ALREADY_APPLIED";continue}
      throw "Signal current status/value conflicts signal=$($row.signal_id) status=$($current[0].status)"
    }
    $uri="$BaseUrl/ai/signals/$($row.signal_id)/$($row.review_action)"
    if ($row.review_action -ceq 'edit') {
      $body = @{ value = $row.corrected_value } | ConvertTo-Json -Compress
      $result = Invoke-RestMethod -Method Post -Uri $uri -Headers $headers `
        -ContentType 'application/json; charset=utf-8' -Body $body
    }
    else {
      $result = Invoke-RestMethod -Method Post -Uri $uri -Headers $headers `
        -ContentType 'application/json; charset=utf-8' -Body '{}'
    }
    if([string]::IsNullOrWhiteSpace([string]$result.id) -or $result.status -cnotin @('ACCEPTED','EDITED','REJECTED')){throw "Unexpected mutation response signal=$($row.signal_id)"}
    Write-Output "W15_REVIEW_BATCH|signal=$($row.signal_id)|status=$($result.status)|PASS"
  }
}
Write-Output "W15_REVIEW_BATCH=PASS|approved_rows=$($selected.Count)|approval_reference=$ApprovalReference"
