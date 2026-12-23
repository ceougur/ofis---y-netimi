W=/home/user/ofis---y-netimi/.claude/worktrees/agent-abd7bf35033400247
cd $W && cp /root/destek-ortam/dk2-devir/betik/* docs/devir/2.5.4-DEVAM/dk2-devir-betik/ && git add docs/devir/2.5.4-DEVAM/dk2-devir-rapor.md docs/devir/2.5.4-DEVAM/dk2-devir-betik && git commit -q -m "dk2-devir: $1

Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" || exit 1
for s in 0 2 4 8 16; do sleep $s; git push -q origin HEAD:refs/heads/claude/ajan-254-dk2-devir && break; done; git log --oneline -1; git status -s | head -3
