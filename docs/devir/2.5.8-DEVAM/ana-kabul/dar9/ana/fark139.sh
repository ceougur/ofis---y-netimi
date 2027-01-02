# fark139.sh <aile:tohum:adet…>: sekizinci kontrolün üç düzeltmesi (birlesim3) ile ortak ağacın bugünkü kodu (rapor4, 4c991e449) aynı dizilerde; ölçü R1 / R2 (kutular eskiden yeniye konmuş hâl)
B=/tmp/claude-0/s/464153500745/scratchpad/kabul258; G=$B/kurt/gs; D=/home/user/ofis---y-netimi/docs/devir/2.5.8-DEVAM/gider-sirasi/dizi.mjs; cd $G || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ=UTC TMPDIR=$G/tmp YOLLAR=""
for x in "$@"; do IFS=: read a t n <<< "$x"
[ -s $G/e-$a-$t-asil.json ] || node --no-warnings $D $B/rapor4 $t $n $a $G/e-$a-$t-asil.json 0 > $G/e-$a-$t-asil.txt 2>&1
node --no-warnings $D $B/birlesim3 $t $n $a $G/f-$a-$t.json 0 > $G/f-$a-$t.txt 2>&1
python3 -I - $G $a-$t <<'P'
import json,sys
g,e=sys.argv[1:]; d=json.load(open(f"{g}/f-{e}.json")); y=json.load(open(f"{g}/e-{e}-asil.json"))
say=dict(ayni=0,duz=0,boz=0,ayri=0); ornek={"boz":[],"ayri":[]}; hata=0; ik=[0,0,0]
for a,b in zip(d,y):
    if a.get("hata") or b.get("hata"): hata+=1; continue
    if "ikiz" in a:
        ik[2]+=len(a["ikiz"]); ik[0]+=sum(1 for z in b["ikiz"] if not z); ik[1]+=sum(1 for z in a["ikiz"] if not z)
    if a["v"]==b["v"]: say["ayni"]+=1; continue
    r=[x for x in (a.get("r1"),a.get("r2")) if x]
    k="duz" if a["v"] in r and b["v"] not in r else "boz" if b["v"] in r and a["v"] not in r else "ayri"
    say[k]+=1
    if k in ornek: ornek[k].append((a["i"],b["v"],a["v"],a.get("r1"),a.get("r2")))
import os
if os.path.exists(f"{g}/e-{e}-deneme.json"):
    z=json.load(open(f"{g}/e-{e}-deneme.json")); s=dict(ayni=0,duz=0,boz=0,ayri=0); o=[]
    for a,b in zip(d,z):
        if a.get("hata") or b.get("hata"): continue
        r=[x for x in (a.get("r1"),a.get("r2")) if x]
        k="ayni" if a["v"]==b["v"] else "duz" if a["v"] in r and b["v"] not in r else "boz" if b["v"] in r and a["v"] not in r else "ayri"
        s[k]+=1
        if k=="boz": o.append((a["i"],b["v"],a["v"],a.get("r1"),a.get("r2")))
    print(e,"136 öncesine göre",s,o[:4])
print(e,"dizi",len(d),say,"hata",hata,"· ikiz kopuk bugün / düzeltilmiş / toplam",ik,{k:v[:4] for k,v in ornek.items()})
P
done
