$data = Get-Content 'E:/Logia-Initiative/Logia-Pos/.ba/design/screens.json' -Raw | ConvertFrom-Json
Write-Host "Screen count:" $data.screens.Count
foreach ($s in $data.screens) {
    Write-Host "$($s.id) - $($s.name) - $($s.interface)"
}