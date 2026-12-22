# dk-d1b3 ORTA-1'in kendisi: v2.5.3'ün devriyle devredilmiş dosya (vm) ve devirsiz eşi (nm), denetçinin betikleriyle, birleşik programda.
D=/root/destek-ortam/dk-d1b3; O=/root/destek-ortam/254-hazirlik/orta1; T=$O/tmp; mkdir -p $T
export TMPDIR=$T HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ=Europe/Istanbul NODE_NO_WARNINGS=1 REPO=/root/destek-ortam/ana-yk/birlesik-254 SON=geri; cd $REPO || exit 1
for v in v1 n1; do VERI=$D/$v PLAN=$D/betik/planA.mjs CO=$(python3 -I -c "import json;print(json.load(open('$D/$v/O.json'))['company'])") CIKTI=$O/a1-$v.json bash /root/destek-ortam/yuk-yer.sh timeout -k 5 150 node $D/betik/a1.mjs > $O/a1-$v.log 2>&1; echo "$v çıkış $?"; done
python3 -I - <<'PY'
import json
O="/root/destek-ortam/254-hazirlik/orta1/"
a,b=json.load(open(O+"a1-v1.json")),json.load(open(O+"a1-n1.json"))
for ad in a["asama"]:
    x,y=a["asama"][ad],b["asama"].get(ad)
    for no in x["out"]:
        p=x["out"][no]; q=(y or {"out":{}})["out"].get(no)
        print(ad,no,"| devirli",p["s"],"açık [",p["acik"],"] bağ",p.get("bag"),"kalem",p.get("kalem"),"mutabakat",len(x["kir"]),"| devirsiz",q and q["s"],"açık [",q and q["acik"],"]", "" if q and (p["s"],p["acik"])==(q["s"],q["acik"]) else "<<< FARK")
PY
