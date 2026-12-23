#!/bin/bash
# gonder-254.sh <aday commit> [--dene] — son kodu çalışma dalına birleştirir ve GitHub koşularını başlatır (CI: push ile; Windows ×2 ve Uzun Doğrulama: elle başlatma, aynı commit).
# --dene: birleşimi atılacak ağaçta kurar, farkı yazar, hiçbir şey göndermez. Kullanıcının onayı olmadan --dene'siz KOŞULMAZ.
ADAY=$1; DENE=$2; ANA=/home/user/ofis---y-netimi; DAL=claude/epic-thompson-w0lc2l; UD=claude/ajan-254-ud; DEPO=ceougur/ofis---y-netimi
[ -n "$ADAY" ] || { echo "kullanım: gonder-254.sh <aday> [--dene]"; exit 1; }
cd "$ANA" || exit 1
SHA=$(git rev-parse "$ADAY^{commit}") || exit 1
[ "$(git rev-parse t254-son^{commit})" = "$SHA" ] || { echo "aday t254-son değil"; exit 1; }
[ -z "$(git status --porcelain)" ] || { echo "ana ağaç temiz değil"; git status -s | head -5; exit 1; }
[ "$(git rev-parse --abbrev-ref HEAD)" = "$DAL" ] || { echo "dal yanlış"; exit 1; }
git fetch -q origin "$DAL" || exit 1
[ "$(git rev-parse HEAD)" = "$(git rev-parse "origin/$DAL")" ] || { echo "yerel ile uzak farklı"; exit 1; }
AGAC=$(git merge-tree --write-tree HEAD "$SHA") || { echo "birleşim çakışıyor"; exit 1; }
echo "birleşim ağacı $AGAC · adaydan farkı (yalnız belge olmalı):"
git diff --name-only "$SHA" "$AGAC" | grep -vE '^(CLAUDE\.md|docs/GECMIS-KARARLAR\.md|docs/DURUM-VE-DEVAM\.md|docs/[0-9.]+-IS-LISTESI[^/]*\.md|docs/devir/|docs/erp/|docs/fatura/|docs/pazarlama/)' && { echo "DUR: belge dışı fark var"; exit 1; }
git diff --name-only "$SHA" "$AGAC" | wc -l | sed 's/$/ belge dosyası, belge dışı 0/'
[ "$DENE" = "--dene" ] && { echo "DENEME: gönderilmedi"; exit 0; }
git merge --no-ff --no-commit "$SHA" || exit 1
git commit -q -F - <<'ILETI' || exit 1
2.5.4 son aday (t254-son): son düzeltme turu, dokunmadan kaydet taramaları ve kalıcı testler çalışma dalında

Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og
ILETI
[ "$(git rev-parse 'HEAD^{tree}')" = "$AGAC" ] || { echo "DUR: birleşen ağaç beklenenden farklı"; exit 1; }
B=$(git rev-parse HEAD); echo "birleşim $B"
for i in 1 2 3 4; do git push -q origin "HEAD:refs/heads/$DAL" && break; sleep $((i * 5)); [ $i = 4 ] && exit 1; done
for i in 1 2 3 4; do git push -q origin "$B:refs/heads/$UD" && break; sleep $((i * 5)); [ $i = 4 ] && exit 1; done
[ "$(git ls-remote origin "refs/heads/$DAL" | cut -f1)" = "$B" ] && [ "$(git ls-remote origin "refs/heads/$UD" | cut -f1)" = "$B" ] || { echo "DUR: uzak dal farklı"; exit 1; }
gh api -X POST "repos/$DEPO/actions/workflows/windows.yml/dispatches" -f ref="$DAL" || exit 1
gh api -X POST "repos/$DEPO/actions/workflows/windows.yml/dispatches" -f ref="$DAL" || exit 1
gh api -X POST "repos/$DEPO/actions/workflows/uzun-dogrulama.yml/dispatches" -f ref="$UD" || exit 1
echo "GÖNDERİLDİ $B $(date -u +%H:%M:%S)"
