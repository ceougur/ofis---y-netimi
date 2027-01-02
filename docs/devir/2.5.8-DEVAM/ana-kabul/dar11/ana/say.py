import json,sys,collections
L=[json.loads(l) for f in sys.argv[1:] for l in open(f) if l.startswith("{")]
AG=[k for k in L[0] if k not in("t","ad","tip","N","iz")]
def grup(r):
    d=r["tip"].split(" ",1)[1]
    return "değişmez" if d=="değişmez" else "değişmiş"
for g in ("değişmez","değişmiş"):
    S=[r for r in L if grup(r)==g]
    print("==",g,len(S))
    for a in AG:
        ayni=sum(r[a]==r["N"] for r in S); fazla=sum(any(x>y+.5 for x,y in zip(r[a],r["N"])) for r in S); eksik=sum(any(x<y-.5 for x,y in zip(r[a],r["N"])) for r in S)
        fark=sum(abs(x-y) for r in S for x,y in zip(r[a],r["N"])); eskiyle=sum(r[a]==r.get("ESKI") for r in S)
        print(a.ljust(8),"doğruyla aynı",ayni,"| fazla gösteren",fazla,"| eksik gösteren",eksik,"| toplam fark",round(fark),"| 2.5.7 ile aynı",eskiyle)
