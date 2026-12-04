#!/usr/bin/env python3
# 2.5.2 KİLİT TUR 4b-2 görev metni — tek borç sırasının kilit kuralları (S-KLDK-2 / S-K3-1 / S-KS35-2 / S-KS35-6 = A, KS35-6'nın devirli hâli)
# + Kural Farkı Düzeltme'de fazla fiş (S-SONDA-K1 = A) + Mahsup Et ret kodu (BM-SE2-1 (2)) + kilit dar kontrollerinin 4b-2'ye bıraktıkları
# (BM-DKK4B1-1 (1), BM-DKKCSE-1 (1)(a) / (2) / (3) / (4), BM-DY3-2 (a), BM-D4A11-1 (6)).
# Kararlar 2.5.2 iş listesinden AYNEN çekilir. Ana oturum, 04.12.2026.
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/kilit4b2-uret.py   (TABAN etiketi: t252-k4b2-taban = çalışma dalı ucu; D4a TUR 2–11 + KC-35 + SE2 + KİLİT 4a / 4b-1 dahil)
ANA = '/home/user/ofis---y-netimi'
exec(open(ANA + '/docs/devir/2.5.2-DEVAM/ortak.py', encoding='utf-8').read())
IS2 = open(ANA + '/docs/2.5.2-IS-LISTESI.md', encoding='utf-8').read()

def satir(anahtar, metin=IS2):
    i = metin.find(anahtar); assert i >= 0, anahtar
    assert metin.find(anahtar, i + 1) < 0, 'tekil değil: ' + anahtar
    b = metin.rfind('\n', 0, i) + 1; e = metin.find('\n', i)
    return metin[b:e].strip()

Q_K31 = satir('- S-K3-1 (SORULACAK')
Q_KLDK2 = satir('- S-KLDK-2 (SORULACAK')
Q_KS352 = satir('- S-KS35-2 (SORULACAK')
Q_KS356 = satir('- S-KS35-6 (SORULACAK')
Q_SONDA = satir('- S-SONDA-K1 (SORULACAK')
BMSORU1 = satir('BM-SORU-1 (kullanıcı AYNEN')
K_KS35 = satir('S-KS35 (kullanıcı AYNEN: "ÖNERİLERİNİ UYGULA"')
K_DKK4A = satir('S-DKK4A-1 = A (kullanıcı AYNEN')
BMK4B0 = satir('BM-K4B-0 (KİLİT TUR 4b BÖLÜMÜ')
BMK4A2 = satir('BM-K4A-2 (KİLİT 4a AKIŞ')
BMSE21 = satir('BM-SE2-1 (SÜRÜCÜ EŞLEMESİ 2 RAPORU')
BMDKK4B1 = satir('BM-DKK4B1-1 (KİLİT 4b-1 AYRI TEK DAR KONTROLÜ')
BMSONDA = satir('BM-SONDA-K1 (KİLİT SONDASI SONUCU')
BMSORU8 = satir('BM-SORU-8 (kullanıcı AYNEN')
BMDKKCSE = satir('BM-DKKCSE-1 (KC-35 + SE2 TEK dar kontrol raporu')
BMDY32 = satir('BM-DY3-2 (DY3')
BMD4A111 = satir('BM-D4A11-1 (D4a TUR 11 RAPORU')
B_UKURAL = satir('Sürücülerin elle yazılan U kuralları değere bakmıyor')
BMK4B20 = satir('BM-K4B2-0 (KİLİT TUR 4b-2 GÖREV METNİNİN OKUMASI')

TABAN = 't252-k4b2-taban'
AD = 'kilit4b2'
KILIT4B2 = f"""Sen DestekOfis projesinde 2.5.2'nin KİLİT TUR 4b-2 kod ajanısın (TEK BORÇ SIRASI ve DÖNEM KİLİDİ — para çekirdeği; eforun high). Kullanıcının dört kapama kararını (S-KLDK-2 = A, S-K3-1 = A, S-KS35-2 = A, S-KS35-6 = A — kilitten SONRA yazılan iade / Mahsup Et'in kilitli dönemdeki belgeye etkisi; aşağıda AYNEN) tek borç sırasına uygularsın; S-KS35-6'nın kararı gereği iki yön (satış ve alış) BİRLİKTE ve devirli dosya senaryosuyla. Aynı turda: Kural Farkı Düzeltme ekranında fişin TAMAMI fazlayken ikinci ters fiş önerilmemesi (S-SONDA-K1 = A), Mahsup Et reddine program ret kodu (BM-SE2-1 (2)), kilit ailesinin dar kontrollerinin bu tura bıraktığı test / sınıflama işleri. KİLİT TUR 4b-1 (ret iletisi / kilit kartı / ipucu TEK sunucu hesabında + TABLO TESTİ) çalışma dalında — onun tek yer işlevini ve tablo testini GENİŞLETİRSİN, ikinci bir hesap yazmazsın. Temiz bağlamla YALNIZ bu işi yaparsın (ders 46). Kullanıcı şu an 2.5.1'i kullanıyor (kullanıcı 04.12.2026, AYNEN: "2.5.1 son sürüm"): değişen her kural 2.5.1'in GERÇEK koduyla üretilmiş veride de denenir — o veride sayıların nasıl değiştiği (eski ↔ yeni) raporun en başına yazılır.

KULLANIM (kullanıcının haftalık kullanım hakkı — S-252-HIZ-1 = A): gereksiz okuma / koşu yok; belgeleri yalnız işine gereken bölümüyle oku; her bitmiş adımı hemen commit edip yedek dalına gönder.

{hazirlik(kod=False, taban=TABAN, taban_ne="çalışma dalı ucu: D4a TUR 2–11 birleşimleri, KC-35 + SÜRÜCÜ EŞLEMESİ 2 (f1bcebfe9), KİLİT 4a ve 4b-1 dahil; D4a TUR 12 ve D5 TUR 1 HENÜZ YOK (ayrı ajanlarda sürüyor)")} Kâhin MODEL dosyaları OKUNMAZ; `test/bagimsiz/**` YALNIZ aşağıdaki DOSYA SINIRI'nda sayılan üç dosyada yazılır.
3. Sonra oku (yalnız gereken bölümler): `docs/devir/2.5.2-DEVAM/kilit3-tasarim.md` ve `kilit3-rapor.md` (S-T4-1 = A'nın kilit sınırı — bağın / mahsubun kilitten sonra yazılmasının bugünkü kuralı), `kilit4b1-tasarim.md` + `kilit4b1-rapor.md` (tek yer işlevi + tablo testi), `kc35-rapor.md`'nin KS35-2 / KS35-6 bölümleri (örnek sayılar) ve `se2-rapor.md`'nin Mahsup Et ret kodu bölümü; kod: `server/lib/obligation-queue.mjs` + `server/lib/obligation-input.mjs` (tek borç sırası ve girdisi; devirli dosyanın `withDevir` sarmalı), `server/lib/ledger-snapshots.mjs`, `server/routes/ledger.mjs`'in Dönem Kilidi ve Kural Farkı Düzeltme ön izlemesi blokları, `server/routes/invoices.mjs`'te Mahsup Et ucu (`/api/workspace/invoices/:id/offsets`) ve bağlı iade yolu (YALNIZ OKU — iade kuralı sırada uygulanır), `client/assets/hof-kural-farki.js`; testler: `test/kilit4a-s-kldk-1-252.test.mjs`, 4b-1'in tablo testi ve ekran senaryosu, `test/kilit-mutasyon-251.mjs`, `test/guvenilirlik/surumler.mjs` (eski sürümün GERÇEK kodunu açma yolu); araçlar: `test/bagimsiz/cari/kos.mjs` (cari koşucu — ret nedenini yanıtın kod alanından okur), `test/bagimsiz/cari/YAPIM-ASAMASI.json`, `test/bagimsiz/muhasebe-surucu/siniflama.json` + `kos.mjs`.

## DOSYA SINIRI
YAZABİLİRSİN: `server/lib/obligation-queue.mjs` ve `server/lib/obligation-input.mjs` (tek borç sırası ve girdisi — kilit sınırı kuralları; devirli dosya dalı dahil, `withDevir` sarmalının KENDİSİ değişmeden); `server/lib/ledger-snapshots.mjs`; `server/routes/ledger.mjs`'in YALNIZ Dönem Kilidi ve Kural Farkı Düzeltme ön izlemesi blokları (4b-1'in tek yer işlevi); `server/routes/invoices.mjs`'te YALNIZ Mahsup Et ucunun ret yanıtına kod alanı (iletinin METNİ değişmez); `client/assets/hof-kural-farki.js` (fazla fişi adıyla gösterme + Ters Kaydet yönlendirmesi; ders 57); `test/kilit-mutasyon-251.mjs`; `test/bagimsiz/cari/kos.mjs` YALNIZ Mahsup Et ret kodunun okunması; `test/bagimsiz/cari/YAPIM-ASAMASI.json` YALNIZ `--yapim-asamasi-yaz` çıktısı + elle paket etiketi (her elle etiket raporda tek tek); `test/bagimsiz/muhasebe-surucu/siniflama.json` YALNIZ s159 / d75 / 'KİLİT TUR 4b-2' kuralları; testler (`test/**`; `test/bagimsiz/**` yukarıdaki üç dosya DIŞINDA HARİÇ), kanıt, rapor.
YAZAMAZSIN: iki kâhinin modeli, öz testi, kararları, senaryoları, üreticisi, mutasyonu ve README'si (`test/bagimsiz/**` yukarıdaki üç dosya dışında); devir dosyaları (`server/lib/devir/**`, `server/routes/devir.mjs`) ve devir ön denetiminin iletisi; `server/lib/receivable-aging.mjs`; `server/routes/accounts.mjs`, `server/routes/cheques.mjs`, `server/lib/bank/money-lines.mjs`, `server/app.mjs`; `server/routes/ledger.mjs`'in türetme / kapı kısmı ve X.6'nın rows() kuralı; `server/lib/integrity.mjs`, `server/lib/ledger-opening.mjs`, şüpheli alacak / şüpheli defter dosyaları, göçler; Gider Ödemesi ve Ödeme Hatırlatma (SONRAKİ SÜRÜM — BM-SORU-11); KDV rotası, Rapor Merkezi, WhatsApp; kılavuz, `.github/**`, `package.json`, `tools/**`.
ÇALIŞAN ÖBÜR AJANLAR (dosyaları ayrık; ÇAKIŞMA OLURSA DUR, raporda yaz): devir yeri — D4a TUR 12 (yazar: `server/lib/devir/*.mjs`, `server/routes/devir.mjs` (Geri Al / Yenile mantığı hariç), `server/lib/receivable-aging.mjs` (faturasız hareketin yaşlandırma günü), `server/routes/tax.mjs` (sırayla mahsup ucu), `client/assets/hof-tax.js`, `server/app.mjs` resetData, `server/routes/accounts.mjs` (cari türü yolu), `server/routes/cheques.mjs`, `server/lib/bank/money-lines.mjs`, `server/routes/ledger.mjs`'in X.6 rows() kuralı); D5 TUR 1 (yalnız istemci — Yıl Sonu Devri ekranı). `server/routes/ledger.mjs` D4a TUR 12 ile ortak: yalnız Dönem Kilidi + Kural Farkı ön izlemesi bloklarına dokun, başka yerini YENİDEN DÜZENLEME. Tek borç sırası devirde de okunur (D4a TUR 12'nin devir planı onu kullanır) — devirli = devirsiz değişmezi senin kabulündedir.
DOSYA SINIRI DIŞINDA KALIRSA KODLAMA: bir iş yukarıdaki YAZAMAZSIN dosyalarından birine dokunmadan yapılamıyorsa DUR — 'BAŞ MİMAR KARARI GEREKİYOR' (neden, hangi satır, en küçük değişiklik önerisi + öneri yaması ve öneri testi kanıta); öbür işlere geç.

## Kararlar (AYNEN)
S-K3-1 (2.5.2 C, AYNEN — soru, örnek, seçenekler): {Q_K31}
S-KLDK-2 (2.5.2 C, AYNEN): {Q_KLDK2}
S-KS35-2 (2.5.2 C, AYNEN): {Q_KS352}
S-KS35-6 (2.5.2 C, AYNEN): {Q_KS356}
KULLANICI KARARI (2.5.2 D BM-SORU-1, AYNEN): {BMSORU1}
KULLANICI KARARI (2.5.2 D S-KS35, AYNEN): {K_KS35}
KULLANICI KARARI (2.5.2 D S-DKK4A-1, AYNEN): {K_DKK4A}
TUR BÖLÜMÜ (2.5.2 D BM-K4B-0, AYNEN): {BMK4B0}
2.5.1 VERİSİ (2.5.2 D BM-K4A-2, AYNEN): {BMK4A2}
S-SONDA-K1 (2.5.2 C, AYNEN): {Q_SONDA}
KİLİT SONDASI (2.5.2 D BM-SONDA-K1, AYNEN): {BMSONDA}
KULLANICI KARARI (2.5.2 D BM-SORU-8, AYNEN): {BMSORU8}
4b-1 DAR KONTROLÜ (2.5.2 D BM-DKK4B1-1, AYNEN): {BMDKK4B1}
SÜRÜCÜ EŞLEMESİ 2 (2.5.2 D BM-SE2-1, AYNEN — bu turu ilgilendiren (2)): {BMSE21}
KC-35 + SE2 DAR KONTROLÜ (2.5.2 D BM-DKKCSE-1, AYNEN — bu turu ilgilendiren (1)(a), (2), (3), (4)): {BMDKKCSE}
DY3 (2.5.2 D BM-DY3-2, AYNEN — bu turu ilgilendiren (3)(a)): {BMDY32}
D4a TUR 11 (2.5.2 D BM-D4A11-1, AYNEN — bu turu ilgilendiren (6)'daki yaşlandırma dağıtım sırası ve 'tests 0' maddesi): {BMD4A111}
SONRAKİ SÜRÜM (2.5.2 B, AYNEN — bilgi; bu turda genel düzen YAPILMAZ): {B_UKURAL}

BAŞ MİMAR KARARI (2.5.2 D BM-K4B2-0, AYNEN): {BMK4B20}

## İşler
0. NASIL BOZULUR listesi + kısa tasarım notu (koddan ÖNCE, commit; `{DEVAM}/kilit4b2-tasarim.md`): kilit L; kilitten önce / sonra yazılan belge, bağ, iade, Mahsup Et; bağsız tahsilat / ödemenin L anındaki kapanışı; taksitli faturanın kendi kartı; devirli dosya (K, arşiv, devir açılış kalemi). Her karar için bugünkü davranış (koddan ve programı çalıştırarak; örnek sayılarla) ↔ karardaki sayı. Sıra değiştir (bağsız tahsilat kilitten önce / sonra yazılmış; iade önce / Mahsup Et önce), sil + aynı tutarla yeniden gir, kilidi kaldır / ileri al / geri al (S-KLDK-1 = A sınırı), aynı gün iki belge, iki kullanıcı aynı anda, Geri Yükle, iki şirket, 2.5.1'den gelen veri. 'Hangi yanlış kod bu testi geçerdi?' sorusu her kabul verisi için YAZILI yanıtlanır (ders 59) — kararlardaki örnek sayılar dağıtım sırasını / tarihi / vade günü yerine devir gününü ayırt etmiyorsa ikinci veri eklenir.
1. S-KLDK-2 = A ve S-KS35-2 = A (iade): kilitten SONRA yazılan, kilitli dönemdeki faturaya bağlı iade, kilitten sonra bağlanan tahsilat gibi davranır (S-T4-1 = A çizgisi): kilit anındaki kapanış yerinde kalır, iadenin tutarı bağsız gibi en eski açık borca gider; taksitli faturanın KENDİ kartı da küçülmez (iade L itibarıyla açık kısmı en eski taksitten kapatır). Kabul: S-KLDK-2'nin örneği (SKF 900 / kart 600 / bağsız 300 / kilit 31.12.2026 / SKF2 300 / iade 300 → SKF2 kapalı, gecikmiş 0, kart ödenen 0 / kalan 600, bakiye 600) ve S-KS35-2'nin örneği (kart 900, taksit 1–2 ödenmiş, taksit 3 300 açık vade 01.04, bakiye 300) programın ekranlarında (Açık Faturalar, fatura kartı, Faturalar listesi, cari kartı / ekstre, taksit kartı, Vade Takip, takvim, zil, gecikmiş) ve API'de — sayılar veri tabanından / API'den okunur (ders 3). Kilitten ÖNCE yazılan iadenin bugünkü davranışı DEĞİŞMEZ (kanıtla).
2. S-K3-1 = A ve S-KS35-6 = A (Mahsup Et, iki yön): kilitten sonraki Mahsup Et, kilit anında bağsız kapanmış karşı belgeyi kapatır; kesilen kısım bağsız tahsilat / ödeme gibi en eski açık kaleme (alış yönünde yoksa Verilen Avans). Kabul: S-K3-1'in örneği (MHA 0, MHF3 0, Borç 10.000) ve S-KS35-6'nın örneği (açık S1 250, S2 150, Verilen Avans 150 (17.01), gecikmiş 400, bakiye 550). S-KSEML-1 = A (bağsız tahsilatla ÖNCEDEN kapanmış faturaya sonradan girilen Mahsup Et REDDEDİLİR — s159'un sırası) DEĞİŞMEZ; ikisinin ayrımı olay SIRASIDIR (BM-DKKCSE-1 (1)) — tasarım notunda iki sıra yan yana, ikisinin testi ayrı. Devirli dosya: BM-K4B2-0 (1) ölçütüyle iki yön × devirli / devirsiz (devirli = devirsiz değişmezi testte).
3. S-SONDA-K1 = A: Kural Farkı Düzeltme ön izlemesi fişin TAMAMI fazlayken (BM-K4B2-0 (2)) kilit hangi günde olursa olsun yeni fiş ÖNERMEZ; fazla fişi adıyla ('Fiş 2026-000001' biçiminde) gösterip Ters Kaydet'e yönlendirir; kilitsizken de fazla fişi adıyla söyler; kısmi fazlada bugünkü fark fişi önerisi sürer. 4b-1'in tek yer işlevinden türer (istemci hesap yapmaz). Kabul: BM-SONDA-K1'in verisi (v2.4.9 fikstürü → 2.5.1'in GERÇEK koduyla Fiş 2026-000001, 01.01.2026, 22.300,00 TL → 2.5.1'de kilit kaldırılır) 2.5.2'de kilitsiz, 30.09.2025, 30.12.2025, 31.12.2025 kilitlerinde: ekran ile Mutabakat Testi AYNI yolu gösterir, 31.12.2025'te ikinci fiş önerisi YOK; Ters Kaydet'ten sonra fark kapanır, Mutabakat temiz. Ekran görüntüsü BAKILIR (dört kilit yerinde).
4. TABLO TESTİ GENİŞLER (4b-1'in kalıcı tablo testi; iki TZ; 2.5.1'in GERÇEK koduyla üretilmiş veri): (a) S-SONDA-K1 hücreleri (3'teki dört kilit yeri); (b) BM-DKK4B1-1 (1): ipucu metninin adımları yapısal adımlarla 1:1 karşılaştırılır (yalnız ilk adımı yazan ipucu kırmızı) + 'aynı günü düzelten iki fiş' verisi (aynı günü düzelten öteki fişin 'daha geç' sayılması kırmızı); (c) 1 ve 2'deki kararların 2.5.1'den gelen verisi: 2.5.1'de kilit + kilitten sonra iade / Mahsup Et yazılmış dosya 2.5.2'de açılınca sayılar (eski ↔ yeni) tabloya ve raporun başına.
5. MAHSUP ET RET KODU (BM-SE2-1 (2), BM-DKKCSE-1 (3)): Mahsup Et'in her reddine programda kod alanı (iletinin METNİ AYNEN); cari koşucu (`test/bagimsiz/cari/kos.mjs`) ret nedenini bu koddan okur; 'eşleme' paketli 6 yapım aşaması kaydı kapanır ya da paket etiketi 'KİLİT TUR 4b-2'ye çevrilir (her biri raporda tek tek).
6. SÜRÜCÜ SINIFLAMASI (BM-DKKCSE-1 (1)(a), (2), (4)): s159'un elle yazılmış dört U kuralı K 'KÂHİN BAKIMI (S-KSEML-1 = A)' olur — PROGRAMA DOKUNULMAZ (ret doğru); S-K3-1'in U kuralları KALDIRILIR ve d75'te program = kâhin (AYNI) görülür (elle U kuralı değere bakmadığı için kabul U'nun KALKMASIYLA ölçülür); d75'in 12 yapım kaydındaki s159'dan kopyalanmış yanlış not gerçek sonuçla düzeltilir (DÜŞÜK-1); d71'in KIK taksit 'ödenen' kayıtları iki pakete (S-KLDK-2 + K1) bağlanır, 4b-2 kapatamazsa 'değeri değişen' diye dönmez (DÜŞÜK-6).
7. YAPIM AŞAMASI LİSTESİ (YAPIM AŞAMASI LİSTESİ KURALI — CLAUDE.md): 'Kilit paketi' ve 'KİLİT TUR 4b-2: …' paketli kayıtlar bu turda KAPANIR; liste `--yapim-asamasi-yaz` ile yeniden üretilir, ESKİ listeyle farkı dökülür (yeni / kapanan / değeri değişen / paketi değişen); her yeni kayıt paketine; adım REDDİ iletisi okunur; AYRIŞTIRILMADI 0; kapanmayan her kayıt nedeniyle raporda.
8. KİLİT MUTASYON ARACI (`test/kilit-mutasyon-251.mjs`; BM-DY3-2 (3)(a)): araç 'tests 0'da BELİRSİZ yazar (yaşıyor DEMEZ), eski sürüm kopyası `git worktree add --detach` ile kurulur (.git'li); 4b-2'nin yeni kuralları için mutantlar (iadeyi kilitten önce yazılmış say, taksitli kartı küçült, Mahsup Et'in kesilen kısmını bağsız yerine karşı belgede bırak, alış yönünü atla, devirli dalda K'yi kilit sayma, fazla fiş ölçüsünde kısmi ↔ tam, < ↔ ≤) — her biri testlerde YAKALANIR (kırmızı sayısı tabloda; yaşayan mutant = eksik test).
9. KOMŞULAR (ders 10; `git grep` ile, tahminle değil): tek borç sırasını okuyan HER yol — Açık Faturalar, fatura kartı, Faturalar listesi, cari kartı / ekstre / Cari Listesi, taksit kartı, Vade Takip, takvim, zil, gecikmiş göstergeleri, Alacak Yaşlandırma (BM-D4A11-1 (6): devirli dosyada vadesiz devir satırları kalanı en son alır — bu sıra korunur), mobil özet, Rapor Merkezi'nin cari raporları, devir planı okuyucusu (YALNIZ OKU; devirli = devirsiz), Geri Yükle, şirket sıfırlama; 'yazım düzeni', 'platform taşınabilirlik', 'lisans servisi izolasyonu', 'CI kapı listesi', 'kanıt aracı' tarayıcıları (ders 58). G2 komşu koşusu ≤ 30 dk parçalarla.
10. KÂHİN ↔ PROGRAM (birleşimden önce ana oturum da koşar): `npm run test:kahin-cari` ve `npm run test:kahin-defter` iki TZ; muhasebe sürücüsü (`test/bagimsiz/muhasebe-surucu/kos.mjs`) senaryo grubuyla İKİ parçaya bölünerek (BM-DY3-2 (3)(b) — tek parça 30 dk'yı aşıyor); 'KİLİT TUR 4b-2' ve 'Kilit paketi' sınıfı kalmaz; yeni fark PROGRAM BULGUSU ya da KÂHİN ŞÜPHESİ diye ayrıştırılır (ders 6) — kâhin değişmez.
11. HIZ (ders 47, 53 (a)): değişen her yol — Açık Faturalar, cari kartı / ekstre, Vade Takip, Faturalar listesi, Mahsup Et, bağlı iade kaydı, Kural Farkı ön izlemesi, Alacak Yaşlandırma — temiz-100k'da (`{SP}/ana-kabul/temiz-100k` — OKUNUR, YAZILMAZ; her koşu kendi benzersiz TAZE kopyan) kilitli ve kilitsiz, `flock -x {SP}/olcum.lock` ile, yük ≤ 2'de önce / sonra (aynı kopya; ders 15 / 52); ölçemiyorsan 'ÖLÇÜLMEDİ' + nedeni (ana oturum ölçer). Kötüleşen yol birleşmez.

## Kabul
A yeni testler tabanda ({TABAN}; ayrı kopya `/dev/shm/{AD}-eski`) BEKLENEN NEDENLE kırmızı (her kararın örneğinde bugünkü sayı; 31.12.2025 kilidinde ikinci fiş önerisi; Mahsup Et retinde kod yok — NEDEN okunur, ders 38), yenide yeşil, iki TZ; B 2.5.1'in GERÇEK koduyla üretilmiş veride değişen sayılar raporda eski ↔ yeni (kural dışı fark 0); C MUTASYON tablosu (İş 8) — yaşayan yok ya da her biri nedeniyle; D kâhin ↔ program iki TZ: 'KİLİT TUR 4b-2' / 'Kilit paketi' sınıfı 0, S-K3-1'in U kuralları yok, d75 AYNI, s159 K; E devirli = devirsiz (iki yön, iki TZ); F KİLİT 4a / 4b-1'in testleri ve tablo testi iki TZ yeşil; G değişen ekranlar ekran görüntüsünde okundu; H hız tablosu.

{KURALLAR_KULLANICI}

{kurallar(AD, taban=TABAN)}

{rapor()}
"""

if __name__ == '__main__':
    yol = ANA + '/' + DEVAM + '/kilit4b2-istem.txt'
    open(yol, 'w', encoding='utf-8').write(KILIT4B2)
    print('yazıldı', yol, len(KILIT4B2))
