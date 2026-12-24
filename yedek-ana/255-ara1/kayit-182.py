import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
t+=f"""
- 5 DK YETKİSİ YENİLENDİ (20:55 UTC 24.12.2026; KULLANICI, AYNEN: "Ekran başında olmadığım sürede soruna 5 dk içinde cevap vermezsem baş mimar kararını, önerini uygula"). SINIRLAR CLAUDE.md'deki gibi: master birleştirmesi, yayın, canlı Supabase / DNS / Cloudflare, müşteri / kimlik bilgisi, para / kapama kuralı (ders 43) ve fren sorusu yetkiye GİRMEZ; uygulananlar dönüşte özetlenir.
"""
open(K+p,'w',encoding='utf-8').write(t+'\n'); print('yazıldı',T)
