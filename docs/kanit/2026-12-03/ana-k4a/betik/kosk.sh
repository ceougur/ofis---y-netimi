#!/bin/bash
# 2.5.2 ana oturum — KİLİT TUR 4a AKIŞ yeniden koşusu. Ağaç /dev/shm/sa-k4a = t252-k4a-sinama2 (çalışma dalı 814ee339f + t252-kilit4a-uc; D4a2'den ÖNCE birleşir — D4a2 tam testte kırmızı).
# Eski kod: /dev/shm/k4a-eski = 814ee339f seyrek kopya + YALNIZ yeni dosyalar (ders 51). Mutasyon: /dev/shm/k4a-mut (t252-k4a-sinama2 seyrek). 2.5.1 kodu (kabul B): /dev/shm/k4a-dv = t252-dv-birlesim seyrek.
# Her parça ≤ ~30 dk (TEST BÖLME). Kullanım: bash kosk.sh <parça>...   Parçalar: Y YE D MUT W WE B P8a P8b P8c P8d (tam npm test dört parça, UTC — komşuların hepsi; ders 10, 41)
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
D=$SP/k252-k4a
K=$D/kanit
ANA=/home/user/ofis---y-netimi
AG=/dev/shm/sa-k4a
ES=/dev/shm/k4a-eski
MUT=/dev/shm/k4a-mut
DV=/dev/shm/k4a-dv
mkdir -p "$K" /dev/shm/k4a-tmp
kos() { # ağaç ad tz sınır komut...
  local agac=$1 ad=$2 tz=$3 sinir=$4; shift 4
  ( cd "$agac" && TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=$SP/pw-1194 KANIT_DIR=$K TMPDIR=/dev/shm/k4a-tmp flock -s -w 3600 "$SP/olcum.lock" timeout -k 5 "$sinir" node $ANA/tools/kanit.mjs kos "$ad" -- "$@" > "$K/$ad.konsol" 2>&1 )
  local rc=$?
  echo "$(date -u +%H:%M) $ad çıkış $rc · $(grep -a '^\[kanit\] '"$ad" "$K/$ad.konsol" | sed 's/ · commit.*//' | cut -c1-170)" >> "$K/ADIMLAR.txt"
}
seyrek() { # hedef commit
  [ -e $1 ] && return 0
  git -C $ANA worktree add -q --detach --no-checkout $1 $2 || return 1
  git -C $1 sparse-checkout set server client test tools package.json package-lock.json || return 1
  git -C $1 checkout -q || return 1
  ln -s $ANA/node_modules $1/node_modules || return 1
  echo "$(date -u +%H:%M) kopya $1 = $(git -C $1 rev-parse --short HEAD)" >> "$K/ADIMLAR.txt"
}
eski_kur() {
  [ -e $ES/test/kilit4a-s-kldk-1-252.test.mjs ] && return 0
  seyrek $ES 814ee339f || return 1
  cp -p $AG/test/kilit4a-s-kldk-1-252.test.mjs $ES/test/ && cp -p $AG/test/e2e/senaryo-kilit4a-252.mjs $ES/test/e2e/ || return 1
  echo "$(date -u +%H:%M) eski kopyaya yalnız iki YENİ dosya kondu (fikstür eski-kilit-yolu.mjs ESKİ hâliyle — ders 51)" >> "$K/ADIMLAR.txt"
}
temiz() { local kirli; kirli=$(git -C $1 status --porcelain | grep -vx '?? node_modules'); [ -z "$kirli" ] && return 0; echo "$(date -u +%H:%M) KOPYA KİRLİ $1 — DURDU: $kirli" | head -5 >> "$K/ADIMLAR.txt"; exit 4; }
E1="test/c6h-kural-farki-fis.test.mjs test/c6h-tek-okuma.test.mjs test/c6h-alt-hesap-farki.test.mjs test/kural-farki-duzeltme-250.test.mjs test/kural-farki-yil-250.test.mjs test/devir-d3-kural.test.mjs test/devir-d4b1-uygula.test.mjs"
E2="test/acilis-duzeni-v249-250.test.mjs test/acilis-olabilir-250.test.mjs test/acilis-onarimi-hiz-250.test.mjs test/banka-210-arayuz-hareket.test.mjs test/banka-210-arayuz.test.mjs test/banka-210-saat.test.mjs test/banka-onarim-kayit-250.test.mjs test/c7b-eski-surum-sinif-250.test.mjs test/defter-kaynak-iz-250.test.mjs test/defter-turu-c4.test.mjs"
E3="test/donmus-defter-bellek-250.test.mjs test/fis-defteri-kayit-250.test.mjs test/hesap-plani-sinif-250.test.mjs test/hesapsiz-acilis-v249-250.test.mjs test/kapali-kart-ekstre-tarihi-250.test.mjs test/pos-komisyon-v249-250.test.mjs test/supheli-kuyruk-defter-250.test.mjs test/yazim-duzeni.test.mjs test/platform-tasinabilirlik.test.mjs"
ADIMB="fis,kilit:2026-03-31,bak,kilit:2026-01-31,bak,kilit:2025-12-31,bak,ters:1,kilit:2025-11-30,bak,fis,bak"
for parca in "$@"; do
  if awk '{exit !($1 > 4.0)}' /proc/loadavg; then echo "$(date -u +%H:%M) YÜK YÜKSEK ($(cut -d' ' -f1-3 /proc/loadavg)) — ERTELENDİ: $parca ve sonrası" >> "$K/ADIMLAR.txt"; exit 3; fi
  echo "$(date -u +%H:%M) PARÇA $parca başladı · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$K/ADIMLAR.txt"
  NT="node --disable-warning=ExperimentalWarning --test --test-concurrency=1"
  case $parca in
  Y)  for tz in UTC Europe/Istanbul; do kos $AG k4a-yeni-${tz##*/} $tz 900 $NT test/kilit4a-s-kldk-1-252.test.mjs; done ;;
  YE) eski_kur || { echo "$(date -u +%H:%M) eski kopya KURULAMADI" >> "$K/ADIMLAR.txt"; exit 5; }
      for tz in UTC Europe/Istanbul; do kos $ES k4a-eski-${tz##*/} $tz 900 $NT test/kilit4a-s-kldk-1-252.test.mjs; done ;;
  D)  for tz in UTC Europe/Istanbul; do kos $AG k4a-D-${tz##*/} $tz 1500 $NT $(cd $AG && ls test/kilit*.test.mjs); done ;;
  E)  for tz in UTC Europe/Istanbul; do kos $AG k4a-E-${tz##*/} $tz 1500 $NT $E1 $E2 $E3; done ;;
  P8a|P8b|P8c|P8d) n=$(( $(printf '%d' "'${parca:2:1}") - 97 ))
      kos $AG k4a-tam-$parca UTC 1800 $NT $(cd $AG && python3 -I -c "import glob,sys;n=int(sys.argv[1]);a=sorted(glob.glob('test/**/*.test.mjs',recursive=True));k=(len(a)+3)//4;print(' '.join(a[n*k:(n+1)*k]))" $n) ;;
  MUT) seyrek $MUT $(git -C $ANA rev-parse t252-k4a-sinama2) || exit 5; temiz $MUT
      for tz in UTC Europe/Istanbul; do kos $AG k4a-mut-${tz##*/} $tz 1700 node test/kilit-mutasyon-251.mjs --kopya $MUT --secim R1,R2,R3,R4,R5,R6,R7,R8,R9,M7,M8,M9,M11,N7; temiz $MUT; done ;;
  W)  for tz in UTC Europe/Istanbul; do t=${tz##*/}
        CIKTI=$D/ekran/kilit4a-$t kos $AG k4a-e2e-$t $tz 900 node test/e2e/senaryo-kilit4a-252.mjs
        kos $AG k4a-e2e-kf251-$t $tz 900 node test/e2e/senaryo-kilit-kural-farki-251.mjs
        kos $AG k4a-e2e-bag251-$t $tz 900 node test/e2e/senaryo-kilit2-bag-izi-251.mjs; done ;;
  WE) eski_kur || exit 5
      CIKTI=$D/ekran/kilit4a-eski-UTC DEPO=$ES kos $AG k4a-e2e-eski-UTC UTC 900 node test/e2e/senaryo-kilit4a-252.mjs ;;
  B)  seyrek $DV $(git -C $ANA rev-parse t252-dv-birlesim) || exit 5
      for tz in UTC Europe/Istanbul; do t=${tz##*/}
        for yan in eski yeni; do if [ $yan = eski ]; then R=$DV; else R=$AG; fi
          ( TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=/dev/shm/k4a-tmp ROOT=$R ADIMLAR=$ADIMB flock -s -w 3600 $SP/olcum.lock timeout -k 5 300 node $D/olc.mjs > $K/k4a-B-$yan-$t.out 2>&1 ); rc=$?; [ -s $K/k4a-B-$yan-$t.out ] || rc="$rc BOŞ ÇIKTI"; echo "$(date -u +%H:%M) k4a-B-$yan-$t çıkış $rc ($(wc -l < $K/k4a-B-$yan-$t.out) satır)" >> "$K/ADIMLAR.txt"
        done
        diff <(grep -v -e Experimental -e trace-warnings $K/k4a-B-eski-$t.out | sed 's/ · kart unlock .*//') <(grep -v -e Experimental -e trace-warnings $K/k4a-B-yeni-$t.out | sed 's/ · kart unlock .*//') > $K/k4a-B-fark-$t.txt; echo "$(date -u +%H:%M) k4a-B fark $t: $(wc -l < $K/k4a-B-fark-$t.txt) satır" >> "$K/ADIMLAR.txt"
      done ;;
  *) echo "$(date -u +%H:%M) bilinmeyen parça $parca" >> "$K/ADIMLAR.txt" ;;
  esac
  echo "$(date -u +%H:%M) PARÇA $parca bitti" >> "$K/ADIMLAR.txt"
done
echo "$(date -u +%H:%M) BITTI $*" >> "$K/ADIMLAR.txt"
