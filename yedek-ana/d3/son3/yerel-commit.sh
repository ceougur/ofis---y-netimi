#!/bin/bash
# PR ceougur/ofis---y-netimi#45 AÇIKKEN (D BM-253-BIRLESTIR (3)): belge kaydı YEREL commit'le tutulur, yaması ana yedek dalına gönderilir; çalışma dalına GÖNDERİLMEZ.
# Kullanım: yerel-commit.sh "<commit iletisi>" <dosya> [<dosya> …]   (dosyalar depo köküne göre)
set -u
R=/home/user/ofis---y-netimi; Y=/root/destek-ortam/ana-yedek; P=$Y/yedek-ana/d3/pr45-yerel-commit
ileti=$1; shift
cd "$R" && [ "$(git branch --show-current)" = claude/epic-thompson-w0lc2l ] || exit 1
git add -- "$@" && git commit -q -m "$ileti" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" || exit 1
mkdir -p "$P" && git format-patch -q origin/claude/epic-thompson-w0lc2l..HEAD -o "$P" || exit 1
cd "$Y" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c "git add yedek-ana/d3/pr45-yerel-commit yedek-ana/d3/son3/yerel-commit.sh && git commit -q -m 'PR 45 açıkken yerel belge commitlerinin yaması' -m 'Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og' && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-253-ana && break; sleep \$((i*5)); done"
git -C "$R" status -sb | head -1; git -C "$Y" status -sb | head -1; ls "$P" | wc -l
