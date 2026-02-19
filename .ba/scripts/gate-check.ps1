$features = Get-Content 'E:/Logia-Initiative/Logia-Pos/.ba/requirements/features.json' -Raw | ConvertFrom-Json
$screens = Get-Content 'E:/Logia-Initiative/Logia-Pos/.ba/design/screens.json' -Raw | ConvertFrom-Json

Write-Host "=== GATE CHECK: screen_refs verification ==="
Write-Host ""

# Build reverse map from screens
$reverseMap = @{}
foreach ($s in $screens.screens) {
    foreach ($fref in $s.feature_refs) {
        if (-not $reverseMap.ContainsKey($fref)) { $reverseMap[$fref] = @() }
        $reverseMap[$fref] += $s.id
    }
}

# Check MUST features
$pass = $true
foreach ($f in $features.features.must_have) {
    $expected = if ($reverseMap.ContainsKey($f.id)) { $reverseMap[$f.id] } else { @() }
    $actual = $f.screen_refs
    $status = if ($actual.Count -gt 0) { "PASS" } else { "FAIL" }
    if ($status -eq "FAIL") { $pass = $false }
    Write-Host "$status - $($f.id): screen_refs=[$($actual -join ', ')] expected=[$($expected -join ', ')]"
}

Write-Host ""
if ($pass) { Write-Host "GATE PASSED - All MUST features have screen_refs" }
else { Write-Host "GATE FAILED - Some MUST features missing screen_refs" }