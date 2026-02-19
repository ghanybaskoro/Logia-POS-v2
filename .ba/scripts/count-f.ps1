$f = Get-Content 'E:/Logia-Initiative/Logia-Pos/.ba/requirements/features.json' -Raw | ConvertFrom-Json
Write-Host "must=$($f.features.must_have.Count) should=$($f.features.should_have.Count) could=$($f.features.could_have.Count) wont=$($f.features.wont_have.Count)"
Write-Host "Should IDs: $(($f.features.should_have | ForEach-Object { $_.id }) -join ', ')"
Write-Host "Could IDs: $(($f.features.could_have | ForEach-Object { $_.id }) -join ', ')"