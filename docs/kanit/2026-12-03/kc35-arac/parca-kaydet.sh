#!/bin/bash
# kc35: bir tam mutasyon parçasının kanıtını depoya kopyalar, commit eder, yedek dalına gönderir.
# bash parca-kaydet.sh <p2-utc> "<ileti başlığı>"
S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kc35-a
W=/home/user/ofis---y-netimi/.claude/worktrees/agent-a8ddd36a58c42634b
D=$W/docs/kanit/2026-12-03/kc35-kanit
P="$1"
cd "$W" || exit 1
grep '"sure_sn"' "$S/kanit/2026-12-03/kc35-muh-tam-mut-$P.json" || exit 1
cp "$S/kanit/muh-tam-mut-$P.out" "$D/" || exit 1
cp "$S/kanit/2026-12-03/kc35-muh-tam-mut-$P.json" "$S/kanit/2026-12-03/kc35-muh-tam-mut-$P.log" "$D/" || exit 1
git add "$D/muh-tam-mut-$P.out" "$D/kc35-muh-tam-mut-$P.json" "$D/kc35-muh-tam-mut-$P.log" || exit 1
git commit -q -m "$2

Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" || exit 1
git log --oneline -1
for b in 2 4 8 16 0; do
  if git push origin HEAD:refs/heads/claude/ajan-252-kc35; then exit 0; fi
  [ "$b" = 0 ] && exit 1
  sleep "$b"
done
