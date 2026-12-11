#!/bin/bash
# 11.12.2026 ud4586e — ana oturumun BAĞIMSIZ mutant yeniden koşusu (ders 7 / 16; KANIT KURALI 3–4).
# Ajanın yedi mutantı (tanım: f7beac70c:docs/kanit/2026-12-11/ud4586e-mutantlar.py.txt — okundu) ana oturumun KENDİ
# kopyalarında (git archive, ders 23), ajanın kümesinden GENİŞ test kümesiyle (ud4586e + d + b + c + kaynak taraması = 75 test), UTC.
# 11.12 13:5x: ilk deneme durduruldu (kopya kanıt klasörüyle 1,4 GB) — kopyalar docs/kanit OLMADAN (119 MB; beş test dosyası docs/'u okumuyor, yalnız yorumlarında anıyor).
# Önce değiştirilmemiş denetim kopyası (m0) koşulur: 75/75 değilse mutant sonuçları geçersiz.
ANA=/home/user/ofis---y-netimi
B=/root/destek-ortam/ana-yk/mut-ud4586e
D=/root/destek-ortam/ana-yedek/yedek-ana/d2/ud4586e-yk/mut
C=f7beac70c
TESTS="test/ud4586e-kilit-kaydi-252.test.mjs test/ud4586d-kilit-degisimi-252.test.mjs test/ud4586b-iade-kart-252.test.mjs test/ud4586c-devirli-iade-252.test.mjs test/tyk-birlesik8-ekranlar-250.test.mjs"
mkdir -p "$B/tmp" "$D" || exit 1
OZ=$D/ozet.txt
git -C "$ANA" show $C:docs/kanit/2026-12-11/ud4586e-mutantlar.py.txt | sed "s#^B = \"/root/destek-ortam/ud4586e/mut-\"#B = \"$B/m-\"#" > "$D/mutantlar.py" || exit 1
grep -q "^B = \"$B/m-\"" "$D/mutantlar.py" || { echo "mutant betiğinde B değişmedi" | tee -a "$OZ"; exit 1; }
for m in 0 1 2 3 4 5 6 7; do
  k=$B/m-m$m
  if [ ! -d "$k" ]; then mkdir -p "$k" && git -C "$ANA" archive $C -- . ':(exclude)docs/kanit' | tar -x -C "$k" || exit 1; fi
  [ -e "$k/node_modules" ] || ln -s "$ANA/node_modules" "$k/node_modules" || exit 1
done
python3 -I "$D/mutantlar.py" > "$D/uygula.txt" 2>&1 || { cat "$D/uygula.txt" >> "$OZ"; exit 1; }
cat "$D/uygula.txt" >> "$OZ"
for m in 1 2 3 4 5 6 7; do
  cmp -s "$B/m-m0/server/routes/invoices.mjs" "$B/m-m$m/server/routes/invoices.mjs" && cmp -s "$B/m-m0/server/routes/plans.mjs" "$B/m-m$m/server/routes/plans.mjs" && { echo "m$m: kopyada değişiklik YOK" >> "$OZ"; exit 1; }
done
for m in 0 1 2 3 4 5 6 7; do
  echo "$(date -u +%H:%M:%S) BAŞLA m$m yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$OZ"
  ( cd "$B/m-m$m" && TZ=UTC HUKUK_LICENSE_URL=http://127.0.0.1:9 LANG=tr_TR.UTF-8 KANIT_DIR="$D" TMPDIR="$B/tmp" YUK_KILIT_BEKLE=3600 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 900 node "$ANA/tools/kanit.mjs" kos ud4586e-anamut-m$m -- node --test --test-concurrency=1 $TESTS ) > "$D/m$m.out" 2>&1
  r=$?
  echo "$(date -u +%H:%M:%S) BİTTİ m$m çıkış $r; $(grep -E '^\[kanit\]' "$D/m$m.out" | tail -1 | cut -c1-220)" >> "$OZ"
  grep -E '^not ok ' "$D/m$m.out" | head -8 | cut -c1-240 | sed 's/^/    /' >> "$OZ"
done
( cd /root/destek-ortam/ana-yedek && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add yedek-ana/d2/ud4586e-yk/mut && git commit -q -m "yedek-ana: ud4586e ana oturum mutant yeniden kosusu - ham cikti" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done' ) >> "$D/yedek.log" 2>&1
echo "$(date -u +%H:%M:%S) HEPSİ BİTTİ" >> "$OZ"
