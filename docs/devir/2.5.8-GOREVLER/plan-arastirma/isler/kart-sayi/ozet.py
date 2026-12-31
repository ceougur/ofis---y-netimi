import json
def J(e,t): return json.load(open(f"fi-{e}-{t}.json"))
def topla(ad,A,B,T):
    n=at=0; d={f:[0,0,[]] for f in("kalan","gec","kart")}; tam=[]; tut=0; rest=[]; ka=0; ga=0
    for t in T:
        a,b=J(A,t),J(B,t)
        for k in a:
            if "atla" in a[k] or "atla" in b[k]: at+=1; continue
            n+=1; ka+=a[k]["kalan"]; ga+=a[k]["gec"]
            for f in d:
                d[f][0]+= a[k][f] and not b[k][f]
                if b[k][f] and not a[k][f]: d[f][1]+=1; d[f][2].append(f"{t}/{k}")
            if (a[k]["gecT"],a[k]["kartT"])!=(b[k]["gecT"],b[k]["kartT"]): tam.append((f"{t}/{k}",a[k]["bak"]))
            if b[k]["kalan"] or b[k]["gec"]: rest.append(f"{t}/{k}")
    print(ad,"ölçülen",n,"atlanan",at,"bugün kalan/gec sorunlu",ka,ga,d,"tam değişen",len(tam),"alacaklı",sum(b<=0 for _,b in tam),"| kalan",rest if len(rest)<9 else len(rest))
topla("ana","bugun","yL",[2,11,12,13,14,15,101,102,103])
topla("karttan","kopyab","kopyat",[201,202]); topla("karttan+A","kopyab","kopyak",[201,202]); topla("kartsız","kkopyab","kkopyat",[301,302])
