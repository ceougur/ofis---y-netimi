#!/bin/bash
# dene-tur.sh <etiket> <hizli|genis> — atılacak kopya (DENEME, varsayılan uc-dene): bağımsız kontrolün örnek / tohumları + elle aileler + eşit vadeli tohumlar (hizli); 19 seri ve öbür tohumlar (genis)
cd /root/destek-ortam/254-hazirlik/dalga2/ikikart/dk2 || exit 1
E=$1; export DENEME=${DENEME:-/root/destek-ortam/ana-yk/uc-dene} ONCELIK=3 YER_BEKLE=7000 TZ=Europe/Istanbul HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1
echo "$(date -u +%H:%M:%S) BAŞLADI $E $2 $(git -C "$DENEME" rev-parse --short HEAD) + $(git -C "$DENEME" diff -- server | sha256sum | cut -c1-12)"
bir() { # <ad> <adet> [örnek] — bağımsız kontrolün serisi, 'dene' koduyla
  mkdir -p "$PWD/tmp/dk-$E-$1"; ( cd dkuc/is && TMPDIR="$H2/tmp/dk-$E-$1" bash /root/destek-ortam/yuk-yer.sh timeout -k 5 420 node seri.mjs dene li "$1" "$2" "../cikti/$1-$E-li.json" ${3:+../cikti/$1.json} 2>&1 | tail -2 | cut -c1-500; echo "$1 bitti" ); }
export H2=$PWD
if [ "$2" = hizli ]; then
  ( bir ornek 0 o; bir ornek2 0 o; bir ornek3 0 o; bir 70 65; bir 71 65 ) &
  bash yeni-tur.sh deneme "$E" &
  ETIKET=$E bash esitvade.sh "51:45 52:45 53:45 54:45" "deneme:devirli" &
else
  mkdir -p "r-$E"
  ( bir 1 65; bir 2 65; bir 52 100; bir 51 100 ) &
  ( bir 3 100; bir 50 100 ) &
  R="r-$E" bash seri.sh deneme "a:11:60:0:: a:15:60:0:: s:33:60:0::1.6 i:23:45:0:ikinci: e:22:60:0:eskidevir: a:16:60:0:: g:25:40:0:gerial: s:28:60:0::1.6 a:12:60:0:: a:13:60:0::" &
  R="r-$E" bash seri.sh deneme "a:14:60:0:: a:17:60:0:: y:24:40:0:yenileonce: s:27:60:1::1.6 t:21:60:1:: es:29:60:1:eskidevir:1.6 t:32:60:1:: i:31:45:1:ikinci: z:26:40:0:eskidevir,yenilesonra:" &
fi
wait; echo "$(date -u +%H:%M:%S) BİTTİ $E $2"
