import sys,json
d=sys.argv[1]; L=sys.argv[3:]; base=sys.argv[2]; T={}
for p in L:
  ad,yol=p.split("="); T[ad]=[json.loads(l[len(ad)+1:]) for l in open(f"{yol}/{base}-{ad}.txt") if l.startswith(ad+" {")]
A=L[0].split("=")[0]; say={}
for i,r in enumerate(T[A]):
  if "olcu" not in r: say["atlandı"]=say.get("atlandı",0)+1; continue
  v={a:(T[a][i].get("dugme") if i<len(T[a]) else None) for a in T}; assert all(T[a][i]["ad"]==r["ad"] for a in T if i<len(T[a]))
  for a in T:
    if v[a]!=r["olcu"]: say[a+" sapan"]=say.get(a+" sapan",0)+1
  if v[A]!=r["olcu"]:
    eski=[a for a in list(T)[1:] if v[a]==r["olcu"]]
    print("BOZULAN ("+",".join(eski)+" doğru)" if eski else "hepsi ayrı",r["ad"],"yeni",r.get("yeni"),"| olcu",r["olcu"],"acik",r["acik"],"bak",r["bakiye"],"|",v,"| c/o/f",r["credit"],r["owed"],r["offset"],"| son",r.get("sonAcik"),r.get("sonBakiye"))
print(base,len(T[A]),say)
