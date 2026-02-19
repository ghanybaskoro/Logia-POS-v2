$workspace = "E:/Logia-Initiative/Logia-Pos"
$features = Get-Content "$workspace/.ba/requirements/features.json" -Raw | ConvertFrom-Json
$components = Get-Content "$workspace/.ba/design/components.json" -Raw | ConvertFrom-Json
$layout = Get-Content "$workspace/.ba/design/layout.json" -Raw | ConvertFrom-Json

Write-Host "=== VERIFICATION (PIN Gate + Quick Access) ===" -ForegroundColor Cyan

Write-Host ("Components = " + $components.components.Count + " (expect 24)") -ForegroundColor White
foreach ($cid in @('C-023', 'C-024')) {
    $c = $components.components | Where-Object { $_.id -eq $cid }
    if ($c) { Write-Host ("  PASS " + $cid + " = " + $c.name) -ForegroundColor Green }
    else { Write-Host ("  FAIL " + $cid + " missing") -ForegroundColor Red }
}

$hasXRole = $layout.interfaces.'admin-panel'.cross_role_access
if ($hasXRole) { Write-Host "  PASS admin-panel has cross_role_access config" -ForegroundColor Green }
else { Write-Host "  FAIL admin-panel missing cross_role_access" -ForegroundColor Red }

$f015 = $features.features.must_have | Where-Object { $_.id -eq 'F-015' }
$pinRule = $f015.business_rules | Where-Object { $_ -match "re-verify PIN" }
if ($pinRule) { Write-Host "  PASS F-015 has PIN re-verify rule" -ForegroundColor Green }
else { Write-Host "  FAIL F-015 missing PIN re-verify rule" -ForegroundColor Red }

$qaAC = $f015.acceptance_criteria | Where-Object { $_ -match "quick-access bar" }
if ($qaAC) { Write-Host "  PASS F-015 has quick-access bar criteria" -ForegroundColor Green }
else { Write-Host "  FAIL F-015 missing quick-access bar criteria" -ForegroundColor Red }

Write-Host "=== DONE ===" -ForegroundColor Cyan