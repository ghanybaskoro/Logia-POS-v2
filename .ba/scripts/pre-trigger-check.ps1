$workspace = "E:/Logia-Initiative/Logia-Pos"
$checks = @(
    @{ Name = "layout.json"; Path = "$workspace/.ba/design/layout.json" },
    @{ Name = "style.json"; Path = "$workspace/.ba/design/style.json" },
    @{ Name = "screens.json"; Path = "$workspace/.ba/design/screens.json" },
    @{ Name = "flows.json"; Path = "$workspace/.ba/design/flows.json" },
    @{ Name = "features.json"; Path = "$workspace/.ba/requirements/features.json" }
)
$allPass = $true
foreach ($c in $checks) {
    if (Test-Path $c.Path) {
        Write-Host "PASS - $($c.Name)"
    } else {
        Write-Host "FAIL - $($c.Name) NOT FOUND"
        $allPass = $false
    }
}
Write-Host ""
if ($allPass) { Write-Host "ALL CHECKS PASSED" } else { Write-Host "SOME CHECKS FAILED" }