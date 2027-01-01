#!/bin/bash
# kos.sh <ad> <karışım> <devir> <tohumlar> <adet> [boy] [aylik]
N=/tmp/claude-0/s/464153500745/scratchpad/kod258/iki-yonlu-iade; W=/home/user/ofis---y-netimi/.claude/worktrees/agent-aa206d8bf41241a6b
export TMPDIR=$N/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ=${TZ:-UTC}; cd $N; cp $W/test/fixtures/iki-yonlu-rastgele-258.mjs taban/test/fixtures/
for i in 1 2 3 4 5 6 7 8 9 10; do y=$(cut -d' ' -f1 /proc/loadavg); [ "${y%.*}" -lt 6 ] && break; sleep 60; done
ad=$1; shift; ORNEK=$N/o-$ad.txt bash /root/destek-ortam/yuk-kilit.sh node --no-warnings kiyas.mjs $W $N/taban "$@" > $ad.txt 2>&1; echo "$ad çıkış $?"; grep dizi $ad.txt || tail -5 $ad.txt | cut -c1-900
sed -n '/==== BOZULAN/,/==== ayniModelDegil/p' o-$ad.txt | cut -c1-700 | head -${BAS:-18}
