# fark140.sh <ağaç> <aile:tohum:adet…>: düzeltilmiş çare (ağaç) ↔ önceki hazır düzeltme (f-*.json, 31b85fe8c) ↔ bugünkü ortak kod (e-*-asil.json) ↔ 136 öncesi (e-*-deneme.json); ölçü R1 / R2
B=/tmp/claude-0/s/464153500745/scratchpad/kabul258; G=$B/kurt/gs; A=$1; shift; D=/home/user/ofis---y-netimi/docs/devir/2.5.8-DEVAM/gider-sirasi/dizi.mjs; cd $G || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ=UTC TMPDIR=$G/tmp YOLLAR=""
for x in "$@"; do IFS=: read a t n <<< "$x"
bash /root/destek-ortam/yuk-kilit.sh node --no-warnings $D $A $t $n $a $G/h-$a-$t.json 0 > $G/h-$a-$t.txt 2>&1
python3 -I - $G $a-$t <<'P'
import json,os,sys
g,e=sys.argv[1:]; d=json.load(open(f"{g}/h-{e}.json"))
for ad,yol in (("önceki hazır",f"{g}/f-{e}.json"),("ortak",f"{g}/e-{e}-asil.json"),("136 öncesi",f"{g}/e-{e}-deneme.json")):
    if not os.path.exists(yol): print(e,ad,"yok"); continue
    s=dict(ayni=0,duz=0,boz=0,ayri=0); o=[]; hata=0; ik=[0,0,0]
    for a,b in zip(d,json.load(open(yol))):
        if a.get("hata") or b.get("hata"): hata+=1; continue
        if "ikiz" in a and "ikiz" in b: ik[2]+=len(a["ikiz"]); ik[0]+=sum(1 for z in b["ikiz"] if not z); ik[1]+=sum(1 for z in a["ikiz"] if not z)
        r=[x for x in (a.get("r1"),a.get("r2")) if x]
        k="ayni" if a["v"]==b["v"] else "duz" if a["v"] in r and b["v"] not in r else "boz" if b["v"] in r and a["v"] not in r else "ayri"
        s[k]+=1
        if k in("boz","ayri"): o.append((k,a["i"],b["v"],a["v"],a.get("r1"),a.get("r2")))
    print(e,"↔",ad,s,"hata",hata,"ikiz kopuk",ik,o[:5])
P
done
