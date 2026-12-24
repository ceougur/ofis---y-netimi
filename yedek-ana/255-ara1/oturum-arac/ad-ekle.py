import sys
p='/tmp/claude-0/s/464153500745/scratchpad/ana-yanit.py'
t=open(p,encoding='utf-8').read()
ek=''.join(f"'{k}':'{v}'," for k,v in (a.split('=') for a in sys.argv[1:]))
assert t.count("AD={'")==1
open(p,'w',encoding='utf-8').write(t.replace("AD={'","AD={"+ek+"'",1)); print(ek)
