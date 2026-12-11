#!/bin/bash
# 11.12.2026 — SON-O1 (O-1 / S-DKSON-1 = A) ANA OTURUM YENİDEN KOŞUSU — iş listesi D BM-SON-DUZ-1 'SIRADAKİ'; AKIŞ; ders 7 / 10 / 16 / 38.
#   O = /root/destek-ortam/ana-yk/o1  (ab4cbd914 = claude/ajan-252-son-o1 ucu, temiz).
#   T = /root/destek-ortam/ana-yk/b2  (t252-b2 04fa11d18, temiz): eski kod kırmızısı için yeni test + fikstür klasörü + YENİ kta2 testi kopyalanır,
#       koşudan sonra ağaç temize döndürülür (yalnız tam yollar; git checkout yalnız o tek dosyaya).
#   M = /root/destek-ortam/ana-yk/o1-mut (ab4cbd914, git worktree --detach; ders 23 / 54): ajanın mutantları (depodaki mutantlar.py) tek tek, her biri iki TZ.
#   Sıra: yeni → komşu → taban → mutasyon; tek arka plan işi (ajanın ölçülmüş süreleriyle toplam ~10 dk; dış sınır 1 saat — ders 55).
#   E2E komşuları ve hız kabul ölçümü BURADA KOŞULMAZ: MM-1 + O-1 son aday ağacında BİR KEZ (ÖZ ELEŞTİRİ 5; kos-son.sh 'dar' işi + hız).
#   ÖNCEDEN YAZILAN BEKLENEN (ajanın raporundan; ana oturum yeniden üretir — ders 16):
#     yeni    : test/devir-son-o1-kdv-azalis-252 12 / 12 + test/kta2-kdv-mahsup-sonrasi-252 4 / 4 = 16 / 16 — UTC + İST.
#     komşu   : ajanın 45 dosyalık listesi (git grep ile seçilmiş; depoda son-o1-test/is4-test-listesi.txt) 488 / 488 — UTC + İST.
#     taban   : yeni test 12'nin 9'u KIRMIZI — (a) (b) (d) (e) (f) (f2) (g) (h) (i); 3 YEŞİL (c, c2, j — durdurmaması gereken korumalar);
#               kta2 tabanda en az bir KIRMIZI (ajan '3/4'), nedeni azalış satırı beklentisi — nedenler okunur (ders 38).
#     mutasyon: m1..m7 yedisi de iki TZ'de ÖLDÜRÜLÜR (m1 9 test; m2 c, c2, d; m3 c2; m4 f; m5 8 test; m6 i; m7 j).
ANA=/home/user/ofis---y-netimi
Y=/root/destek-ortam/ana-yedek
D=$Y/yedek-ana/d2/son-o1
B=/root/destek-ortam/ana-yk
O=$B/o1
T=$B/b2
M=$B/o1-mut
OZ=$D/ozet.txt
YENI=test/devir-son-o1-kdv-azalis-252.test.mjs
KTA2=test/kta2-kdv-mahsup-sonrasi-252.test.mjs
FIK=test/fixtures/son-o1-v251
LISTE=docs/kanit/2026-12-11/son-o1-test/is4-test-listesi.txt
MUT=docs/kanit/2026-12-11/son-o1-mutasyon/mutantlar.py
PF=server/lib/devir/preflight.mjs
CG=/sys/fs/cgroup/memory$(grep ':memory:' /proc/self/cgroup | cut -d: -f3)
grup() { [ -r "$CG/memory.usage_in_bytes" ] && echo "grup bellek $(( $(cat $CG/memory.usage_in_bytes) / 1048576 )) MB"; }
export HUKUK_LICENSE_URL=http://127.0.0.1:9 LANG=tr_TR.UTF-8
export TMPDIR=$B/tmp-o1
mkdir -p "$D/kanit" "$TMPDIR" || exit 1
yedekle() {
  ( cd "$Y" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add yedek-ana/d2/son-o1 && git commit -q -m "$1" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done' _ "yedek-ana: son-o1 yeniden koşu 11.12 — $1" ) >> "$D/yedek.log" 2>&1
}
temiz() { [ -z "$(git -C "$1" status --porcelain | grep -v node_modules)" ]; }
kos() {  # $1 ağaç, $2 ad, $3 TZ, $4 sn, gerisi komut
  local agac=$1 ad=$2 tz=$3 sn=$4; shift 4
  echo "$(date -u +%H:%M:%S) BAŞLA $ad (TZ=$tz, $(git -C "$agac" rev-parse --short=9 HEAD)) yük $(cut -d' ' -f1-3 /proc/loadavg); $(grup)" >> "$OZ"
  ( cd "$agac" && TZ=$tz KANIT_DIR="$D/kanit" YUK_KILIT_BEKLE=3600 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 "$sn" node "$ANA/tools/kanit.mjs" kos "$ad" -- "$@" ) > "$D/$ad.out" 2>&1
  local r=$?
  echo "$(date -u +%H:%M:%S) BİTTİ $ad çıkış $r; $(grep -E '^# (tests|pass|fail|cancelled|skipped|todo) ' "$D/$ad.out" | tr '\n' ' ')" >> "$OZ"
  grep -E '^\s*not ok ' "$D/$ad.out" | cut -c1-220 | sed 's/^/    /' >> "$OZ"
}
[ "$(git -C "$O" rev-parse --short=9 HEAD)" = ab4cbd914 ] && temiz "$O" || { echo "O ağacı ab4cbd914 / temiz değil — DUR" >> "$OZ"; exit 1; }
[ "$(git -C "$T" rev-parse --short=9 HEAD)" = 04fa11d18 ] && temiz "$T" || { echo "T ağacı t252-b2 / temiz değil — DUR" >> "$OZ"; exit 1; }
echo "$(date -u +%H:%M:%S) BAŞLADI; yük $(cat /proc/loadavg); disk $(df -h / | awk 'NR==2{print $4}'); $(grup)" >> "$OZ"
# 1) yeni
for tz in UTC Europe/Istanbul; do n=${tz/Europe\/Istanbul/IST}; kos "$O" son-o1-yeni-$n "$tz" 900 node --test "$YENI" "$KTA2"; done
yedekle "yeni testler"
# 2) komşu (45 dosya, tek parça / TZ — ajanın ölçümüyle ~80 sn)
mapfile -t KOMSU < <(grep -E '^test/.+\.test\.mjs$' "$O/$LISTE")
echo "    komşu listesi: ${#KOMSU[@]} dosya" >> "$OZ"
for tz in UTC Europe/Istanbul; do n=${tz/Europe\/Istanbul/IST}; kos "$O" son-o1-komsu-$n "$tz" 1800 node --test "${KOMSU[@]}"; done
yedekle "komşu"
# 3) taban (eski kod kırmızısı)
cp "$O/$YENI" "$T/$YENI" && cp -r "$O/$FIK" "$T/$FIK" && cp "$O/$KTA2" "$T/$KTA2" || { echo "tabana kopya başarısız — DUR" >> "$OZ"; exit 1; }
echo "    taban ağacı: $(git -C "$T" status --porcelain | grep -v node_modules | tr '\n' ' ')" >> "$OZ"
for tz in UTC Europe/Istanbul; do n=${tz/Europe\/Istanbul/IST}; kos "$T" son-o1-taban-yeni-$n "$tz" 900 node --test "$YENI"; kos "$T" son-o1-taban-kta2-$n "$tz" 900 node --test "$KTA2"; done
git -C "$T" checkout -- "$KTA2" && rm -f "$T/$YENI" && rm -r "$T/$FIK"
temiz "$T" && echo "    taban ağacı yeniden temiz" >> "$OZ" || echo "    TABAN AĞACI TEMİZ DEĞİL: $(git -C "$T" status --porcelain | grep -v node_modules | tr '\n' ' ')" >> "$OZ"
yedekle "taban"
# 4) mutasyon
[ -d "$M" ] || git -C "$ANA" worktree add --detach "$M" ab4cbd914 >/dev/null 2>&1 || { echo "mutasyon kopyası kurulamadı — DUR" >> "$OZ"; exit 1; }
[ -e "$M/node_modules" ] || ln -s "$ANA/node_modules" "$M/node_modules"
[ "$(git -C "$M" rev-parse --short=9 HEAD)" = ab4cbd914 ] && temiz "$M" || { echo "mutasyon kopyası yanlış / temiz değil — DUR" >> "$OZ"; exit 1; }
for m in m1-azalis-kolu-yok m2-karsilanmis-da-durdurur m3-mahsupsuz-ay-yok-sayilir m4-onceki-yil-da-durdurur m5-tutar-ters-artti m6-esik-1-tl m7-K-sonrasi-mahsup-sayilmaz; do
  git -C "$M" checkout -- "$PF" || exit 1
  python3 -I "$M/$MUT" "$m" "$M/$PF" >> "$OZ" 2>&1 || { echo "    $m UYGULANAMADI" >> "$OZ"; continue; }
  echo "    $m fark: $(git -C "$M" diff --stat -- "$PF" | tail -1)" >> "$OZ"
  for tz in UTC Europe/Istanbul; do
    t=${tz/Europe\/Istanbul/IST}; c=$D/mut-$m-$t.txt
    ( cd "$M" && TZ=$tz YUK_KILIT_BEKLE=3600 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 600 node --test "$YENI" ) > "$c" 2>&1
    echo "    $m $t çıkış $? $(grep -E '^# (pass|fail|cancelled)' "$c" | tr '\n' ' ') düşen: $(grep -E '^not ok ' "$c" | sed -E 's/^not ok [0-9]+ - //' | cut -c1-12 | tr '\n' '|')" >> "$OZ"
  done
done
git -C "$M" checkout -- "$PF"
temiz "$M" && echo "    mutasyon kopyası yeniden temiz" >> "$OZ" || echo "    MUTASYON KOPYASI TEMİZ DEĞİL" >> "$OZ"
echo "$(date -u +%H:%M:%S) BİTTİ; yük $(cat /proc/loadavg); $(grup)" >> "$OZ"
yedekle "mutasyon ve bitiş"
