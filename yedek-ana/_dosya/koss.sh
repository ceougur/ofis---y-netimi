#!/bin/bash
# 03.12 23:2x: paylaşılan kilit kibar sarıcıyla (yuk-kilit.sh — bekleyen ölçüme yol verir; üst sınır yine 3600 sn)
# 2.5.2 ana oturum — KC-35 + SÜRÜCÜ EŞLEMESİ 2 (SE2) AKIŞ yeniden koşusu (BM-SE2-1 (1)).
# SE2 ucu: 986f07940 (= claude/ajan-252-se2; program ve kâhin farkı BOŞ — ana oturum okudu). Eski kod kırmızısı: SE2 tabanı d207d1d20'de
# cari koşucunun d76'da 'koşucu işlemi bilmiyor: tahsilat_iade' ile durması — KC-35 AKIŞ'ında (k252-kc35 KK-U / KK-I, AYNI commit) iki TZ görüldü.
# Kopyalar (/dev/shm; etiketten yeniden kurulur): SU = SE2 ucu seyrek; MW = mutant kopyası (SE2 ucu seyrek); AG = /dev/shm/sa-se2 (t252-se2-sinama1 =
# D4a2345 sınama ağacı + SE2 ucu — birleşimden önce CI'nin kâhin adımları).
# Parçalar (her biri ≤ ~30 dk): CK-U CK-I (kâhin-cari + GÖ işaret denetimi) · SY (muhasebe sürücüsü 78 senaryo × 2 TZ + devir öz denetimi)
#   MU-a (mutant 1 2 3) MU-b (mutant 4 5) · MU-1 … MU-5 (tek mutant; her biri ~13 dk) · KB-U KB-I (birleşik ağaçta kâhin-cari + kâhin-defter)
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
D=$SP/k252-se2
K=$D/kanit
ANA=/home/user/ofis---y-netimi
UC=986f079402010ebe6dc35e1defeb0bde4e896ee8
SU=/dev/shm/se2-ana-uc
MW=/dev/shm/se2-ana-mut
AG=/dev/shm/sa-se2
TM=/dev/shm/se2-ana-tmp
mkdir -p "$K" "$TM"
seyrek() { # hedef commit
  [ -e $1/server ] && return 0
  git -C $ANA worktree add -q --detach --no-checkout $1 $2 || return 1
  git -C $1 sparse-checkout set server client test tools package.json package-lock.json || return 1
  git -C $1 checkout -q || return 1
  ln -s $ANA/node_modules $1/node_modules || return 1
  echo "$(date -u +%H:%M) kopya $1 = $(git -C $1 rev-parse --short HEAD)" >> "$K/ADIMLAR.txt"
}
kos() { # ağaç ad tz sınır tmp komut...
  local agac=$1 ad=$2 tz=$3 sinir=$4 tmp=$5; shift 5
  mkdir -p "$tmp"
  ( cd "$agac" && TZ=$tz LANG=C.UTF-8 HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=$K TMPDIR=$tmp bash "$SP/yuk-kilit.sh" timeout -k 5 "$sinir" node $ANA/tools/kanit.mjs kos "$ad" -- "$@" > "$K/$ad.konsol" 2>&1 )
  local rc=$?
  echo "$(date -u +%H:%M) $ad çıkış $rc · $(grep -a '^\[kanit\] '"$ad" "$K/$ad.konsol" | sed 's/ · commit.*//' | cut -c1-170)" >> "$K/ADIMLAR.txt"
}
temiz() { local kirli; kirli=$(git -C $1 status --porcelain | grep -vx '?? node_modules'); [ -z "$kirli" ] && return 0; echo "$(date -u +%H:%M) KOPYA KİRLİ $1 — DURDU: $kirli" | head -5 >> "$K/ADIMLAR.txt"; exit 4; }
go_den() { # ad tmp
  local oz; oz=$(ls -t $2/kahin-cari-*/ozet.json 2>/dev/null | head -1)
  if [ -z "$oz" ]; then echo "$(date -u +%H:%M) $1-go ozet.json BULUNAMADI ($2) — BİLİNMİYOR" >> "$K/ADIMLAR.txt"; return; fi
  python3 -I $SP/se2/go_denetim.py "$oz" $SU/test/bagimsiz/cari/senaryolar > "$K/$1-go.txt" 2>&1
  rc=$?; echo "$(date -u +%H:%M) $1-go çıkış $rc · $(tail -2 $K/$1-go.txt | tr '\n' ' ' | cut -c1-200)" >> "$K/ADIMLAR.txt"
}
seyrek $SU $UC || exit 5
[ "$(git -C $SU rev-parse HEAD)" = "$UC" ] || { echo "$(date -u +%H:%M) SU UÇTA DEĞİL — DURDU" >> "$K/ADIMLAR.txt"; exit 6; }
temiz $SU
kalan=("$@")
for parca in "$@"; do
  if awk '{exit !($1 > 4.0)}' /proc/loadavg; then echo "$(date -u +%H:%M) YÜK YÜKSEK ($(cut -d' ' -f1-3 /proc/loadavg)) — ERTELENDİ: ${kalan[*]}" >> "$K/ADIMLAR.txt"; exit 3; fi
  kalan=("${kalan[@]:1}")
  echo "$(date -u +%H:%M) PARÇA $parca başladı · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$K/ADIMLAR.txt"
  case $parca in
  CK-U|CK-I)
    tz=UTC; [ ${parca: -1} = I ] && tz=Europe/Istanbul
    rm -rf "$TM/ck-${parca: -1}"
    kos $SU se2a-kahin-cari-${parca: -1} $tz 1800 "$TM/ck-${parca: -1}" npm run -s test:kahin-cari
    go_den se2a-kahin-cari-${parca: -1} "$TM/ck-${parca: -1}"
    temiz $SU ;;
  SY)
    rm -rf "$D/surucu-yeni" "$TM/sy-veri"
    kos $SU se2a-surucu-yeni UTC 1800 "$TM/sy" node --disable-warning=ExperimentalWarning test/bagimsiz/muhasebe-surucu/kos.mjs --senaryo "$(cat $SP/se2/filtre-yeni.txt)" --cikti "$D/surucu-yeni" --veri "$TM/sy-veri" --paralel 2
    kos $SU se2a-devir-oz-denetim UTC 900 "$TM/sy" python3 -I test/bagimsiz/muhasebe-surucu/devir_oz_denetim.py --kok . --cikti "$D/surucu-yeni"
    rm -rf "$TM/sy-veri"; temiz $SU ;;
  MU-a|MU-b|MU-1|MU-2|MU-3|MU-4|MU-5)
    seyrek $MW $UC || exit 5
    [ "$(git -C $MW rev-parse HEAD)" = "$UC" ] || exit 6
    KM=$MW/test/bagimsiz/cari/kos.mjs; ORJ=$D/mut-kos-orijinal.mjs
    [ -f "$ORJ" ] || cp "$KM" "$ORJ" || exit 1
    case $parca in MU-a) nler="1 2 3" ;; MU-b) nler="4 5" ;; *) nler=${parca#MU-} ;; esac  # 03.12 23:1x: tek mutantlık parça (TEST BÖLME — MU-a ~39 dk)
    for n in $nler; do
      cp "$ORJ" "$KM" || exit 1
      python3 -I $SP/se2/mutant.py "$KM" "$n" > "$K/se2a-mutant-$n.uygula" 2>&1 || { echo "$(date -u +%H:%M) mutant $n UYGULANAMADI" >> "$K/ADIMLAR.txt"; cp "$ORJ" "$KM"; continue; }
      cmp -s "$ORJ" "$KM" && { echo "$(date -u +%H:%M) mutant $n DOSYAYI DEĞİŞTİRMEDİ — GEÇERSİZ" >> "$K/ADIMLAR.txt"; continue; }
      rm -rf "$TM/mut$n"
      kos $MW se2a-mutant-cari-$n UTC 1700 "$TM/mut$n-tmp" node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs --mutasyonsuz --cikti "$TM/mut$n"
      cp "$ORJ" "$KM" || exit 1
      rm -rf "$TM/mut$n" "$TM/mut$n-tmp"
    done
    cmp -s "$ORJ" "$KM" && temiz $MW && echo "$(date -u +%H:%M) mutant kopyası geri kondu, temiz" >> "$K/ADIMLAR.txt" ;;
  KB-U|KB-I)
    tz=UTC; [ ${parca: -1} = I ] && tz=Europe/Istanbul
    [ "$(git -C $AG rev-parse HEAD)" = "$(git -C $ANA rev-parse t252-se2-sinama1)" ] || { echo "$(date -u +%H:%M) BİRLEŞİK AĞAÇ ETİKETTE DEĞİL — DURDU" >> "$K/ADIMLAR.txt"; exit 6; }
    temiz $AG
    rm -rf "$TM/kb-${parca: -1}"
    kos $AG se2a-birlesik-kahin-cari-${parca: -1} $tz 1800 "$TM/kb-${parca: -1}" npm run -s test:kahin-cari
    kos $AG se2a-birlesik-kahin-defter-${parca: -1} $tz 1200 "$TM/kb-${parca: -1}" npm run -s test:kahin-defter
    temiz $AG ;;
  *) echo "$(date -u +%H:%M) bilinmeyen parça $parca" >> "$K/ADIMLAR.txt" ;;
  esac
  echo "$(date -u +%H:%M) PARÇA $parca bitti" >> "$K/ADIMLAR.txt"
done
echo "$(date -u +%H:%M) BITTI $*" >> "$K/ADIMLAR.txt"
