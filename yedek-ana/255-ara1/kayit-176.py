import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
a='- S-255-36 SORULACAK ('
assert t.count(a)==1; t=t.replace(a,'- S-255-36 **SORULDU 18:40, YANITLANDI 18:42 UTC 24.12.2026 = A** (kullanıcı, AYNEN: "A") (kayıt ')
satir='| fatura | '
i=t.index('\n'+satir)+1; j=t.index('\n',i)
t=t[:i]+"""| fatura | iptalde ters kayıt, finansman gideri, KDV dönem etiketi; Değersiz Alacak'ta KDV payı | `fatura-1` ve `fatura-2` BİRLEŞTİ; iptal ekranı 27 / 27 · KDV payının son turu (46e427aef) birleşik ağaçta; gözü `dk-son-5` BİTTİ (YÜKSEK yok) · S-255-36 = A (kullanıcı 18:42): kutunun yavaş yazmada kalkan işareti düzeltildi (688165a31), birleşiyor · Mutabakat uyarısının yazısı son hâliyle b759a64b8 | yalnız bu iki küçük farkın kontrolü, `para` gözleriyle birlikte |"""+t[j:]
t+=f"""

- BM-255-SORU-YANIT-13 ({T} UTC 24.12.2026; KULLANICI KARARI, AYNEN: "A"): S-255-36 = A → Değersiz Alacak penceresinde KDV payı kutusunun işareti, tarih yavaş yazılınca da durur; düzeltme 2.5.5'e girer (688165a31, dal claude/ajan-255-kdv-kutu-ana). Ailenin iki turu bitmişti; bu değişiklik kullanıcının izniyle ve YALNIZ bu davranış için. ÇELİŞKİ DENETİMİ: S-MMI-5 = A (kutu isteğe bağlı, işareti kullanıcı koyar) ile AYNI yönde; 'pay 0'a düşünce işaret kalkar' kuralı alandan çıkınca aynen uygulanır.
  KANIT: ekran senaryosu aday kodda tam (yeni adım 18b dahil), önceki kodda 18b kırmızı (işaret false); yedi hız ölçümü (0,18–2 sn) önceki kodda 0,75 ve üstünde kalkıyor, yeni kodda hepsinde duruyor.
- BM-255-YIL-DONUMU-TOHUM ({T} UTC): `mutabakat-yil-donumu` testinin 'Kabul' tohumu 39 → 88 (52 tohumda tek; test içi açıklama güncellendi). Program davranışı değişmedi, rastgele sıra değişti.
- BM-255-GUNLUK-KABUL-ESKI ({T} UTC): günlük iş setlerinin 21 hücresi (C1–C5, C9, C10, G1–G5, S1, S2 …) S-255-30 = A ile sürümden ÇIKAN davranışı bekliyordu (yanlış fiyatlı alış silinince ürün fiyatının geri dönmesi) → beklenti 2.5.4'teki davranışa çevrilir; program doğru.
"""
open(K+p,'w',encoding='utf-8').write(t+'\n'); print('yazıldı',T)
