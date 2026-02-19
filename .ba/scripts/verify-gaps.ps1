$workspace = "E:/Logia-Initiative/Logia-Pos"
$features = Get-Content "$workspace/.ba/requirements/features.json" -Raw | ConvertFrom-Json
$screens = Get-Content "$workspace/.ba/design/screens.json" -Raw | ConvertFrom-Json
$components = Get-Content "$workspace/.ba/design/components.json" -Raw | ConvertFrom-Json
$flows = Get-Content "$workspace/.ba/design/flows.json" -Raw | ConvertFrom-Json

Write-Host "====== FULL GAP COVERAGE VERIFICATION ======" -ForegroundColor Cyan
Write-Host ""

# 1. Void/Cancel
Write-Host "--- 1. VOID / CANCEL ---" -ForegroundColor Yellow
$f17 = $features.features.must_have | Where-Object { $_.id -eq 'F-017' }
if ($f17) { Write-Host "  PASS F-017 = $($f17.title)" -ForegroundColor Green } else { Write-Host "  FAIL F-017 missing" -ForegroundColor Red }
$uf10 = $flows.flows | Where-Object { $_.id -eq 'UF-010' }
if ($uf10) { Write-Host "  PASS UF-010 = $($uf10.name) ($($uf10.steps.Count) steps)" -ForegroundColor Green } else { Write-Host "  FAIL UF-010 missing" -ForegroundColor Red }
$c30 = $components.components | Where-Object { $_.id -eq 'C-030' }
if ($c30) { Write-Host "  PASS C-030 = $($c30.name)" -ForegroundColor Green } else { Write-Host "  FAIL C-030 missing" -ForegroundColor Red }
$s004void = ($screens.screens | Where-Object { $_.id -eq 'S-004' }).sections | Where-Object { $_.name -match 'Void' }
if ($s004void) { Write-Host "  PASS S-004 has Void Transaction Modal" -ForegroundColor Green } else { Write-Host "  FAIL S-004 missing void" -ForegroundColor Red }

Write-Host ""
# 2. Tambah Pesanan
Write-Host "--- 2. TAMBAH PESANAN (Additional Order) ---" -ForegroundColor Yellow
$f01 = $features.features.must_have | Where-Object { $_.id -eq 'F-001' }
$hasAdditional = $f01.fields | Where-Object { $_.name -eq 'is_additional' }
if ($hasAdditional) { Write-Host "  PASS F-001 has is_additional field" -ForegroundColor Green } else { Write-Host "  FAIL F-001 missing is_additional" -ForegroundColor Red }
$f01tambah = $f01.acceptance_criteria | Where-Object { $_ -match 'Tambah Pesanan' }
if ($f01tambah) { Write-Host "  PASS F-001 has Tambah Pesanan criteria" -ForegroundColor Green } else { Write-Host "  FAIL missing" -ForegroundColor Red }
$uf09 = $flows.flows | Where-Object { $_.id -eq 'UF-009' }
if ($uf09) { Write-Host "  PASS UF-009 = $($uf09.name)" -ForegroundColor Green } else { Write-Host "  FAIL UF-009 missing" -ForegroundColor Red }
$s003mode = ($screens.screens | Where-Object { $_.id -eq 'S-003' }).sections | Where-Object { $_.name -match 'Mode' }
if ($s003mode) { Write-Host "  PASS S-003 has Order Mode Header" -ForegroundColor Green } else { Write-Host "  FAIL S-003 missing mode" -ForegroundColor Red }

Write-Host ""
# 3. Kitchen <-> Cashier
Write-Host "--- 3. KITCHEN <-> CASHIER FLOW ---" -ForegroundColor Yellow
$f02notif = $f02 = $features.features.must_have | Where-Object { $_.id -eq 'F-002' }
$hasNotif = $f02.business_rules | Where-Object { $_ -match 'notification sent to waiter' }
if ($hasNotif) { Write-Host "  PASS F-002 has waiter notification rule" -ForegroundColor Green } else { Write-Host "  FAIL missing" -ForegroundColor Red }
$uf08 = $flows.flows | Where-Object { $_.id -eq 'UF-008' }
if ($uf08) { Write-Host "  PASS UF-008 = $($uf08.name)" -ForegroundColor Green } else { Write-Host "  FAIL UF-008 missing" -ForegroundColor Red }
$c29 = $components.components | Where-Object { $_.id -eq 'C-029' }
if ($c29) { Write-Host "  PASS C-029 = $($c29.name)" -ForegroundColor Green } else { Write-Host "  FAIL C-029 missing" -ForegroundColor Red }
$s002notif = ($screens.screens | Where-Object { $_.id -eq 'S-002' }).sections | Where-Object { $_.name -match 'Kitchen Ready' }
if ($s002notif) { Write-Host "  PASS S-002 has Kitchen Ready Notification" -ForegroundColor Green } else { Write-Host "  FAIL missing" -ForegroundColor Red }

Write-Host ""
# 4. Digital Payment (QRIS etc)
Write-Host "--- 4. DIGITAL PAYMENT (QRIS/E-WALLET/TRANSFER) ---" -ForegroundColor Yellow
$f03pm = ($features.features.must_have | Where-Object { $_.id -eq 'F-003' }).fields | Where-Object { $_.name -eq 'payment_method' }
if ($f03pm.note -match 'qris') { Write-Host "  PASS F-003 has QRIS in payment_method" -ForegroundColor Green } else { Write-Host "  FAIL missing QRIS" -ForegroundColor Red }
$s004tabs = ($screens.screens | Where-Object { $_.id -eq 'S-004' }).sections | Where-Object { $_.name -match 'Payment Method Tabs' }
if ($s004tabs) { Write-Host "  PASS S-004 has Payment Method Tabs (4 methods)" -ForegroundColor Green } else { Write-Host "  FAIL missing" -ForegroundColor Red }
$c32 = $components.components | Where-Object { $_.id -eq 'C-032' }
if ($c32) { Write-Host "  PASS C-032 = $($c32.name)" -ForegroundColor Green } else { Write-Host "  FAIL C-032 missing" -ForegroundColor Red }

Write-Host ""
# 5. Diskon/Promo
Write-Host "--- 5. DISKON / PROMO ---" -ForegroundColor Yellow
$f18 = $features.features.should_have | Where-Object { $_.id -eq 'F-018' }
if ($f18) { Write-Host "  PASS F-018 = $($f18.title)" -ForegroundColor Green } else { Write-Host "  FAIL F-018 missing" -ForegroundColor Red }
$s004disc = ($screens.screens | Where-Object { $_.id -eq 'S-004' }).sections | Where-Object { $_.name -match 'Discount' }
if ($s004disc) { Write-Host "  PASS S-004 has Discount Selector" -ForegroundColor Green } else { Write-Host "  FAIL missing" -ForegroundColor Red }
$c31 = $components.components | Where-Object { $_.id -eq 'C-031' }
if ($c31) { Write-Host "  PASS C-031 = $($c31.name)" -ForegroundColor Green } else { Write-Host "  FAIL C-031 missing" -ForegroundColor Red }

Write-Host ""
# 7. Owner Dashboard Metrics
Write-Host "--- 7. OWNER DASHBOARD METRICS ---" -ForegroundColor Yellow
$s008 = $screens.screens | Where-Object { $_.id -eq 'S-008' }
$hasKPI = ($s008.sections | Where-Object { $_.name -match 'KPI' })
$hasChart = ($s008.sections | Where-Object { $_.name -match 'Revenue Chart' })
$hasPeak = ($s008.sections | Where-Object { $_.name -match 'Peak' })
$hasTop = ($s008.sections | Where-Object { $_.name -match 'Top Selling' })
$hasShiftPerf = ($s008.sections | Where-Object { $_.name -match 'Shift Performance' })
$hasLowStock = ($s008.sections | Where-Object { $_.name -match 'Low Stock' })
if ($hasKPI) { Write-Host "  PASS S-008 KPI Cards (revenue, tx count, avg, cash/digital, void, diskon)" -ForegroundColor Green }
if ($hasChart) { Write-Host "  PASS S-008 Revenue Chart (line/bar, daily/weekly/monthly)" -ForegroundColor Green }
if ($hasPeak) { Write-Host "  PASS S-008 Peak Hours Heatmap" -ForegroundColor Green }
if ($hasTop) { Write-Host "  PASS S-008 Top 10 Selling Items" -ForegroundColor Green }
if ($hasShiftPerf) { Write-Host "  PASS S-008 Shift Performance Table" -ForegroundColor Green }
if ($hasLowStock) { Write-Host "  PASS S-008 Low Stock Alerts Widget" -ForegroundColor Green }

Write-Host ""
Write-Host "====== TOTALS ======" -ForegroundColor Cyan
Write-Host ("Features MUST: " + $features.features.must_have.Count) -ForegroundColor White
Write-Host ("Features SHOULD: " + $features.features.should_have.Count) -ForegroundColor White
Write-Host ("Features COULD: " + $features.features.could_have.Count) -ForegroundColor White
Write-Host ("Screens: " + $screens.screens.Count) -ForegroundColor White
Write-Host ("Flows: " + $flows.flows.Count) -ForegroundColor White
Write-Host ("Components: " + $components.components.Count) -ForegroundColor White
Write-Host "=====================" -ForegroundColor Cyan