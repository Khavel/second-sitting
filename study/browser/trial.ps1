param([ValidatePattern('^[PS][1-7]$')][string]$Trial,[Parameter(ValueFromRemainingArguments=$true)][string[]]$Steps)
$ErrorActionPreference='Stop'
$env:Path="C:\Program Files\nodejs;$env:APPDATA\npm;C:\Windows\System32;C:\Windows;"+$env:Path
$port=3480+[int]$Trial.Substring(1)
if($Trial.StartsWith('S')){$port+=10}
$origin="http://127.0.0.1:$port"
$phase='o'
if(Test-Path "work/browser/$Trial-next.txt"){$phase='r'}
$sid="codex-br$phase$($Trial.ToLower())"
function Invoke-StudyChrome {playwright-cli "-s=$sid" @args}
function Get-StudyChild {
 $line=@(Invoke-StudyChrome tab-list |Select-String -SimpleMatch "$origin/desk#")
 if($line.Count -eq 1 -and $line[0].Line -match '^- (\d+):'){return $Matches[1]}
 throw 'Desk tab not uniquely found'
}
function Show-StudyScreen {
 $s=Invoke-StudyChrome snapshot
 $s|Where-Object {$_ -notmatch '^- \d+:|^###|/url:|^  - \d+:|Page URL:'}|ForEach-Object{$_.Trim().Substring(0,[Math]::Min(155,$_.Trim().Length))}
}
foreach($step in $Steps){
 if($step -eq 'open'){
  $target=if($phase -eq 'r'){(Get-Content "work/browser/$Trial-next.txt" -Raw).Trim()}elseif($Trial.StartsWith('P')){"$origin/#register"}else{"$origin/"}
  if(!$target.StartsWith("$origin/")){throw 'Wrong origin'}
  navegador-agentes abrir $sid $target|Out-Null
 }elseif($step -eq 'desk'){
  Invoke-StudyChrome tab-select (Get-StudyChild)|Out-Null
 }elseif($step -eq 'view'){}
 elseif($step -match '^([a-z0-9]+)=(.+)$'){
  $id=$Matches[1];$v=$Matches[2];if($v -eq 'csv'){$v=(Get-Content "work/browser/$Trial.csv" -Raw).Trim()}
  if($v -match '^[\d:]+$' -or $v.StartsWith('Row,Time,')){
   $out=Invoke-StudyChrome fill $id $v
  }else{throw 'Invalid input'}
  if($out -match '### Error'){throw "Failed fill $id"}
  Add-Content -Path "work/browser/$Trial.actions" -Value "$phase $step"
 }elseif($step -match '^(f\d+)?e\d+$'){
  $out=Invoke-StudyChrome click $step
  if($out -match '### Error'){throw "Failed click $step"}
  Add-Content -Path "work/browser/$Trial.actions" -Value "$phase $step"
 }else{throw 'Invalid browser step'}
}
Show-StudyScreen
