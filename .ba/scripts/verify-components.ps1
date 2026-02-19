$data = Get-Content 'E:/Logia-Initiative/Logia-Pos/.ba/design/components.json' -Raw | ConvertFrom-Json
Write-Host "Component count:" $data.components.Count
foreach ($c in $data.components) {
    Write-Host "$($c.id) - $($c.name) - used_in: $($c.used_in -join ', ')"
}