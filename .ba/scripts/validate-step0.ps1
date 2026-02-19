$workspace = "E:/Logia-Initiative/Logia-Pos"
$allFiles = @(
    ".ba/discovery/problem.json",
    ".ba/discovery/stakeholders.json",
    ".ba/discovery/constraints.json",
    ".ba/discovery/success-metrics.json",
    ".ba/requirements/features.json",
    ".ba/requirements/roles.json",
    ".ba/requirements/nfr.json",
    ".ba/design/layout.json",
    ".ba/design/style.json",
    ".ba/design/screens.json",
    ".ba/design/components.json",
    ".ba/design/flows.json",
    ".ba/state.json",
    "prototype/index.html"
)

$existCount = 0
$parseCount = 0
$failFiles = @()

foreach ($f in $allFiles) {
    $path = Join-Path $workspace $f
    if (Test-Path $path) {
        $existCount++
        if ($f -match '\.json$') {
            try {
                Get-Content $path -Raw | ConvertFrom-Json | Out-Null
                $parseCount++
                Write-Host "  OK  $f" -ForegroundColor Green
            } catch {
                Write-Host "  PARSE FAIL  $f : $($_.Exception.Message)" -ForegroundColor Red
                $failFiles += $f
            }
        } else {
            Write-Host "  OK  $f (non-JSON)" -ForegroundColor Green
        }
    } else {
        Write-Host "  MISSING  $f" -ForegroundColor Red
        $failFiles += $f
    }
}

Write-Host ""
Write-Host "Files: $existCount/$($allFiles.Count) exist" -ForegroundColor Cyan
Write-Host "JSON parse: $parseCount/13 valid" -ForegroundColor Cyan
if ($failFiles.Count -gt 0) {
    Write-Host "FAILURES: $($failFiles -join ', ')" -ForegroundColor Red
} else {
    Write-Host "ALL FILES VALID" -ForegroundColor Green
}