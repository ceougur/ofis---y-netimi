#!/usr/bin/env python3
# 2.5.2 KİLİT TUR 4b-1 görev metni — S-DKK4A-1 = A (kullanıcı 03.12.2026 ~15:00 UTC, AYNEN: "önerini uygula,") + BM-K4A-2 (kart yazısı) + KİLİT 4a dar kontrolünün DÜŞÜK-1 / DÜŞÜK-2'si.
# Yalnız Dönem Kilidi'nin ret iletisi, kilit kartı yazısı ve Kural Farkı ekranının ters kayıt ipucu (tek yerde, sunucuda) + TABLO TESTİ; tek borç sırasına DOKUNMAZ
# (S-KLDK-2 / S-K3-1 / S-KS35-2 / S-KS35-6 = KİLİT TUR 4b-2, TEK BORÇ SIRASI ZİNCİRİ'nde — D BM-K4B-0).
# Kararlar 2.5.2 iş listesinden AYNEN çekilir. Ana oturum, 03.12.2026.
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/kilit4b1-uret.py   (TABAN etiketi: t252-k4b1-taban = çalışma dalı ucu, KİLİT 4a dahil)
ANA = '/home/user/ofis---y-netimi'
exec(open(ANA + '/docs/devir/2.5.2-DEVAM/ortak.py', encoding='utf-8').read())
IS2 = open(ANA + '/docs/2.5.2-IS-LISTESI.md', encoding='utf-8').read()

def satir(anahtar, metin=IS2):
    i = metin.find(anahtar); assert i >= 0, anahtar
    assert metin.find(anahtar, i + 1) < 0, 'tekil değil: ' + anahtar
    b = metin.rfind('\n', 0, i) + 1; e = metin.find('\n', i)
    return metin[b:e].strip()

Q_KLDK1 = satir('- S-KLDK-1 (SORULACAK')
BMSORU = satir('BM-SORU-1 (kullanıcı AYNEN')
BMKLDK = satir('BM-KLDK-0 (KİLİT BİRLEŞİMİNİN TEK DAR KONTROLÜ')
BMK4A1 = satir('BM-K4A-1 (KİLİT TUR 4a RAPORU')
BMK4A2 = satir('BM-K4A-2 (KİLİT 4a AKIŞ')
BMDKK4A = satir('BM-DKK4A-1 (KİLİT 4a TEK DAR KONTROLÜ')
Q_DKK4A = satir('- S-DKK4A-1 (SORULACAK')
K_DKK4A = satir('S-DKK4A-1 = A (kullanıcı AYNEN')
BMK4B0 = satir('BM-K4B-0 (KİLİT TUR 4b BÖLÜMÜ')

TABAN = 't252-k4b1-taban'
AD = 'kilit4b1'
ESKI = 't252-k4a-oncesi'
KILIT4B1 = f"""Sen DestekOfis projesinde 2.5.2'nin KİLİT TUR 4b-1 kod ajanısın (DÖNEM KİLİDİ / DEFTER — para çekirdeği; eforun high). KİLİT TUR 4a çalışma dalında (Kural Farkı Düzeltme Fişi varken kilit, fişin DÜZELTTİĞİ güne kadar geri alınabilir; öncesine iniş reddedilir — S-KLDK-1 = A). Onun TEK dar kontrolü iki küçük bulgu verdi ve ana oturum ikisini de iki kodda × iki TZ YENİDEN ÜRETTİ: DÜŞÜK-1 (GERİLEME — 2.5.1'den gelen iki etkin fişli veride, kilit fişlerin düzelttiği günlerden de ÖNCEYKEN ret iletisi kilidi İLERİ aldıran gereksiz bir adım ve 'en erken 31.12.2025' gibi ileri yönde bir gün yazıyor) ve DÜŞÜK-2 (Kural Farkı ekranında iki etkin fişte erken fişin ters kayıt ipucu, programın REDDETTİĞİ bir kilit gününü gösteriyor). BM-K4A-2'nin kart yazısı hatası da aynı kökten (kilit fişin düzelttiği günden önceyken Dönem Kilidi kartı dönemi ve 'en erken günü' yanlış yazıyor). Kullanıcı fren sorusunu yanıtladı (S-DKK4A-1 = A, aşağıda AYNEN): ret iletisi, kilit kartı yazısı ve ekran ipucu TEK yerde, sunucuda, kilidin ŞİMDİKİ yerinden hesaplanır; TEK TABLO TESTİ bütün kilit yerlerini topluca dener. Temiz bağlamla YALNIZ bu işi yaparsın (ders 46). S-KLDK-2 / S-K3-1 / S-KS35-2 / S-KS35-6 (tek borç sırası) BU TURUN İŞİ DEĞİL — KİLİT TUR 4b-2'de, TEK BORÇ SIRASI ZİNCİRİ'nde (D BM-K4B-0, aşağıda AYNEN).

KULLANIM (kullanıcının haftalık kullanım hakkı — S-252-HIZ-1 = A): gereksiz okuma / koşu yok; belgeleri yalnız işine gereken bölümüyle oku; her bitmiş adımı hemen commit edip yedek dalına gönder.

{hazirlik(taban=TABAN, taban_ne="çalışma dalı ucu = KİLİT TUR 4a dahil (kilit 4a birleşimi 4e485d555 + ekran senaryosu listeleri 6acc83373 + kanıt 3a257c956; sonrası yalnız belge)")}
3. Sonra oku (yalnız gereken bölümler): `docs/devir/2.5.2-DEVAM/kilit4a-tasarim.md` ve `kilit4a-rapor.md` (kural, ileti, ekran bölümleri); kod: `server/routes/ledger.mjs` içinde `unlockBlock` ve iki kilit ucu (GET `/api/workspace/ledger/lock`, PUT `/api/admin/period-lock`) ile Kural Farkı Düzeltme ön izlemesi (GET `/api/admin/ledger/rule-diff-correction`; fiş listesinin istemciye gittiği yer), `server/lib/ledger-opening.mjs` içinde etkin fiş tanımı (YALNIZ OKU), `client/assets/hof-kural-farki.js` (`reverseBlocked` — ipucu bugün istemcide fiş başına hesaplanıyor) ve Dönem Kilidi kartının istemci kodu (yalnız ileti / ret yazısı); testler: `test/kilit4a-s-kldk-1-252.test.mjs`, `test/e2e/senaryo-kilit4a-252.mjs`, `test/fixtures/eski-kilit-yolu.mjs` (ürünle aynı elden — kâhin SAYILMAZ), `test/guvenilirlik/surumler.mjs` (eski sürümün GERÇEK kodunu açma yolu).

## DOSYA SINIRI
YAZABİLİRSİN: `server/routes/ledger.mjs`'in YALNIZ Dönem Kilidi kısmı (`unlockBlock`, iki kilit ucunun ret iletisi / kart yanıtı) ve Kural Farkı Düzeltme ön izlemesinin yanıtına fiş başına ters kayıt ipucu (sunucuda hesaplanan); `client/assets/hof-kural-farki.js` (ipucunu sunucudan GÖSTER, kendi hesabını kaldır) ve Dönem Kilidi kartının istemcisinde YALNIZ ileti gösterimi; testler (`test/**`, `test/bagimsiz/**` HARİÇ), kanıt, rapor.
YAZAMAZSIN: kuralın kendisi (S-KLDK-1 = A AYNEN: hangi hedef KABUL / RET — değişmez; değişen yalnız ileti, kart yazısı ve ipucu), tek borç sırası ve girdisi, bağın kilit sınırı (KİLİT TUR 4b-2), Kural Farkı Düzeltme Fişi'nin YAZIMI / tutarı / tarihi, Ters Kaydet'in tarih kuralı (ters kayıt fişin kendi tarihinde), devir dosyaları ve devir ön denetiminin iletisi (`server/lib/devir/**` — devirdeki 'geriye / ileri' sözcüğü ve eksik adım D4c TUR 2'nin işi, BM-K4A-2), `server/lib/ledger-opening.mjs`, `server/lib/integrity.mjs`, şüpheli defter dosyaları, göçler, `test/bagimsiz/**`, kılavuz, `.github/**`, `package.json`, `tools/**`.
ÇALIŞAN ÖBÜR AJAN (dosyaları ayrık; ÇAKIŞMA OLURSA DUR, raporda yaz): devir yeri — D4a TUR 5 (yazar: `server/lib/devir/*.mjs`, `server/lib/ledger-opening.mjs`, `server/routes/ledger.mjs`'in türetme / kapı kısmındaki devir okumaları (Dönem Kilidi kısmı HARİÇ), `server/lib/integrity.mjs`'in evrak kısmı, şüpheli defter dosyaları). `server/routes/ledger.mjs` ikinizde ortak dosya: yalnız Dönem Kilidi ve Kural Farkı ön izlemesi bloklarına dokun, başka yerini YENİDEN DÜZENLEME (birleşim satır çakışmasız kalsın).

## Kararlar (AYNEN)
S-KLDK-1 (2.5.2, AYNEN — soru, seçenekler, ölçümler): {Q_KLDK1}
KULLANICI KARARI (2.5.2 BM-SORU-1, AYNEN): {BMSORU}
İLK DAR KONTROL BULGUSU (2.5.2 BM-KLDK-0, AYNEN): {BMKLDK}
KİLİT TUR 4a RAPORUNUN KARARI (2.5.2 BM-K4A-1, AYNEN): {BMK4A1}
2.5.1 VERİSİ VE KART YAZISI (2.5.2 BM-K4A-2, AYNEN): {BMK4A2}
KİLİT 4a DAR KONTROLÜ VE ANA OTURUMUN YENİDEN ÜRETİMİ (2.5.2 BM-DKK4A-1, AYNEN): {BMDKK4A}
FREN SORUSU (2.5.2 C, AYNEN): {Q_DKK4A}
KULLANICI KARARI (2.5.2 D, AYNEN): {K_DKK4A}
TUR BÖLÜMÜ (2.5.2 D, AYNEN): {BMK4B0}

## İşler
0. NASIL BOZULUR listesi + kısa tasarım notu (koddan ÖNCE, commit; `{DEVAM}/kilit4b1-tasarim.md`): kilit L, hedef T (T < L ya da kilidi kaldırma), etkin fişler F1…Fn ve her birinin DÜZELTTİĞİ gün Dᵢ (programdaki tanımı 4a tasarım notunda — tahmin etme, oradan ve koddan al). Kural (değişmez): T < Dᵢ olan bir etkin fiş varsa RET. İLETİ / KART / İPUCU İÇİN ÖNERİLEN OKUMA (kararın doğrudan okuması; koddan ve ölçümden doğrula): (a) adımlar fişleri Dᵢ'si EN GEÇ olandan başlayarak sıralar; bir fişi ters kaydetmek için kilit Dᵢ'de ya da GERİSİNDE olmalı — kilit zaten Dᵢ'de / gerisindeyse 'kilidi Dᵢ'ye alın' adımı YAZILMAZ (DÜŞÜK-1; bugün koşulsuz yazılıyor); kilit HİÇBİR adımda ileri aldırılmaz; (b) 'fişler yerinde kalarak en erken X gününe geri alınabilir' cümlesi YALNIZ X < L ise yazılır (X = etkin fişlerin en geç Dᵢ'si); değilse kart / ileti 'fişler yerinde kalırken kilit daha geri alınamaz' anlamını açık Türkçe söyler (BM-K4A-2); (c) dönem cümlesi kilit fişin düzelttiği günden önceyken ŞİMDİKİ kilitle anlatılır (BM-K4A-2); (d) Kural Farkı ekranında her fişin ters kayıt ipucu, o fişi ters kaydetmek için GERÇEKTEN kabul edilecek kilit gününü verir; daha geç Dᵢ'li etkin fiş duruyorsa 'önce Fiş N'i ters kaydedin' der (DÜŞÜK-2); ipucu ile PUT ret iletisinin adımları AYNI sunucu hesabından gelir. Bu okumanın dışında bir ayrışma ya da kural değişikliği gerekirse KODLAMA → 'KULLANICIYA SORULMALI'.
1. TEK YER: ret iletisi (PUT 409 gövdesi: başlık / ne oldu / neden / ne yapmalı / nereye + fişler + en erken), kilit kartı yanıtı (GET) ve Kural Farkı ön izlemesindeki fiş başına ipucu TEK sunucu işlevinden türer; istemci kendi tarih hesabını YAPMAZ (yalnız gösterir). Bugünkü dört alan + nereye biçimi AYNEN (DEVİR NEDEN DURDU düzeni); iç kod / İngilizce yok; YAZIM DÜZENİ.
2. TABLO TESTİ (kalıcı, iki TZ): kilit yerleri × fiş kümeleri × hedefler. Fiş kümeleri: tek fiş (D) ve iki fiş (D2 < D1). Kilit yerleri: tek fişte L < D, L = D, L > D; iki fişte L < D2, L = D2, D2 < L < D1, L = D1, L > D1. Hedefler: her Dᵢ, her Dᵢ − 1 gün, Dᵢ + 1 gün, L − 1 gün, kilidi kaldır. HER hücrede: (i) kabul / ret S-KLDK-1 = A kuralıyla (değişmedi); (ii) ret ise iletinin ADIMLARI SIRAYLA API'den YÜRÜTÜLÜR — her adım 200 dönmeli, hiçbir adım kilidi İLERİ almamalı, son adımdan sonra hedefe kilitleme 200 ve defter 1–5 sınıfı 'karma ↔ baştan' farkı boş ya da program yeni düzeltme fişini öneriyor (ikinci fiş aynı farkı İKİ KEZ saymaz); (iii) 'en erken X' cümlesi yalnız X < L iken var; (iv) kart yanıtı ve Kural Farkı ipucu aynı hesaptan, ipucunun verdiği kilit günü PUT'ta KABUL. Veri: S5 / S6 düzenleri (BM-DKK4A-1) ve tek fişli S1 / S2 düzenleri 2.5.1'in GERÇEK koduyla (etiket v2.5.1, `test/guvenilirlik/surumler.mjs` yolu ya da ayrı kopya — ders 23) üretilir; 2.5.1'de kilit fişli dönemde serbestçe geri alınabildiği için bu durumlar müşteri verisinde OLABİLİR (BM-K4A-2 (2)). Üretim kalıcı testte süre bütçesine sığmıyorsa: programın kendi ürettiği küçük bir fikstür (o sürümün koduyla bir kez üretilip `test/fixtures/` altına; üretici betik de depoda) — elle yazılmış veri tabanı DEĞİL (anayasa test kuralı).
3. EKRAN: Dönem Kilidi kartı ve Kural Farkı Düzeltme ekranı S5 ve S6 durumlarında ekran görüntüsüyle (ret yazısı, en erken cümlesi, her fişin ipucu) — BAKILIR; yeni denetim eklemiyorsan ders 57 için ileti görüntüsü yeter. `test/e2e/senaryo-kilit4a-252.mjs`'e iki fişli bir adım (ipucunu oku → o güne kilitle → 200 → ters kaydet) eklenir ya da yeni senaryo (ci.yml'ye EKLEME — raporda 'CI listesine eklenecek').
4. KOMŞULAR (ders 10; `git grep` ile): kilit kartını / ret iletisini okuyan öbür yollar — devir ön denetiminin kural farkı adımı (YALNIZ OKU; çelişki varsa DEĞİŞTİRME, raporda 'D4c TUR 2'YE'), mobil özet / Operatör Merkezi'nin kilit okuması, Geri Yükle sonrası kart, şirket sıfırlama yolu (app.mjs'teki kilit kaldırma — kural dışı yol; yalnız etkilenip etkilenmediğini yaz).
5. HIZ (ders 47, 53 (a)): kilit kartı GET, PUT ret ve Kural Farkı ön izlemesi GET — temiz-100k'da (`{SP}/ana-kabul/temiz-100k` — OKUNUR, YAZILMAZ; her koşu kendi benzersiz TAZE kopyan) bir ve iki etkin fişli durumda `flock -x {SP}/olcum.lock` ile, yük ≤ 2'de önce / sonra; ölçemiyorsan 'ÖLÇÜLMEDİ' + nedeni (ana oturum ölçer).

## Kabul
A yeni testler tabanda ({TABAN}) BEKLENEN NEDENLE kırmızı (S6'da gereksiz 'kilidi 31.10.2025'e alın' adımı ve 'en erken 31.12.2025' cümlesi; S5'te F2 ipucunun verdiği gün PUT'ta 409; kart yazısında şimdiki kilitten ileri gün — NEDEN okunur, ders 38), yenide yeşil, iki TZ; B KİLİT 4a öncesi kodla ({ESKI}; seyrek kopya `/dev/shm/{AD}-eski`) S6 karşılaştırması: o kodun iki adımlı iletisiyle yeni iletinin adımları aynı sonuca götürür (eski kodda bütün geri almalar reddediliyordu — yalnız ileti karşılaştırılır); C MUTASYON (para çekirdeği; `test/kilit-mutasyon-251.mjs` düzeninde): adım koşulunu koşulsuz yap (bugünkü hata), en erken cümlesini X ≥ L'de de yaz, ipucunda öteki etkin fişi sayma, fiş sırasını tersine çevir, sınırda < ↔ ≤ — her biri tablo testinde YAKALANIR (kırmızı sayısı tabloda); D KİLİT 4a'nın testleri (`test/kilit4a-s-kldk-1-252.test.mjs`, kilit / kural farkı komşuları) iki TZ yeşil; E değişen her ileti / ipucu ekran görüntüsünde okundu.

{KURALLAR_KULLANICI}

{kurallar(AD, taban=TABAN)}

{rapor()}
"""

if __name__ == '__main__':
    yol = ANA + '/' + DEVAM + '/kilit4b1-istem.txt'
    open(yol, 'w', encoding='utf-8').write(KILIT4B1)
    print('yazıldı', yol, len(KILIT4B1))
