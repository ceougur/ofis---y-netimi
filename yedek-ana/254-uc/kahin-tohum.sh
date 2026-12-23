#!/bin/bash
# kahin-tohum.sh <ağaç> <etiket> — Uzun Doğrulama'nın 'Kâhin cari/evrak (tohum 1–30 × 120 işlem)' adımının program ↔ kâhin bölümü yerelde (kâhinin kendi mutasyonu hariç, ~12 dk).
# Beklenen: 2.5.1'den beri kabul edilmiş 17 kayıt (GÖ: Y35-7 etiketi, G8) ve BAŞKA HİÇBİR ŞEY. Kayıtlar #6012'nin günlüğüyle tek tek karşılaştırılır.
A=$1; E=$2; D=/root/destek-ortam/254-hazirlik/kahin-tohum; O=$D/$E; mkdir -p "$O/tmp" || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=UTC YER_BEKLE=7000 ONCELIK=${ONCELIK:-6}
echo "$(date -u +%H:%M:%S) BAŞLADI $(git -C "$A" log -1 --format=%h)" > "$O/ozet.txt"
( cd "$A" && TMPDIR=$O/tmp KANIT_DIR=$O/kanit bash /root/destek-ortam/yuk-yer.sh timeout -k 5 5400 node tools/kanit.mjs kos kahin-tohum1-30 -- npm run test:kahin-cari -- --tohum 1-30 --islem 120 --mutasyonsuz ) > "$O/cikti.txt" 2>&1; C=$?
python3 -I - "$D/ud6012-kahin.log" "$O/cikti.txt" "$C" >> "$O/ozet.txt" <<'PY'
import io, re, sys
def oku(p):
    s = set()
    for l in io.open(p, encoding="utf-8", errors="replace"):
        i = l.find("✗ [")
        if i >= 0: s.add(re.sub(r"\s+", " ", l[i:].strip()))
    return s
e, y = oku(sys.argv[1]), oku(sys.argv[2]); t = io.open(sys.argv[2], encoding="utf-8", errors="replace").read()
print("çıkış", sys.argv[3]); [print(m[:260]) for m in re.findall(r"^ÖZET.*$|^\d+/\d+ denetim geçti.*$", t, re.M)]
print(f"kayıt: #6012 {len(e)} · bugün {len(y)} · ortak {len(e & y)} · FAZLA {len(y - e)} · eksik {len(e - y)}")
for x in sorted(y - e)[:20]: print("  FAZLA", x[:400])
for x in sorted(e - y)[:20]: print("  EKSİK", x[:200])
PY
echo "$(date -u +%H:%M:%S) BİTTİ" >> "$O/ozet.txt"; cat "$O/ozet.txt"
