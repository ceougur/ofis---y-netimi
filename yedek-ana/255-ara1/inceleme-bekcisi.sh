#!/bin/bash
# inceleme-bekcisi.sh <en çok dakika>: altı incelemecinin yedek dalını 4 dakikada bir okur; YENİ bir YÜKSEK / ORTA satırı görünce yazar ve biter (ana oturum uyanır). Görülenler bekci-gorulen.txt'te.
cd /home/user/ofis---y-netimi || exit 1
G=/root/destek-ortam/ana-yk/ek-tmp/bekci-gorulen.txt; touch $G; son=$(( $(date +%s) + ${1:-110} * 60 ))
sleep ${2:-0}
while [ "$(date +%s)" -lt $son ]; do
  yeni=
  for b in ms-255 ux-255 s10-para1 s10-para2 s10-ekran1 s10-ekran2; do
    git fetch -q origin claude/ajan-255-$b 2>/dev/null || continue
    h=$(git rev-parse --short FETCH_HEAD); r=docs/devir/2.5.5-DEVAM/$b-rapor.md
    while IFS= read -r l; do k="$b|$(printf '%s' "$l" | cut -c1-110)"; grep -qF -- "$k" $G || { echo "$k" >> $G; yeni=1; echo "$b $h: $(printf '%s' "$l" | cut -c1-330)"; }; done < <(git show FETCH_HEAD:$r 2>/dev/null | grep -E 'YÜKSEK|ORTA|KUŞKU' | grep -vE 'YÜKSEK / ORTA (bulgu )?(YOK|kuşku|yalnız)|^İLK SATIR' | head -40)
  done
  [ -n "$yeni" ] && { echo "yeni bulgu taslağı $(date -u +%H:%M)"; exit 0; }
  sleep 240
done
echo "yeni bulgu yok $(date -u +%H:%M)"
