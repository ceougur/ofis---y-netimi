#!/bin/bash
# 2.5.3 KB-1b (cari kâhini bakım 42) ana oturum yeniden koşusu (ders 16): kendi kopyam /root/destek-ortam/ana-yk/kb1b = afbdac74d
# (claude/ajan-253-kb1b ucu); eski kâhin = bakım 41 (git archive 36a812c1d test/bagimsiz/cari → /root/destek-ortam/ana-yk/kb1b-eski).
# Araçlar ajanın docs/kanit/2026-12-12/kb1b-*.py'si (kâhinin kendi aracı; program değeri taşımaz).
# Kipler:  ana  → öz test UTC + İstanbul, yeni mutantlar UTC, eski kâhin kırmızısı UTC + İstanbul (nedeni çıktıdan — ders 38), G3
#          tam P → TAM mutasyon P. parça / 4 (yalnız UTC, ≤ 1800 sn; sınıra takılan parça BELİRSİZ — ders 55)
# Kullanım: bash /root/destek-ortam/yuk-kilit.sh bash kos-kb1b.sh ana   |   ... kos-kb1b.sh tam 1
K=/root/destek-ortam/ana-yk/kb1b; E=/root/destek-ortam/ana-yk/kb1b-eski/test/bagimsiz/cari
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/kb1b; A=docs/kanit/2026-12-12
TD=/root/destek-ortam/ana-yk/tmp-kb1b; mkdir -p "$TD" "$O"
export TMPDIR=$TD HUKUK_LICENSE_URL=http://127.0.0.1:9
kos() { local ad=$1 tz=$2; shift 2
  ( cd "$K" && TZ=$tz node tools/kanit.mjs kos "$ad" -- "$@" ) > "$O/$ad.out" 2>&1
  local c=$?; echo "$(date -u +%H:%M:%S) $ad TZ=$tz çıkış $c · $(grep -m1 '\[kanit\]' "$O/$ad.out" | cut -c1-200)" >> "$O/ozet.txt"
  cp -f "$K"/docs/kanit/*/"$ad".* "$O/" 2>/dev/null; return 0; }
[ "$(git -C $K rev-parse HEAD)" = "afbdac74d7cf7ece6f53211324deaf3bb9a912a3" ] || { echo "kb1b HEAD beklenen değil" >> $O/ozet.txt; exit 1; }
[ -z "$(git -C $K status --porcelain -- test/bagimsiz/cari)" ] || { echo "kb1b kâhin ağacı temiz değil" >> $O/ozet.txt; exit 1; }
[ -f $E/model.py ] || { echo "eski kâhin kopyası yok" >> $O/ozet.txt; exit 1; }
echo "$(date -u +%H:%M:%S) BAŞLA $* yük $(cut -d' ' -f1-3 /proc/loadavg)" >> $O/ozet.txt
case "$1" in
ana)
  LISTE=$(cd $K && git diff --name-only 36a812c1d HEAD -- test/bagimsiz/cari/senaryolar | sort)
  [ "$(echo "$LISTE" | wc -l)" = "16" ] || { echo "değişen / yeni senaryo sayısı 16 değil" >> $O/ozet.txt; exit 1; }
  kos kb1b-yk-oz-utc UTC python3 -I -B test/bagimsiz/cari/oz-test.py
  kos kb1b-yk-oz-ist Europe/Istanbul python3 -I -B test/bagimsiz/cari/oz-test.py
  kos kb1b-yk-mut-utc UTC python3 -I -B $A/kb1b-yeni-mutant.py test/bagimsiz/cari/model.py test/bagimsiz/cari/senaryolar 482 483 484 443 486 487 488 489 490
  kos kb1b-yk-eski-utc UTC python3 -I -B $A/kb1b-eski-kirmizi.py $E/model.py $LISTE
  kos kb1b-yk-eski-ist Europe/Istanbul python3 -I -B $A/kb1b-eski-kirmizi.py $E/model.py $LISTE
  ( cd $K && TZ=UTC python3 -I -B $A/kb1b-g3.py $E/model.py test/bagimsiz/cari/model.py test/bagimsiz/cari/senaryolar test/bagimsiz/cari/uretici.py > $O/kb1b-yk-g3.txt 2>&1
    echo "$(date -u +%H:%M:%S) kb1b-yk-g3 çıkış $? (TAP özeti basmaz — döküm elle okunur)" >> $O/ozet.txt ) ;;
tam)
  P=$2; case "$P" in 1|2|3|4) ;; *) echo "parça 1..4 olmalı" >> $O/ozet.txt; exit 1;; esac
  kos kb1b-yk-tam-utc-p$P UTC timeout -k 5 1800 python3 -I -B $A/kb1b-tam-mutasyon.py test/bagimsiz/cari/model.py test/bagimsiz/cari/senaryolar test/bagimsiz/cari/uretici.py $P 4 ;;
*) echo "kip: ana | tam <1..4>" >> $O/ozet.txt; exit 1 ;;
esac
echo "$(date -u +%H:%M:%S) BİTTİ $* yük $(cut -d' ' -f1-3 /proc/loadavg)" >> $O/ozet.txt
