#!/bin/bash
# Belge kaydı: 2.5.4 PR AÇIKKEN kayıtlar claude/ajan-254-belge dalında (çalışma dalına gönderim PR testlerini baştan başlatır); PR birleşince çalışma dalına alınır.
# commit + push edilir. PR birleşince çalışma dalına (claude/epic-thompson-w0lc2l) alınır. Kullanım: belge-commit.sh "<ileti>" <dosya> [<dosya> …]
set -u
cd /home/user/ofis---y-netimi && [ "$(git branch --show-current)" = claude/ajan-254-belge ] || { echo "YANLIŞ DAL: $(git branch --show-current)"; exit 1; }
ileti=$1; shift
git add -- "$@" && git commit -q -m "$ileti" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" || exit 1
for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-254-belge && break; sleep $((i*5)); done
git status -sb | head -2; git log --oneline -1
