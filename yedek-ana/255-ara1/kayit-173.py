import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
t+=f"""
- BM-255-UC-SAAT ({T} UTC 24.12.2026; KULLANICI 18:05:29 UTC, AYNEN: "3 saat yeni ajan başlatma") → 21:05:29 UTC'ye (00:05 TSİ) kadar HİÇBİR yeni ajan ve iş akışı açılmaz. Çalışan üç ajan (`kb-3`, `dk-son-5`, güvenlik işinin gözü) sürer. İş akışı wf_56f3f9bc-d0f DURDURULDU (18:06), çünkü yazan ajanlar bitince üç gözü kendiliğinden açacaktı; hiçbir göz açılmadı.
  `para-2` kendisi bitirdi (18:05:37; uç aaa74fe77, ana yanıtı `ana-yanit/para-2.md`). `para-3` raporunun son satırlarındaydı: kodu ve testleri yedek dalında (6357278f9); kalan koşusu (`is6.sh`: çek hücreleri iki saat diliminde, eski kod, üç mutant) sürüyor, raporu ana oturum tamamlar.
  BEKLEYEN GÖZLER (21:06 UTC'den sonra; zamanlayıcı kurulu): `dk-para2`, `dk-para3-hesap`, `dk-para3-ekran`; kart-ana düzeltmesi (aeab85e78) `para-3` gözlerinin kapsamına girer. Bu arada ana oturum kendi işini sürdürür: birleşim, kabul setleri, belge örnekleri, tam testin kırmızıları.
"""
open(K+p,'w',encoding='utf-8').write(t+'\n'); print('yazıldı',T)
