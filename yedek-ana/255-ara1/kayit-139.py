import os
T=os.environ['T']
p='/home/user/ofis---y-netimi/docs/devir/2.5.5-IS-LISTESI.md'; s=open(p,encoding='utf-8').read()
i=s.index('SORULACAK (14:07 UTC 24.12.2026; FREN SORUSU:')
s=s[:i]+f'SORULDU ({T} UTC 24.12.2026, turun son iletisinde; FREN SORUSU:'+s[i+len('SORULACAK (14:07 UTC 24.12.2026; FREN SORUSU:'):]
open(p,'w',encoding='utf-8').write(s); print('yazıldı',T)
