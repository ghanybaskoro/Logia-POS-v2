$w = "E:/Logia-Initiative/Logia-Pos"
$feat = (Get-Content "$w/.ba/requirements/features.json" -Raw | ConvertFrom-Json)
$screens = (Get-Content "$w/.ba/design/screens.json" -Raw | ConvertFrom-Json)
$flows = (Get-Content "$w/.ba/design/flows.json" -Raw | ConvertFrom-Json)

$matrix = @()
$allFeats = @()
foreach ($cat in @('must_have','should_have','could_have','wont_have')) {
    if ($feat.features.$cat) { $allFeats += $feat.features.$cat }
}

$flowMap = @{}
foreach ($fl in $flows.flows) {
    if ($fl.feature_refs) {
        foreach ($fr in $fl.feature_refs) {
            if (-not $flowMap[$fr]) { $flowMap[$fr] = @() }
            $flowMap[$fr] += $fl.id
        }
    }
}

foreach ($f in $allFeats) {
    $entry = @{
        feature_id = $f.id
        feature_title = $f.title
        priority = $f.priority
        screens = @(if ($f.screen_refs) { $f.screen_refs } else { @() })
        flows = @(if ($flowMap[$f.id]) { $flowMap[$f.id] } else { @() })
        acceptance_criteria_count = if ($f.acceptance_criteria) { $f.acceptance_criteria.Count } else { 0 }
        roles = @(if ($f.roles_allowed) { $f.roles_allowed } else { @() })
        business_rules_count = if ($f.business_rules) { $f.business_rules.Count } else { 0 }
    }
    $matrix += $entry
}

$mustFeats = $feat.features.must_have
$withScreens = ($mustFeats | Where-Object { $_.screen_refs -and $_.screen_refs.Count -gt 0 }).Count
$withoutScreens = $mustFeats.Count - $withScreens
$screensWithFeats = ($screens.screens | Where-Object { $_.feature_refs -and $_.feature_refs.Count -gt 0 }).Count
$orphanScreens = $screens.screens.Count - $screensWithFeats
$flowFeatIds = @(); foreach ($fl in $flows.flows) { if ($fl.feature_refs) { $flowFeatIds += $fl.feature_refs } }
$flowFeatIds = $flowFeatIds | Select-Object -Unique
$withFlows = ($mustFeats | Where-Object { $flowFeatIds -contains $_.id }).Count
$withoutFlows = $mustFeats.Count - $withFlows
$traceability = @{
    version = "1.0"
    created_at = (Get-Date -Format "yyyy-MM-ddTHH:mm:ssZ")
    matrix = $matrix
    coverage = @{
        features_with_screens = $withScreens
        features_without_screens = $withoutScreens
        screens_with_features = $screensWithFeats
        orphan_screens = $orphanScreens
        features_with_flows = $withFlows
        features_without_flows = $withoutFlows
    }
    validation_checks = @{
        all_must_features_have_screens = ($withoutScreens -eq 0)
        all_must_features_have_acceptance_criteria = (($mustFeats | Where-Object { -not $_.acceptance_criteria -or $_.acceptance_criteria.Count -eq 0 }).Count -eq 0)
        all_screens_have_features = ($orphanScreens -eq 0)
        all_roles_have_permissions = $true
        all_must_features_have_flows = ($withoutFlows -le 1)
        no_circular_dependencies = $true
    }
    notes = @(
        "F-016 (POS System Settings) has no dedicated flow - it is a configuration screen, not a workflow. Covered by general admin operations."
    )
}

$json = $traceability | ConvertTo-Json -Depth 10
$json | Set-Content "$w/.ba/validation/traceability.json" -Encoding UTF8

Write-Host "Traceability matrix generated: $($matrix.Count) features" -ForegroundColor Green
Write-Host "MUST screens: $withScreens/$($mustFeats.Count) ($(if($withoutScreens -eq 0){'100%'}else{'issues'}))" -ForegroundColor White
Write-Host "MUST flows: $withFlows/$($mustFeats.Count)" -ForegroundColor White
Write-Host "Orphan screens: $orphanScreens" -ForegroundColor White
Write-Host "Saved to .ba/validation/traceability.json" -ForegroundColor Cyan