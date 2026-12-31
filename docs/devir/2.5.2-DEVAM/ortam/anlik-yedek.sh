#!/bin/bash
# ANLIK YEDEK (kullanıcı 31.12.2026, AYNEN: "Ortam kopmasına karşı önelemimiz var doğru mudur, sürüm yapılırken iş kaybı yaşamayalım"): çalışan ajanların commit edilmemiş işini belirli
# aralıkla ayrı bir dala gönderir (claude/<ajan dalı>-anlik). Ajanın dalına, dizinine ve dosyalarına DOKUNMAZ (geçici dizin dosyası); zorla gönderme yok (her yedek öncekinin devamıdır).
# Kullanım: bash anlik-yedek.sh <dakika> <tur> [önek]     ör. 10 dakikada bir, 11 tur: bash anlik-yedek.sh 10 11 ajan-258-
# Geri almak: git fetch origin claude/<ajan dalı>-anlik && git worktree add <yer> FETCH_HEAD
cd "${DEPO:-/home/user/ofis---y-netimi}" || exit 1
IMZA=$'Co-Authored-By: Claude <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og'
for tur in $(seq 1 "${2:-1}"); do
  git worktree list --porcelain | sed -n 's/^worktree //p' | while read -r w; do
    d=$(git -C "$w" symbolic-ref --short -q HEAD) || continue
    case "$d" in "${3:-ajan-}"*) ;; *) continue ;; esac
    [ -n "$(git -C "$w" --no-optional-locks status --porcelain | head -1)" ] || continue
    g=$(git -C "$w" rev-parse --absolute-git-dir) || continue
    buyuk=$(cd "$w" && git ls-files -o -m --exclude-standard -z | xargs -0 -r du -ck 2>/dev/null | awk 'END{print $1+0}')
    [ "${buyuk:-0}" -gt 20480 ] && { echo "$(date -u +%H:%M) $d: ${buyuk} KB, 20 MB'ı aşıyor — GÖNDERİLMEDİ"; continue; }
    ix=$(mktemp) && cp "$g/index" "$ix" || continue
    GIT_INDEX_FILE=$ix git -C "$w" add -A 2>/dev/null && agac=$(GIT_INDEX_FILE=$ix git -C "$w" write-tree); rm -f "$ix"
    [ -n "$agac" ] || continue
    r=refs/anlik/$d; once=$(git rev-parse -q --verify "$r"); bas=$(git -C "$w" rev-parse HEAD)
    [ -n "$once" ] && [ "$(git rev-parse "$once^{tree}")" = "$agac" ] && continue
    c=$(git commit-tree "$agac" -p "$bas" ${once:+-p "$once"} -m "Anlık yedek: $d (yarım iş; birleştirilmez)" -m "$IMZA") || continue
    if git push -q origin "$c:refs/heads/claude/$d-anlik" 2>/dev/null; then git update-ref "$r" "$c"; echo "$(date -u +%H:%M) $d: yedeklendi ${c:0:9}"; else echo "$(date -u +%H:%M) $d: GÖNDERİLEMEDİ"; fi
  done
  [ "$tur" -lt "${2:-1}" ] && sleep $(( ${1:-10} * 60 ))
done
exit 0 # son turda "uyku yok" koşulu 1 döndürüyordu; betik düştü sanılıyordu
