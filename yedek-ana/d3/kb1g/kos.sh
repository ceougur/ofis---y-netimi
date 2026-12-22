#!/bin/bash
# 2.5.3 KB-1g (cari kâhini bakımı 47, ff31d54cf; kod 68b102ed6) ana oturum yeniden koşusu (ders 16, 38). Komutlar kb1g-rapor §2'den; tam mutasyon aracı kb1f'ninki.
# Kullanım: bash kos.sh <hizli | eski | mut <parça> <toplam>>
#   hizli : 11 yeni mutant (iki TZ), eski kâhin kırmızısı 13 senaryo (iki TZ), G3 (UTC)
#   mut   : tam mutasyonun bir parçası (UTC). Öz test (iki TZ) ayrı koşuldu: ana-yk/ud-iz/kb1g/oz-U.out, oz-I.out
D=/root/destek-ortam/ana-yk; AN=/home/user/ofis---y-netimi; O=/root/destek-ortam/ana-yedek/yedek-ana/d3/kb1g
C1=$D/kb1g; E1=$D/kb1g-eski; MC=test/bagimsiz/cari; KN=docs/kanit/2026-12-22; S=$MC/senaryolar
TD=$D/tmp-kb1g-$1${2:-}; mkdir -p "$TD" "$O"; export TMPDIR=$TD HUKUK_LICENSE_URL=http://127.0.0.1:9
[ -f $E1/$MC/model.py ] || { mkdir -p $E1 && git -C $AN archive f73cd0280 $MC | tar -x -C $E1; } || exit 1
[ "$(git -C $C1 rev-parse --short=9 HEAD)" = ff31d54cf ] || { echo "HEAD beklenen değil" >> $O/ozet.txt; exit 1; }
yaz() { echo "$(date -u +%H:%M:%S) $*" | tee -a $O/ozet.txt; }
duz() { local ad=$1 tz=$2; shift 2; ( cd "$C1" && TZ=$tz bash /root/destek-ortam/yuk-kilit.sh "$@" ) > "$O/$ad.txt" 2>&1; yaz "$ad TZ=$tz çıkış $? · $(tail -4 "$O/$ad.txt" | tr '\n' ' ' | cut -c1-330)"; }
# Senaryo desenleri KÂHİN KOPYASINDA açılır (ilk koşuda çağıran klasörde açılmadı: araç 'dosya yok' çökmesini kırmızı saydı — yalancı yeşil, ders 38; sonuç geçersiz, yeniden koşuldu).
ESKILER=$(cd "$C1" && ls $S/d82-*.json $S/k40-0[2349]-*.json $S/k40-1[0-4]-*.json $S/k42-0[14]-*.json $S/k47-01-*.json); [ "$(echo "$ESKILER" | wc -l)" = 13 ] || { echo "eski kırmızı listesi 13 değil"; exit 1; }
eski() { for tz in UTC Europe/Istanbul; do s=$( [ $tz = UTC ] && echo utc || echo ist ); duz kb1g-yk-eski-$s $tz python3 -I -B $KN/kb1g-eski-kirmizi.py $E1/$MC/model.py $ESKILER; echo "    çöküş: $(grep -c 'ÇÖKTÜ' "$O/kb1g-yk-eski-$s.txt")" | tee -a $O/ozet.txt; done; }
case "$1" in
eski) eski ;;
hizli)
  for tz in UTC Europe/Istanbul; do s=$( [ $tz = UTC ] && echo utc || echo ist )
    duz kb1g-yk-mut-$s $tz python3 -I -B $KN/kb1g-yeni-mutant.py $MC/model.py $S 443 466 469 475 476 482 483 487 499 500 501
  done
  eski
  duz kb1g-yk-g3 UTC python3 -I -B $KN/kb1g-g3.py $E1/$MC/model.py $MC/model.py $S $MC/uretici.py ;;
mut) duz kb1g-yk-tam-utc-p$2 UTC timeout -k 5 3600 python3 -I -B docs/kanit/2026-12-18/kb1f-tam-mutasyon.py $MC/model.py $S $MC/uretici.py $2 $3 ;;
*) echo "adım?"; exit 2 ;;
esac
