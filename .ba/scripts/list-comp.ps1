$comp = Get-Content 'E:/Logia-Initiative/Logia-Pos/.ba/design/components.json' -Raw | ConvertFrom-Json
$comp.components | ForEach-Object { Write-Host "$($_.id) = $($_.name)" }
Write-Host "Total: $($comp.components.Count) components"