import sys,re
# uc-kars.py <yeni> <önceki>: aynı satır no; düzelen / bozulan / ikisi de ayrı
def oku(p):
    d={}
    for s in open(p,encoding="utf-8"):
        a=s.rstrip("\n").split("\t")
        if len(a)>5 and a[0].isdigit(): d[int(a[0])]=a
    return d
y,o=oku(sys.argv[1]),oku(sys.argv[2])
g=lambda a:a[3]=="="
ort=sorted(set(y)&set(o)); print("ortak",len(ort),"| yeni fark",sum(not g(y[i]) for i in ort),"| önceki fark",sum(not g(o[i]) for i in ort),"| düzelen",sum(g(y[i]) and not g(o[i]) for i in ort),"| BOZULAN",sum(not g(y[i]) and g(o[i]) for i in ort))
for i in ort:
    if not g(y[i]): print(" ",i,"yeni",y[i][1],"önceki",o[i][1],"doğru",y[i][2],"BOZULAN" if g(o[i]) else ("aynı" if y[i][1]==o[i][1] else "ayrı"),"|",y[i][-1][:330])
