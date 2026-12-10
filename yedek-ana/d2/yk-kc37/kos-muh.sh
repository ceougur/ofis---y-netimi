#!/bin/bash
# 10.12.2026 — ana oturum yeniden koşusu (ders 16): KC-37 muhasebe kâhini bakımı 17 / K-D 5 (uç 294b2cc8c; taban t252-d2b = fdc1f9dd8)
#   öz test iki TZ (beklenen 350 / 350, çıkış 0); eski model kırmızısı AYRI kopyada (ders 23: t252-d2b worktree'si + bu bakımın senaryolar_elle.py / senaryolar/ / test_model.py)
#   iki TZ (beklenen 30 test, 7 kırmızı: s174a, s176a, s178a / b / c, s179a, BakimB16 — nedenler günlükten okunur, ders 38);
#   hedefli mutasyon 433:442 paralel 2 (beklenen temel 344 / 0, 9 / 9 ÖLDÜ); beklenen dosyaları üretimi (beklenen "214 senaryo yazıldı", ağaç temiz).
#   Tam mutasyon (442 × 2 TZ) yeniden koşulmaz — ajanın parça tablosu + hedefli parçanın yeniden koşusu.
ANA=/home/user/ofis---y-netimi
Y=/root/destek-ortam/ana-yedek
D=$Y/yedek-ana/d2/yk-kc37
KD=$D/kanit
K=/dev/shm/ana-yk
export HUKUK_LICENSE_URL=http://127.0.0.1:9
export TMPDIR=/dev/shm/ana-yk-tmp
OZ=$D/ozet-muh.txt
mkdir -p "$KD" "$TMPDIR" "$K" || exit 1

yedekle() {
  ( cd "$Y" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add "$1" && git commit -q -m "$2" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done' _ yedek-ana/d2/yk-kc37 "yedek-ana: KC-37 muhasebe yeniden koşusu 10.12 — $1" ) >> "$D/yedek-muh.log" 2>&1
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
  ( cd "$c" && TZ=$tz KANIT_DIR="$KD" timeout -k 5 "$sn" bash /root/destek-ortam/yuk-kilit.sh node "$ANA/tools/kanit.mjs" kos "$ad" -- "$@" ) > "$D/$ad.out" 2>&1
  local r=$?
  echo "$(date -u +%H:%M:%S) BİTTİ $ad çıkış $r" >> "$OZ"
  yedekle "$ad çıkış $r"
}

echo "$(date -u +%H:%M:%S) BAŞLADI; yük $(cat /proc/loadavg); bellek $(free -g | awk 'NR==2{print $7}') GB; disk $(df -h / | awk 'NR==2{print $4}')" > "$OZ"
kopya kc37-yeni 294b2cc8c || exit 1
kopya kc37-eski fdc1f9dd8 || exit 1
M=test/bagimsiz/muhasebe
cp "$K/kc37-yeni/$M/senaryolar_elle.py" "$K/kc37-yeni/$M/test_model.py" "$K/kc37-eski/$M/" || exit 1
rm -rf "$K/kc37-eski/$M/senaryolar" && cp -r "$K/kc37-yeni/$M/senaryolar" "$K/kc37-eski/$M/" || exit 1
git -C "$K/kc37-eski" status -s > "$D/kc37-eski-durum.txt"
yedekle "kopyalar kuruldu"

for tz in UTC Europe/Istanbul; do
  n=${tz//\//_}
  kos "$K/kc37-yeni" yk-kc37-muh-oz-$n "$tz" 900 python3 -I -B $M/test_model.py
  kos "$K/kc37-eski" yk-kc37-muh-eski-$n "$tz" 600 python3 -I -B $M/test_model.py -k b17 -k s172 -k s137d -k BakimB16
done
kos "$K/kc37-yeni/$M" yk-kc37-muh-mut-433-442-UTC UTC 1800 env MUTASYON_ARALIK=433:442 MUTASYON_PARALEL=2 python3 -I -B mutasyon.py
git -C "$K/kc37-yeni" status -s > "$D/kc37-yeni-durum-mutasyon-sonrasi.txt"
kos "$K/kc37-yeni/$M" yk-kc37-muh-uret-UTC UTC 600 python3 -I -B uret_beklenen.py
git -C "$K/kc37-yeni" status -s > "$D/kc37-yeni-durum-uret-sonrasi.txt"
echo "$(date -u +%H:%M:%S) AĞAÇ: mutasyon sonrası $(grep -vc '^?? node_modules$' "$D/kc37-yeni-durum-mutasyon-sonrasi.txt") / üretim sonrası $(grep -vc '^?? node_modules$' "$D/kc37-yeni-durum-uret-sonrasi.txt") değişik satır" >> "$OZ"
echo "$(date -u +%H:%M:%S) HEPSİ BİTTİ; yük $(cat /proc/loadavg)" >> "$OZ"
yedekle "muhasebe bitti"
