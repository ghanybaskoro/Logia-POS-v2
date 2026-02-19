$flows = Get-Content 'E:/Logia-Initiative/Logia-Pos/.ba/design/flows.json' -Raw | ConvertFrom-Json
Write-Host "Flow count:" $flows.flows.Count
foreach ($f in $flows.flows) {
    Write-Host "$($f.id) - $($f.name) [$($f.type)] - features: $($f.feature_refs -join ', ')"
}