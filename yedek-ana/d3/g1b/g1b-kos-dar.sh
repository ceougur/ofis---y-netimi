#!/bin/bash
# 2.5.3 G1b (ana oturum) — dar koşu: yeni = ana-yk/g1b (6439a9600…), eski = G1 kodu (t253-g1-aday 7a6a3044f) + G1b'nin test dosyaları (ders 51: düzeltme testin içinde değil,
# yeni testler eklendi → eski kopyaya yeni test dosyaları kopyalanır). İki TZ (ders 22); ağaçlar paralel (aynı ağaç iki kez aynı anda koşulmaz). Eski kırmızının NEDENİ okunur (ders 7 / 38).
Y=/root/destek-ortam/ana-yk/g1b; E=/root/destek-ortam/ana-yk/g1b-eski; O=/root/destek-ortam/ana-yedek/yedek-ana/d3/g1b
L="test/g1-iade-kapanan-253.test.mjs test/g1-kalan-eki-253.test.mjs test/g1-kart-notlari-253.test.mjs test/g1-pos-iade-kalan-253.test.mjs test/g1-tahsilat-siniri-253.test.mjs test/kilit4b3-iade-kart-252.test.mjs test/p1-devirli-253.test.mjs test/p1c-b259-devirli-253.test.mjs test/ud4586b-iade-kart-252.test.mjs test/ud4586c-devirli-iade-252.test.mjs test/ud4586d-kilit-degisimi-252.test.mjs test/ud4586e-kilit-kaydi-252.test.mjs test/kilit2-bag-izi-251.test.mjs test/obligation-input-250.test.mjs test/tyk-birlesik8-ekranlar-250.test.mjs test/kapi-para-245.test.mjs test/birlesik-tur3-yaris-250.test.mjs test/form-izolasyon.test.mjs test/yazim-duzeni.test.mjs test/ci-kapi-listesi.test.mjs test/kanit-araci.test.mjs test/platform-tasinabilirlik.test.mjs test/lisans-servisi-izolasyonu.test.mjs"
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
if [ ! -d $E ]; then
  git -C $Y worktree add --detach $E t253-g1-aday >/dev/null 2>&1 || exit 1
  ln -s /home/user/ofis---y-netimi/node_modules $E/node_modules || exit 1
fi
for f in test/g1-kart-notlari-253.test.mjs test/g1-tahsilat-siniri-253.test.mjs test/e2e/senaryo-g1-kart-253.mjs test/e2e/senaryo-kilit3-takvim-252.mjs; do cp $Y/$f $E/$f || exit 1; done
echo "eski ağaç: $(git -C $E log --oneline -1)"; git -C $E status -s
kos() { local A=$1 k=$2 tz=$3; local n=$(echo $tz | tr '/' '-'); (cd $A && TZ=$tz bash /root/destek-ortam/yuk-kilit.sh timeout -k 10 3000 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 --test-reporter=tap $L > $O/dar-$k-$n.txt 2>&1; echo "exit=$?" >> $O/dar-$k-$n.txt); }
for tz in UTC Europe/Istanbul; do
  kos $Y yeni $tz & kos $E eski $tz & wait
  for k in yeni eski; do n=$(echo $tz | tr '/' '-'); echo "== $k $tz: $(grep -E '^# (tests|pass|fail|cancelled|skipped) ' $O/dar-$k-$n.txt | tr '\n' ' ') $(tail -1 $O/dar-$k-$n.txt)"; done
done
git -C $Y status -s > $O/dar-sonra-status-yeni.txt; git -C $E status -s > $O/dar-sonra-status-eski.txt
echo "--- yeni ağaç sonra:"; cat $O/dar-sonra-status-yeni.txt; echo "--- eski ağaç sonra:"; cat $O/dar-sonra-status-eski.txt
