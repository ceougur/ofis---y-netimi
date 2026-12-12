#!/bin/bash
# DK-H1 bulgularının ANA OTURUM yeniden üretimi (12.12.2026; ders 16): ajanın betikleri KENDİ klasörümde, kendi ağaçlarımda.
# H1-DK-1: BOLUM=A — yeni kod (d3e = t253-d3d + H1 + KB-2) ve v2.5.2 kodu (p0-eski = t253-taban).
# H1-DK-2: FAZ=1 v2.5.2 kodu (p0-eski) ile veri → kopya → FAZ=2 yeni kod (d3e) ile Gerçekleştir.
D=/root/destek-ortam/ana-yk/dkh1-yu
K=/root/destek-ortam/ana-yedek/yedek-ana/d3/dkh1-yu
S=/home/user/ofis---y-netimi/.claude/worktrees/agent-a68eb8c4e782f748f/docs/kanit/2026-12-12/dk-h1
[ -e $D/veri1 ] && { echo "veri1 zaten var"; exit 1; }
mkdir -p $D/tmp $D/veri1 || exit 1
cp $S/dar-h1.mjs $S/eski-veri.mjs $D/ || exit 1
sha256sum $D/dar-h1.mjs $D/eski-veri.mjs >> $K/ozet.txt
[ -e $D/node_modules ] || ln -s /home/user/ofis---y-netimi/node_modules $D/node_modules
export PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=$D/tmp
cd $D || exit 1
echo "$(date -u +%H:%M:%S) BAŞLA yük $(cut -d' ' -f1-3 /proc/loadavg) d3e $(git -C /root/destek-ortam/ana-yk/d3e rev-parse --short HEAD) p0-eski $(git -C /root/destek-ortam/ana-yk/p0-eski rev-parse --short HEAD)" >> $K/ozet.txt
DEPO=/root/destek-ortam/ana-yk/d3e BOLUM=A EKRAN=$D/ekran-A-yeni node dar-h1.mjs > $K/yu-A-yeni.txt 2>&1; echo "A yeni çıkış $?" >> $K/ozet.txt
DEPO=/root/destek-ortam/ana-yk/p0-eski BOLUM=A EKRAN=$D/ekran-A-eski node dar-h1.mjs > $K/yu-A-eski.txt 2>&1; echo "A eski (v2.5.2) çıkış $?" >> $K/ozet.txt
FAZ=1 DEPO=/root/destek-ortam/ana-yk/p0-eski VERI=$D/veri1 node eski-veri.mjs > $K/yu-faz1.txt 2>&1; echo "faz1 (v2.5.2) çıkış $?" >> $K/ozet.txt
cp -a $D/veri1 $D/veri2 || exit 1
FAZ=2 DEPO=/root/destek-ortam/ana-yk/d3e VERI=$D/veri2 EKRAN=$D/ekran-faz2 node eski-veri.mjs > $K/yu-faz2.txt 2>&1; echo "faz2 (yeni) çıkış $?" >> $K/ozet.txt
echo "$(date -u +%H:%M:%S) BİTTİ yük $(cut -d' ' -f1-3 /proc/loadavg)" >> $K/ozet.txt
