#!/bin/bash
# 2.5.3 MM-İ H-1 ana oturum yeniden üretimi: v2.5.2 kodu (t253-taban = /root/destek-ortam/ana-yk/p0-eski) + MM verisi veri1'in TAZE kopyası; sunucu yalnız bu betiğin pid'iyle kapatılır.
# Parola ortam değişkeninden (PAROLA) — dosyaya yazılmaz. Kullanım: PAROLA=<test parolası> bash h1-kos.sh
K=/root/destek-ortam/ana-yk/p0-eski; O=/root/destek-ortam/ana-yedek/yedek-ana/d3/h1; V=/root/destek-ortam/ana-yk/h1-veri
[ "$(git -C $K rev-parse HEAD)" = "$(git -C $K rev-parse t253-taban)" ] || { echo "kod t253-taban değil"; exit 1; }
[ -n "$PAROLA" ] || { echo "PAROLA yok"; exit 1; }
rm -rf "$V" && mkdir -p "$V" && cp -a /root/destek-ortam/mmi/veri1/. "$V/" || exit 1
SAAT=2026-03-20T09:00:00+03:00
( cd /root/destek-ortam && HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ=Europe/Istanbul KOD=$K node /root/destek-ortam/mmi/arac/baslat.mjs --veri "$V" --port 47113 --saat $SAAT > $O/sunucu.log 2>&1 ) &
SP=$!
for i in $(seq 1 60); do grep -q HAZIR $O/sunucu.log && break; sleep 1; done
grep -q HAZIR $O/sunucu.log || { echo "sunucu açılmadı"; kill $SP; exit 1; }
URL=http://127.0.0.1:47113 SAAT=$SAAT PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 timeout 300 node $O/h1-yu.mjs $O > $O/h1-yu.out 2>&1; echo "betik çıkış $?" >> $O/h1-yu.out
pkill_pid() { local p; for p in $(pgrep -P $1); do kill $p 2>/dev/null; done; kill $1 2>/dev/null; }
pkill_pid $SP; sleep 2
python3 -I - "$V/data/destekofis.sqlite" >> $O/h1-yu.out <<'PY'
import sqlite3, sys
c = sqlite3.connect(f"file:{sys.argv[1]}?mode=ro", uri=True)
r = list(c.execute("select event_id, seq, role, gl, side, try_minor from bank_lines where event_id in (select event_id from bank_lines where try_minor = 123456) order by event_id, seq"))
print("VERİ TABANI (1.234,56 TL'lik kaydın satırları):"); [print("  ", x) for x in r]
v = list(c.execute("select v.id, v.date, v.type, l.account, l.debit_minor, l.credit_minor from ledger_vouchers v join ledger_voucher_lines l on l.voucher_id = v.id where l.debit_minor = 123456 or l.credit_minor = 123456"))
print("MUHASEBE FİŞİ:"); [print("  ", x) for x in v]
PY
