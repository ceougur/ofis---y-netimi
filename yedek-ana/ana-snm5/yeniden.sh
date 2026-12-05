#!/bin/bash
# Ana oturum yeniden koşusu D5 TUR 2 (ders 16): birleşik ağaç /dev/shm/ana-snm5 (t252-snm5 = snm4b3 + d5t2-uc); eski = /dev/shm/ana-snm (snm4b3)
# parça 1 yeni testler iki TZ (saf, tarayıcı, 3 e2e); 2 eski kod kırmızısı iki TZ; 3 komşu birim iki TZ; 4/5 komşu e2e A/B (IST); 6/7 komşu e2e A/B (UTC)
S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
K=$S/ana-snm5; Y=/dev/shm/ana-snm5; E=/dev/shm/ana-snm; V=/dev/shm/ana-v251; L=$S/yuk-kilit.sh; A=/home/user/ofis---y-netimi
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=$S/pw-1194 KANIT_DIR=$K/kanit LANG=C.UTF-8
mkdir -p /dev/shm/ana-snm5-tmp $K/kanit $K/cikti; export TMPDIR=/dev/shm/ana-snm5-tmp
echo "parça $1 başla $(date -u +%H:%M:%S) yük $(cut -d' ' -f1-3 /proc/loadavg)" >> $K/ozet.txt
TAR="test/yazim-duzeni.test.mjs test/platform-tasinabilirlik.test.mjs test/lisans-servisi-izolasyonu.test.mjs test/ci-kapi-listesi.test.mjs test/kanit-araci.test.mjs"
KB="banka-210-arayuz-hareket banka-210-arayuz banka-220-kredi-karti-metin banka-alt-hesap-aciklama birlesik-tur3-yaris-250 defter-turu-c4 devir-d5-saf devir-d5t2-saf disa-aktarim-dugmeleri ebelge-240-bitis-turu ebelge-244-secilenleri-gonder esmm-acik-244 form-izolasyon gg243-cekirdek-kaynak gg243-dar-kontrol-gonderim gg243-dar2-gonderim gg243-gonderim hakem-k7-kmh hiz-243-hesap-defter inceleme-226 iz1-sayfa-pencere kalan-metin-246 kapi-para-245 liste-kapisi-daha-fazla netten-brute-244 personel-ozluk-244 rapor-230-iz5 raporlar-224 s231-cek-pencere-metni-250 static tablo-hucre-bicim tyk-api-250 tyk-birlesik8-ekranlar-250 uiux-244-ux9"
EA="senaryo-d5-devir-252 senaryo-d5-devirsiz-dom-252 senaryo-d5-v251-devir-252 senaryo-220-yedek senaryo-225 senaryo-221 sirket-canli-yetki-244 senaryo-217 senaryo-tahsile-ver-220"
EB="senaryo-kdv-kayitsiz-atlama-252 senaryo-banka-210 senaryo-ux18-244 senaryo-supheli-230 senaryo-211 senaryo-whatsapp-gonder-248 senaryo-kdv-mahsup-sonrasi-251"
kos() { # kos <ad> <sn> <komut...>  (bulunulan klasörde, TZ dışarıdan)
  local ad=$1 sn=$2; shift 2
  bash $L timeout -k 5 $sn node $A/tools/kanit.mjs kos "snm5-$ad" -- "$@" > $K/cikti/$ad.out 2>&1; local rc=$?
  echo "$ad çıkış $rc :: $(grep -E '^# (tests|pass|fail|cancelled|skipped) ' $K/cikti/$ad.out | tr '\n' ' ') $(grep -m1 -E '^\[kanit\]' $K/cikti/$ad.out | cut -c1-140)" >> $K/ozet.txt; return $rc
}
e2e() { # e2e <tz-kısa> <senaryo...>
  local k=$1; shift
  for f in "$@"; do mkdir -p $K/ekran/$f-$k; cd $Y && D5_V251=$V ESKI=$E EKRAN_DIR=$K/ekran/$f-$k kos e2e-$f-$k 900 node --disable-warning=ExperimentalWarning test/e2e/$f.mjs; done
}
case "$1" in
1) cd $Y || exit 1
   for tz in UTC Europe/Istanbul; do n=${tz//\//-}; export TZ=$tz
     kos saf-$n 900 node --test --test-concurrency=1 test/devir-d5t2-saf.test.mjs
     e2e $n senaryo-d5t2-yenile senaryo-d5t2-v251 senaryo-d5t2-devirsiz
   done
   export TZ=UTC; cd $Y && kos tarayici-UTC 900 node --test --test-concurrency=1 $TAR;;
2) [ -f $E/test/devir-d5t2-saf.test.mjs ] || cp $Y/test/devir-d5t2-saf.test.mjs $E/test/devir-d5t2-saf.test.mjs || exit 1
   for tz in UTC Europe/Istanbul; do n=${tz//\//-}; export TZ=$tz
     cd $E && kos eski-saf-$n 900 node --test --test-concurrency=1 test/devir-d5t2-saf.test.mjs
     mkdir -p $K/ekran/eski-yenile-$n $K/ekran/eski-v251-$n
     cd $Y && DEPO=$E EKRAN_DIR=$K/ekran/eski-yenile-$n kos eski-yenile-$n 600 node --disable-warning=ExperimentalWarning test/e2e/senaryo-d5t2-yenile.mjs
     cd $Y && DEPO=$E D5_V251=$V EKRAN_DIR=$K/ekran/eski-v251-$n kos eski-v251-$n 600 node --disable-warning=ExperimentalWarning test/e2e/senaryo-d5t2-v251.mjs
   done
   rm -f /dev/shm/ana-snm/test/devir-d5t2-saf.test.mjs;;
3) cd $Y || exit 1; F=""; for f in $KB; do F="$F test/$f.test.mjs"; done
   for tz in UTC Europe/Istanbul; do n=${tz//\//-}; export TZ=$tz; kos komsu-birim-$n 1700 node --test --test-concurrency=2 $F; done;;
4) export TZ=Europe/Istanbul; e2e IST $EA;;
5) export TZ=Europe/Istanbul; e2e IST $EB;;
6) export TZ=UTC; e2e UTC $EA;;
7) export TZ=UTC; e2e UTC $EB;;
esac
echo "parça $1 bitti $(date -u +%H:%M:%S) yük $(cut -d' ' -f1-3 /proc/loadavg)" >> $K/ozet.txt
