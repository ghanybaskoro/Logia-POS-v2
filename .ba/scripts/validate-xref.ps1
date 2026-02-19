$w = "E:/Logia-Initiative/Logia-Pos"
$feat = (Get-Content "$w/.ba/requirements/features.json" -Raw | ConvertFrom-Json)
$screens = (Get-Content "$w/.ba/design/screens.json" -Raw | ConvertFrom-Json)
$flows = (Get-Content "$w/.ba/design/flows.json" -Raw | ConvertFrom-Json)
$roles = (Get-Content "$w/.ba/requirements/roles.json" -Raw | ConvertFrom-Json)
$state = (Get-Content "$w/.ba/state.json" -Raw | ConvertFrom-Json)
$comp = (Get-Content "$w/.ba/design/components.json" -Raw | ConvertFrom-Json)

$reg = $state.id_registry
$screenIds = $reg.screens
$flowIds = $reg.flows
$roleIds = $roles.roles | ForEach-Object { $_.id }
$featureIds = @($reg.features.must) + @($reg.features.should) + @($reg.features.could)

$issues = @()
$checks = 0
$passed = 0

Write-Host "=== CROSS-REFERENCE VALIDATION ===" -ForegroundColor Cyan
# 1. screen_refs in features exist in registry
Write-Host "`n--- 1. Feature screen_refs ---" -ForegroundColor Yellow
$allFeats = @()
foreach ($cat in @('must_have','should_have','could_have')) {
    $allFeats += $feat.features.$cat
}
foreach ($f in $allFeats) {
    if ($f.screen_refs) {
        foreach ($sr in $f.screen_refs) {
            $checks++
            if ($screenIds -contains $sr) { $passed++ }
            else { $issues += "$($f.id) refs screen $sr NOT in registry"; Write-Host "  FAIL $($f.id) -> $sr" -ForegroundColor Red }
        }
    }
}
Write-Host "  Checked $checks screen_refs" -ForegroundColor White

# 2. MUST features with UI have non-empty screen_refs
Write-Host "`n--- 2. MUST features have screens ---" -ForegroundColor Yellow
foreach ($f in $feat.features.must_have) {
    $checks++
    if ($f.screen_refs -and $f.screen_refs.Count -gt 0) { $passed++ }
    else { $issues += "$($f.id) '$($f.title)' has no screen_refs"; Write-Host "  FAIL $($f.id) no screens" -ForegroundColor Red }
}

# 3. feature_refs in screens exist in registry
Write-Host "`n--- 3. Screen feature_refs ---" -ForegroundColor Yellow
foreach ($s in $screens.screens) {
    if ($s.feature_refs) {
        foreach ($fr in $s.feature_refs) {
            $checks++
            if ($featureIds -contains $fr) { $passed++ }
            else { $issues += "$($s.id) refs feature $fr NOT in registry"; Write-Host "  FAIL $($s.id) -> $fr" -ForegroundColor Red }
        }
    }
}

# 4. screen_refs in flows exist in registry
Write-Host "`n--- 4. Flow screen_refs ---" -ForegroundColor Yellow
foreach ($fl in $flows.flows) {
    foreach ($step in $fl.steps) {
        $checks++
        if ($screenIds -contains $step.screen_ref) { $passed++ }
        else { $issues += "$($fl.id) step $($step.order) refs screen $($step.screen_ref) NOT in registry"; Write-Host "  FAIL $($fl.id) -> $($step.screen_ref)" -ForegroundColor Red }
    }
}

# 5. feature_refs in flows exist in registry
Write-Host "`n--- 5. Flow feature_refs ---" -ForegroundColor Yellow
foreach ($fl in $flows.flows) {
    if ($fl.feature_refs) {
        foreach ($fr in $fl.feature_refs) {
            $checks++
            if ($featureIds -contains $fr) { $passed++ }
            else { $issues += "$($fl.id) refs feature $fr NOT in registry"; Write-Host "  FAIL $($fl.id) -> $fr" -ForegroundColor Red }
        }
    }
}
# 6. MUST features have at least 1 flow
Write-Host "`n--- 6. MUST features have flows ---" -ForegroundColor Yellow
$flowFeatureRefs = @()
foreach ($fl in $flows.flows) { if ($fl.feature_refs) { $flowFeatureRefs += $fl.feature_refs } }
$mustNoFlow = @()
foreach ($f in $feat.features.must_have) {
    $checks++
    if ($flowFeatureRefs -contains $f.id) { $passed++ }
    else { $mustNoFlow += "$($f.id) '$($f.title)'"; Write-Host "  WARN $($f.id) '$($f.title)' no flow" -ForegroundColor DarkYellow }
}
if ($mustNoFlow.Count -gt 0) {
    Write-Host "  NOTE: $($mustNoFlow.Count) MUST features without dedicated flow (may be covered by composite flows)" -ForegroundColor DarkYellow
}

# 7. All roles in features exist
Write-Host "`n--- 7. Roles in features ---" -ForegroundColor Yellow
foreach ($f in $allFeats) {
    if ($f.roles_allowed) {
        foreach ($r in $f.roles_allowed) {
            $checks++
            $match = $roles.roles | Where-Object { $_.id -eq $r -or $_.name -eq $r }
            if ($match) { $passed++ }
            else { $issues += "$($f.id) refs role '$r' NOT in roles.json"; Write-Host "  FAIL $($f.id) -> $r" -ForegroundColor Red }
        }
    }
}

Write-Host "`n=== SUMMARY ===" -ForegroundColor Cyan
Write-Host "Checks: $checks" -ForegroundColor White
Write-Host "Passed: $passed" -ForegroundColor Green
Write-Host "Issues: $($issues.Count)" -ForegroundColor $(if ($issues.Count -eq 0) { 'Green' } else { 'Red' })
if ($issues.Count -gt 0) {
    Write-Host "`nISSUE LIST:" -ForegroundColor Red
    $issues | ForEach-Object { Write-Host "  - $_" -ForegroundColor Red }
}

# Feature-screen coverage
$mustWithScreens = ($feat.features.must_have | Where-Object { $_.screen_refs -and $_.screen_refs.Count -gt 0 }).Count
$mustTotal = $feat.features.must_have.Count
Write-Host "`nMUST feature screen coverage: $mustWithScreens/$mustTotal ($([math]::Round($mustWithScreens/$mustTotal*100))%)" -ForegroundColor White
$mustWithFlows = ($feat.features.must_have | Where-Object { $flowFeatureRefs -contains $_.id }).Count
Write-Host "MUST feature flow coverage: $mustWithFlows/$mustTotal ($([math]::Round($mustWithFlows/$mustTotal*100))%)" -ForegroundColor White
Write-Host "=== DONE ===" -ForegroundColor Cyan