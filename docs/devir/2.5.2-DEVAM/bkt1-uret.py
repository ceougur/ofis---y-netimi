#!/usr/bin/env python3
# 2.5.2 BİRLEŞİK KÜÇÜK TUR 1 (BKT-1) görev metni — kullanıcının 30.11 iki ekran hata bildirimi + aynı istemci dosyalarındaki küçükler.
# Kararlar / bulgular aktarım belgesinden ve 2.5.1 iş listesinden AYNEN çekilir. Ana oturum, 02.12.2026. Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/bkt1-uret.py
ANA = '/home/user/ofis---y-netimi'
exec(open(ANA + '/docs/devir/2.5.2-DEVAM/ortak.py', encoding='utf-8').read())
AK = open(ANA + '/docs/devir/SONRAKI-SURUM-AKTARIM.md', encoding='utf-8').read()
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

TARIH = satir('KULLANICI HATA BİLDİRİMİ — Cari → Tahsilat Dönemi → Tarih Aralığı', AK)
STIL = satir('KULLANICI HATA BİLDİRİMİ — Tahsilat Dönemi seçicisi ve tarih kutularının', AK)
DKA = parca('(28.11 17:30 UTC; aday tek dar kontrolü', 'ORTA-2 = S-DKA-2', ' SONRAKİ SÜRÜME (programı etkilemeyen)', IS)
DKA_K = parca('(28.11 17:30 UTC; aday tek dar kontrolü', 'KULLANICI KARARIYLA SONRAKİ SÜRÜME', ') ORTA-1', IS)
WA = parca('BAŞ MİMAR KARARI 28.11 03:35 UTC (DAR KONTROL Mİ TUR 3', 'DÜŞÜK-1 (TABANDA DA AYNI', ' SONRAKİ SÜRÜME (20.11)', IS)
UIUX = parca('(28.11 14:04 UTC; UI/UX 2.5.1 DÜŞÜK', 'Grup Özeti ▸ düğmesi', ';', IS)

TABAN = 't252-bkt1-taban'
BKT1 = f"""Sen DestekOfis projesinde 2.5.2'nin BİRLEŞİK KÜÇÜK TUR 1 (BKT-1) kod ajanısın (yalnız istemci / ekran; para, defter ve tek borç sırası DEĞİŞMEZ; eforun high). Konu: kullanıcının 30.11.2026'da ekran görüntüsüyle bildirdiği iki hata + aynı istemci dosyalarındaki ekran küçükleri. Temiz bağlamla yalnız aşağıdaki işler (ders 46).

{hazirlik(taban=TABAN, taban_ne="çalışma dalı; ana oturum ajanı başlatırken koyar")}
3. Sonra oku: `client/assets/hof-accounts.js` (dönem seçici, onChange / render), `client/assets/hof-ui.css` (`.hof-plans-filters`, `.hof-acc-period`), uzun bildirim bileşeni (`git grep -n "uzun\\|long" client/assets/hof-*.js` ile bul), `test/e2e/` altında Cari / Tahsilat Dönemi senaryoları (`git grep -ln "data-period" test/e2e`).

## Kullanıcı bildirimleri ve kararlar (AYNEN)
{TARIH}
{STIL}
ADAY DAR KONTROLÜ (2.5.1; {DKA_K}) — AYNEN: {DKA}
WHATSAPP (BAŞ MİMAR KARARI 28.11 03:35 UTC, AYNEN): {WA}
UI/UX 2.5.1 DÜŞÜK (AYNEN; yalnız bu madde): {UIUX}

## İşler
0. NASIL BOZULUR listesi (koddan ÖNCE, commit; `{DEVAM}/bkt1-tasarim.md`): tarih kutusuna elle yazım (gün.ay.yıl, Tab, Backspace, yapıştırma, yarım tarih, 0002 gibi ara yıl, bitiş < başlangıç, takvimden seçim), dönem değişince liste yükleme sayısı (ağ isteği sayılır), telefon genişliği (390 / 360 px), klavye (Tab / Enter / Space).
1. TARİH ELLE YAZIM (yukarıdaki bildirim): yazım sürerken pencere YENİDEN ÇİZİLMEZ, odak / imleç korunur; yükleme yalnız tarih TAM ve makul (yıl ≥ 1900) olunca ya da kutudan çıkınca (blur / Enter); ara yıllarda (0002, 0020, 0202) sunucuya istek GİTMEZ. Kabul: gerçek klavyeyle (`page.keyboard.type` / `press`, insan hızı ~120 ms) '15.06.2026' ve '01.01.2025 → 31.12.2025' yazımı; son değer doğru, liste o aralıkla yüklenir, yükleme isteği sayısı ≤ 1 / tarih; takvimden seçim yolu da yeşil. Eski kodda (taban) KIRMIZI, nedeni okunur (son değer '0002-…' ya da odak BODY).
2. KOMŞU TARAMASI (ders 10; tahminle değil `git grep -n 'type="date"' client/assets`): 12 dosyanın her tarih kutusu için 'change / input'ta pencere / liste yeniden çiziliyor mu' TABLOSU (dosya, satır, kutu, yeniden çizim var / yok, elle yazımda bozuluyor mu — her biri gerçek klavyeyle denenir); bozulan her yer AYNI ortak yardımcıyla düzeltilir (tek yardımcı, istemcide; ad öner), bozulmayan dokunulmaz. Her düzeltilen ekran için en az bir elle yazım e2e adımı.
3. STİL UYUMU (yukarıdaki bildirim + DERS 57): dönem seçicisi ve iki tarih kutusu süzgeçlerle AYNI kuralı alır (36px, 13px, çerçeve, köşe, odak çizgisi); 'Tahsilat Dönemi:' etiketi ve 'Bu Dönemde Ödeme Yapanlar' aynı hizada. GENEL DENETİM: e2e'de bir araç / süzgeç satırındaki bütün görünür input / select'lerin hesaplanmış `font-size`, `font-family`, `height`, `border-width` değerleri AYNI olmalı — ortak test yardımcısı (`test/e2e/` altında) + Cari ekranında kullanımı; eski kodda bu satırda KIRMIZI. 2.5.1'de eklenen öbür denetimler (Grup Özeti, KDV Özeti'nin yeni alanları, Değersiz Yaz penceresi) ve 2. maddedeki 12 ekranın tarih kutuları aynı yardımcıyla taranır; farklı çıkan her satır düzeltilir ya da (bilerek farklıysa) raporda gerekçesiyle yazılır. Ekran görüntüleri (önce / sonra; masaüstü + 390 px) kanıta.
4. S-DKA-2 (ORTA-2) + aynı bileşenin DÜŞÜK'leri (3)–(6): aynı ret ikinci kez denenince uzun bildirim GÖRÜNÜR (görünen bildirim sayısı 1); telefonda bildirim kart satırlarının düğmelerini örtmez; kart açıkken ×'a Tab ile ulaşılır; 360 px'te kart adı kesilmez; Mahsup Edilen Aylar tablosu telefonda yana kaymaz. Her biri e2e (iki genişlik); eski kodda kırmızı. (KDV Özeti'nin hesabı, notları ve satır adları KDV-7 ajanında — orada yalnız görünüm / CSS / bildirim bileşenine dokun; aynı istemci dosyasında çakışma olursa ana oturum birleştirir.)
5. WHATSAPP DÜŞÜK-1 (yukarıdaki karar): Grup Özeti'nden süzgeç değişip Liste'ye geçilince liste yanıtı gelene kadar 'Tümüne WhatsApp' eski listeyle görünmez / tıklanamaz ('Yükleniyor…' ya da süzgeç eşleşmesi); zorla üretim: liste yanıtı yapay olarak geciktirilir (ders 20), eski kodda o anda tıklama all:true istek gönderir — yeni kodda istek GİTMEZ ya da yalnız görünen süzgeçle gider. Gerçek Meta servisi YOK (sahte).
6. UI/UX DÜŞÜK (yukarıdaki madde): Grup Özeti ▸ düğmesi Enter ile açılır, Space sonrası odak kaymaz.

## Kabul
Her madde: e2e eski kodda beklenen nedenle KIRMIZI, yenide yeşil, iki TZ; ekran görüntüsü (önce / sonra) bakılarak raporda tarif edilir; sayılar (bakiye, Tahsilat sütunu, kart toplamları) DEĞİŞMEZ — Cari ekranının Tahsilat Dönemi senaryolarının sayıları önce / sonra aynı (tablo). Hız: Cari Listesi'nin dönemli yüklemesi önce / sonra (ölçüm `flock -x`; ana oturum ayrıca ölçer).
{KURALLAR_KULLANICI}
{kurallar('bkt1', taban=TABAN)}
{rapor()}
Rapora AYRICA: 2. maddenin TARAMA tablosu (12 dosya), 3. maddenin stil tablosu (satır, denetim, önce / sonra değerleri), yeni ortak yardımcıların adı ve kullanım yerleri, 'CI listesine eklenecek' senaryolar.
"""
open(ANA + '/docs/devir/2.5.2-DEVAM/bkt1-istem.txt', 'w', encoding='utf-8').write(BKT1)
print(len(BKT1))
