# 139 (A3) ve 141 denemesinin ilk ölçümü: ilgili sınamalar + 800 rastgele dizi; karşılaştırma önceki hazır düzeltme (h-*.json yedeği)
B=/tmp/claude-0/s/464153500745/scratchpad/kabul258; cd $B/kurt/gs || exit 1
for x in B-31 B-63 A-64; do cp h-$x.json f-dene-$x.json; done
cd $B/kurt/gs/agac2 && export HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=$B/kurt/gs/tmp
for f in kalan-avans-258 gider-sirasi-258 gider-hakem-255; do TZ=UTC bash /root/destek-ortam/yuk-kilit.sh timeout 900 node --no-warnings --test test/$f.test.mjs > $B/kurt/gs/dene1-$f.txt 2>&1; echo "$? $f $(grep -E '^# (tests|pass|fail)' $B/kurt/gs/dene1-$f.txt | tr '\n' ' ')"; done
cd $B/kurt/gs && for x in B:31:300 B:63:500; do IFS=: read a t n <<< "$x"
bash /root/destek-ortam/yuk-kilit.sh env TZ=UTC YOLLAR="" node --no-warnings /home/user/ofis---y-netimi/docs/devir/2.5.8-DEVAM/gider-sirasi/dizi.mjs $B/kurt/gs/agac2 $t $n $a $B/kurt/gs/d1-$a-$t.json 0 > d1-$a-$t.txt 2>&1
python3 -I - f-dene-$a-$t.json d1-$a-$t.json <<'P'
import json,sys
o,y=[json.load(open(f)) for f in sys.argv[1:3]]
s=dict(ayni=0,duz=0,boz=0,ayri=0); l=[]
for a,b in zip(y,o):
    if a.get("hata") or b.get("hata"): continue
    r=[x for x in (a.get("r1"),a.get("r2")) if x]
    k="ayni" if a["v"]==b["v"] else "duz" if a["v"] in r and b["v"] not in r else "boz" if b["v"] in r and a["v"] not in r else "ayri"
    s[k]+=1
    if k!="ayni": l.append((k,a["i"],b["v"]["bakiye"],a["v"]["bakiye"],[x["bakiye"] for x in r]))
print(sys.argv[2],s,l[:12])
P
done
