import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
oku=lambda p: open(K+p,encoding='utf-8').read()
def yaz(p,t): open(K+p,'w',encoding='utf-8').write(t)
p='2.5.5-IS-LISTESI.md'; t=oku(p).rstrip('\n')
t+=f"""
- BM-255-UZAKTA-2 ({T} UTC 24.12.2026; KULLANICI, AYNEN: "yaklaşık 2 saat ekran başında olmayacağım, bana sorun olursa 5 dk cevap vermezsem baş mimar kararını uygula"): 5 dk yetkisi yenilendi. Sınırları kullanıcıya aynı anda söylendi: para ve kapama kuralı, fren sorusu, ana dala birleştirme, yayın, canlı sisteme dağıtım ve müşteri bilgisi yetkinin DIŞINDA, yanıt beklenir. Yetkiyle uygulananlar burada "5 dk yetkisiyle" diye yazılır, kullanıcı dönünce (≈ 17:30 UTC) özetlenir."""+'\n'
yaz(p,t); print('yazıldı',T)
