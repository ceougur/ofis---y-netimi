D=/root/destek-ortam/dk2-devir; cd $D/mut || exit 1; export TMPDIR=$D/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9
P=server/lib/devir/plan.mjs
for m in m0 m1 m2 m3 m4; do
  cp $D/plan.orj $P
  python3 -I - $m $P <<'PY' || exit 1
import sys
m,p=sys.argv[1:]; s=open(p).read(); o=s
R={'m1':('return `Devir: ${ITEM_LABELS[cls]} (${dayText(ownDayOf(item))})`;','return `Devir: ${ITEM_LABELS[cls]} (${dayText(item.date)})`;'),
'm2':('(kalemli || piece ? vade : ownDayOf(item))','(kalemli || piece ? vade : item.date)'),
'm3':('cmp(ownDayOf(a.item), ownDayOf(b.item))','cmp(a.item.date, b.item.date)'),
'm4':('"Alacak Yaz" : "Borç Yaz"} (${dayText(ownDayOf(item))})','"Alacak Yaz" : "Borç Yaz"} (${dayText(item.lineKind === "credit" ? item.date : ownDayOf(item))})')}
if m!='m0':
  a,b=R[m]; assert s.count(a)==1,m; s=s.replace(a,b); assert s!=o
open(p,'w').write(s)
PY
  YER_BEKLE=3000 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 300 node --no-warnings --test --test-name-pattern "K30" test/iki-kart-devir-254.test.mjs > $D/cikti/mut-$m.log 2>&1; c=$?
  echo "$m çıkış $c $(grep -E '^(ℹ|#) (tests|pass|fail) ' $D/cikti/mut-$m.log | tr '\n' ' ') $(grep -E '^\s*✖ \(K' $D/cikti/mut-$m.log | sort -u | cut -c1-40 | tr '\n' ' ')" >> $D/cikti/mut.txt
done
cp $D/plan.orj $P
