import sys,collections
def oku(f): return {tuple(l.split('|')[:2]):l.strip().split('|')[2:] for l in open(f,encoding='utf8') if l.count('|')==4}
t=collections.Counter()
for a,b in zip(sys.argv[1::2],sys.argv[2::2]):
    A,B=oku(a),oku(b); assert A.keys()==B.keys(),(len(A),len(B))
    def s(v): return 'sus' if v[2] else ('doğru' if abs(int(v[0])-int(v[1]))<=3 else 'ayrı')
    for k in A:
        t[(s(A[k]),s(B[k]))]+=1
        if s(B[k])=='ayrı' and s(A[k])!='ayrı' : print(a,k,A[k],B[k])
print({f'{x} → {y}':n for (x,y),n in sorted(t.items())})
