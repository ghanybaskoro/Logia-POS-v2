$workspace = "E:/Logia-Initiative/Logia-Pos"
$screens = Get-Content "$workspace/.ba/design/screens.json" -Raw | ConvertFrom-Json
$comp = Get-Content "$workspace/.ba/design/components.json" -Raw | ConvertFrom-Json
$feat = Get-Content "$workspace/.ba/requirements/features.json" -Raw | ConvertFrom-Json

Write-Host "=== VERIFY: Payment Detail Updates ===" -ForegroundColor Cyan

$s004 = $screens.screens | Where-Object { $_.id -eq 'S-004' }
$ewTab = $s004.sections | Where-Object { $_.name -match 'Payment Method' }
$hasProvQR = $ewTab.tabs.e_wallet.description -match 'QR code image for that specific provider'
$hasBukti = $ewTab.tabs.transfer_bank.description -match 'PHOTO UPLOAD'
$popSpec = ($s004.sections | Where-Object { $_.name -match 'Success' }).description -match 'SPECIFIC payment method'
if ($hasProvQR) { Write-Host "  PASS E-Wallet tab has per-provider QR display" -ForegroundColor Green } else { Write-Host "  FAIL" -ForegroundColor Red }
if ($hasBukti) { Write-Host "  PASS Transfer tab has photo upload bukti" -ForegroundColor Green } else { Write-Host "  FAIL" -ForegroundColor Red }
if ($popSpec) { Write-Host "  PASS Success popup shows specific method name" -ForegroundColor Green } else { Write-Host "  FAIL" -ForegroundColor Red }

$s012 = $screens.screens | Where-Object { $_.id -eq 'S-012' }
$tblSpec = ($s012.sections | Where-Object { $_.name -match 'Transaction Table' }).description -match 'GoPay'
$filterSpec = ($s012.sections | Where-Object { $_.name -match 'Filter' }).filters | Where-Object { $_.name -eq 'payment_method' }
$hasDetailMethods = $filterSpec.options -contains 'GoPay'
if ($tblSpec) { Write-Host "  PASS S-012 table shows specific methods (GoPay etc)" -ForegroundColor Green } else { Write-Host "  FAIL" -ForegroundColor Red }
if ($hasDetailMethods) { Write-Host "  PASS S-012 filter has GoPay/OVO/QRIS options" -ForegroundColor Green } else { Write-Host "  FAIL" -ForegroundColor Red }

$s017 = $screens.screens | Where-Object { $_.id -eq 'S-017' }
$paySet = ($s017.sections | Where-Object { $_.name -match 'Payment' }).description -match 'PER PROVIDER'
if ($paySet) { Write-Host "  PASS S-017 has per-provider QR upload" -ForegroundColor Green } else { Write-Host "  FAIL" -ForegroundColor Red }

Write-Host ("Components = " + $comp.components.Count + " (expect 35)") -ForegroundColor White
foreach ($cid in @('C-034', 'C-035')) {
    $c = $comp.components | Where-Object { $_.id -eq $cid }
    if ($c) { Write-Host ("  PASS " + $cid + " = " + $c.name) -ForegroundColor Green }
    else { Write-Host ("  FAIL " + $cid) -ForegroundColor Red }
}

$f03 = $feat.features.must_have | Where-Object { $_.id -eq 'F-003' }
$hasPhoto = $f03.fields | Where-Object { $_.name -eq 'transfer_proof_photo' }
$hasSpec = $f03.business_rules | Where-Object { $_ -match 'SPECIFIC payment method' }
if ($hasPhoto) { Write-Host "  PASS F-003 has transfer_proof_photo field" -ForegroundColor Green } else { Write-Host "  FAIL" -ForegroundColor Red }
if ($hasSpec) { Write-Host "  PASS F-003 stores specific method name rule" -ForegroundColor Green } else { Write-Host "  FAIL" -ForegroundColor Red }

Write-Host "=== DONE ===" -ForegroundColor Cyan