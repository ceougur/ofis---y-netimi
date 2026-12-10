#!/bin/bash
# 10.12.2026 — KTB (Devir Kod Turu B) ANA OTURUM YENİDEN KOŞUSU (D BM-KTB-R (9)) + ders 48 için O2 testi çalışma dalında.
#   YENI = KTB ucu 171c5ccf7 (claude/ajan-252-ktb); ESKI = taban a95d08a5f (t252-ktb-taban) + KTB'nin yeni / değişen test dosyaları
#   (değişiklik ürün davranışına ait — ileti iki adımlı — ders 51 uygulanmaz: yeni test eski kodda kırmızı olmalı, nedeni okunur);
#   O2 = çalışma dalının ucu + yalnız test/devir-ktb-o2-iki-sirket.test.mjs (eski kodda da yeşil beklenir; erken gönderim için).
ANA=/home/user/ofis---y-netimi
Y=/root/destek-ortam/ana-yedek
D=$Y/yedek-ana/d2/yk-ktb
KD=$D/kanit
# 05:35 UTC: kopyalar DİSKTE — Bash grubunun bellek sınırı 13,7 GB ve /dev/shm ona sayılıyor; 05:29'da OOM ilk denemenin git'ini öldürdü.
YENI=/root/destek-ortam/ana-yk/ktb-yeni
ESKI=/root/destek-ortam/ana-yk/ktb-eski
O2=/root/destek-ortam/ana-yk/o2-calisma
CG=/sys/fs/cgroup/memory$(grep ':memory:' /proc/self/cgroup | cut -d: -f3)
grup() { echo "grup bellek $(( $(cat $CG/memory.usage_in_bytes) / 1048576 )) / $(( $(cat $CG/memory.limit_in_bytes) / 1048576 )) MB, failcnt $(cat $CG/memory.failcnt)"; }
UC=171c5ccf762a6228b09010c940837430f7d89f24
TABAN=a95d08a5f
CALISMA=$1
export HUKUK_LICENSE_URL=http://127.0.0.1:9
export TMPDIR=/dev/shm/ana-yk-tmp-ktb
export PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
OZ=$D/ozet.txt
TESTLER="test/devir-ktb-sirayla-mahsup.test.mjs test/devir-d4a8-kdv-mahsup.test.mjs test/devir-ktb-tur11-kabul.test.mjs test/devir-ktb-o2-iki-sirket.test.mjs test/devir-ktb-kilit-cari.test.mjs"
YENI_DOSYALAR="$TESTLER test/e2e/senaryo-ktb-sirayla-mahsup-252.mjs test/fixtures/ktb-kilit-cari-olcum.mjs"
[ -n "$CALISMA" ] || { echo "çalışma dalı ucu verilmedi"; exit 1; }
mkdir -p "$KD" "$TMPDIR" /root/destek-ortam/ana-yk || exit 1
yedekle() {
  ( cd "$Y" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add "$1" && git commit -q -m "$2" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done' _ yedek-ana/d2/yk-ktb "yedek-ana: KTB yeniden koşusu 10.12 — $1" ) >> "$D/yedek.log" 2>&1
}
kos() {
  local ad=$1 tz=$2 sn=$3 yer=$4; shift 4
  echo "$(date -u +%H:%M:%S) BAŞLA $ad (TZ=$tz) yük $(cut -d' ' -f1-3 /proc/loadavg); $(grup)" >> "$OZ"
  ( cd "$yer" && TZ=$tz KANIT_DIR="$KD" timeout -k 5 "$sn" bash /root/destek-ortam/yuk-kilit.sh node "$ANA/tools/kanit.mjs" kos "$ad" -- "$@" ) > "$D/$ad.out" 2>&1
  local r=$?
  echo "$(date -u +%H:%M:%S) BİTTİ $ad çıkış $r; $(grep -E '^# (tests|pass|fail|cancelled|skipped) ' "$D/$ad.out" | tr '\n' ' '); $(grup)" >> "$OZ"
  yedekle "$ad çıkış $r"
}
kopya() {
  local yer=$1 rev=$2
  # 05:36 UTC: yük 4'ün üstündeyken başlatılan koşu durduruldu (ORTAM DENETİMİ); kopya aynı commit'teyse yeniden kullanılır.
  if [ -e "$yer" ]; then
    [ "$(git -C "$yer" rev-parse HEAD)" = "$(git -C "$ANA" rev-parse "$rev^{commit}")" ] || { echo "$yer başka commit'te" >> "$OZ"; return 1; }
    git -C "$yer" checkout -q -- . && git -C "$yer" clean -qfd -e node_modules || return 1
    echo "$(date -u +%H:%M:%S) $yer yeniden kullanıldı (izlenen dosyalar geri alındı, izlenmeyenler silindi)" >> "$OZ"
  else
    git -C "$ANA" worktree add -q --detach "$yer" "$rev" || return 1
  fi
  [ -L "$yer/node_modules" ] || ln -s "$ANA/node_modules" "$yer/node_modules" || return 1
}
echo "$(date -u +%H:%M:%S) BAŞLADI; yük $(cat /proc/loadavg); bellek $(free -g | awk 'NR==2{print $7}') GB; disk $(df -h / | awk 'NR==2{print $4}'); /dev/shm boş $(df -h /dev/shm | awk 'NR==2{print $4}'); $(grup)" > "$OZ"
kopya "$YENI" "$UC" || { echo "YENİ kopya kurulamadı" >> "$OZ"; exit 1; }
kopya "$ESKI" "$TABAN" || { echo "ESKİ kopya kurulamadı" >> "$OZ"; exit 1; }
kopya "$O2" "$CALISMA" || { echo "O2 kopyası kurulamadı" >> "$OZ"; exit 1; }
for f in $YENI_DOSYALAR; do mkdir -p "$ESKI/$(dirname "$f")" && git -C "$ANA" show "$UC:$f" > "$ESKI/$f" || { echo "eski kopyaya $f yazılamadı" >> "$OZ"; exit 1; }; done
git -C "$ANA" show "$UC:test/devir-ktb-o2-iki-sirket.test.mjs" > "$O2/test/devir-ktb-o2-iki-sirket.test.mjs" || exit 1
echo "$(date -u +%H:%M:%S) KOPYALAR: YENİ $(git -C "$YENI" rev-parse --short=9 HEAD), ESKİ $(git -C "$ESKI" rev-parse --short=9 HEAD) + $(git -C "$ESKI" status --porcelain | grep -vc node_modules) dosya, O2 $(git -C "$O2" rev-parse --short=9 HEAD) + $(git -C "$O2" status --porcelain | grep -vc node_modules) dosya; ürün kodu farkı O2↔taban: $(git -C "$ANA" diff --stat "$TABAN" "$CALISMA" -- server client | tail -1)" >> "$OZ"
yedekle "kopyalar kuruldu"
for tz in UTC Europe/Istanbul; do
  z=${tz//\//_}
  kos yk-ktb-yeni-$z "$tz" 900 "$YENI" node --test --test-concurrency=2 $TESTLER
  kos yk-ktb-eski-$z "$tz" 900 "$ESKI" node --test --test-concurrency=2 $TESTLER
  kos yk-ktb-o2-calisma-$z "$tz" 900 "$O2" node --test test/devir-ktb-o2-iki-sirket.test.mjs
  kos yk-ktb-e2e-$z "$tz" 900 "$YENI" node test/e2e/senaryo-ktb-sirayla-mahsup-252.mjs
done
echo "$(date -u +%H:%M:%S) HEPSİ BİTTİ; yük $(cat /proc/loadavg)" >> "$OZ"
yedekle "yeniden koşu bitti"
