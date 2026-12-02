#!/usr/bin/env python3
# 2.5.2 KDV-7 — KDV Özeti küçük tur 7 (2.5.1 aday dar kontrolünün ORTA-1'i = S-DKA-1, öneri A + aynı modülün iki DÜŞÜK'ü) görev metni.
# Bulgu ve kullanıcı kararı 2.5.1 iş listesinden AYNEN çekilir. Ana oturum, 02.12.2026. Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/kdv7-uret.py
ANA = '/home/user/ofis---y-netimi'
exec(open(ANA + '/docs/devir/2.5.2-DEVAM/ortak.py', encoding='utf-8').read())
IS = open(ANA + '/docs/2.5.1-IS-LISTESI.md', encoding='utf-8').read()

def satir(anahtar, metin):
    i = metin.find(anahtar); assert i >= 0, anahtar
    assert metin.find(anahtar, i + 1) < 0, 'tekil değil: ' + anahtar
    b = metin.rfind('\n', 0, i) + 1; e = metin.find('\n', i)
    return metin[b:e].strip()

def parca(anahtar, bas, son, metin):
    s = satir(anahtar, metin); a = s.find(bas); assert a >= 0, bas
    b = s.find(son, a) if son else len(s); assert b > a, son
    return s[a:b].strip()

K = '(28.11 17:30 UTC; aday tek dar kontrolü'
KARAR = parca(K, 'KULLANICI KARARIYLA SONRAKİ SÜRÜME', ') ORTA-1', IS)
ORTA1 = parca(K, 'ORTA-1 = S-DKA-1', ' ORTA-2 = S-DKA-2', IS)
DUSUK = parca(K, 'DÜŞÜK (20.11 kuralı + durma kuralı): (1)', ' (3) telefonda', IS)
SONRAKI = parca(K, 'SONRAKİ SÜRÜME (programı etkilemeyen)', ' DOĞRULANMADI (ajan)', IS)

TABAN = 't252-kdv7-taban'
KDV7 = f"""Sen DestekOfis projesinde 2.5.2'nin KDV ÖZETİ KÜÇÜK TUR 7 kod ajanısın (KDV-7; PARA / DEFTER ÇEKİRDEĞİNE YAKIN — KDV Özeti ve KDV mahsup fişi; eforun high). Konu: 2.5.1 aday dar kontrolünün kullanıcı kararıyla bu sürüme bırakılan ORTA-1 bulgusu (S-DKA-1) ve aynı modülün iki DÜŞÜK'ü. Temiz bağlamla yalnız aşağıdaki işler (ders 46).

{hazirlik(taban=TABAN, taban_ne="çalışma dalı; ana oturum ajanı başlatırken koyar")}
3. Sonra oku: KDV Özeti'nin 2.5.1 kararları — `docs/2.5.1-IS-LISTESI.md` D bölümünde 'S-M1', 'S-DKM1', 'S-M1K', 'S261' geçen KULLANICI KARARI / BAŞ MİMAR KARARI satırları (dosya ~350 KB: python ile satır satır oku; düzenli ifadeli grep TAKILIR), `docs/erp/MUHASEBELESTIRME-KURAL-KITABI.md` (KDV bölümü). KOD: KDV rotası ve KDV Özeti hesabı (`git grep -ln "KDV Özeti\\|vat-summary\\|kdv" server client test`), KDV mahsup fişi, Dönem Kilidi; mevcut rastgele KDV testi ve KDV ekran senaryoları.

## Bulgu ve kullanıcı kararı (AYNEN)
KULLANICI KARARI ({KARAR}).
{ORTA1}
AYNI MODÜLÜN DÜŞÜK'LERİ (AYNEN): {DUSUK}
(Aynı satırdaki DÜŞÜK (3)–(6) ekran işidir — BKT-1'de; sen DOKUNMA.)
20.11 KURALIYLA BIRAKILANLAR (AYNEN; yalnız rastgele test sınıfı bu turda): {SONRAKI}

## İşler
0. NASIL BOZULUR + yeniden üretim (koddan ÖNCE, commit; `{DEVAM}/kdv7-tasarim.md`): ORTA-1 vakasını taban kodda yeniden üret (kayıtsız ay atlanır, sonraki ay mahsup edilir, arada önceki ayın alışı İptal Et; Dönem Kilidi kayıtsız ayı kapsıyor / kapsamıyor) — rapor, fiş, defter ve kartlardaki sayılar tablo hâlinde.
1. ORTA-1 = S-DKA-1, ÖNERİ A ile: kayıtsız ay, sonraki etkin fişin azalışı zaten düşmüşse adım ALMAZ; rapor = fiş = defter aynı aya düşer; Dönem Kilidi kayıtsız ayı kapsıyorsa da tutarlı. Öneri A'nın SÖYLEMEDİĞİ bir para / KDV kuralı ayrışması çıkarsa KODLAMA — 'KULLANICIYA SORULMALI' (ders 43; iki seçenek + öneri + sayı örnekleri).
2. RASTGELE TEST SINIFI: mevcut rastgele KDV testine 'kayıtsız ay atlanarak sonraki ayın mahsubu' (+ arada önceki ayın alışı İptal Et; kilitli / kilitsiz) sınıfı — taban kodda bu sınıfta KIRMIZI (beklenen neden okunur), yenide yeşil, iki TZ; tohum sayısı ve süre raporda (CI süresi bütçesi: mevcut rastgele KDV testinin süresini %20'den çok artırma).
3. DÜŞÜK (1) (ayın son günü geçici eksiklik) ve (2) (azalış satırının adı): kalıcı testle; sayıların doğru kaldığı gösterilir. (2) yalnız ad / metinse YAZIM DÜZENİ ve ekran = PDF = Excel.
4. KOMŞULAR (ders 10): KDV Özeti'nin bütün dönem seçenekleri (ay, çeyrek, Bu Yıl, Tüm Zamanlar, aralık), KDV mahsup fişi oluşturma / Ters Kaydet, Dönem Kilidi, mizan 190 / 191 / 391 / 360; şema / yedek değişmez (değişirse DUR).
5. MUTASYON: değişen kurala en az üç mutant (adım alma koşulu, kilit kapsamı, ay seçimi) — yeni testler yakalar.

## Kabul
Yeni testler taban kodda beklenen nedenle kırmızı, yenide yeşil (iki TZ); 2.5.1'in bütün KDV testleri ve KDV ekran senaryoları yeşil (sayı farkı varsa karar numarasıyla açıklanır — ders 53; açıklanamayan fark birleşmez); hız: KDV Özeti (Bu Yıl ve Tüm Zamanlar, 100 bin satırlık veride) önce / sonra — ana oturum ayrıca ölçer.
{KURALLAR_KULLANICI}
{kurallar('kdv7', taban=TABAN)}
{rapor()}
"""
open(ANA + '/docs/devir/2.5.2-DEVAM/kdv7-istem.txt', 'w', encoding='utf-8').write(KDV7)
print(len(KDV7))
