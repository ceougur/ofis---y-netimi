K=/tmp/claude-0/s/464153500745/scratchpad/kod258/gider-sirasi; Y=/home/user/ofis---y-netimi/.claude/worktrees/agent-a4b6f0ef4a45b1119/docs/devir/2.5.8-DEVAM/gider-sirasi
export HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ=UTC TMPDIR=$K/out TARIH=1 YOLLAR=",1:kutu"
for x in "ortak 31" "ortak 32" "ortak 33" "taban 11" "taban 12" "taban 13"; do set -- $x; node --no-warnings $Y/dizi.mjs $K/$1 $2 600 B $K/out/kutu-$1-$2.json 0; echo "$x $?"; done
# yalnız kutu biçiminin dar denetimi
export GS_YOL=1 GS_TET=kutu; unset TARIH YOLLAR
for t in taban ortak; do node --no-warnings $Y/elle.mjs $K/$t > $K/out/kutu-elle-$t.txt 2>&1; echo "elle $t $?"; d=$K/out/kutu-kahin-$t; mkdir -p $d; (cd $K/$t; node --no-warnings test/bagimsiz/cari/kos.mjs test/bagimsiz/cari/senaryolar/gp*.json --mutasyonsuz --cikti $d > $d.txt 2>&1; echo "kahin $t $? $(tail -1 $d.txt)"); B=$K bash $K/komsu.sh $t; done
echo BITTI-KUTU
