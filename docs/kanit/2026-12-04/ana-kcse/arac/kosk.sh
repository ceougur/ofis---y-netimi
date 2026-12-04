#!/bin/bash
# 2.5.2 ana oturum — KÂHİN TOPLU BAKIMI KC-35 (cari bakımı 35 + muhasebe bakımı 15) AKIŞ yeniden koşusu (BM-KC35-0 (4); ders 16: ajan raporu kanıt değil).
# Yeni kâhin: /dev/shm/kc35-yeni = t252-kc35-uc (bea847516) seyrek kopya · Eski kâhin: /dev/shm/kc35-eski = git archive t252-kc35-taban (ders 23)
# Sınama ağacı (kâhin ↔ program): /dev/shm/sa-kc35 = çalışma dalı ucu + t252-kc35-uc birleşimi.
# Her parça ≤ ~30 dk (TEST BÖLME). Kullanım: bash kosk.sh <parça>...
#  TM-U TM-I (muhasebe test_model) · OZ-U OZ-I (cari öz test) · MY-U MY-I (muhasebe yeni mutantlar 383:412) · MP4-U MP4-I (muhasebe tam mutasyon parça 4, KD3-01c dahil)
#  CY-U CY-I (cari yeni mutantlar) · G3-U G3-I (G3 iki kâhin) · EK-U EK-I (eski kâhin kırmızısı) · KK-U KK-I (kâhin ↔ program: npm test:kahin-cari + test:kahin-defter)
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
D=$SP/k252-kc35
K=$D/kanit
ANA=/home/user/ofis---y-netimi
YK=/dev/shm/kc35-yeni
E=/dev/shm/kc35-eski
SA=/dev/shm/sa-kc35
ARAC=$YK/docs/kanit/2026-12-03/kc35-arac
mkdir -p "$K" /dev/shm/kc35-tmp
kos() { # dizin ad tz sınır komut...
  local dizin=$1 ad=$2 tz=$3 sinir=$4; shift 4
  ( cd "$dizin" && TZ=$tz LANG=C.UTF-8 HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=$K TMPDIR=/dev/shm/kc35-tmp flock -s -w 3600 "$SP/olcum.lock" timeout -k 5 "$sinir" node $ANA/tools/kanit.mjs kos "$ad" -- "$@" > "$K/$ad.konsol" 2>&1 )
  local rc=$?
  echo "$(date -u +%H:%M) $ad çıkış $rc · $(grep -a '^\[kanit\] '"$ad" "$K/$ad.konsol" | sed 's/ · commit.*//' | cut -c1-150) · son: $(grep -av '^\[kanit\]' "$K/$ad.konsol" | grep -a . | tail -1 | cut -c1-140)" >> "$K/ADIMLAR.txt"
}
kur() {
  if [ ! -e $YK/test/bagimsiz/cari/model.py ]; then
    git -C $ANA worktree add -q --detach --no-checkout $YK t252-kc35-uc || return 1
    git -C $YK sparse-checkout set test/bagimsiz/cari test/bagimsiz/muhasebe docs/kanit/2026-12-03/kc35-arac || return 1
    git -C $YK checkout -q || return 1
    echo "$(date -u +%H:%M) yeni kâhin kopyası $YK = $(git -C $YK rev-parse --short HEAD)" >> "$K/ADIMLAR.txt"
  fi
  if [ ! -e $E/test/bagimsiz/cari/model.py ]; then
    mkdir -p $E && git -C $ANA archive t252-kc35-taban test/bagimsiz/cari test/bagimsiz/muhasebe | tar -x -C $E || return 1
    echo "$(date -u +%H:%M) eski kâhin kopyası $E = t252-kc35-taban ($(git -C $ANA rev-parse --short t252-kc35-taban))" >> "$K/ADIMLAR.txt"
  fi
}
kur_sa() {
  [ -e $SA/test/bagimsiz/cari/kos.mjs ] && return 0
  git -C $ANA worktree add -q --detach --no-checkout $SA claude/epic-thompson-w0lc2l || return 1
  git -C $SA sparse-checkout set server client test tools package.json package-lock.json docs/devir/2.5.2-DEVAM || return 1
  git -C $SA checkout -q || return 1
  git -C $SA -c user.name=ana-oturum -c user.email=noreply@anthropic.com merge -q --no-edit t252-kc35-uc -m "2.5.2 sınama: çalışma dalı + KÂHİN TOPLU BAKIMI KC-35 (t252-kc35-uc)" || return 1
  ln -s $ANA/node_modules $SA/node_modules || return 1
  echo "$(date -u +%H:%M) sınama ağacı $SA = $(git -C $SA rev-parse --short HEAD) (çalışma dalı $(git -C $ANA rev-parse --short claude/epic-thompson-w0lc2l) + t252-kc35-uc)" >> "$K/ADIMLAR.txt"
}
PY="python3 -I -B"
ESKI_CARI="d17-c5-s93-verilen-avans.json d18-c5-s93-avans-ertesi-gun.json d22-c5-s96-avans-kalemi.json d23-c5-s96-avans-ertesi-gun.json d26-c5-bakim5-susan.json d33-c5-s102-s105-sinirlar.json d71-c5c-mahsup-kilit-komsular.json d72-c5c-sk63-tablodan-aktar-karti.json d76-c5c-pos-iadesi.json d77-c5c-pos-iadesi-sus.json d78-c5c-s-k3-2-geri-alinmamis-kilit-gunu.json d79-c5c-s-kldk-2-kilitten-sonra-bagli-iade.json d80-c5c-s-kldk-2-kilit-kalkinca-sus.json gp01-c5c-gider-odemesi-temel.json gp02-c5c-gider-odemesi-duzelt-sil-kilit.json gp03-c5c-gider-odemesi-karsiligini-yaz.json"
ESKI_MUH="ElleSenaryolar.test_s148a_kd3_kilidi_ac_etkin_fis_kilit_K_oncesi ElleSenaryolar.test_s148b_kd3_kilidi_ac_etkin_fis_kilit_K ElleSenaryolar.test_s152_kd3_bm6_odeme_kalemi_devir ElleSenaryolar.test_gp01_b15_gider_odemesi_temel ElleSenaryolar.test_gp02_b15_gider_odemesi_duzelt_sil_kilit ElleSenaryolar.test_gp03_b15_karsiligini_yaz ElleSenaryolar.test_gp04_b15_devir_bilgi ElleSenaryolar.test_gp05_b15_gider_odemesi_komsular ElleSenaryolar.test_s157_b15_kldk1_kilidi_ac_duzelttigi_gun ElleSenaryolar.test_s158_b15_kldk2_kilitten_sonra_bagli_iade ElleSenaryolar.test_s162_b15_kldk2_kilit_sonra_kalkar ElleSenaryolar.test_s159_b15_sk31_mahsup_kilitten_sonra ElleSenaryolar.test_s160_b15_sk32_geri_alinmamis_kilit ElleSenaryolar.test_s161_b15_pos_iade_asimi BakimKD3.test_SSUR1_iade_tahsilati_asarsa_susar_ve_coklu_iade_toplanir"
tz() { case ${1: -1} in U) echo UTC;; I) echo Europe/Istanbul;; esac; }
kur || { echo "$(date -u +%H:%M) KOPYA KURULAMADI" >> "$K/ADIMLAR.txt"; exit 5; }
ilk=1
for parca in "$@"; do
  # önceki parçanın kendi yükü 1 dk ortalamasından sönsün: 60 sn dinlen; yük > 4 ise TEK seferlik 120 sn daha (döngü yok — ders 50)
  [ $ilk = 0 ] && sleep 60; ilk=0
  awk '{exit !($1 > 4.0)}' /proc/loadavg && sleep 120
  if awk '{exit !($1 > 4.0)}' /proc/loadavg; then echo "$(date -u +%H:%M) YÜK YÜKSEK ($(cut -d' ' -f1-3 /proc/loadavg)) — ERTELENDİ: $parca ve sonrası" >> "$K/ADIMLAR.txt"; exit 3; fi
  echo "$(date -u +%H:%M) PARÇA $parca başladı · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$K/ADIMLAR.txt"
  T=$(tz $parca); s=${parca: -1}
  case $parca in
  TM-?) kos $YK kc35-muh-test-model-$s $T 900 $PY test/bagimsiz/muhasebe/test_model.py ;;
  OZ-?) kos $YK kc35-cari-oz-test-$s $T 1500 $PY test/bagimsiz/cari/oz-test.py ;;
  MY-?) kos $YK/test/bagimsiz/muhasebe kc35-muh-yeni-mut-$s $T 1200 env MUTASYON_ARALIK=383:412 MUTASYON_HIZLI=1 MUTASYON_PARALEL=3 $PY mutasyon.py ;;
  MP4-?) kos $YK/test/bagimsiz/muhasebe kc35-muh-tam-mut-p4-$s $T 1800 env MUTASYON_ARALIK=309:412 MUTASYON_HIZLI=1 MUTASYON_PARALEL=3 $PY mutasyon.py ;;
  CY-?) kos $YK kc35-cari-yeni-mut-$s $T 900 $PY $ARAC/cari-yeni-mut.py test/bagimsiz/cari ;;
  G3-?) kos $YK kc35-g3-muh-$s $T 900 $PY $ARAC/g3-muh.py $E/test/bagimsiz/muhasebe test/bagimsiz/muhasebe /dev/shm/kc35-tmp/g3-muh-$s.json
        kos $YK kc35-g3-cari-$s $T 900 $PY $ARAC/g3-cari.py $E/test/bagimsiz/cari test/bagimsiz/cari /dev/shm/kc35-tmp/g3-cari-$s.json
        cp /dev/shm/kc35-tmp/g3-muh-$s.json /dev/shm/kc35-tmp/g3-cari-$s.json $K/ 2>/dev/null ;;
  EK-?) kos $YK/test/bagimsiz/cari/senaryolar kc35-eski-kirmizi-cari-$s $T 300 $PY $ARAC/elle-kars.py $E/test/bagimsiz/cari/model.py $ESKI_CARI
        M=/dev/shm/kc35-tmp/eski-kir-muh-$s && rm -rf $M && mkdir -p $M && cp $E/test/bagimsiz/muhasebe/model.py $M/ && cp $YK/test/bagimsiz/muhasebe/test_model.py $YK/test/bagimsiz/muhasebe/senaryolar_elle.py $YK/test/bagimsiz/muhasebe/uretici.py $YK/test/bagimsiz/muhasebe/uret_beklenen.py $M/ \
          && kos $YK kc35-eski-kirmizi-muh-$s $T 300 $PY $M/test_model.py $ESKI_MUH ;;
  KK-?) kur_sa || { echo "$(date -u +%H:%M) SINAMA AĞACI KURULAMADI" >> "$K/ADIMLAR.txt"; exit 5; }
        kos $SA kc35-kahin-cari-program-$s $T 1800 npm run test:kahin-cari
        kos $SA kc35-kahin-defter-program-$s $T 900 npm run test:kahin-defter ;;
  *) echo "$(date -u +%H:%M) bilinmeyen parça $parca" >> "$K/ADIMLAR.txt" ;;
  esac
  echo "$(date -u +%H:%M) PARÇA $parca bitti" >> "$K/ADIMLAR.txt"
done
echo "$(date -u +%H:%M) BITTI $*" >> "$K/ADIMLAR.txt"
