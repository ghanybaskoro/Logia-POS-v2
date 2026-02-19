$w = "E:/Logia-Initiative/Logia-Pos"
$checks = @(
    @{ name="BA index"; path=".ba/index.json" },
    @{ name="Features"; path=".ba/requirements/features.json" },
    @{ name="Layout"; path=".ba/design/layout.json" },
    @{ name="Style"; path=".ba/design/style.json" },
    @{ name="Screens"; path=".ba/design/screens.json" },
    @{ name="Technical Proposal"; path=".claude/proposal/technical-proposal.json" },
    @{ name="Entities"; path=".claude/proposal/entities.json" },
    @{ name="Approval"; path=".claude/approval/approval-response.json" },
    @{ name="Builder Agent"; path=".claude/agents/builder.md" },
    @{ name="Implementation Skill"; path=".claude/skills/implementation-setup/SKILL.md" }
)

$pass = 0; $fail = 0
foreach ($c in $checks) {
    $p = Join-Path $w $c.path
    if (Test-Path $p) { Write-Host "  OK  $($c.name)" -ForegroundColor Green; $pass++ }
    else { Write-Host "  MISSING  $($c.name) ($($c.path))" -ForegroundColor Red; $fail++ }
}

# Check approval status
$approval = Get-Content "$w/.claude/approval/approval-response.json" -Raw | ConvertFrom-Json
$approved = $approval.status -eq "approved" -or $approval.status -eq "approved_with_modifications"
if ($approved) { Write-Host "  OK  Approval status: $($approval.status)" -ForegroundColor Green; $pass++ }
else { Write-Host "  FAIL  Approval status: $($approval.status)" -ForegroundColor Red; $fail++ }

Write-Host "`nPre-flight: $pass passed, $fail failed" -ForegroundColor $(if($fail -eq 0){'Green'}else{'Red'})