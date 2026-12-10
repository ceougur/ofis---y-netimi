#!/bin/bash
# 2.5.2 ana oturum — KTA-2 (e)-iv YENİDEN ÜRETİMİ s7-d'de (BM-KTA2-R (4), BM-KTAPOS-R (8): 'KTA-POS'ta ele alınmadı — 7. adımda yeniden üretilir'; ders 6).
# kc37-olc.mjs = s7-d ağacındaki docs/kanit/2026-12-10/kta2-e/kc37-olc.mjs.txt AYNEN (KTA-2 ajanının betiği). Düzen iv: F1 800 POS'la 30.12'de tahsil (K'de bankaya geçmemiş), tahsilat F1'e BAĞLI;
# K = 31.12 programın kendi devriyle (iki seçenek); ivB = aynısı ama tahsilat BAĞSIZ (denetim). İki TZ. Yük sarıcısıyla. Betik KOŞMADAN ÖNCE ana yedek dalına gönderilir.
D=/root/destek-ortam/ana-yedek/yedek-ana/d2/s7d/e-iv
R=${1:-/root/destek-ortam/ana-yk/s7c-ci}
OUT=$D/${2:-s7d}.jsonl
T=/root/destek-ortam/ana-eiv-tmp  # 10.12 BM-ORTAM-OOM: /dev/shm bellek grubuna sayılır, geçici klasör DİSKTE
mkdir -p "$T" || exit 1
: > "$OUT"
cd "$R" || exit 1
echo "$(date -u +%H:%M:%S) BAŞLA $R $(git -C "$R" log --oneline -1 | cut -c1-60) yük $(cut -d' ' -f1-3 /proc/loadavg)" | tee -a "$D/ozet.txt"
for tz in UTC Europe/Istanbul; do
  for spec in iv:borc-alacak iv:sadece-bakiye ivB:borc-alacak ivB:sadece-bakiye; do
    d=${spec%%:*}; o=${spec#*:}; b=""
    if [ "$d" = ivB ]; then d=iv; b=1; fi
    BAGSIZ=$b TZ=$tz TMPDIR=$T HUKUK_LICENSE_URL=http://127.0.0.1:9 ROOT=$R DUZEN=$d OPTION=$o YUK_KILIT_BEKLE=3600 timeout -k 5 300 bash /root/destek-ortam/yuk-kilit.sh node "$D/kc37-olc.mjs" 2>"$D/son-stderr.txt" | tail -1 > "$D/son.json"
    rc=${PIPESTATUS[0]}
    python3 -I -c "import json,sys; o=json.loads(open(sys.argv[1]).read() or '{}'); o['BAGSIZ']=bool(sys.argv[2]); o['rc']=int(sys.argv[3]); print(json.dumps(o,ensure_ascii=False))" "$D/son.json" "$b" "$rc" >> "$OUT" || echo "{\"hata\":\"çıktı okunamadı\",\"tz\":\"$tz\",\"spec\":\"$spec\",\"rc\":$rc}" >> "$OUT"
    echo "$(date -u +%H:%M:%S) $tz $spec rc $rc" | tee -a "$D/ozet.txt"
  done
done
rm -rf /root/destek-ortam/ana-eiv-tmp
echo "$(date -u +%H:%M:%S) BİTTİ" | tee -a "$D/ozet.txt"
