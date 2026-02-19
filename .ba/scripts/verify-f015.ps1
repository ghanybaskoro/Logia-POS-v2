$workspace = "E:/Logia-Initiative/Logia-Pos"
$features = Get-Content "$workspace/.ba/requirements/features.json" -Raw | ConvertFrom-Json
$screens = Get-Content "$workspace/.ba/design/screens.json" -Raw | ConvertFrom-Json
$components = Get-Content "$workspace/.ba/design/components.json" -Raw | ConvertFrom-Json
$flows = Get-Content "$workspace/.ba/design/flows.json" -Raw | ConvertFrom-Json

Write-Host "=== VERIFICATION ===" -ForegroundColor Cyan
$mustCount = $features.features.must_have.Count
Write-Host "Features MUST count = $mustCount (expect 10)"
$f015 = $features.features.must_have | Where-Object { $_.id -eq 'F-015' }
if ($f015) { Write-Host ("  PASS F-015 = " + $f015.title) -ForegroundColor Green }
else { Write-Host "  FAIL F-015 missing" -ForegroundColor Red }

Write-Host ("Screens count = " + $screens.screens.Count + " (expect 15)")
foreach ($sid in @('S-014', 'S-015')) {
    $s = $screens.screens | Where-Object { $_.id -eq $sid }
    if ($s) { Write-Host ("  PASS " + $sid + " = " + $s.name) -ForegroundColor Green }
    else { Write-Host ("  FAIL " + $sid + " missing") -ForegroundColor Red }
}

Write-Host ("Components count = " + $components.components.Count + " (expect 18)")
foreach ($cid in @('C-016', 'C-017', 'C-018')) {
    $c = $components.components | Where-Object { $_.id -eq $cid }
    if ($c) { Write-Host ("  PASS " + $cid + " = " + $c.name) -ForegroundColor Green }
    else { Write-Host ("  FAIL " + $cid + " missing") -ForegroundColor Red }
}

Write-Host ("Flows count = " + $flows.flows.Count + " (expect 7)")
$uf7 = $flows.flows | Where-Object { $_.id -eq 'UF-007' }
if ($uf7) { Write-Host ("  PASS UF-007 = " + $uf7.name + " (" + $uf7.steps.Count + " steps)") -ForegroundColor Green }
else { Write-Host "  FAIL UF-007 missing" -ForegroundColor Red }

Write-Host "=== DONE ===" -ForegroundColor Cyan