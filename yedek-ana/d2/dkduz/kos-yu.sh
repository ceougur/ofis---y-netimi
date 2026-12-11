#!/bin/bash
# 11.12.2026 — dk-duz ORTA-1 / DÜŞÜK-1 ((p) kuşkusu) ANA OTURUM YENİDEN ÜRETİMİ: ajanın betiği AYNEN (claude/ajan-252-dk-duz 0fcfb8cd4,
# docs/kanit/2026-12-11/dk-duz/p-kusku.test.mjs), ana oturumun AYRI ağaçlarında: son aday (t252-son-aday = 1289379b6) UTC + İstanbul, t252-b2 UTC.
# Betik, ağacın içinde aynı derinlikteki geçici klasöre kopyalanır (göreli içe aktarmalar), koşudan sonra tam yoluyla silinir; ağaç temizliği yazılır.
D=/root/destek-ortam/ana-yedek/yedek-ana/d2/dkduz
SRC=$D/p-kusku.test.mjs
AY=/root/destek-ortam/ana-yk/dkduz-aday
B2=/root/destek-ortam/ana-yk/b2
export HUKUK_LICENSE_URL=http://127.0.0.1:9 LANG=tr_TR.UTF-8
export TMPDIR=/root/destek-ortam/ana-yk/tmp-dkduz-yu
mkdir -p "$D/kanit" "$TMPDIR" || exit 1
kos() {  # $1 ağaç, $2 etiket, $3 TZ
  local w=$1 et=$2 tz=$3 n=${3//\//-}
  local g=$w/docs/kanit/2026-12-11/dk-duz-yu
  echo "$(date -u +%H:%M:%S) BAŞLA $et $tz ($(git -C "$w" rev-parse --short=9 HEAD)) yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$D/ozet.txt"
  mkdir -p "$g" && cp "$SRC" "$g/p-kusku.test.mjs" || return 1
  ( cd "$w" && TZ=$tz ETIKET=$et bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 600 node --test docs/kanit/2026-12-11/dk-duz-yu/p-kusku.test.mjs ) > "$D/kanit/p-kusku-$et-$n.log" 2>&1
  local r=$?
  cp "$g/p-kusku-$et-$n.json" "$D/kanit/" 2>/dev/null || echo "    JSON YOK: $et $tz" >> "$D/ozet.txt"
  rm -r "$g"
  echo "$(date -u +%H:%M:%S) BİTTİ $et $tz çıkış $r; $(grep -E '^# (tests|pass|fail) ' "$D/kanit/p-kusku-$et-$n.log" | tr '\n' ' ')" >> "$D/ozet.txt"
  local kirli; kirli=$(git -C "$w" status --porcelain | grep -v node_modules)
  [ -z "$kirli" ] || echo "    AĞAÇ TEMİZ DEĞİL ($w): $kirli" >> "$D/ozet.txt"
}
kos "$AY" aday UTC
kos "$AY" aday Europe/Istanbul
kos "$B2" b2 UTC
