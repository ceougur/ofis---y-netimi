#!/bin/bash
# s181a / s181b sürücü senaryoları (iki TZ) — taban ve sen, ayrıntılı fark dosyalarıyla
export TMPDIR=/root/destek-ortam/g1/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9
for AD in taban sen; do
  if [ $AD = taban ]; then R=/root/destek-ortam/g1/eski; else R=/home/user/ofis---y-netimi/.claude/worktrees/agent-a3ca6cf092180ad48; fi
  cd $R || exit 1
  O=/root/destek-ortam/g1/out/s181/$AD
  mkdir -p $O
  bash /root/destek-ortam/yuk-kilit.sh node --disable-warning=ExperimentalWarning test/bagimsiz/muhasebe-surucu/kos.mjs --senaryo s181a-b17-excel-kartlari-tek-dosya-devirli,s181b-b17-excel-kartlari-tek-dosya-devirsiz --cikti $O > $O.log 2>&1
  echo "$AD çıkış $?"
done
