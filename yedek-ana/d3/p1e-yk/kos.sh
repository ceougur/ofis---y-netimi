#!/bin/bash
# 2.5.3 P1e ana oturum yeniden koşusu (ders 16, 38, 51; BM-253-SORU-DONGU). P1e ucu d5a3d8524; eski: t253-p1e-taban (71360f6f6), t253-p1b-taban2 (7e03917f4, KS41-5 öncesi).
# İş 1 (sıralı): 8 dosya iki TZ (P1e ucu) → eski kod kırmızısı (kapı planı + eşdeğerlik + N15 + P2o) → birlesik yeni beklentisi KS41-5 öncesi → yeni motor + taban (sınıf a ayrımı).
# İş 2 (paralel): sınama ağacı p1e-b = P1e + KB-1f birleşimi, cari kâhin --yapim-asamasi-yaz (UTC).
D=/root/destek-ortam/ana-yk; AN=/home/user/ofis---y-netimi; O=/root/destek-ortam/ana-yedek/yedek-ana/d3/p1e-yk
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
Y=$D/p1e; E=$D/p1e-eski; E2=$D/p1e-eski2; S=$D/p1e-b
yaz() { echo "$(date -u +%H:%M:%S) $*" >> $O/ozet.txt; }
agac() { [ -d $1 ] || { git -C $AN worktree add -q --detach $1 $2 && ln -s $AN/node_modules $1/node_modules; } || exit 1
  [ "$(git -C $1 rev-parse --short=9 HEAD)" = "$2" ] || { yaz "$1 HEAD beklenen değil"; exit 1; }; }
kos() { local w=$1 ad=$2 tz=$3; shift 3; local T=$D/tmp-p1eyk-$ad; mkdir -p $T
  ( cd $w && TZ=$tz TMPDIR=$T KANIT_DIR=$O/kanit bash /root/destek-ortam/yuk-kilit.sh node tools/kanit.mjs kos "$ad" -- node --test "$@" ) > $O/$ad.txt 2>&1
  yaz "$ad TZ=$tz çıkış $? · $(grep -m1 '\[kanit\]' $O/$ad.txt | cut -c1-230)"; rm -rf $T; }
yaz "BAŞLA yük $(cut -d' ' -f1-3 /proc/loadavg) · disk boş $(df -h / | awk 'NR==2{print $4}')"
agac $Y d5a3d8524; agac $E 71360f6f6; agac $E2 7e03917f4; agac $S d5a3d8524
is2() {
  git -C $S merge -q --no-edit -F /tmp/claude-0/s/464153500745/scratchpad/p1e-b-mesaj.txt f73cd0280 > $O/birlesim.txt 2>&1 || { yaz "p1e-b birleşimi ÇAKIŞTI"; return 1; }
  yaz "p1e-b birleşimi $(git -C $S rev-parse --short=9 HEAD) · fark: $(git -C $S diff --stat d5a3d8524..HEAD | tail -1)"
  local T=$D/tmp-p1eyk-yapim1; mkdir -p $T
  ( cd $S && TZ=UTC TMPDIR=$T bash /root/destek-ortam/yuk-kilit.sh node test/bagimsiz/cari/kos.mjs --yapim-asamasi-yaz ) > $O/yapim1-utc.txt 2>&1
  yaz "yapim1 UTC çıkış $? · $(tail -3 $O/yapim1-utc.txt | tr '\n' ' ' | cut -c1-260)"; rm -rf $T; }
is2 & P2=$!
YEDI="test/banka-210-kapi-plan.test.mjs test/p1e-kapi-plan-esdegerlik-253.test.mjs test/banka-210-gg2-hiz.test.mjs test/banka-210-hiz-esdegerlik.test.mjs test/birlesik-tur2-yaris-250.test.mjs test/iade-kapama-k1.test.mjs test/izt-izleyen-tur-250.test.mjs test/p1b-iade-taksit-253.test.mjs"
for tz in UTC Europe/Istanbul; do s=$( [ $tz = UTC ] && echo utc || echo ist ); kos $Y p1e-yk-yeni-$s $tz $YEDI; done
cp $Y/test/p1e-kapi-plan-esdegerlik-253.test.mjs $E/test/
for tz in UTC Europe/Istanbul; do s=$( [ $tz = UTC ] && echo utc || echo ist )
  kos $E p1e-yk-eski-$s $tz test/banka-210-kapi-plan.test.mjs test/p1e-kapi-plan-esdegerlik-253.test.mjs test/iade-kapama-k1.test.mjs test/izt-izleyen-tur-250.test.mjs; done
rm -f $E/test/p1e-kapi-plan-esdegerlik-253.test.mjs
cp $Y/test/birlesik-tur2-yaris-250.test.mjs $E2/test/birlesik-tur2-yaris-250.test.mjs
for tz in UTC Europe/Istanbul; do s=$( [ $tz = UTC ] && echo utc || echo ist ); kos $E2 p1e-yk-eski2-birlesik-$s $tz test/birlesik-tur2-yaris-250.test.mjs; done
git -C $E2 checkout -q -- test/birlesik-tur2-yaris-250.test.mjs
# sınıf a ayrımı: YENİ motor + taban programı (P1b2 kodu) — gg2 / hız-eşdeğerlik yeşilse kırmızının kaynağı yalnız motorun KS41-3 bilgisizliği
cp $Y/test/mutabakat/motor.mjs $E/test/mutabakat/motor.mjs
kos $E p1e-yk-tabanyenimotor-utc UTC test/banka-210-gg2-hiz.test.mjs test/banka-210-hiz-esdegerlik.test.mjs
git -C $E checkout -q -- test/mutabakat/motor.mjs
wait $P2
yaz "BİTTİ yük $(cut -d' ' -f1-3 /proc/loadavg) · ağaçlar temiz: E $(git -C $E status -s | grep -v node_modules | wc -l) E2 $(git -C $E2 status -s | grep -v node_modules | wc -l)"
echo BITTI > $O/bitti
