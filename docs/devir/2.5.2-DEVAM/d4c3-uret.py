#!/usr/bin/env python3
# 2.5.2 D4c TUR 3 görev metni — DEVİR YERİ (kullanıcı 04.12.2026: "en az 1 ajan"; KİLİT 4b-3 raporu gelince — iş listesi D BM-D4C2-1 (3)(a), (4); BM-K4B3-1 (7)).
# SUNUCU: 001'in Devri Yenile'si (2.5.2 YAYIN KAPISI — ZORUNLU ilk iş), B5 (devirli = devirsiz: Açık Faturalar / Genel Bakış / Şirketler Özeti), K (ön denetimin kilit hesabı),
# G kalanı (Geri Al düzeltmeleri), DOĞRULANMADI'lar (v2.5.1 verisinde devir → Yenile → Geri Al; iki şirket aynı anda Bitir). D5 TUR 2 istemcide çalışıyor → istemciye yazmaz.
# Kararlar iş listesinden AYNEN (d5t2-uret.py'nin çekim bölümü AYNEN — o da d4c2 / d4a13 / d4a12 … zincirini çeker; + bu turun D satırları).
# Ana oturum, 05.12.2026. Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/d4c3-uret.py   (ÖNCE: etiket t252-d4c3-taban = sınama birleşimi t252-snm4b3)
import subprocess
ANA = '/home/user/ofis---y-netimi'
_d5t2 = open(ANA + '/docs/devir/2.5.2-DEVAM/d5t2-uret.py', encoding='utf-8').read()
_son = 'D5T2 = f"""'
assert _d5t2.count(_son) == 1, 'd5t2 çekim bölümü bulunamadı'
exec(_d5t2[:_d5t2.index(_son)])  # tek, alt, P, P2, _rb, R_D4C2_13, BM_D4C2_1, BM_DKA1213_1, BM_D4A13_1, NEDEN, WA_252, YER_252, hazirlik, kurallar, rapor …

BM_K4B3_1 = tek('UTC — BM-K4B3-1 (')
BM_KC36_1 = tek('UTC — BM-KC36-1 (')
BM_D4C2_0 = tek('UTC — BM-D4C2-0 (')
P3 = {
    'D4C2-1 (3)': P2['D4C2-1 (3)'],
    'D4C2-1 (5)': alt(BM_D4C2_1, 5, 'BM-D4C2-1'),
    'K4B3-1 (7)': alt(BM_K4B3_1, 7, 'BM-K4B3-1'),
    'KC36-1 (5)': alt(BM_KC36_1, 5, 'BM-KC36-1'),
}
assert '001' in P3['D4C2-1 (3)'] and 'v2.5.1' in P3['D4C2-1 (5)'] and 'sınama' in P3['K4B3-1 (7)'] and 'İ16-3' in P3['KC36-1 (5)'], 'alt madde beklenmedik'
assert 'K1' in BM_DKA1213_1 and 'Bugün' in BM_DKA1213_1, 'BM-DKA1213-1 beklenmedik'

TABAN = 't252-d4c3-taban'
_uc = subprocess.run(['git', '-C', ANA, 'rev-parse', '--short=9', TABAN], capture_output=True, text=True)
assert _uc.returncode == 0, 'etiket yok: ' + TABAN
UC = _uc.stdout.strip()

R_D4C2_16 = _rb('t252-d4c2-uc', 'd4c2-rapor.md', '16. DOĞRULANMADI / DENENMEYEN')
R_D4C2_18 = _rb('t252-d4c2-uc', 'd4c2-rapor.md', '18. SONRAKİ DEVİR TURUNA (D4c TUR 3)')
R_D4C2_20 = _rb('t252-d4c2-uc', 'd4c2-rapor.md', '20. D4a TUR 13 / 14 ile kesişen noktalar')
assert 'B5' in R_D4C2_18 and '001 Yenile' in R_D4C2_18, 'd4c2-rapor §18 beklenmedik'

# Başlatma anında güncellenir (ana oturum; ölçülen değerlerle).
BASLATMA53 = {
    'taban_ne': "ana oturumun TEK sınama birleşimi t252-snm4b3 = çalışma dalı 35c7f3236 + KİLİT 4b-3 ucu fa2172cd2 (tabanında KİLİT 4b-2) + D4c TUR 2 ucu 90ff61890 + H1 (devir ön izleme hızı) ucu a00fc426a + KC-36 (kâhin bakımı) ucu 8a8592ef6. Ana oturumun yeniden koşusu bu ağaçta SÜRÜYOR (ilk sonuçlar: KİLİT 4b-3 kabul 38/38, D4c TUR 2 testleri 79/79, H1 8/8 — UTC); birleşim, CI ve iki dar kontrol bu koşudan sonra. Yeniden koşuda bir bulgu çıkarsa sana 'kapsamı daraltan' bildirim gelebilir.",
    'calisan': "ÇALIŞAN ÖBÜR AJAN (dokunma): D5 TUR 2 (YALNIZ İSTEMCİ; yedek dalı claude/ajan-252-d5t2; kopyaları /dev/shm/d5t2-*; YAZDIĞI: `client/assets/hof-devir.js` / `.css`, `hof-core.js` (düzeltme oturumu kipi), `hof-companies.js` / `hof-workspace.js` / `hof-boot.js`, `hof-invoices.js` (yalnız seçicinin devir kalemleri), `hof-tax.js`, `hof-cheques.js`, `hof-devir-yedekleri.js`, `test/e2e/senaryo-d5t2-*`). O ajan Devri Yenile ekranında 001 için sunucunun bugünkü reddini gösteriyor ve durum yanıtında bir 'yenilenebilir mi / neden' alanı varsa onu kullanıyor — senin İş 1'in bu alanı verir (aşağıda).",
    'ortam': f"ORTAM (ana oturum, başlatma anı): yük, bellek ve disk başlatma iletisinde; ana oturum yeniden koşusu arka planda sürüyor (tam npm test parçaları dahil) — ölçüm kilidi `{SP}/olcum.lock` ortak, sıra beklenir. Disk DAR (5 GB sınırı): /dev/shm'de yalnız etiketten yeniden kurulabilen kopya; 1 M veri ÜRETME (bu ortamda bellek yetmiyor — H1 raporu); 100 bin veri ana oturumun `{SP}/ana-kabul` düzeneğinde OKUNUR.",
    'kuru_hedefler': "`claude/epic-thompson-w0lc2l` (bitişte `git fetch origin claude/epic-thompson-w0lc2l`), `origin/claude/ajan-252-d5t2` (`git fetch origin claude/ajan-252-d5t2`; yoksa yaz) — yalnız çakışma bilgisi",
}

D4C3 = f"""Sen DestekOfis projesinde 2.5.2'nin D4c TUR 3 kod ajanısın (DEVİR YERİ — kullanıcı 02.12.2026: "devir işine hep bir ajan çalışacak şekilde yapalım"; 04.12.2026: "en az 1 ajan"; eforun high). Durum: Devri Yenile (D4c TUR 2) 002 ve sonraki şirketlerde ÇALIŞIYOR, 001'de AÇIK İLETİYLE REDDEDİLİYOR (001'in dosyası ortak katmanın dosyası — iki dosyanın birlikte değişmesi programın yeniden başlatılmasında uygulanmalı). Çoğu müşteri yalnız 001 kullandığı için bu ret 2.5.2'nin YAYIN KAPISI: bu turun ZORUNLU İLK İŞİ 001'in Devri Yenile'si. Sonra D4c TUR 2'nin bıraktıkları: B5 (devirli = devirsiz: Açık Faturalar / Genel Bakış / Şirketler Özeti), K (ön denetimin kilit hesabı — KİLİT 4b-2'nin tek yer işlevi), G kalanı (Geri Al düzeltmeleri) ve DOĞRULANMADI'lar. YALNIZ SUNUCU + testler: istemciye YAZMAZSIN (aynı anda D5 TUR 2 istemcide çalışıyor). Temiz bağlamla yalnız aşağıdaki işler (ders 46).

{hazirlik(taban=TABAN, taban_ne=f"{UC} — {BASLATMA53['taban_ne']}")}
3. Sonra oku (kendi ağacında): D4c TUR 2 raporu `{DEVAM}/d4c2-rapor.md` (§0, §1, §5, §5a, §7, §9a, §13, §15, §16, §18, §20 TAMAMI), Devri Yenile tasarımı `{DEVAM}/d4c-yenile-tasarim.md` ve `{DEVAM}/d4c2-tasarim.md` (§ 001 ve takas bölümleri), takasın 001 hazırlığı (D4b — `server/lib/devir/swap.mjs` ve onu çağıran açılış / yeniden başlatma yolu; `git log --oneline -- server/lib/devir/swap.mjs` ile o turun rapor / tasarım belgesini bul ve oku), KİLİT 4b-3 raporu `{DEVAM}/kilit4b3-rapor.md` §0 (tabanında değişen davranış — iade kartı, devirli Mahsup Et), KİLİT 4b-2 raporu (`{DEVAM}/kilit4b2-rapor.md` — kilidin TEK YER işlevi; K'nin dayanağı), `docs/devir/DEVIR-PLANI.md` başındaki 2.5.1 OKUMA NOTU, §1 'Kullanıcı gözüyle akış' ve Geri Al / Yenile bölümleri; d4c2-rapor §18'in saydığı rapor bölümleri (d4a6-rapor §21, d4a7-rapor §26, d4a9-rapor §16, d4a10-rapor §18, d4a12-rapor §15 (a)) — G'nin kaynağı.

## DOSYA SINIRI
YAZAR (yalnız sunucu + test + kendi belgen): `server/lib/devir/**` (renew, swap, undo, iletiler, archives, archive-open, plan-reader, plan-worker, devir-worker, devir-backups — 001 Yenile, G, K), `server/routes/devir.mjs`, programın açılış / yeniden başlatma yolunda takasın 001 hazırlığını uygulayan yer (D4b'nin yazdığı nokta — YALNIZ 001 Yenile'nin aynı desenle uygulanması için; başka açılış davranışı DEĞİŞMEZ), B5 için Açık Faturalar / Genel Bakış / Şirketler Özeti'nin sunucu hesabı (`git grep` ile bul; YALNIZ devirli dosyadaki devir kalemi / açılış satırının sayılması — devirsiz dosyada sonuç birebir aynı) ve yaşlandırmanın 'Faturasız' kısmı (`server/lib/receivable-aging.mjs` — B5 gerektiriyorsa; D4a TUR 13'ün devir kalemi yaşlandırmasını DEĞİŞTİRMEDEN), testler (`test/devir-d4c3-*.test.mjs`, gerekirse `test/fixtures/`), kendi belgelerin (`{DEVAM}/d4c3-*`, `docs/kanit/2026-12-05/d4c3-*` ya da çalıştığın günün klasörü).
YAZILMAZ: `client/**` (BÜTÜNÜYLE — D5 TUR 2 çalışıyor), `server/lib/obligation-queue.mjs`, `server/lib/obligation-input.mjs`, `server/routes/invoices.mjs` (tek borç sırası ve iade / kart — KİLİT 4b-3'ün dosyaları; D4a TUR 14 sıradaki), kilidin tek yer işlevinin KENDİSİ (yalnız ÇAĞIRIRSIN — K), Mutabakat dosyası (D4a TUR 14'ün), göçler, `test/bagimsiz/**`, `.github/**`, `package.json`, `tools/**`, kılavuz (`client/kilavuz/**`, `docs/kilavuz/**`). Bir iş bu sınırın dışına çıkıyorsa KODLAMA — raporun 'D4a TUR 14'E' / 'BAŞ MİMAR KARARI GEREKİYOR' başlığına: dosya + gerekçe + önerilen değişiklik (yama metni olarak).
{BASLATMA53['calisan']}
{BASLATMA53['ortam']}
Kendi kopyaların `/dev/shm/d4c3-*` ve not defterinde `{SP}/d4c3/`. Ölçüm kilidi ortak: `{SP}/olcum.lock` (sıra beklenir, kilit zorlanmaz).
BİRLEŞİM: senin dalın ancak tabanındaki dört iş (KİLİT 4b-3, D4c TUR 2, H1, KC-36) çalışma dalına girdikten SONRA birleşir. BİTİŞTE KURU BİRLEŞİM (ZORUNLU, rapora): `git merge-tree --write-tree HEAD <hedef>` — {BASLATMA53['kuru_hedefler']}; çakışma varsa dosya adıyla.

## Kararlar (AYNEN)
D4c TUR 2 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2 iş listesi D, AYNEN — 001 kararı (3)(a), Geri Al sayımı (3)(d), DOĞRULANMADI'lar (5) buradan): {BM_D4C2_1}
D4c TUR 2 GÖREV METNİNİN KARARI (AYNEN — B5 / K / G'nin tanımı ve kaynakları buradan): {BM_D4C2_0}
KİLİT 4b-3 RAPORUNUN BAŞ MİMAR KARARLARI (AYNEN — tabanındaki davranış ve birleşim sırası): {BM_K4B3_1}
KC-36 RAPORUNUN BAŞ MİMAR KARARLARI (AYNEN — (5)'teki dört susma durumu senin dosyalarına değiyorsa programın davranışını OKU, rapora yaz; kodlama yalnız bir hata yeniden üretilirse): {BM_KC36_1}
TEK DAR KONTROL dk-a1213'ün KARARLARI (AYNEN — K1 (1 Ocak'ta Genel Bakış 'Bugün') BAŞ MİMAR KARARIYLA BU TURA alındı: B5 ile aynı dosya (SAKINCA SÜZGECİ: küçük, aynı yer); G1 ve F'nin sunucu kısmı D4a TUR 14'ün — senin DEĞİL): {BM_DKA1213_1}
D4a TUR 13 RAPORUNUN KARARLARI (AYNEN — X (bekleyen POS) D4a TUR 14'ün; Yenile × bekleyen POS kabul testi senin turunda 'değerlendir' — X tabanında yoksa DENENMEYEN'e): {BM_D4A13_1}
D4c TUR 1 RAPORUNUN BAŞ MİMAR KARARLARI (AYNEN — Devri Yenile'nin onaylı tasarım kararları): {BM_D4C1_R}
S-YEN-1 (2.5.2 iş listesi C, AYNEN — yanıt A, KULLANICI KARARI; 001 Yenile'de de aynen): {S_YEN_1}
KAPSAM KARARLARI (AYNEN): {BM_SORU11}
{BM_SORU12}
{YER_252}
DEVİR NEDEN DURDU (kullanıcı kararı, AYNEN — 001 Yenile'nin her ret / bekleme / yeniden başlatma durumu dört alanlı açık Türkçe cümleyle; iç kod / İngilizce YOK): {NEDEN}
WHATSAPP DEVİRDE (2.5.2, AYNEN — 001 Yenile'de bugünkü kurallar aynen): {WA_252}
2.5.1'DEN GELEN VERİ (2.5.2 iş listesi D, AYNEN — 001 Yenile ve Geri Al v2.5.1'in GERÇEK koduyla üretilmiş veride denenir): {BM_K4A_2}
DERS 59 — KULLANICI KARARI (AYNEN; bu turun her kalıcı kabul testine uygulanır): {BM_SORU6}
ÖBÜR TURLARDAN D4c TUR 3'E BIRAKILANLAR (iş listesi D'nin alt maddeleri, AYNEN):
""" + '\n'.join(f'[{k}] {v}' for k, v in P3.items()) + f"""

D4c TUR 2 RAPORU — §18 'SONRAKİ DEVİR TURUNA (D4c TUR 3)' (AYNEN — G'nin madde listesi buradan):
{R_D4C2_18}

D4c TUR 2 RAPORU — §16 (AYNEN — DOĞRULANMADI / DENENMEYEN'lerin bu turdaki karşılığı):
{R_D4C2_16}

D4c TUR 2 RAPORU — §13 (AYNEN; kararları yukarıda BM-D4C2-1 (3)):
{R_D4C2_13}

D4c TUR 2 RAPORU — §20 (AYNEN — D4a TUR 13 / 14 ile kesişen yerler):
{R_D4C2_20}

KALICI ÜRÜN KARARLARI (anayasadan): şirket = ayrı veri dosyası, kod 001, 002…; en çok 2 şirket — arşiv şirket SAYILMAZ; yedekler `backups\\<kod> - <ad>\\`; Şirket Verisini Sıfırla: önce zorunlu yedek; pasif düğmenin nedeni görünür yazıdır; yazım düzeni (iletilerdeki ekran adlarında her sözcüğün ilk harfi büyük, cümleler cümle düzeninde).

## İşler
0. TASARIM NOTU + NASIL BOZULUR (koddan ÖNCE, commit; `{DEVAM}/d4c3-tasarim.md`): (a) 001 Yenile'nin akışı — takasın 001 deseninden (hazırlık → günlük → yeniden başlatmada uygula → doğrula → eski dosya yedekte) hangi adımlar AYNEN, hangileri Yenile'ye özgü (düzeltme OTURUMU açıkken 001'in ortak katmanı nasıl davranır: oturum arşivin yazılabilir KOPYASINDA, canlı 001 dosyasına Bitir'e kadar DOKUNULMAZ — koddan doğrula); Bitir 001'de 'yeniden başlatmada uygula' ise kullanıcı ne görür, program yeniden başlayana kadar canlı dosya ne durumdadır, yeniden başlatma olmazsa (kullanıcı programı kapatmaz) ne olur; (b) B5 için Açık Faturalar / Genel Bakış / Şirketler Özeti'nin devirli dosyadaki sayımı — hangi satır çift sayılır / hiç sayılmaz (devir kalemi, açılış satırı, 'Faturasız'); (c) K için ön denetimin kilit hesabını tek yer işlevine bağlama; (d) G maddeleri tek tek (kaynak rapor bölümüyle). NASIL BOZULUR (anayasa; en az): yarıda kesilme (Bitir'den sonra, yeniden başlatmadan önce / sırasında elektrik kesintisi; uygulama yarıda), iki pencere / iki kullanıcı aynı anda Bitir, 001 ile 002 aynı anda Yenile, yeniden başlatmada dosya kilitli (Windows), disk dolu, Yenile sonrası Geri Al, Geri Al sonrası yeniden devir, sıfırlamadan sonra Geri Al, eski sürüm (v2.5.1'in gerçek koduyla üretilmiş) veri, ad / kod değiştir, sil + aynı adla yeniden aç, ayın 1'i / yıl sonu / sahte saat (ders 13), test ortamı ≠ gerçek kurulum (ders 14: yeniden başlatma test ortamında nasıl benzetiliyor, gerçek kurulumda ne olur).
1. 001'İN DEVRİ YENİLE'Sİ (MUTLAKA — 2.5.2 YAYIN KAPISI; BM-D4C2-1 (3)(a)): bugünkü ret (`yenile:yenile-001`) kalkar; 001'de Yenile takasın 001 desenini ('yeniden başlatmada uygula') kullanır. KABUL (iki TZ, sayılarla): 001'de devir → Yenile → oturumda Aralık faturası düzelt → Bitir → (yeniden başlatma benzetimi — testteki yol gerçek kurulumdaki yolla aynı kod; ders 14) → yeni yılın açılışı devirsiz eşdeğerle birebir (ekran değil API + veri tabanı sayıları: cari bakiyeleri, kasa, banka, açık kalemler, stok değeri, KDV devreden); Vazgeç / 2 saat → canlı ve arşiv BAYT BAYT aynı; Yenile → Geri Al ilk devrin yedeğine; YARIDA KESİLME (Bitir'den sonra, uygulama sırasında — zorla, ders 20: ön koşul betikle kurulur) → sonraki açılışta ya tam uygulanmış ya hiç uygulanmamış, ARA DURUM YOK, kullanıcıya dört alanlı cümle; 002 Yenile davranışı DEĞİŞMEZ (D4c TUR 2 testleri yeşil kalır). DURUM YANITI: Yıl Sonu Devri durum yanıtına 'yenilenebilir mi + neden' alanı (ör. `yenile: {{mumkun, neden}}` — biçimi tasarım notunda; neden dört alanlı ileti) — D5 TUR 2'nin ekranı bunu kullanır; 001'de uygulama bekliyorsa 'program yeniden başlatılınca uygulanacak' durumu ve cümlesi. DERS 48: dosya taşıyan / kilitleyen her yeni test yazıldığı gün yedek dalına gönderilir (CI yedek dallarında KOŞMAZ — Windows sonucu ana oturumun CI'sinde okunur; raporda 'DOĞRULANMADI: Windows' + hangi testler).
2. B5 + K1 (MUTLAKA; BM-D4C2-0 B5, S-KD3-3 = a; BM-DKA1213-1 K1): devirli dosyada Açık Faturalar, Genel Bakış ve Şirketler Özeti DEVİRSİZ EŞDEĞERİYLE aynı sayıyı verir (devir kalemi bir kez, açılış satırı faturasız alacak olarak doğru yerde); 'Faturasız' sütunu yaşlandırmadaysa düzeltme orada (D4a TUR 13'ün kalem yaşlandırması DEĞİŞMEDEN); 1 Ocak'ta yapılan devirde Genel Bakış 'Bugün' devir açılışını SAYMAZ (Bugün = Bu Ay mantığı). KABUL: eşdeğerlik tablosu (her ekran × devirli / devirsiz × iki TZ) + ders 59 verisi (yanlış sayım yollarının her birinde FARKLI sonuç).
3. K (MUTLAKA değilse 4'ten önce; BM-K4A-1 (1), BM-K4B1-1 (2)): devir ön denetiminin kural farkı / kilit hesabı KİLİT 4b-2'nin TEK YER işlevini çağırır (kendi kopya hesabı kalkar); kilidin tek tablo testine devir ön denetimi satırı (2.4.9 / 2.5.1 gerçek verisi dahil). Ön denetimin iletisi DEVİR NEDEN DURDU düzeninde.
4. G KALANI (§18'in maddeleri; her biri ayrı test + kaynak bölüm adı): d4a6 §21 (yedi madde, fiyat geçmişi sayımı kararı), d4a7 §26, d4a9 §16, d4a10 §18 (7a izi Geri Al → yeniden devir / geri yükleme sonrası AYNI; sıfırlamadan sonra Geri Al), TUR 12 §15 (a); tasarım §A'nın a3 (Sıfırla → Geri Al), a4 (7a izi), c, d satırları. Bir madde para / kapama kuralı netleştirmesi gerektiriyorsa KODLAMA — 'KULLANICIYA SORULMALI' (ders 43).
5. DOĞRULANMADI'LAR (BM-D4C2-1 (5)): (a) v2.5.1'in GERÇEK koduyla (git etiketi v2.5.1; ayrı `git worktree add --detach` kopyası, ders 23 / 54) API'den üretilmiş veride (en az 3 şirket değil 2 şirket sınırı: 001 + 002; 12+ ay; binlerce satır gerekmez, sınıf çeşitliliği gerekir) devir → Yenile → Geri Al, 001 ve 002'de; (b) iki şirket aynı anda Bitir yarışı ZORLA (ders 20 — ön koşul betikle; tek devir kilidi); (c) 1 M satırlı arşivde Yenile: bu ortamda bellek yetmiyor — ölçüm BETİĞİNİ yaz (ana oturum / Uzun Doğrulama koşar; S-HIZ20-1 = B: 1 M bütçesi 10 dk), raporda 'DOĞRULANMADI' + betik yolu.
6. GERİ AL SAYIMI BİRLEŞİK SORGU (BM-D4C2-1 (3)(d) — yalnız 1–5 bittikten sonra ve süre kalırsa): Geri Al sayımının +~30 ms'si tek birleşik sorguyla geri alınır; eşdeğerlik testi + aynı veri kopyasıyla önce / sonra (ders 47); yapılmazsa raporda 'YAPILMADI'.
7. KOMŞULAR (ders 9, 10, 58): değiştirdiğin her sunucu işlevini çağıran yollar (`git grep`, uzaklık 2 — TARAMA tablosu) + devir testlerinin tamamı (`test/devir-*.test.mjs`) + şema kapısı ve geri yükleme testleri (ortak katmana / yedeğe dokunuyorsan — 001 Yenile dokunur) + kaynak tarayıcılar (lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni, ci-kapi-listesi, kanit-araci) iki TZ. Tam `npm test` SENİN DEĞİL (ana oturum birleşimde bir kez koşar — ders 41); komşu listesi ve sonucu raporda.
8. HIZ (ders 53 (a)): değişen her yol (001 / 002 Yenile, durum yanıtı, Açık Faturalar / Genel Bakış / Şirketler Özeti devirli ve DEVİRSİZ, ön denetim, Geri Al) 100 bin veride önce / sonra — ana oturumun düzeneğiyle (`{SP}/ana-kabul`, betik/kabul.sh) ya da kendi betiğinle, ÖZEL ölçüm kilidi altında (`flock -x -w 3600 {SP}/olcum.lock`), ölçüm raporu /proc/loadavg yazar (ders 52); devirsiz dosyada kötüleşen yol birleşmez.

## Kabul
Her iş: eski kodda (taban; ayrı SEYREK kopya — `git worktree add --detach --no-checkout <yer> {TABAN}` → `git -C <yer> sparse-checkout set server client test tools docs .github .claude package.json package-lock.json` → `git -C <yer> checkout` → `ln -s {ANA}/node_modules <yer>/node_modules`; yer `/dev/shm/d4c3-<kısa>/…`; iş bitince `git worktree remove --force <yer>`) BEKLENEN NEDENLE kırmızı (iletisi okunur), sende yeşil, iki TZ. Devirsiz dosyada HİÇBİR sayı değişmez (Açık Faturalar, Genel Bakış, Şirketler Özeti, cari kartı eski ↔ yeni birebir). MUTASYON (ayrı kopya, iki TZ): 001 Yenile uygulaması yarıda kalınca ara durum bırakır; Vazgeç canlı dosyaya dokunur; uygulama iki kez koşar; 002 yolu 001 desenine kayar; durum yanıtının 'neden'i boş; B5'te devir kalemi iki kez / hiç sayılır; K1'de 'Bugün' devir açılışını sayar; ön denetim kendi kopya kilit hesabını kullanır; G'nin her maddesi için bir mutant — yaşayan mutant = eksik test → test eklenir, yeniden koşulur (yaşamaya devam ederse nedeni rapora). DERS 59 TABLOSU raporda.
KESİNTİYE DAYANIKLILIK: her koşu parçası ≤ ~10–15 dk; her bitmiş parçanın ham çıktısı ve her kod adımı HEMEN commit edilip yedek dalına gönderilir; rapor taslağı adım adım; 'SÜREN KOŞU' satırı her uzun koşudan önce.
BEKLEME (ders 50): arka plan koşusunu `sleep` / `while` döngüsüyle YOKLAMA; koşuyu arka planda başlat, bitiş bildirimini bekle ya da ön planda süre sınırıyla koş. Kendi arka plan işin sürerken turunu BİTİRME — rapor vermeden bitirme.

{KURALLAR_KULLANICI}
{kurallar('d4c3', taban=TABAN)}
{rapor()}
Rapora AYRICA: 001 YENİLE TABLOSU (adım · 001 · 002 · devirsiz eşdeğer · iki TZ · kesinti noktası · sonuç); NEDEN TABLOSU (eklenen / değişen her DEVİR NEDEN DURDU / Yenile / bekleme cümlesi AYNEN · hangi veriyle · dört alan); B5 EŞDEĞERLİK TABLOSU (ekran · devirli · devirsiz · fark); G TABLOSU (madde · kaynak bölüm · yapıldı / yapılmadı · test); 'D5 TUR 2 / D5 TUR 3'E' (ekranın kullanacağı yeni alanlar: uç · alan · örnek yanıt · gösterilecek cümle); 'D4a TUR 14'E' (sınır dışında kalan ve o tura önerilen değişiklikler).
"""

if __name__ == '__main__':
    yol = ANA + '/' + DEVAM + '/d4c3-istem.txt'
    open(yol, 'w', encoding='utf-8').write(D4C3)
    print('yazıldı', yol, len(D4C3), 'taban', UC)
