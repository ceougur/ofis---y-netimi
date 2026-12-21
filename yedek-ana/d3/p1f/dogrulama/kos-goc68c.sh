#!/bin/bash
# 2.5.3 P1f — S-P1F-KARTSIZ = A düzeltmesi (0ef61d15d = t253-p1f-aday2; göç 68 kartsız faturanın işaretli iadesini atlar).
# Yeni kod (p1e-a ağacı = 0ef61d15d) iki TZ: p1-goc68-253 (G12 / G13 dahil) + p1-komsu-hucre-253 (göç 68'in öbür okuyucusu).
# Eski kod (p1f-goc-eski = 56b8dbc6f + YENİ test dosyası; ders 7) iki TZ: p1-goc68-253 — G12 KIRMIZI beklenir (nedeni: onarım satırı var),
# G13 ve öbür hücreler yeşil. Ölçüm kilidinde paylaşılan kilitle koşar: bash /root/destek-ortam/yuk-kilit.sh bash <bu dosya> (ders 52).
A=/root/destek-ortam/ana-yedek/yedek-ana/d3/p1f/dogrulama
Y=/root/destek-ortam/ana-yk/p1e-a; E=/root/destek-ortam/p1f-goc-eski
{ date -u +%H:%M:%S; git -C $Y log --oneline -1; git -C $Y status -s; git -C $E log --oneline -1; git -C $E status -s; git -C $E diff --stat;
  diff <(git -C $Y show HEAD:test/p1-goc68-253.test.mjs) $E/test/p1-goc68-253.test.mjs && echo "eski ağaçtaki test = yeni test (0ef61d15d)";
  cat /proc/loadavg; free -g | sed -n 2p; } > $A/goc68c-agac.txt 2>&1
kos() { # $1 ağaç, $2 ad, $3 TZ, $4 test dosyası
  local n; n=$(echo "$3" | tr '/' '-')
  (cd "$1" && TZ="$3" HUKUK_LICENSE_URL=http://127.0.0.1:9 timeout -k 5 1200 node --test "$4" > "$A/goc68c-$2-$n.txt" 2>&1; echo "exit=$?" >> "$A/goc68c-$2-$n.txt")
}
for tz in UTC Europe/Istanbul; do
  kos $Y yeni "$tz" test/p1-goc68-253.test.mjs &
  kos $Y komsu "$tz" test/p1-komsu-hucre-253.test.mjs &
  kos $E eski "$tz" test/p1-goc68-253.test.mjs &
  wait
done
for f in goc68c-yeni-UTC goc68c-yeni-Europe-Istanbul goc68c-komsu-UTC goc68c-komsu-Europe-Istanbul goc68c-eski-UTC goc68c-eski-Europe-Istanbul; do
  echo "== $f $(tail -1 $A/$f.txt)"; grep -E "^# (tests|pass|fail|cancelled|skipped|todo) " $A/$f.txt | tr '\n' ' '; echo
  grep -E "^\s+not ok" $A/$f.txt | cut -c1-110
done
