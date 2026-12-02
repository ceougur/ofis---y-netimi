#!/usr/bin/env python3
# 2.5.2 Mİ-2 (d) görev metni — Rapor Merkezi: "Grup Bazında Tahsilat ve Gecikme" raporu + üç mevcut rapora Grup / Alt Grup süzgeci.
# Kullanıcı kararı 02.12.2026 14:04 UTC (AYNEN: "bence limit yeter bunuda başlat: Rapor Merkezi'nde gruba göre rapor işiyle dolacak.").
# İstek, tasarım ve kararlar 2.5.1 plan taslağı §3 + 2.5.1 / 2.5.2 iş listelerinden AYNEN çekilir. Ana oturum, 02.12.2026.
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/mi2d-uret.py
ANA = '/home/user/ofis---y-netimi'
exec(open(ANA + '/docs/devir/2.5.2-DEVAM/ortak.py', encoding='utf-8').read())
IS = open(ANA + '/docs/2.5.1-IS-LISTESI.md', encoding='utf-8').read()
IS2 = open(ANA + '/docs/2.5.2-IS-LISTESI.md', encoding='utf-8').read()
PLAN = open(ANA + '/docs/devir/2.5.1-PLAN-TASLAK.md', encoding='utf-8').read()

def satir(anahtar, metin):
    i = metin.find(anahtar); assert i >= 0, anahtar
    assert metin.find(anahtar, i + 1) < 0, 'tekil değil: ' + anahtar
    b = metin.rfind('\n', 0, i) + 1; e = metin.find('\n', i)
    return metin[b:e].strip()

def parca(anahtar, bas, son, metin):
    s = satir(anahtar, metin); a = s.find(bas); assert a >= 0, bas
    b = s.find(son, a) if son else len(s); assert b > a, son
    return s[a:b].strip()

_a = PLAN.find('- **Mİ-2 [H] Cari grubuna göre görünümler**'); _b = PLAN.find('- Bekleyen eski istek (13.10.2026, emlakçı)')
assert _a > 0 and _b > _a, 'plan §3 Mİ-2 bulunamadı'
MI2_PLAN = PLAN[_a:_b].strip()
K_TAHSILAT = satir('KULLANICI KARARI 27.11 (AYNEN: "kasaya giriş derken tüm tahsilat yollarını kastettim.', IS)
BM_MI = satir('BAŞ MİMAR KARARI 27.11 (Mİ-1 / Mİ-2 ayrıntıları;', IS)
K_MI1 = parca('S-Mİ1-1 = A — müşteriye giden çıktılar', 'KULLANICI KARARI 27.11 08:06 UTC', None, IS)
K_252 = satir('KULLANICI KARARI 02.12.2026 14:04 UTC (AYNEN: "bence limit yeter', IS2)

TABAN = 't252-mi2d-taban'
MI2D = f"""Sen DestekOfis projesinde 2.5.2'nin Mİ-2 (d) kod ajanısın (müşteri isteği: Rapor Merkezi'nde cari grubuna göre rapor; RAPOR / OKUMA YOLU — para yazımı ve tek borç sırası DEĞİŞMEZ; eforun high). Mİ-2'nin (a)–(c) kısmı (Cari ekranında Grup Özeti, dönem seçici, 'Bu Dönemde Ödeme Yapanlar', tahsilat kırılımı) 2.5.1'de yapıldı ve tabanda; sen yalnız (d)'yi yaparsın. Temiz bağlamla yalnız aşağıdaki işler (ders 46).

{hazirlik(taban=TABAN, taban_ne="çalışma dalı ucu 7e139a31 (kod = 2.5.1 master + CI ayarı; üstündeki commit'ler yalnız belge); ana oturum ajanı başlatırken koydu")}
3. Sonra oku: `server/routes/report-center.mjs` (Rapor Merkezi raporları: Cari Bazında Tahsilat, Geciken Taksitler, Taksit Tahsilatları), `client/assets/hof-report-center.js` (rapor ekranı, süzgeçler, PDF / Excel / Yazdır), Mİ-2 (a)–(c)'nin tahsilat hesabı (`server/lib/account-collections.mjs`; Grup Özeti — `git grep -n "Grup Özeti" server client/assets/hof-*.js`), cari grup / alt grup alanları (`git grep -n "subgroup\\|alt grup" server/lib`), 2.5.1'deki Mİ raporu (`git log --all --oneline -i --grep "Mİ" | head` ile bul; `docs/devir/2.5.1-DEVAM/` altında mi-rapor / mi2-istem varsa). Rapor Merkezi'nin mevcut e2e senaryoları (`git grep -ln "report-center\\|Rapor Merkezi" test/e2e`).

## İstek, tasarım ve kararlar (AYNEN)
2.5.1 PLAN TASLAĞI §3 (kullanıcının isteği + baş mimar tasarımı; senin işin (d) maddesi ve KURALLAR): {MI2_PLAN}
{K_TAHSILAT}
{BM_MI}
Mİ-1 TEK NUMARA KARARI (Rapor Merkezi'ndeki taksit numarası bu turda — AYNEN): {K_MI1}
2.5.2 (AYNEN): {K_252}

## AYNI ANDA ÇALIŞAN İŞLER — ÇAKIŞMA (ana oturum birleştirir)
- KDV-7 ve KDV-7 tur 2, `server/routes/report-center.mjs`'in KDV ÖZETİ bölümüne dokunuyor → KDV Özeti işlevlerine, notlarına, satır adlarına DOKUNMA; değişikliğini dosyanın ayrık yerlerinde tut (yeni rapor yeni işlev; süzgeç üç raporun kendi işlevinde).
- BKT-1, istemcideki TARİH KUTULARINI ortak bir yardımcıya geçiriyor ve süzgeç satırlarının stilini (36px, 13px, çerçeve, köşe) birleştiriyor (ders 57) → Rapor Merkezi'nin tarih kutularına DOKUNMA; yeni Grup / Alt Grup seçicileri MEVCUT süzgeç sınıflarını kullanır, aynı satırdaki komşularıyla yazı ailesi / punto / yükseklik / çerçeve bakımından AYNI görünür (ekran görüntüsünde karşılaştır + e2e'de hesaplanmış stil denetimi: aynı satırdaki görünür input / select'lerin `font-size`, `font-family`, `height`, `border-width` değerleri aynı).

## İşler
0. NASIL BOZULUR listesi + kısa tasarım notu (koddan ÖNCE, commit; `{DEVAM}/mi2d-tasarim.md`): grubu olmayan cari ('Grupsuz'), alt grubu olan / olmayan, grubu sonradan değişen cari (eski tahsilat BUGÜNKÜ grubunda), silinen / Silinenler'den geri alınan cari, iki şirket, boş dönem, tek kayıt, ileri tarihli tahsilat, iptal / iade edilen tahsilat, Excel'den gelen önceden ödenen (ayrı sütun — 03.10 kararı), her ödeme yolu (Nakit, POS, Havale-EFT, Çek, Senet), geciken taksit tanımı Geciken Taksitler raporuyla aynı, yetkisiz kullanıcı, her süzgeç seçeneği × her dönem seçeneği (ders 11), toplam = satırlar.
1. RAPOR: Rapor Merkezi'ne 'Grup Bazında Tahsilat ve Gecikme' raporu — her grup bir satır, alt gruplar açılır kırılım, 'Grupsuz' satırı; sütunlar plan (a)'daki gibi (Cari Sayısı, Bakiye, Taksitlerden Kalan, Geciken Tutar, Geciken Taksit, Tahsilat — Toplam + Nakit / POS / Havale-EFT / Çek / Senet kırılımı); altta TOPLAM; dönem seçici Rapor Merkezi'nin bugünkü dönem seçicisiyle; ekran = PDF = Excel = Yazdır. Tahsilat tanımı Cari Bazında Tahsilat raporu ve Grup Özeti ile AYNI (ortak yardımcıyı kullan, kopyalama — ders 10).
2. SÜZGEÇ: Cari Bazında Tahsilat, Geciken Taksitler, Taksit Tahsilatları raporlarına Grup / Alt Grup süzgeci (Tümü varsayılan; alt grup seçimi grubu daraltır); süzgeçli toplam = süzgeçli satırların toplamı; PDF / Excel / Yazdır başlığında seçili grup görünür; son seçim Rapor Merkezi'nin bugünkü 'son dönem hatırlanır' düzeniyle.
3. Mİ-1 TEK NUMARA (yukarıdaki karar): Rapor Merkezi'nde taksit numarası gösteren her yer (ör. Geciken Taksitler) Cari ekranındaki boşluksuz taksit numarasıyla AYNI.
4. TESTLER: API testleri (sayılar VERİ TABANINDAN bağımsız SQL ile hesaplanıp rapor yanıtıyla karşılaştırılır — ders 3, 5, 12; programın kendi yardımcısıyla beklenen üretilmez); çapraz denetim: grup raporunun Toplam Tahsilat'ı = Cari Bazında Tahsilat raporunun aynı dönem toplamı, Geciken Tutar = Geciken Taksitler raporunun toplamı, Grup Özeti (Cari ekranı) ile aynı dönemde aynı sayılar; her grup × her dönem seçeneği; iki TZ; göreli tarih + sahte saat (ders 13, 22). Yeni ekran senaryosu (`test/e2e/senaryo-grup-raporu-252.mjs`): raporu aç, her süzgeç, PDF / Excel indir ve satır sayısı / toplam aynı, ders 57 stil denetimi, telefon genişliği (390 px), klavye (Tab / Enter). Eski kodda (taban; ayrı kopya) BEKLENEN NEDENLE kırmızı (rapor / süzgeç yok — ileti okunur), yenide yeşil.
5. HIZ (ders 47, 53): yeni rapor ve süzgeçli üç rapor 2.000 cari / 100 bin satırda ≤ 2 sn (plan bütçesi); toplu SQL, öğe başına okuma yok; ana oturumun temiz verisi `{SP}/ana-kabul/temiz-100k` (OKUNUR, YAZILMAZ; kopyası kendi benzersiz klasöründe); ölçüm `flock -x {SP}/olcum.lock` ve yük ≤ 2 iken (ders 52) — yük düşmezse ölçmeden bırak, raporda 'ana oturum ölçer' yaz; süzgeçsiz üç raporun süresi önce / sonra (değişen yol).
6. KILAVUZ: dokunma; raporda kısa 'nasıl yapılır' metni öner (2.5.1 teslim notunda 'Rapor Merkezi grup raporu yok' BİLİNEN SINIR'dı — bu turla kalkar).

## Kabul
Her madde: eski kodda beklenen nedenle kırmızı, yenide yeşil, iki TZ; toplam = satırlar her süzgeç / dönem seçeneğiyle; çapraz denetimler eşit; komşu raporlar (aynı ortak yardımcıyı ya da aynı rapor işlevlerini kullanan HER yol — `git grep` taramasıyla, ders 10) yeşil; ekran görüntüleri (masaüstü + 390 px; yeni rapor ve süzgeçli üç rapor) bakılarak raporda tarif edilir; Rapor Merkezi'nin mevcut e2e senaryoları yeşil; yazım düzeni testleri yeşil (yeni adlar her sözcüğün ilk harfi büyük).
{KURALLAR_KULLANICI}
{kurallar('mi2d', taban=TABAN)}
{rapor()}
Rapora AYRICA: yeni rapor ve süzgeçlerin ekran tarifi, çapraz denetim tablosu (grup raporu ↔ Cari Bazında Tahsilat ↔ Geciken Taksitler ↔ Grup Özeti; her dönem), hız tablosu (ya da 'ölçülmedi — neden'), 'CI listesine eklenecek' senaryolar, KDV-7 / BKT-1 ile çakışabilecek satırların listesi (dosya:satır).
"""
open(ANA + '/docs/devir/2.5.2-DEVAM/mi2d-istem.txt', 'w', encoding='utf-8').write(MI2D)
print(len(MI2D))
