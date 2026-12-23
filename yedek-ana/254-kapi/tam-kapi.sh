#!/bin/bash
# 2.5.4 PARA turlarının kapısı (DÖNGÜ FRENİ: her turdan sonra BİR tam npm test). Kullanım: para-kapi.sh <commit> <etiket> <komsu|kahin|kahin-hepsi|tam> [komşu listesi dosyası]
# kahin-hepsi: GitHub kapısının (ci.yml) programa bakan bütün kâhin adımları, aynı komutlarla (iki mutasyon adımı hariç: onlar programı değil kâhinin kendisini sınar).
# tam-ist: aynı tam test İstanbul saatiyle (D BM-254-IKI-SAAT). Gün dönümü (ders 22): UTC koşusu 00:00 UTC'yi, İstanbul koşusu 21:00 UTC'yi geçmez; geçerse sonuç GEÇERSİZ yazılır.
# Kendi temiz ağacında koşar (para254-kapi; commit'e geçirilir). Yük: yuk-yer.sh (ajanlarla ortak 3 yer). Özet: $D/ozet-<etiket>.txt
C=$1; E=$2; IS=$3; LISTE=$4; ANA=/home/user/ofis---y-netimi; W=/root/destek-ortam/ana-yk/para254-kapi; D=/root/destek-ortam/ana-yk/para254-tmp/kapi/$E; KD=$D/kanit; mkdir -p "$KD" || exit 1
OZ=$D/ozet-$E.txt; P=${P:-2}
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 NODE_NO_WARNINGS=1
[ -d "$W" ] || { git -C "$ANA" worktree add -q --no-checkout --detach "$W" "$C" && git -C "$W" sparse-checkout set --no-cone '/*' '!/docs/kanit/' && git -C "$W" checkout -q || exit 1; ln -s "$ANA/node_modules" "$W/node_modules"; }
exec 9>/root/destek-ortam/para-kapi.lock; flock -n 9 || { echo "başka bir para kapısı koşuyor — DUR"; exit 1; }
[ -z "$(git -C "$W" status --porcelain | grep -v node_modules)" ] || { echo "kapı ağacı temiz değil — DUR"; exit 1; }
git -C "$W" checkout -q --detach "$C" || exit 1
GUN=$( [ "$IS" = tam-ist ] && TZ=Europe/Istanbul date +%F || TZ=UTC date +%F ); TAM=$(git -C "$W" rev-parse HEAD); echo "$(date -u +%H:%M:%S) $IS BAŞLADI ${TAM:0:9} P $P yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$OZ"
kos() { local ad=$1 tz=$2 sn=$3; shift 3; local t=$D/tmp-$ad; mkdir -p "$t"
  ( cd "$W" && TMPDIR=$t TZ=$tz KANIT_DIR="$KD" YER_BEKLE=7000 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 "$sn" node "$ANA/tools/kanit.mjs" kos "$ad" -- "$@" ) > "$D/$ad.out" 2>&1; local r=$?
  echo "$(date -u +%H:%M:%S) $ad çıkış $r · $(grep -E '^\[kanit\]' "$D/$ad.out" | tail -1 | cut -c1-220)" >> "$OZ"; [ "$r" = 0 ] && rm -rf "$t"; }
yer_bekle() { while [ "$(jobs -rp | wc -l)" -ge "$P" ]; do wait -n; done; }
parca() { local on=$1 tz=$2 l=$3 n=$((P * 2)); split -n r/$n -d "$l" "$D/$on-liste-"; for f in "$D/$on-liste-"??; do yer_bekle; kos "$on-p${f##*-}" "$tz" 6600 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 $(cat "$f") & done; wait; }
case $IS in
  komsu) parca komsu Europe/Istanbul "$LISTE" ;;
  tam|tam-ist) TZK=UTC; [ "$IS" = tam-ist ] && TZK=Europe/Istanbul; exec 8>/root/destek-ortam/tam-npm-test.lock; flock -n 8 || { echo "tam npm test kilidi DOLU" | tee -a "$OZ"; exit 1; }
    ( cd "$W" && find test -name '*.test.mjs' -not -path '*/node_modules/*' | LC_ALL=C sort ) > "$D/tum.txt"; echo "    $(wc -l < "$D/tum.txt") dosya" >> "$OZ"; parca "$IS" "$TZK" "$D/tum.txt" ;;
  kahin) kos kahin-cari UTC 5400 node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs & yer_bekle; kos kahin-defter UTC 1800 node --disable-warning=ExperimentalWarning test/bagimsiz/defter/kos.mjs & wait
    for f in kahin-cari kahin-defter; do echo "    == $f"; grep -hE 'denetim|bilinen|BULGU|fark|geçti' "$D/$f.out" | grep -v '^\[kanit\]' | tail -4 | cut -c1-240; done >> "$OZ" ;;
  kahin-hepsi)
    kos kahin-cari UTC 5400 npm run test:kahin-cari & yer_bekle
    kos kahin-defter UTC 1800 npm run test:kahin-defter & yer_bekle
    kos kahin-tutar UTC 1800 npm run test:kahin-tutar & yer_bekle
    kos kahin-ebelge-model UTC 1800 python3 test/bagimsiz/ebelge/test_model.py & yer_bekle
    kos kahin-ebelge-senaryo UTC 3600 npm run test:kahin-ebelge -- --senaryo test/bagimsiz/ebelge/senaryolar --ux15 acik & yer_bekle
    kos kahin-muhasebe-model UTC 1800 python3 test/bagimsiz/muhasebe/test_model.py & yer_bekle
    kos kahin-maliyet UTC 3600 npm run test:kahin-maliyet & yer_bekle
    kos kahin-mobil-yazma UTC 3600 npm run test:kahin-mobil-yazma -- --haric E02-es-havale-pos-mobil,E02-es-havale-pos-masaustu & wait ;;
esac
python3 -I - "$KD" "${IS%-hepsi}" "$TAM" >> "$OZ" <<'PY'
import json, os, sys
kd, onek, tam = sys.argv[1:4]; top = dict.fromkeys(('toplam','gecen','basarisiz','iptal','atlanan'), 0)
for kok, _, fs in sorted(os.walk(kd)):
    for f in sorted(fs):
        if f.startswith(onek) and f.endswith('.json'):
            d = json.load(open(os.path.join(kok, f), encoding='utf-8')); o = d.get('ozet') or {}
            if d.get('commit') != tam: continue
            print(f"    {f[:-5]:30s} {d.get('hukum')} · çıkış {d.get('cikis_kodu')} · {o.get('gecen')}/{o.get('toplam')} · kırmızı {o.get('basarisiz')} · atlanan {o.get('atlanan')} · {d.get('sure_sn')} sn")
            for t in (d.get('basarisiz_testler') or [])[:20]: print(f"        KIRMIZI: {str(t)[:230]}")
            for k in top:
                if isinstance(o.get(k), int): top[k] += o[k]
print(f"    TOPLAM {onek}: {top['gecen']}/{top['toplam']} · kırmızı {top['basarisiz']} · iptal {top['iptal']} · atlanan {top['atlanan']}")
PY
case $IS in tam|tam-ist) [ "$(TZ=$TZK date +%F)" = "$GUN" ] || echo "    GEÇERSİZ: koşu kendi saat diliminde gün dönümünü geçti (ders 22)" >> "$OZ";; esac
echo "$(date -u +%H:%M:%S) $IS BİTTİ yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$OZ"; tail -40 "$OZ"
