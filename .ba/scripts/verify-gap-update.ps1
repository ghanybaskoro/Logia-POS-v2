$workspace = "E:/Logia-Initiative/Logia-Pos"
$f = Get-Content "$workspace/.ba/requirements/features.json" -Raw | ConvertFrom-Json
$s = Get-Content "$workspace/.ba/design/screens.json" -Raw | ConvertFrom-Json
$c = Get-Content "$workspace/.ba/design/components.json" -Raw | ConvertFrom-Json
$fl = Get-Content "$workspace/.ba/design/flows.json" -Raw | ConvertFrom-Json

Write-Host "=== FULL VERIFICATION (6-Gap Update) ===" -ForegroundColor Cyan
Write-Host ""

# Features
$must = $f.features.must_have.Count; $should = $f.features.should_have.Count
Write-Host "FEATURES: MUST=$must(12) SHOULD=$should(5)" -ForegroundColor White
foreach ($fid in @('F-017','F-018')) {
  $fx = ($f.features.must_have + $f.features.should_have) | Where-Object { $_.id -eq $fid }
  if ($fx) { Write-Host ("  PASS $fid = " + $fx.title) -ForegroundColor Green }
  else { Write-Host "  FAIL $fid missing" -ForegroundColor Red }
}
$f001 = $f.features.must_have | Where-Object { $_.id -eq 'F-001' }
$hasAdditional = $f001.business_rules | Where-Object { $_ -match 'ADD items' }
if ($hasAdditional) { Write-Host "  PASS F-001 has add-to-existing rule" -ForegroundColor Green }
$f002 = $f.features.must_have | Where-Object { $_.id -eq 'F-002' }
$hasNotify = $f002.business_rules | Where-Object { $_ -match 'notification sent to waiter' }
if ($hasNotify) { Write-Host "  PASS F-002 has waiter notification" -ForegroundColor Green }
$f003 = $f.features.must_have | Where-Object { $_.id -eq 'F-003' }
$hasQRIS = $f003.business_rules | Where-Object { $_ -match 'QRIS' }
if ($hasQRIS) { Write-Host "  PASS F-003 has QRIS" -ForegroundColor Green }

# Screens
Write-Host ("`nSCREENS: " + $s.screens.Count + " (expect 17)") -ForegroundColor White
$s002 = $s.screens | Where-Object { $_.id -eq 'S-002' }
$hasKitchenNotif = $s002.sections | Where-Object { $_.name -match 'Kitchen Ready' }
if ($hasKitchenNotif) { Write-Host "  PASS S-002 has Kitchen Ready Notification" -ForegroundColor Green }
$s003 = $s.screens | Where-Object { $_.id -eq 'S-003' }
$hasMode = $s003.sections | Where-Object { $_.name -match 'Mode Header' }
if ($hasMode) { Write-Host "  PASS S-003 has Order Mode (new/add)" -ForegroundColor Green }
$s004 = $s.screens | Where-Object { $_.id -eq 'S-004' }
$hasQR = $s004.sections | Where-Object { $_.description -match 'QRIS' }
$hasDsc = $s004.sections | Where-Object { $_.name -match 'Discount' }
$hasVoid = $s004.sections | Where-Object { $_.name -match 'Void' }
if ($hasQR) { Write-Host "  PASS S-004 has QRIS payment" -ForegroundColor Green }
if ($hasDsc) { Write-Host "  PASS S-004 has Discount Selector" -ForegroundColor Green }
if ($hasVoid) { Write-Host "  PASS S-004 has Void Transaction" -ForegroundColor Green }
$s006 = $s.screens | Where-Object { $_.id -eq 'S-006' }
$hasAlert = $s006.sections | Where-Object { $_.name -match 'Alert' }
if ($hasAlert) { Write-Host "  PASS S-006 has New Order Alert" -ForegroundColor Green }
$s008 = $s.screens | Where-Object { $_.id -eq 'S-008' }
$hasPeak = $s008.sections | Where-Object { $_.name -match 'Peak' }
$hasShiftPerf = $s008.sections | Where-Object { $_.name -match 'Shift Performance' }
if ($hasPeak) { Write-Host "  PASS S-008 has Peak Hours" -ForegroundColor Green }
if ($hasShiftPerf) { Write-Host "  PASS S-008 has Shift Performance" -ForegroundColor Green }

# Components
Write-Host ("`nCOMPONENTS: " + $c.components.Count + " (expect 33)") -ForegroundColor White
foreach ($cid in @('C-029','C-030','C-031','C-032','C-033')) {
  $cx = $c.components | Where-Object { $_.id -eq $cid }
  if ($cx) { Write-Host ("  PASS $cid = " + $cx.name) -ForegroundColor Green }
  else { Write-Host "  FAIL $cid missing" -ForegroundColor Red }
}

# Flows
Write-Host ("`nFLOWS: " + $fl.flows.Count + " (expect 10)") -ForegroundColor White
foreach ($ufid in @('UF-008','UF-009','UF-010')) {
  $uf = $fl.flows | Where-Object { $_.id -eq $ufid }
  if ($uf) { Write-Host ("  PASS $ufid = " + $uf.name) -ForegroundColor Green }
  else { Write-Host "  FAIL $ufid missing" -ForegroundColor Red }
}

Write-Host "`n=== DONE ===" -ForegroundColor Cyan