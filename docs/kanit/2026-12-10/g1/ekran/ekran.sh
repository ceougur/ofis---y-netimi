#!/bin/bash
# G1 ekran görüntüleri: taban ve sen, iki TZ (G1 dosyası). Çıktı /root/destek-ortam/g1/out/ekran/<ad>-<TZ>/ + pdftotext + Excel hücreleri (ekran-oku.py).
F=/home/user/ofis---y-netimi/.claude/worktrees/agent-a3ca6cf092180ad48/test/fixtures/kta2-g1/v249-g1-251.sqlite.gz
export PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=/root/destek-ortam/g1/tmp
for Z in UTC Europe/Istanbul; do
  ZE=$(echo $Z | tr / -)
  for AD in taban sen; do
    if [ $AD = taban ]; then KOD=/root/destek-ortam/g1/eski; else KOD=/home/user/ofis---y-netimi/.claude/worktrees/agent-a3ca6cf092180ad48; fi
    O=/root/destek-ortam/g1/out/ekran/$AD-$ZE
    rm -rf "$O"
    TZ=$Z timeout -k 5 900 node --disable-warning=ExperimentalWarning /root/destek-ortam/g1/bin/ekran-g1.mjs $KOD $F $O > /root/destek-ortam/g1/out/ekran/$AD-$ZE.log 2>&1
    echo "$AD $Z çıkış $?"
    for p in $O/*.pdf; do pdftotext -layout "$p" "${p%.pdf}.pdf.txt"; done
    python3 -I /root/destek-ortam/g1/bin/ekran-oku.py $O > $O/excel-hucreler.txt
  done
done
