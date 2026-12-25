import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
t+=f"""
- S-255-42 = A (KULLANICI {T} UTC 25.12.2026, AYNEN: "A"; sorulan: "Görüşme Notu, Stoktan Satış ve iade alacağı düzeltmeleri 2.5.5'e girsin mi: A mı, B mi?"; A = üçü de girsin): hazır yama adaya alındı, birleşik ağacın ucu 8499a3f30 (dal claude/ajan-255-aday-ana). Tam test (a14-ist) ve tek dar kontrol (dk-inceleme-1) bu kodda koşuyor. Yeni kod girmez; yalnız dar kontrolün yeniden üretilmiş YÜKSEK / ORTA bulgusu düzeltilir.
- 2.5.6 LİSTESİNE (kendi gözden geçirmem): alış faturasına Düzenle ile sonradan eklenen CİRO evrakın cari satırı faturanın ilk yazanını taşıyor (çekte düzeltildi; ciroda para sayısı değişmez, yalnız satırın yazanı).
"""
open(K+p,'w',encoding='utf-8').write(t+'\n'); print('yazıldı',T)
