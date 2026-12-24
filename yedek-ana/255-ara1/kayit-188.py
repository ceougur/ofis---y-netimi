import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
t+=f"""
- BM-255-GOZLER-4 ({T} UTC 24.12.2026): son düzeltme turunun farkına (84b0e6e35..a3a095fce) iki yeni dar kontrol başladı: `dk-gider-2` (Gider Ödemesi'nin borç sırası; para çekirdeği) ve `dk-devir-2` (Excel'den yüklenmiş evrak, ciro edilmiş çekin karşılıksızı, kâr aktarımı, makbuz / ekstre, uyarı yazısı). Metinler `dk-son7-uret.py`'den.
"""
open(K+p,'w',encoding='utf-8').write(t+'\n'); print('yazıldı',T)
