$workspace = "E:/Logia-Initiative/Logia-Pos"
$features = Get-Content "$workspace/.ba/requirements/features.json" -Raw | ConvertFrom-Json
$screens = Get-Content "$workspace/.ba/design/screens.json" -Raw | ConvertFrom-Json
$components = Get-Content "$workspace/.ba/design/components.json" -Raw | ConvertFrom-Json
$flows = Get-Content "$workspace/.ba/design/flows.json" -Raw | ConvertFrom-Json
$layout = Get-Content "$workspace/.ba/design/layout.json" -Raw | ConvertFrom-Json

Write-Host "=== FULL VERIFICATION (Iteration 3) ===" -ForegroundColor Cyan
Write-Host ""

Write-Host ("Features MUST = " + $features.features.must_have.Count + " (expect 10)") -ForegroundColor White
$f015 = $features.features.must_have | Where-Object { $_.id -eq 'F-015' }
if ($f015) { Write-Host ("  PASS F-015 screens = " + ($f015.screen_refs -join ', ')) -ForegroundColor Green }
$f009 = $features.features.must_have | Where-Object { $_.id -eq 'F-009' }
if ($f009) { Write-Host ("  PASS F-009 screens = " + ($f009.screen_refs -join ', ')) -ForegroundColor Green }

Write-Host ""
Write-Host ("Screens = " + $screens.screens.Count + " (expect 16)") -ForegroundColor White
foreach ($sid in @('S-014', 'S-015', 'S-016')) {
    $s = $screens.screens | Where-Object { $_.id -eq $sid }
    if ($s) { Write-Host ("  PASS " + $sid + " = " + $s.name) -ForegroundColor Green }
    else { Write-Host ("  FAIL " + $sid + " missing") -ForegroundColor Red }
}

Write-Host ""
Write-Host ("Components = " + $components.components.Count + " (expect 22)") -ForegroundColor White
foreach ($cid in @('C-019', 'C-020', 'C-021', 'C-022')) {
    $c = $components.components | Where-Object { $_.id -eq $cid }
    if ($c) { Write-Host ("  PASS " + $cid + " = " + $c.name) -ForegroundColor Green }
    else { Write-Host ("  FAIL " + $cid + " missing") -ForegroundColor Red }
}

Write-Host ""
Write-Host ("Flows = " + $flows.flows.Count + " (expect 7)") -ForegroundColor White
$uf5 = $flows.flows | Where-Object { $_.id -eq 'UF-005' }
if ($uf5) { Write-Host ("  PASS UF-005 = " + $uf5.name + " (" + $uf5.steps.Count + " steps)") -ForegroundColor Green }
$uf7 = $flows.flows | Where-Object { $_.id -eq 'UF-007' }
if ($uf7) { Write-Host ("  PASS UF-007 = " + $uf7.name + " (" + $uf7.steps.Count + " steps)") -ForegroundColor Green }

Write-Host ""
$hasHub = $layout.interfaces.'dashboard-hub'
if ($hasHub) { Write-Host "  PASS layout has dashboard-hub interface" -ForegroundColor Green }
else { Write-Host "  FAIL layout missing dashboard-hub" -ForegroundColor Red }

Write-Host ""
Write-Host "=== DONE ===" -ForegroundColor Cyan