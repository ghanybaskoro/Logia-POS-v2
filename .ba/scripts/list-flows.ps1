$flows = Get-Content 'E:/Logia-Initiative/Logia-Pos/.ba/design/flows.json' -Raw | ConvertFrom-Json
$flows.flows | ForEach-Object { Write-Host "$($_.id) = $($_.name) ($($_.steps.Count) steps)" }
Write-Host "Total: $($flows.flows.Count) flows"