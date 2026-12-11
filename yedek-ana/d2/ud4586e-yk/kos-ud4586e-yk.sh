#!/bin/bash
# 2.5.2 ud4586e — ANA OTURUM YENİDEN KOŞUSU (ders 16; BM-SURE-1; 11.12.2026): düzeltme ajanının ANA YANIT'ı + ana oturumun kaynak taraması
# izin listesi değişikliği (f7beac70c = t252-ud4586e-son). Sırayla (her adım kısa; dış sınır 1 saat — ders 55: önceki turda her adım < 2 dk):
#   1) yeni test dosyası + önceki turların testleri (b / c / d) + kaynak taraması, iki TZ — beklenen: hepsi YEŞİL
#   2) eski kod (4a40408b3) kırmızısı: yeni test + değişen kaynak taraması, iki TZ — beklenen: yeni testte 9 / 11 kırmızı (E4-B3d ve E5 yeşil —
#      ajanın raporunun beklediği nedenlerle; ileti okunur, ders 7 / 38); kaynak taraması kırmızı (izin listesinde heldLedger var, eski kodda yok)
#   3) hayalet2–6 (yeni ↔ v2.5.1 gerçek kodu; onceki = 4a40408b3), iki TZ — beklenen: yeni = v2.5.1 (BEKLENEN SAYILAR; hayalet3 / 4 / 5 / 6
#      önceki turda yeni ≠ v2.5.1 idi); hayalet ağacı 1. adımın yeni ağacıdır (disk — ayrı kopya açılmaz; test dosyaları kopyalanıp silinir)
# Kırmızı parça yeşil için YENİDEN KOŞULMAZ (ders 20).
ANA=/home/user/ofis---y-netimi
B=/root/destek-ortam/ana-yk
Y=/root/destek-ortam/ana-yedek
D=$Y/yedek-ana/d2/ud4586e-yk
YK=$Y/yedek-ana/d2/ud4586-yk/kos-yk.sh
C=${1:?commit (9 hane)}
OZ=$D/ozet-$C.txt
mkdir -p "$D" || exit 1
echo "$(date -u +%H:%M:%S) BAŞLADI $C; yük $(cut -d' ' -f1-3 /proc/loadavg); disk boş $(df -h / | awk 'NR==2{print $4}')" >> "$OZ"
TABAN=4a40408b3 EKSTRA_YENI="test/ud4586b-iade-kart-252.test.mjs test/ud4586c-devirli-iade-252.test.mjs test/ud4586d-kilit-degisimi-252.test.mjs test/tyk-birlesik8-ekranlar-250.test.mjs" bash "$YK" yeni "$C"
echo "$(date -u +%H:%M:%S) 1) yeni çıkış $?" >> "$OZ"
[ -d "$B/ud4586-eski-4a40408b3" ] || git -C "$ANA" worktree move "$B/ud4586-yeni-4a40408b3" "$B/ud4586-eski-4a40408b3" || { echo "eski ağaç taşınamadı" >> "$OZ"; exit 1; }
TABAN=4a40408b3 EKSTRA_DEGISEN="test/tyk-birlesik8-ekranlar-250.test.mjs" bash "$YK" eski "$C"
echo "$(date -u +%H:%M:%S) 2) eski çıkış $?" >> "$OZ"
H=$B/ud4586-yeni-$C
[ "$(git -C "$H" rev-parse --short=9 HEAD)" = "$C" ] || { echo "hayalet ağacı yanlış commit" >> "$OZ"; exit 1; }
for n in 2 3 4 5 6; do
  [ -e "$B/hayalet$n-$C" ] || ln -s "$H" "$B/hayalet$n-$C" || exit 1
  bash "$D/kos-hayalet$n.sh" "$C" > "$D/hayalet$n-$C.log" 2>&1
  echo "$(date -u +%H:%M:%S) 3) hayalet$n çıkış $?" >> "$OZ"
done
[ -z "$(git -C "$H" status --porcelain | grep -v node_modules)" ] || echo "yeni ağaç hayaletten sonra temiz değil: $(git -C "$H" status --porcelain | head -5 | tr '\n' ' ')" >> "$OZ"
echo "$(date -u +%H:%M:%S) BİTTİ; yük $(cut -d' ' -f1-3 /proc/loadavg); disk boş $(df -h / | awk 'NR==2{print $4}')" >> "$OZ"
( cd "$Y" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add yedek-ana/d2/ud4586e-yk && git commit -q -m "yedek-ana: ud4586e yeniden kosu ozeti" -m "Co-Authored-By: Claude <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done' ) >> "$D/yedek.log" 2>&1
cat "$OZ"
