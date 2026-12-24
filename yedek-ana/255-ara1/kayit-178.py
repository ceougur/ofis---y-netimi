import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
t+=f"""

- KULLANICI ({T} UTC 24.12.2026, AYNEN: "Cari kahini küçük ek ajanı 2 saatten fazladır çalışıyor. Bu nasıl bir küçük ekmiş bu kadar uzun sürüyor?") → ajanın kaydından okundu: işi 27 dakikada bitmişti (16:53 → 17:20), sonra bir saatten uzun koşu sırası bekledi (ana oturumun tam testi ve kabul setleri öndeydi); öz testin ilk koşusu modelde gerçek bir eksik buldu (d62), düzeltti, baştan başlattı. HATA ANA OTURUMDA: 'ana yanıt gelince kalan uzun doğrulama kesilir' (CLAUDE.md, ÖZ ELEŞTİRİ (3)) uygulanmadı. Yapılan: kapsam daraltıldı (UTC koşusu bitince rapor; İstanbul koşusu ana oturumda); yeni göz metinlerine 'SIRA İÇİN BEKLEME' kuralı girdi. Bundan sonra her bildirimde ana yanıtı hazır olup yalnız sıra bekleyen ajan aranır ve kesilir.
- BM-255-BELGE-PARA ({T} UTC): sürüm belgesi, sürüm notu ve kılavuzun taksit bölümü `para-2` / `para-3` / kart eklerine göre yazıldı (22d8f3e4e, dal claude/ajan-255-aday-ana; `taslak/PARA-BELGE.md` GEÇTİ). Örnekler iki sürümde yürütüldü (`255-ara1/belge-ornek2.mjs`, `-3`, `-4`): 900 / 100 → 800; mahsup 110 → 590; sınır 600; bu yıl kapatılmış kart → Yeniden Aç, Otomatik Dağıt 5 × 140; bölünmemiş kalan Otomatik Dağıt ile düzelir (550). BİLİNEN SINIRLAR'a H34, bölünmemiş kalan, geçen yıl kapatılmış kart yazıldı; KDV payının susma satırı genişletildi (oran aynıyken de olabiliyor). PDF denetimi 39 / 39; metin denetiminin tek kırmızısı yeni madde başıydı ("Kartın kutuları"), listeye eklendi, yeniden koşulacak.
- BM-255-GOZ-METIN-4 ({T} UTC): 21:06 UTC'de başlayacak dört göz: `dk-para2`, `dk-para3-hesap`, `dk-para3-ekran`, `dk-son-6` (kutu + uyarı yazısı); üreten `dk-para-uret-2.py`. Birleşik ağaç 22d8f3e4e, önceki kod `t255-birlesim-6`. Ek hücreler (L27–L31, BOS) elle yazılıp programda denendi: ilk yazdığım L27'nin sayısı YANLIŞTI (karta girmemiş borç varken indirim önce onu kapatır), düzeltildi. Belge satırlarının programla aynı olduğu da göz iddiası yapıldı (B1).
- BM-255-KAPI-GOZ ({T} UTC): ayrı güvenlik işinin beş küçük notu değerlendirildi; dördü yalnız bu makinede düzeltiliyor, biri BİLİNEN SINIR (ayrıntı özel klasörde). Kullanıcıya soru yok; canlıya alma günü ayrıca onayla.
"""
open(K+p,'w',encoding='utf-8').write(t+'\n')
p='2.5.5-DEVAM/taslak/PARA-BELGE.md'; t=open(K+p,encoding='utf-8').read()
if not t.startswith('GEÇTİ'): open(K+p,'w',encoding='utf-8').write(f'GEÇTİ ({T} UTC 24.12.2026): satırlar 22d8f3e4e ile sürüm belgesine ve kılavuza işlendi; son metin orada.\n\n'+t)
print('yazıldı',T)
