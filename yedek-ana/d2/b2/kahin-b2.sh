#!/bin/bash
# 10.12.2026 — B2 ağacı = birleşik 7244baf60 + KC-39 (a06d68e4d, --no-ff) + KC-39 koşucu eşlemesi (kart_tahsilat {yol: "pos"}) + yapım listesi (AYNI commit — YAPIM AŞAMASI LİSTESİ KURALI).
# Ana oturumun KC-39 yeniden koşusu (AKIŞ: ana oturum KENDİSİ koşar, iki TZ, eski kâhin kırmızısı kendi ayrı kopyasında + NEDENİ; ders 5, 6, 16, 38).
#   bash kahin-b2.sh oz          → (commit ÖNCESİ, birleşim yarım) cari öz test UTC + İST, muhasebe test_model UTC + İST, uret_beklenen --denetle, eski model kırmızısı (UTC + İST)
#   bash kahin-b2.sh mut         → (commit ÖNCESİ) muhasebe mutasyonu 375:460 UTC (yeni / değişen mutantlar; PARALEL=2 — yük)
#   bash kahin-b2.sh yapim       → (commit ÖNCESİ) YAPIM AŞAMASI listesinin yeniden üretimi (--yapim-asamasi-yaz, UTC) + önce / sonra kopyası
#   bash kahin-b2.sh UTC|Europe/Istanbul <commit>  → (commit SONRASI) kahin-defter + kahin-cari (deneme 2; çıktı klasörü sabit: KS39-1 ölçümü d94.program.json'dan)
#   bash kahin-b2.sh okuyan <TZ> <commit>          → kâhin klasörünü okuyan 4 test + kaynak tarayıcılar (ders 58)
#   bash kahin-b2.sh surucu <TZ> <commit>          → muhasebe sürücüsü (test:surucu-muhasebe)
# Süre sınırı ders 55: her çağrı ayrı arka plan işi. Kanıt bu klasörde (kanit/), ana yedek dalına (S-YEDEK-1).
ANA=/home/user/ofis---y-netimi
Y=/root/destek-ortam/ana-yedek
D=$Y/yedek-ana/d2/b2
KD=$D/kanit
A=/root/destek-ortam/ana-yk/b2
ESKI=/root/destek-ortam/ana-yk/kc39-eski
export HUKUK_LICENSE_URL=http://127.0.0.1:9
export TMPDIR=/root/destek-ortam/ana-yk/tmp-b2
mkdir -p "$KD" "$TMPDIR" || exit 1
OZ=$D/ozet.txt
yedekle() {
  ( cd "$Y" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add yedek-ana/d2/b2 && git commit -q -m "yedek-ana: B2 (birleşik + KC-39) — $1" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done' _ "$1" ) >> "$D/yedek.log" 2>&1
}
oncesi() {
  [ "$(git -C "$A" rev-parse --short=9 HEAD)" = 7244baf60 ] && [ "$(git -C "$A" rev-parse --short=9 MERGE_HEAD 2>/dev/null)" = a06d68e4d ] \
    || { echo "$(date -u +%H:%M:%S) B2 commit ÖNCESİ durumda DEĞİL (HEAD / MERGE_HEAD) — DUR" >> "$OZ"; exit 1; }
}
sonrasi() {
  [ -n "$1" ] && [ "$(git -C "$A" rev-parse --short=9 HEAD)" = "$1" ] && [ -z "$(git -C "$A" status --porcelain | grep -v '^?? node_modules$')" ] \
    || { echo "$(date -u +%H:%M:%S) B2 beklenen commit ($1) DEĞİL ya da ağaç kirli — DUR" >> "$OZ"; exit 1; }
}
kos() {
  local ad=$1 tz=$2 sn=$3; shift 3
  echo "$(date -u +%H:%M:%S) BAŞLA $ad (TZ=$tz) yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$OZ"
  ( cd "$A" && TZ=$tz KANIT_DIR="$KD" YUK_KILIT_BEKLE=3600 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 "$sn" node "$ANA/tools/kanit.mjs" kos "$ad" -- "$@" ) > "$D/$ad.out" 2>&1
  local r=$?
  echo "$(date -u +%H:%M:%S) BİTTİ $ad çıkış $r; $(tail -3 "$D/$ad.out" | tr '\n' ' ' | cut -c1-400)" >> "$OZ"
  yedekle "$ad çıkış $r"
}
case "$1" in
  oz)
    oncesi
    git -C "$A" diff HEAD --stat -- test/bagimsiz/cari/kos.mjs > "$D/kosucu-fark-stat.txt"
    kos b2-cari-oz-UTC UTC 1500 python3 -I -B test/bagimsiz/cari/oz-test.py
    kos b2-cari-oz-Europe_Istanbul Europe/Istanbul 1500 python3 -I -B test/bagimsiz/cari/oz-test.py
    kos b2-muh-model-UTC UTC 900 python3 -I -B test/bagimsiz/muhasebe/test_model.py
    kos b2-muh-model-Europe_Istanbul Europe/Istanbul 900 python3 -I -B test/bagimsiz/muhasebe/test_model.py
    kos b2-muh-uret-denetle UTC 900 python3 -I -B test/bagimsiz/muhasebe/uret_beklenen.py --denetle
    # Eski model: t252-s7-d'nin git archive kopyası (yalnız iki kâhin klasörü; ders 23) — ayrı klasörde, bir kez kurulur
    if [ ! -d "$ESKI/test/bagimsiz/cari" ]; then
      mkdir -p "$ESKI" && git -C "$ANA" archive t252-s7-d test/bagimsiz/cari test/bagimsiz/muhasebe | tar -x -C "$ESKI" || { echo "$(date -u +%H:%M:%S) eski kopya kurulamadı — DUR" >> "$OZ"; exit 1; }
    fi
    for tz in UTC Europe/Istanbul; do
      n=${tz//\//_}
      echo "$(date -u +%H:%M:%S) BAŞLA b2-eski-cari-$n" >> "$OZ"
      ( cd "$A" && TZ=$tz timeout -k 5 600 python3 -I -B docs/kanit/2026-12-10/kc39-arac-eski-cari.py "$ESKI/test/bagimsiz/cari" test/bagimsiz/cari/senaryolar ) > "$D/b2-eski-cari-$n.out" 2>&1
      echo "$(date -u +%H:%M:%S) BİTTİ b2-eski-cari-$n çıkış $?; $(tail -3 "$D/b2-eski-cari-$n.out" | tr '\n' ' ' | cut -c1-300)" >> "$OZ"
      echo "$(date -u +%H:%M:%S) BAŞLA b2-eski-muh-$n" >> "$OZ"
      ( cd "$A" && TZ=$tz timeout -k 5 600 python3 -I -B docs/kanit/2026-12-10/kc39-arac-eski-muh.py "$ESKI/test/bagimsiz/muhasebe" test/bagimsiz/muhasebe s191 s192 s193 s194 s195 s196 s197 ) > "$D/b2-eski-muh-$n.out" 2>&1
      echo "$(date -u +%H:%M:%S) BİTTİ b2-eski-muh-$n çıkış $?; $(tail -3 "$D/b2-eski-muh-$n.out" | tr '\n' ' ' | cut -c1-300)" >> "$OZ"
    done
    yedekle "eski model" ;;
  mut)
    oncesi
    kos b2-muh-mut-375-460-UTC UTC 2700 env MUTASYON_ARALIK=375:460 MUTASYON_HIZLI=1 MUTASYON_PARALEL=2 python3 -I -B test/bagimsiz/muhasebe/mutasyon.py ;;
  yapim)
    oncesi
    cp "$A/test/bagimsiz/cari/YAPIM-ASAMASI.json" "$D/yapim-once.json" || exit 1
    kos b2-yapim-yaz-UTC UTC 3000 node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs --yapim-asamasi-yaz
    cp "$A/test/bagimsiz/cari/YAPIM-ASAMASI.json" "$D/yapim-sonra.json" || exit 1
    git -C "$A" status -s > "$D/durum-yapim-sonrasi.txt"
    echo "$(date -u +%H:%M:%S) YAPIM: önce $(python3 -I -c 'import json,sys; print(len(json.load(open(sys.argv[1]))["kayitlar"]))' "$D/yapim-once.json") kayıt, sonra $(python3 -I -c 'import json,sys; print(len(json.load(open(sys.argv[1]))["kayitlar"]))' "$D/yapim-sonra.json") kayıt" >> "$OZ"
    yedekle "yapım listesi" ;;
  UTC|Europe/Istanbul)
    sonrasi "$2"
    n=${1//\//_}
    mkdir -p "$D/cikti-cari-$n" || exit 1
    kos b2-kahin-defter-$n "$1" 1200 npm run test:kahin-defter
    kos b2-kahin-cari-$n "$1" 3000 npm run test:kahin-cari -- --cikti "$D/cikti-cari-$n" ;;
  mut2)
    # 10.12.2026 23:20 — B2 commit'i yazıldıktan SONRA (mut 'oncesi' ister; dosyalar aynı): muhasebe mutasyonu 375:460 UTC (KC-39'un yeni / değişen mutantları)
    sonrasi "$2"
    kos b2-muh-mut-375-460-UTC UTC 2700 env MUTASYON_ARALIK=375:460 MUTASYON_HIZLI=1 MUTASYON_PARALEL=2 python3 -I -B test/bagimsiz/muhasebe/mutasyon.py ;;
  okuyan)
    [ -n "$2" ] || { echo "TZ ver" >> "$OZ"; exit 2; }
    sonrasi "$3"
    n=${2//\//_}
    kos b2-okuyan-$n "$2" 1800 node --test test/izt-izleyen-tur-250.test.mjs test/supheli-degersiz-s264-250.test.mjs test/supheli-degersiz-siniri-m2-251.test.mjs test/yapim-asamasi-kapisi.test.mjs test/platform-tasinabilirlik.test.mjs test/lisans-servisi-izolasyonu.test.mjs test/kanit-araci.test.mjs test/ci-kapi-listesi.test.mjs test/yazim-duzeni.test.mjs ;;
  surucu)
    [ -n "$2" ] || { echo "TZ ver" >> "$OZ"; exit 2; }
    sonrasi "$3"
    n=${2//\//_}
    kos b2-surucu-$n "$2" 6600 npm run test:surucu-muhasebe ;;
  *) echo "kullanım: oz | mut | mut2 <commit> | yapim | UTC|Europe/Istanbul <commit> | okuyan <TZ> <commit> | surucu <TZ> <commit>" >> "$OZ"; exit 2 ;;
esac
