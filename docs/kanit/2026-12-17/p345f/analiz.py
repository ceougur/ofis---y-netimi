import json,sys
def fark(a,b):
    out=[]
    for k in ["dilim","cari","kartlar","takvim","geciken"]:
        if json.dumps(a[k],sort_keys=True)!=json.dumps(b[k],sort_keys=True): out.append(k)
    if sorted(f"{x['gun']} {x['tutar']}" for x in a["nakit"])!=sorted(f"{x['gun']} {x['tutar']}" for x in b["nakit"]): out.append("nakit")
    return out
for ad in sys.argv[1:]:
    print("=====",ad)
    try:
        d=json.load(open(f"/root/destek-ortam/p345f/dokum/{ad}.json"))
        s=d["s27"]
        for kod in s["devirsiz"]["hucre"]:
            f=fark(s["devirsiz"]["hucre"][kod],s["devirli"]["hucre"][kod])
            if f: print(" ana",kod,f,"devirsiz",s["devirsiz"]["hucre"][kod]["dilim"],s["devirsiz"]["hucre"][kod]["cari"],"devirli",s["devirli"]["hucre"][kod]["dilim"],s["devirli"]["hucre"][kod]["cari"])
    except Exception as e: print(" ana yok",e)
    try:
        p=json.load(open(f"/root/destek-ortam/p345f/dokum/{ad}-parcasiz.json"))
        for anah in ["p27","p27k"]:
            s=p[anah]
            for kod in s["devirsiz"]["hucre"]:
                a,b=s["devirsiz"]["hucre"][kod],s["devirli"]["hucre"][kod]
                f=fark(a,b)
                print(f" {anah}",kod,"FARK" if f else "aynı",f,"devirsiz",a["dilim"],a["cari"],[ (n,k["odenen"],k["kalan"]) for n,k in a["kartlar"].items()],"| devirli",b["dilim"],b["cari"],[(n,k["odenen"],k["kalan"]) for n,k in b["kartlar"].items()])
        s=p["p28"]
        for kod in s["hic"]["hucre"]:
            f=fark(s["hic"]["hucre"][kod],s["iki"]["hucre"][kod])
            if f: print(" 2028",kod,f,"hic",s["hic"]["hucre"][kod]["nakit"] if "nakit" in f else s["hic"]["hucre"][kod]["dilim"],"iki",s["iki"]["hucre"][kod]["nakit"] if "nakit" in f else s["iki"]["hucre"][kod]["dilim"])
    except Exception as e: print(" parcasiz yok",e)
