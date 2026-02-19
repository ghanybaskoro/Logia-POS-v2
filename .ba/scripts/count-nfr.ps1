$n = Get-Content 'E:/Logia-Initiative/Logia-Pos/.ba/requirements/nfr.json' -Raw | ConvertFrom-Json
$count = 0
foreach ($c in $n.categories) { $count += $c.requirements.Count }
Write-Host "NFR count: $count"
$s = Get-Content 'E:/Logia-Initiative/Logia-Pos/.ba/discovery/stakeholders.json' -Raw | ConvertFrom-Json
Write-Host "Stakeholders: $($s.stakeholders.Count)"