$workspace = "E:/Logia-Initiative/Logia-Pos"
$screens = Get-Content "$workspace/.ba/design/screens.json" -Raw | ConvertFrom-Json
$components = Get-Content "$workspace/.ba/design/components.json" -Raw | ConvertFrom-Json
$features = Get-Content "$workspace/.ba/requirements/features.json" -Raw | ConvertFrom-Json

Write-Host "=== VERIFICATION (Iter 5: Recipe fix + Tx filters + Export) ===" -ForegroundColor Cyan

$s010 = $screens.screens | Where-Object { $_.id -eq 'S-010' }
$hasViewer = ($s010.sections | Where-Object { $_.name -match 'Viewer' })
$hasEdit = ($s010.sections | Where-Object { $_.name -match 'Editor' -and $_.description -match 'pre-populated' })
$hasBack = ($s010.sections | Where-Object { $_.description -match 'BACK BUTTON' })
if ($hasViewer) { Write-Host "  PASS S-010 has Recipe Viewer Panel" -ForegroundColor Green }
else { Write-Host "  FAIL S-010 missing viewer" -ForegroundColor Red }
if ($hasEdit) { Write-Host "  PASS S-010 edit modal with pre-fill" -ForegroundColor Green }
else { Write-Host "  FAIL S-010 edit not fixed" -ForegroundColor Red }
if ($hasBack) { Write-Host "  PASS S-010 has back button spec" -ForegroundColor Green }
else { Write-Host "  FAIL S-010 missing back button" -ForegroundColor Red }

$s012 = $screens.screens | Where-Object { $_.id -eq 'S-012' }
$hasPIC = ($s012.sections | Where-Object { $_.description -match 'PIC' })
$hasExport = ($s012.sections | Where-Object { $_.name -match 'Export' })
$hasShift = ($s012.sections | Where-Object { $_.description -match 'Shift' })
$hasSummary = ($s012.sections | Where-Object { $_.name -match 'Summary' })
if ($hasPIC) { Write-Host "  PASS S-012 has PIC info" -ForegroundColor Green }
else { Write-Host "  FAIL S-012 missing PIC" -ForegroundColor Red }
if ($hasShift) { Write-Host "  PASS S-012 has Shift filter" -ForegroundColor Green }
else { Write-Host "  FAIL S-012 missing Shift" -ForegroundColor Red }
if ($hasExport) { Write-Host "  PASS S-012 has Export Bar" -ForegroundColor Green }
else { Write-Host "  FAIL S-012 missing export" -ForegroundColor Red }
if ($hasSummary) { Write-Host "  PASS S-012 has Summary Stats" -ForegroundColor Green }
else { Write-Host "  FAIL S-012 missing summary" -ForegroundColor Red }

Write-Host ("Components = " + $components.components.Count + " (expect 28)") -ForegroundColor White
foreach ($cid in @('C-027', 'C-028')) {
    $c = $components.components | Where-Object { $_.id -eq $cid }
    if ($c) { Write-Host ("  PASS " + $cid + " = " + $c.name) -ForegroundColor Green }
    else { Write-Host ("  FAIL " + $cid + " missing") -ForegroundColor Red }
}

Write-Host "=== DONE ===" -ForegroundColor Cyan