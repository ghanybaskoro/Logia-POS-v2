$workspace = "E:/Logia-Initiative/Logia-Pos"
$features = Get-Content "$workspace/.ba/requirements/features.json" -Raw | ConvertFrom-Json
$screens = Get-Content "$workspace/.ba/design/screens.json" -Raw | ConvertFrom-Json
$components = Get-Content "$workspace/.ba/design/components.json" -Raw | ConvertFrom-Json
$layout = Get-Content "$workspace/.ba/design/layout.json" -Raw | ConvertFrom-Json

Write-Host "=== VERIFICATION (Iter 4b: PPN + UI Fix) ===" -ForegroundColor Cyan

$mustCount = $features.features.must_have.Count
Write-Host ("Features MUST = " + $mustCount + " (expect 11)") -ForegroundColor White
$f016 = $features.features.must_have | Where-Object { $_.id -eq 'F-016' }
if ($f016) { Write-Host ("  PASS F-016 = " + $f016.title) -ForegroundColor Green }
else { Write-Host "  FAIL F-016 missing" -ForegroundColor Red }
$f003 = $features.features.must_have | Where-Object { $_.id -eq 'F-003' }
$hasPPN = $f003.fields | Where-Object { $_.name -eq 'ppn_amount' }
if ($hasPPN) { Write-Host "  PASS F-003 has ppn_amount field" -ForegroundColor Green }
else { Write-Host "  FAIL F-003 missing ppn_amount" -ForegroundColor Red }

Write-Host ("Screens = " + $screens.screens.Count + " (expect 17)") -ForegroundColor White
$s017 = $screens.screens | Where-Object { $_.id -eq 'S-017' }
if ($s017) { Write-Host ("  PASS S-017 = " + $s017.name) -ForegroundColor Green }
else { Write-Host "  FAIL S-017 missing" -ForegroundColor Red }
$s003 = $screens.screens | Where-Object { $_.id -eq 'S-003' }
$hasSidebar = ($s003.sections | Where-Object { $_.position -eq 'right-sidebar' })
if ($hasSidebar) { Write-Host "  PASS S-003 order summary = right-sidebar" -ForegroundColor Green }
else { Write-Host "  FAIL S-003 still bottom" -ForegroundColor Red }
$s004 = $screens.screens | Where-Object { $_.id -eq 'S-004' }
$hasPopup = ($s004.sections | Where-Object { $_.name -match 'Success' })
if ($hasPopup) { Write-Host "  PASS S-004 has Payment Success Popup" -ForegroundColor Green }
else { Write-Host "  FAIL S-004 missing success popup" -ForegroundColor Red }
$s012 = $screens.screens | Where-Object { $_.id -eq 'S-012' }
$hasPrint = ($s012.sections | Where-Object { $_.description -match 'Print Struk' })
if ($hasPrint) { Write-Host "  PASS S-012 has reprint struk" -ForegroundColor Green }
else { Write-Host "  FAIL S-012 missing reprint" -ForegroundColor Red }

Write-Host ("Components = " + $components.components.Count + " (expect 26)") -ForegroundColor White
foreach ($cid in @('C-025', 'C-026')) {
    $c = $components.components | Where-Object { $_.id -eq $cid }
    if ($c) { Write-Host ("  PASS " + $cid + " = " + $c.name) -ForegroundColor Green }
    else { Write-Host ("  FAIL " + $cid + " missing") -ForegroundColor Red }
}

$navItems = $layout.interfaces.'admin-panel'.navigation.primary
$hasSetting = $navItems | Where-Object { $_.screen_ref -eq 'S-017' }
if ($hasSetting) { Write-Host "  PASS admin sidebar has Pengaturan nav" -ForegroundColor Green }
else { Write-Host "  FAIL admin sidebar missing S-017 nav" -ForegroundColor Red }

Write-Host "=== DONE ===" -ForegroundColor Cyan