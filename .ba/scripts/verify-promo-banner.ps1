$workspace = "E:/Logia-Initiative/Logia-Pos"
$screens = Get-Content "$workspace/.ba/design/screens.json" -Raw | ConvertFrom-Json
$comp = Get-Content "$workspace/.ba/design/components.json" -Raw | ConvertFrom-Json
$feat = Get-Content "$workspace/.ba/requirements/features.json" -Raw | ConvertFrom-Json

Write-Host "=== VERIFY: Promo Banner on S-003 ===" -ForegroundColor Cyan

$s003 = $screens.screens | Where-Object { $_.id -eq 'S-003' }
$hasBanner = $s003.sections | Where-Object { $_.name -match 'Promo Banner' }
$hasF018ref = $s003.feature_refs -contains 'F-018'
if ($hasBanner) { Write-Host "  PASS S-003 has Active Promo Banner section" -ForegroundColor Green } else { Write-Host "  FAIL" -ForegroundColor Red }
if ($hasF018ref) { Write-Host "  PASS S-003 refs F-018" -ForegroundColor Green } else { Write-Host "  FAIL" -ForegroundColor Red }

$c36 = $comp.components | Where-Object { $_.id -eq 'C-036' }
if ($c36) { Write-Host "  PASS C-036 = $($c36.name)" -ForegroundColor Green } else { Write-Host "  FAIL C-036 missing" -ForegroundColor Red }

$f18 = $feat.features.should_have | Where-Object { $_.id -eq 'F-018' }
$hasS003ref = $f18.screen_refs -contains 'S-003'
$hasBannerRule = $f18.business_rules | Where-Object { $_ -match 'banner' }
$hasOrderApply = $f18.acceptance_criteria | Where-Object { $_ -match 'order creation' }
if ($hasS003ref) { Write-Host "  PASS F-018 refs S-003" -ForegroundColor Green } else { Write-Host "  FAIL" -ForegroundColor Red }
if ($hasBannerRule) { Write-Host "  PASS F-018 has banner rule" -ForegroundColor Green } else { Write-Host "  FAIL" -ForegroundColor Red }
if ($hasOrderApply) { Write-Host "  PASS F-018 has order creation apply criteria" -ForegroundColor Green } else { Write-Host "  FAIL" -ForegroundColor Red }

Write-Host ("Components total: " + $comp.components.Count) -ForegroundColor White
Write-Host "=== DONE ===" -ForegroundColor Cyan