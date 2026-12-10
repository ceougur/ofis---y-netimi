#!/bin/bash
# 10.12.2026 — KC-37 DENEME BİRLEŞİMİ (yerel, gönderilmez, etiket yok; içerik iki üstten yeniden kurulabilir): çalışma dalı ucu + KC-37 (294b2cc8c).
#   CI'nin kâhin ↔ program adımları iki TZ (kahin-cari, kahin-defter) + kâhin öz testi (kahin-muhasebe-model, UTC) — birleştirmeden ÖNCE yerelde (AKIŞ);
#   YAPIM AŞAMASI LİSTESİ KURALI: liste bugünkü farklardan yeniden yazılır (--yapim-asamasi-yaz), eski listeyle farkı dökülür (yeni / kapanan / değeri değişen).
ANA=/home/user/ofis---y-netimi
Y=/root/destek-ortam/ana-yedek
D=$Y/yedek-ana/d2/yk-kc37
KD=$D/kanit
K=/dev/shm/ana-yk
export HUKUK_LICENSE_URL=http://127.0.0.1:9
export TMPDIR=/dev/shm/ana-yk-tmp-den
OZ=$D/ozet-deneme.txt
mkdir -p "$KD" "$TMPDIR" "$K" || exit 1

yedekle() {
  ( cd "$Y" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add "$1" && git commit -q -m "$2" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done' _ yedek-ana/d2/yk-kc37 "yedek-ana: KC-37 deneme birleşimi 10.12 — $1" ) >> "$D/yedek-deneme.log" 2>&1
}
kopya() {
  local p=$K/$1
  [ -e "$p" ] && { echo "KOPYA ZATEN VAR: $p" >> "$OZ"; return 1; }
  git -C "$ANA" worktree add -q --detach "$p" "$2" || return 1
  ln -s "$ANA/node_modules" "$p/node_modules" || return 1
  echo "$(date -u +%H:%M:%S) KOPYA $1 = $(git -C "$p" rev-parse --short=9 HEAD)" >> "$OZ"
}
kos() {
  local c=$1 ad=$2 tz=$3 sn=$4; shift 4
  echo "$(date -u +%H:%M:%S) BAŞLA $ad (TZ=$tz) yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$OZ"
  ( cd "$K/$c" && TZ=$tz KANIT_DIR="$KD" timeout -k 5 "$sn" bash /root/destek-ortam/yuk-kilit.sh node "$ANA/tools/kanit.mjs" kos "$ad" -- "$@" ) > "$D/$ad.out" 2>&1
  local r=$?
  echo "$(date -u +%H:%M:%S) BİTTİ $ad çıkış $r" >> "$OZ"
  yedekle "$ad çıkış $r"
}

echo "$(date -u +%H:%M:%S) BAŞLADI; yük $(cat /proc/loadavg); bellek $(free -g | awk 'NR==2{print $7}') GB; disk $(df -h / | awk 'NR==2{print $4}')" > "$OZ"
UC=$(git -C "$ANA" rev-parse HEAD)
kopya kc37-den "$UC" || exit 1
git -C "$K/kc37-den" -c user.name=Claude -c user.email=noreply@anthropic.com merge -q --no-ff -m "deneme (yerel, gönderilmez): KC-37 294b2cc8c" 294b2cc8c >> "$OZ" 2>&1 || { echo "ÇAKIŞMA: KC-37" >> "$OZ"; yedekle "çakışma"; exit 1; }
echo "$(date -u +%H:%M:%S) DENEME = $(git -C "$K/kc37-den" rev-parse --short=9 HEAD) (üstler: $UC + 294b2cc8c); değişen yollar (ilk üst → birleşim): $(git -C "$K/kc37-den" diff --name-only HEAD^1 HEAD | awk -F/ '{print $1"/"$2"/"$3}' | sort | uniq -c | tr '\n' ';')" >> "$OZ"
yedekle "deneme kuruldu"

for tz in UTC Europe/Istanbul; do
  n=${tz//\//_}
  kos kc37-den yk-kc37-den-kahin-defter-$n "$tz" 900 npm run test:kahin-defter
  kos kc37-den yk-kc37-den-kahin-cari-$n "$tz" 2400 npm run test:kahin-cari
done
kos kc37-den yk-kc37-den-muh-model-UTC UTC 900 python3 test/bagimsiz/muhasebe/test_model.py
cp "$K/kc37-den/test/bagimsiz/cari/YAPIM-ASAMASI.json" "$D/yapim-once.json" || exit 1
kos kc37-den yk-kc37-den-yapim-yaz-UTC UTC 2400 node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs --yapim-asamasi-yaz
cp "$K/kc37-den/test/bagimsiz/cari/YAPIM-ASAMASI.json" "$D/yapim-sonra.json" || exit 1
git -C "$K/kc37-den" status -s > "$D/deneme-durum-yapim-sonrasi.txt"
git -C "$K/kc37-den" diff --stat > "$D/yapim-fark-stat.txt"
echo "$(date -u +%H:%M:%S) YAPIM: önce $(python3 -I -c 'import json,sys; print(len(json.load(open(sys.argv[1]))["kayitlar"]))' "$D/yapim-once.json") kayıt, sonra $(python3 -I -c 'import json,sys; print(len(json.load(open(sys.argv[1]))["kayitlar"]))' "$D/yapim-sonra.json") kayıt; ağaç: $(grep -vc '^?? node_modules$' "$D/deneme-durum-yapim-sonrasi.txt") değişik satır" >> "$OZ"
echo "$(date -u +%H:%M:%S) HEPSİ BİTTİ; yük $(cat /proc/loadavg)" >> "$OZ"
yedekle "deneme bitti"
