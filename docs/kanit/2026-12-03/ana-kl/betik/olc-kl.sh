#!/bin/bash
# 2.5.2 ana oturum — KİLİT PAKETİ (tur 1–3) + SÜRÜCÜ BAKIMI 7 BİRLEŞİMİ HIZ KABUL ÖLÇÜMÜ (ders 47, 52, 53 (a)).
# Kod kökleri: taban = /dev/shm/kl-hiz-taban (t252-dv-birlesim = f6f9f619'un git archive kopyası — çalışma dalının kodu, kilit tur 1–3 YOK),
#              yeni  = /dev/shm/sa-kl (t252-kl-sinama1 = 99178663).
# Veri: temiz-100k'nın her koşuda TAZE kopyası (ders 15); sıra taban → yeni, iki tur. Ayrıca kabul.sh (yazım + kart yolları) iki kökte.
# Kilit: `flock -x -w 3600` (yük koşuları beklesin — ders 52); kilit alınınca 90 sn sabit dinlenme (yük ortalamasının sönmesi — bekleme DÖNGÜSÜ değil),
# sonra yük TEK KEZ okunur: > 2 ise ölçüm GEÇERSİZ, yapılmaz (ders 50, 52).
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
D=$SP/k252-kl3
O=$D/olcum
VERI=$SP/ana-kabul/temiz-100k
TB=/dev/shm/kl-hiz-taban
YN=/dev/shm/sa-kl
ANA=/home/user/ofis---y-netimi
mkdir -p "$O"
if [ ! -e $TB ]; then
  mkdir $TB && git -C $ANA archive t252-dv-birlesim server client test tools package.json package-lock.json | tar -x -C $TB && ln -s $ANA/node_modules $TB/node_modules \
    || { echo "$(date -u +%H:%M) taban kopyası KURULAMADI" >> "$O/ADIMLAR.txt"; exit 1; }
fi
exec 9>"$SP/olcum.lock"
flock -x -w 3600 9 || { echo "$(date -u +%H:%M) kilit alınamadı (1 sa)" >> "$O/ADIMLAR.txt"; exit 1; }
sleep 90
yuk=$(cut -d' ' -f1 /proc/loadavg)
if ! awk -v y="$yuk" 'BEGIN{exit !(y <= 2.0)}'; then
  echo "$(date -u +%H:%M) yük $yuk > 2 — ölçüm GEÇERSİZ, yapılmadı (ders 52)" >> "$O/ADIMLAR.txt"; exit 2
fi
echo "$(date -u +%H:%M) ölçüm başladı · yük $(cat /proc/loadavg)" >> "$O/ADIMLAR.txt"
for tur in 1 2; do
  for v in taban yeni; do
    case $v in taban) R=$TB ;; yeni) R=$YN ;; esac
    rm -rf "$O/veri" && cp -a "$VERI" "$O/veri" || exit 1
    HUKUK_LICENSE_URL=http://127.0.0.1:9 timeout -k 5 1200 node --disable-warning=ExperimentalWarning "$D/olc-kl-252.mjs" "$R" "$O/veri" 5 > "$O/okuma-$v-$tur.txt" 2>&1
    echo "$(date -u +%H:%M) okuma $v tur $tur çıkış $? · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$O/ADIMLAR.txt"
  done
done
for v in taban yeni; do
  case $v in taban) R=$TB ;; yeni) R=$YN ;; esac
  timeout -k 5 2400 bash $SP/ana-kabul/betik/kabul.sh "$R" "$O/kabul-$v.txt"
  echo "$(date -u +%H:%M) kabul.sh $v çıkış $? · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$O/ADIMLAR.txt"
done
rm -rf "$O/veri"
echo "$(date -u +%H:%M) BITTI · yük $(cat /proc/loadavg)" >> "$O/ADIMLAR.txt"
