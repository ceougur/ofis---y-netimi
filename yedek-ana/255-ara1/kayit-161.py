import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
def bir(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a[:90]); t=t.replace(a,b)
i=t.index('| kb-1, mb-1, kb-2, mb-2 |'); j=t.index('\n',i)
t=t[:i]+f"| kb-1, mb-1, kb-2, mb-2, ekler | cari ve muhasebe kâhini bakımı (kodu görmez) | ilk bakım BİTTİ (2b390193d, ff0b53021) · `kb-2` BİTTİ (6d722bb0c; 24.174 / 24.174 iki saat diliminde) · `mb-2` ana yanıtı hazır (474 / 474), mutantı sürüyor · küçük ek `kb-3` ÇALIŞIYOR ({T}); muhasebeninki `mb-2` bitince (`kahin-2-ek-muhasebe.md`) | ana oturumun koşuları; kâhin ↔ program karşılaştırması `para-2`, `para-3` birleşince |"+t[j:]
t+=f"""
- BM-255-KB-2 ({T} UTC 24.12.2026): `kb-2` (cari kâhini bakım 50) BİTTİ: dal claude/ajan-255-kb-2, 6d722bb0c; ileti `ana-yanit/kb-2.md`. BAĞIMSIZLIK: araç çağrıları tarandı (`kahin-bagimsiz.py`, 59 çağrı), program kodu / testi / iş listesi açılmamış. BAŞ MİMAR YANITLARI (hepsi eski karara ya da iki sürümde yürütülen bugünkü davranışa dayanır; kullanıcıya sorulmadı, gösterilir): kart geri yüklenirken borç arada azaldıysa kart geri gelmez (2.0.13'ten beri; 2.5.4 ve yeni kodda 409, cümlesi yol gösterir) · "ödenmiş taksit" üstünde ödeme olan taksittir (iki sürümde 0 / 300 / 200) · iki Mevcut Borç kartı + faturasız iade: S254 = C geçer, kâhin susar · Borçta Kalsın kartının borcu yalnız Yeniden Aç ile yeniden taksitlenir (L17, L24) · yeni kartın sınırı net borcu aşmaz · (h): A 300, C 400, bakiye 700, şüpheli 500, gecikmiş 200 (programda aynı, kilitli ve kilitsiz).
  KÜÇÜK EK (bakım 51, `kb-3`; metin 727a2637a, girdi a519372c5): S-255-33 = A ve bu yanıtlar. TOPLU KÂHİN BAKIMI kuralı: ek, ikinci bakım sürerken gelen kullanıcı kararı içindir; başka tur açılmaz.
  MUHASEBE: `mb-2`nin sorusu (fiyatsız ürüne iki farklı fiyattan giriş) S-255-28 = A'nın kendi cümlesinde: tarihçe SON fiyatlı giriş (kodda da öyle) → `mb-3` eki.
  ÇELİŞKİ DENETİMİ: S-255-22 = A, S-255-28 = A, S-255-33 = A, S-C5C-4 = A, SK-57 … SK-59 = A, S254 = C, S239 = A, KS38-3 = A, S181 = B okundu; aykırı yok.

- BM-255-SIRA ({T} UTC; BAŞ MİMAR KARARI): kâhin koşuları (iki uzun öz test, mutantlar) üç yerin ikisini tutunca kod yazan ajanlar 20 dakika bekledi. DÖNGÜ FRENİ (3) ("kâhin … koda dokunmayan ajanı bekletmez") gereği bekleyen kod koşuları öne alındı (`255-ara1/sira-one.sh`; süreç durdurulmaz, ek yer açılmaz); yeni kâhin ve göz ajanları koşularını ONCELIK=5 / 6 ile verir.
"""
open(K+p,'w',encoding='utf-8').write(t+'\n'); print('yazıldı',T)
