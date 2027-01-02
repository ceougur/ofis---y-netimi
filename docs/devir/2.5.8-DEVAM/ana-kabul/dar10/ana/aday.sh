# Birleşik aday (agac3: 139 kalanları + 140 + 141; ortak koda girmedi): sınamalar, model dizileri, rastgele diziler, güncelleme günü. Karşılaştırma: ortak kod (h-*.json, v-*/rapor4)
B=/tmp/claude-0/s/464153500745/scratchpad/kabul258; G=$B/kurt/gs; A=$G/agac3; Y="bash /root/destek-ortam/yuk-kilit.sh"; export HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=$G/tmp TZ=UTC; cd $A || exit 1
for f in gider-sirasi-258 gider-hakem-255 kalan-avans-258 kalan-alacak-258 kart-borcu-eski-surum-258 gider-alinan-para-255 gider-odemesi-255 gider-formu-255 gider-odemesi-toplu-255 gider-iade-257 gider-kilit-izi-255 gider-turu-255 gider-raporu-258 gider-fatura-uyari-258 avans-hatirlatma-255 devir-karsiliksiz-255 duzenle-korunur-254; do
[ -f test/$f.test.mjs ] || { echo "YOK $f"; continue; }
$Y timeout 900 node --no-warnings --test test/$f.test.mjs > $G/aday-$f.txt 2>&1; echo "$? $f $(grep -E '^# (tests|pass|fail)' $G/aday-$f.txt | tr '\n' ' ')"; done
for h in 1 2b 3 4; do $Y bash $G/hakem-kos.sh $A $G/hk$h.json aday$h; done
cat > $G/kars.py <<'P'
import json,sys
o,y=[json.load(open(f)) for f in sys.argv[1:3]]
s=dict(ayni=0,duz=0,boz=0,ayri=0); l=[]; ik=[0,0]
for a,b in zip(y,o):
    if a.get("hata") or b.get("hata"): s["hata"]=s.get("hata",0)+1; continue
    if "ikiz" in a and "ikiz" in b: ik[0]+=sum(1 for z in b["ikiz"] if not z); ik[1]+=sum(1 for z in a["ikiz"] if not z)
    r=[x for x in (a.get("r1"),a.get("r2")) if x]
    k="ayni" if a["v"]==b["v"] else "duz" if a["v"] in r and b["v"] not in r else "boz" if b["v"] in r and a["v"] not in r else "ayri"
    s[k]+=1
    if k!="ayni": l.append((k,a["i"],b["v"]["bakiye"],a["v"]["bakiye"],[x["bakiye"] for x in r]))
print(sys.argv[2].split("/")[-1],s,"ikiz kopuk önce/şimdi",ik,l)
P
for x in B:31:300 B:63:500 A:64:300 A:62:400; do IFS=: read a t n <<< "$x"
$Y env YOLLAR="" node --no-warnings /home/user/ofis---y-netimi/docs/devir/2.5.8-DEVAM/gider-sirasi/dizi.mjs $A $t $n $a $G/a-$a-$t.json 0 > $G/a-$a-$t.txt 2>&1; python3 -I $G/kars.py $G/h-$a-$t.json $G/a-$a-$t.json; done
