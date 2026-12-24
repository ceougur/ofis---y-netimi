import os
p='/home/user/ofis---y-netimi/docs/devir/2.5.5-IS-LISTESI.md'; T=os.environ['T']; t=open(p,encoding='utf-8').read().rstrip('\n')
t+=f"""
- BM-255-UC-DURUM-SUZGECI ({T} UTC 24.12.2026; KULLANICI, AYNEN: "Bence bunlar uç durum sence değil mi?" → evet). BAŞ MİMAR ÇALIŞMA KURALI (2.5.5'in kalan bütün göz bulgularına uygulanır; `dk-kdv`, `dk-para2`, `dk-para3`, son inceleme): bulgu, etiketi YÜKSEK de olsa, önce ŞART SAYISIYLA elenir. Aynı müşteride dört ya da daha çok seyrek şart gerekiyorsa, müşterinin borcu ve Kasa doğruysa ve çıkış yolu varsa ÖNERİ düzeltme değil BİLİNEN SINIR'dır; yeni tur açılmaz. Göz etiketi etkiyi ölçer, sıklığı değil: kullanıcıya bulgu yazılırken kaç şart gerektiği de yazılır.
  ÇELİŞKİ DENETİMİ: SORU DÜZENİ ("Uç durum böyle kalsın"), 'SONRAKİ SÜRÜME BIRAK', DÖNGÜ FRENİ ile AYNI yönde; para sayısını, veriyi ya da deviri bozan bulgu bu elemeye GİRMEZ (ders 43 aynen).
"""
open(p,'w',encoding='utf-8').write(t+'\n'); print('yazıldı',T)
