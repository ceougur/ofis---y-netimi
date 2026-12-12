#!/bin/bash
# KB-2 (muhasebe kâhini bakımı 20 / K-D 8) — ANA OTURUM YENİDEN KOŞUSU (AKIŞ: ajan raporundan sonra ana oturum kendisi koşar; ders 16).
# Ağaçlar: Y = ajanın son commit'i (974436858) ayrı worktree; E0 = t253-taban kâhini (G3 eskisi); E = t253-taban kâhini + YENİ senaryolar_elle.py (eski kâhin kırmızısı).
# Her adım tools/kanit.mjs kos ile; ham çıktı bu klasöre, özet ozet.txt. TMPDIR git ağacı dışında. Yük sarıcısı çağıran tarafta (yuk-kilit.sh).
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/kb2
Y=/root/destek-ortam/ana-yk/kb2
E0=/root/destek-ortam/ana-yk/kb2-e0
E=/root/destek-ortam/ana-yk/kb2-eski
TD=/root/destek-ortam/ana-yk/tmp-kb2
export KANIT_DIR=$O/kanit
mkdir -p "$TD" "$KANIT_DIR" || exit 1
echo "$(date -u +%H:%M:%S) BAŞLA yük $(cut -d' ' -f1-3 /proc/loadavg)" >> $O/ozet.txt
if [ ! -d "$Y" ]; then git -C /home/user/ofis---y-netimi worktree add --detach "$Y" 974436858 > /dev/null 2>&1 || exit 1; fi
[ "$(git -C $Y rev-parse --short=9 HEAD)" = "974436858" ] || { echo "Y HEAD yanlış" >> $O/ozet.txt; exit 1; }
if [ ! -d "$E0" ]; then mkdir -p "$E0" && git -C /home/user/ofis---y-netimi archive t253-taban test/bagimsiz/muhasebe | tar -x -C "$E0" || exit 1; fi
if [ ! -d "$E" ]; then mkdir -p "$E" && git -C /home/user/ofis---y-netimi archive t253-taban test/bagimsiz/muhasebe | tar -x -C "$E" && cp "$Y/test/bagimsiz/muhasebe/senaryolar_elle.py" "$E/test/bagimsiz/muhasebe/senaryolar_elle.py" || exit 1; fi
kos() { # kos <ad> <TZ> <komut...>  (cwd = Y)
  local ad=$1 tz=$2; shift 2
  ( cd "$Y" && TMPDIR=$TD TZ=$tz node /home/user/ofis---y-netimi/tools/kanit.mjs kos "$ad" -- "$@" ) > "$O/$ad.out" 2>&1
  local c=$?; echo "$(date -u +%H:%M:%S) $ad TZ=$tz çıkış $c · $(grep -a '^# tests\|^# pass\|^# fail' "$O/$ad.out" | tr '\n' ' ')" >> $O/ozet.txt
}
M=test/bagimsiz/muhasebe
K=$Y/docs/kanit/2026-12-12
kos kb2r-oz-utc UTC python3 -I -B $M/test_model.py
kos kb2r-oz-ist Europe/Istanbul python3 -I -B $M/test_model.py
kos kb2r-denetle UTC python3 -I -B $M/uret_beklenen.py --denetle
kos kb2r-mut-yeni-ist Europe/Istanbul env MUTASYON_ARALIK=457:467 python3 -I -B $M/mutasyon.py
kos kb2r-eski-utc UTC python3 -I -B $K/kb2-eski-kirmizi-betik.py $E/$M s193d s198 s199 s200 s201 s202 s203 s204
kos kb2r-eski-ist Europe/Istanbul python3 -I -B $K/kb2-eski-kirmizi-betik.py $E/$M s193d s198 s199 s200 s201 s202 s203 s204
T20=$(seq 1 20 | tr '\n' ' ')
kos kb2r-g3-eski UTC python3 -I -B $K/kb2-g3-dok-betik.py $E0/$M $O/g3-eski.json $T20
kos kb2r-g3-yeni UTC python3 -I -B $K/kb2-g3-dok-betik.py $Y/$M $O/g3-yeni.json $T20
kos kb2r-g3-kars UTC python3 -I -B $K/kb2-g3-karsilastir-betik.py $O/g3-eski.json $O/g3-yeni.json
echo "$(date -u +%H:%M:%S) BİTTİ yük $(cut -d' ' -f1-3 /proc/loadavg)" >> $O/ozet.txt
