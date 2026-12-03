#!/bin/bash
# 2.5.2 ana oturum — BİRLEŞİM (f): (1) kanıt sa-f'ye ('Kanıt:' commit'i), (2) çalışma dalına üç --no-ff birleşim (f8427f47, 2d80fe4b, kanıt),
# (3) kod sınananla birebir mi (docs dışı diff), (4) etiket t252-f-birlesim. Gönderim ve CI okuma ayrı adım. Ders 19: her adım '|| exit 1'.
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
D=$SP/k252-f
AG=/dev/shm/sa-f
ANA=/home/user/ofis---y-netimi
H=docs/kanit/2026-12-03/ana-f
[ "$(git -C $AG status --porcelain)" = "?? node_modules" ] || { echo "sa-f kirli"; git -C $AG status -s | head; exit 1; }
[ "$(git -C $AG rev-parse HEAD)" = "$(git -C $ANA rev-parse t252-f-sinama2)" ] || { echo "sa-f HEAD t252-f-sinama2 değil"; exit 1; }
[ -z "$(git -C $ANA status --porcelain --untracked-files=no)" ] || { echo "ana ağaç kirli"; exit 1; }
[ "$(git -C $ANA branch --show-current)" = "claude/epic-thompson-w0lc2l" ] || { echo "ana ağaç çalışma dalında değil"; exit 1; }
[ -e $AG/$H ] && { echo "$H zaten var"; exit 1; }
mkdir -p $AG/$H/kanit-araci $AG/$H/betik/soru-grup $AG/$H/olcum $AG/$H/konsol || exit 1
cp -p $D/kanit/2026-12-03/* $AG/$H/kanit-araci/ || exit 1
cp -p $D/kanit/ADIMLAR.txt $D/kanit/ders38-eski-kirmizi-nedenleri.txt $D/kanit/f-bmf1-mutasyon.txt $AG/$H/ || exit 1
cp -p $D/olcum/* $AG/$H/olcum/ || exit 1
cp -p $D/kosf.sh $D/kosf-kalan.sh $D/kosf-hiz.sh $D/bmf1-mut.py $D/canli-f.sh $D/ekran-f.sh $D/e2e-liste.py $D/e2e-parcalar.json $D/tarih-canli-tarama-f.mjs $D/tarih-secici-f.mjs $D/tarih-yazim-f.mjs $D/tarama-kaynak.mjs $D/f-birlesim.sh $AG/$H/betik/ || exit 1
cp -p $D/soru-grup/* $AG/$H/betik/soru-grup/ || exit 1
for f in $D/mut-d4c1-*.json; do cp -p $f $AG/$H/; done
for f in $D/kanit/*.konsol; do b=$(basename $f); if [ $(stat -c %s $f) -gt 100000 ]; then gzip -9 -c $f > $AG/$H/konsol/$b.gz || exit 1; else cp -p $f $AG/$H/konsol/$b || exit 1; fi; done
cp $D/OKU-BENI.md $AG/$H/OKU-BENI.md || exit 1
( cd $AG && find $H | grep -E '[<>:"|?*]|[ .]$' ) && { echo "Windows'ta açılmayan dosya adı"; exit 1; }
grep -rl --exclude=f-birlesim.sh -e 'imza-anahtari' -e 'BEGIN PRIVATE' $AG/$H && { echo "gizli içerik şüphesi"; exit 1; }
du -sh $AG/$H
git -C $AG add $H || exit 1
git -C $AG commit -q -F $D/msg-kanit.txt || exit 1
KANIT=$(git -C $AG rev-parse HEAD)
echo "kanıt commit'i $KANIT"
git -C $ANA merge --no-ff -q -F $D/msg-b1.txt f8427f47edab41b9e902f5eaac0f0414d7b6d633 || { echo "BİRLEŞİM 1 ÇAKIŞTI — elle bak"; exit 1; }
git -C $ANA merge --no-ff -q -F $D/msg-b2.txt 2d80fe4ba || { echo "BİRLEŞİM 2 ÇAKIŞTI — elle bak"; exit 1; }
git -C $ANA merge --no-ff -q -F $D/msg-b3.txt $KANIT || { echo "BİRLEŞİM 3 ÇAKIŞTI — elle bak"; exit 1; }
M=$(git -C $ANA rev-parse HEAD)
echo "birleşim $M"
if [ -n "$(git -C $ANA diff --name-only $M $KANIT -- . ':!docs')" ]; then echo "KOD SINANANDAN FARKLI:"; git -C $ANA diff --stat $M $KANIT -- . ':!docs'; exit 1; fi
echo "kod sınananla BİREBİR (docs dışı fark 0)"
git -C $ANA tag t252-f-birlesim $M || exit 1
git -C $ANA log --oneline -4 | cut -c1-160
