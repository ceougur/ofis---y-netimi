import sys
out=[];n=0
for l in open(sys.argv[1]).read().split('\n'):
    if l.startswith(' "'):
        n+=1
        if n<=4: out.append(l[:180])
    else:
        if n>4: out.append(f'  ... toplam {n}')
        n=0; out.append(l[:600])
print('\n'.join(out))
