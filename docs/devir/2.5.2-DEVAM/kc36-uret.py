#!/usr/bin/env python3
# 2.5.2 KÂHİN TOPLU BAKIMI — DEVİR / POS / KİLİT KISMI (BAĞIMLILIK ÖZETİ 16'nın kalanı; S-YER-1 = A, kullanıcı 04.12.2026):
# CARİ KÂHİNİ BAKIMI 36 + MUHASEBE KÂHİNİ BAKIMI 16 (devir bakımı K-D 4) — karar girdisi + görev metni.
# Kodu GÖRMEYEN ajan (ders 5, 40). Karar metinleri iş listesi C'den AYNEN çekilir (yalnız soru satırının baş parantezi — kaynak /
# ölçüm dosyası bilgisi — atılır; soru, seçenekler ve örnek sayılar AYNEN). Ana oturum, 04.12.2026.
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/kc36-uret.py   → docs/devir/2.5.2-DEVAM/kc36-kararlar.md + kc36-istem.txt
ANA = '/home/user/ofis---y-netimi'
exec(open(ANA + '/docs/devir/2.5.2-DEVAM/ortak.py', encoding='utf-8').read())
IS2 = open(ANA + '/docs/2.5.2-IS-LISTESI.md', encoding='utf-8').read()
TABAN_KC = 't252-kc36-taban'


def satir(anahtar, metin=IS2):
    i = metin.find(anahtar); assert i >= 0, anahtar
    assert metin.find(anahtar, i + 1) < 0, 'tekil değil: ' + anahtar
    b = metin.rfind('\n', 0, i) + 1; e = metin.find('\n', i)
    return metin[b:e].strip()


def karar(kod, yanit):
    """Soru satırı: baş parantez (kayıt / kaynak bilgisi) atılır, soru + seçenekler + sayılar AYNEN."""
    s = satir('- ' + kod + ' (SORULACAK')
    j = s.find('): '); assert j > 0, kod
    return '**' + kod + ' = ' + yanit + '** — ' + s[j + 3:].strip()


K = {
    'S-KDV7-1': karar('S-KDV7-1', 'B'),
    'S-D4A1-1': karar('S-D4A1-1', 'A'),
    'S-D4B1-1': karar('S-D4B1-1', 'A'),
    'S-D4B2-1': karar('S-D4B2-1', 'A'),
    'S-DKDV-1': karar('S-DKDV-1', 'B'),
    'S-YEN-1': karar('S-YEN-1', 'A'),
    'S-D4A2-1': karar('S-D4A2-1', 'A (S-D4A8-2 = B + C ile daraltıldı — aşağıda)'),
    'S-BKT2-1': karar('S-BKT2-1', 'A'),
    'S-D4A4-1': karar('S-D4A4-1', 'A'),
    'S-KS35-2': karar('S-KS35-2', 'A'),
    'S-KS35-6': karar('S-KS35-6', 'A'),
    'S-SUR7-2': karar('S-SUR7-2', 'A'),
    'S-D4A6-2': karar('S-D4A6-2', 'A (uç durum böyle kalsın — BİLİNEN SINIR)'),
    'S-D4A2345-1': karar('S-D4A2345-1', 'A'),
    'S-D4A8-2': karar('S-D4A8-2', 'B + C'),
    'S-SONDA-K1': karar('S-SONDA-K1', 'A'),
    'S-D4A11-1': karar('S-D4A11-1', 'A'),
    'S-D4A11-2': karar('S-D4A11-2', 'A'),
    'S-D4A11-3': karar('S-D4A11-3', 'A'),
    'S-DKA611-1': karar('S-DKA611-1', 'A'),
}

KARARLAR = f"""# CARİ KÂHİNİ BAKIMI 36 + MUHASEBE KÂHİNİ BAKIMI 16 (DEVİR BAKIMI K-D 4) — KARAR GİRDİSİ (2.5.2; TOPLU KÂHİN BAKIMININ DEVİR / POS / KİLİT KISMI; ana oturum yazdı, 04.12.2026)

Bu dosya bu bakımın TEK yeni karar kaynağıdır (CLAUDE.md ders 5, 40, 43). Önceki kararlar YALNIZ kâhinlerin kendi belgelerinden okunur (cari: `test/bagimsiz/cari/KARARLAR.md`; muhasebe: `test/bagimsiz/muhasebe/README.md`).
OKUMA KURALI (bağlayıcı): aşağıdaki soru metinleri iş listesinden AYNEN alınmıştır (yalnız baştaki kayıt / kaynak parantezi atıldı); içlerindeki "bugün …", "program …", "ölçüldü …", "kod …", "2.5.1'de …",
"devir DURUYOR", "ajanın ölçtüğü" cümleleri programın DAVRANIŞININ ÖLÇÜMÜDÜR — kural kaynağı DEĞİLDİR; kural, satır başındaki "= X" ile seçilen şıktır. Örnek sayıları sen kendin ELLE hesaplarsın; tutmazsa
kuralın metnine göre hesapladığını yaz, farkı raporda göster. Bir kuralın iki okuması çıkarsa KODLAMA — raporda "KULLANICIYA SORULMALI" (o alanlarda SUS). Modelinde bir kararın konusu (rapor, ekran,
sütun) HİÇ yoksa yalnız kuralı belgene yaz, senaryo ve dil eki AÇMA (DENENMEYEN'e, nedeniyle).

## 0. Yanıtların dayanağı (kullanıcının kendi iletileri, AYNEN)
- 02.12.2026 14:00 UTC, AYNEN: "önerini uygula" — S-KDV7-1 = B.
- 02.12.2026 14:23 UTC, AYNEN: "önerilerini uygula" — S-D4A1-1 = A.
- 03.12.2026 03:57 UTC, AYNEN: "sorularına önerini uygula" — S-D4B1-1 = A, S-D4B2-1 = A, S-DKDV-1 = B, S-YEN-1 = A.
- 03.12.2026 06:35 UTC, AYNEN: "ÖNERİNİ UYGULA" — S-D4A2-1 = A.
- 03.12.2026 11:15 UTC, AYNEN: "önerini uygula" — S-BKT2-1 = A.
- 03.12.2026 13:55 UTC, AYNEN: "ÖNERİNİ UYGULA" — S-D4A4-1 = A.
- 03.12.2026 14:12 UTC, AYNEN: "ÖNERİLERİNİ UYGULA" — S-KS35-2 = A, S-KS35-6 = A (aynı iletideki S-KS35-3 / 4 / 5 Gider Ödemesi — bu bakıma GİRMEZ, §3).
- 04.12.2026 03:51 UTC, AYNEN: "önerilerini uygula" — S-SUR7-2 = A, S-D4A6-2 = A, S-D4A2345-1 = A.
- 04.12.2026 05:56 UTC, AYNEN: "önerilerini uygula" — S-D4A8-2 = B + C.
- 04.12.2026 ~10:43 UTC, AYNEN: "önerini uygula bunuda tur 11 e alabilirsen al, karar senin" — S-SONDA-K1 = A.
- 04.12.2026 17:15 UTC, AYNEN: "küçültmeden yapalım o zaman tur 12 yi" + seçim ekranında üç soruda da öneri (A) — S-D4A11-1 = A, S-D4A11-2 = A, S-D4A11-3 = A.
- 04.12.2026 19:23 UTC, seçim ekranında AYNEN: "A — Eski kartta eski yer (Öneri)" — S-DKA611-1 = A.
- Kullanıcı 04.12.2026 19:04 UTC, AYNEN: "2.5.1 son sürüm" — müşterilerin bugün kullandığı sürüm 2.5.1'dir; "eski sürümden gelen veri" senaryoların 2.5.1 (ve öncesi) düzeniyle kurulur.

## 1. MUHASEBE KÂHİNİ — BAKIM 16 (DEVİR BAKIMI K-D 4)

### 1.1 Mahsup edilmemiş KDV ayları ve devir (S-D4A2-1 = A, S-D4A8-2 = B + C, S-D4A11-1 = A)
{K['S-D4A2-1']}

{K['S-D4A8-2']}

{K['S-D4A11-1']}

KÂHİNE DÜŞEN (üçü birlikte okunur — S-D4A8-2, S-D4A2-1'i daraltır): (a) devir ön denetimi, DEVREDİLEN YILIN (K'nin yılı) K ve öncesindeki mahsup edilmemiş her ayı için DURDURUR (ret kodu + ay listesi;
iletinin metni senin işin değil). (b) Devredilen yıldan ÖNCEKİ yılların mahsupsuz ayları devri DURDURMAZ — uyarı / bilgi satırı verir, devir bugünkü gibi açılışla sürer (191 / 391 / 190 / 360 bakiyeleri aynı).
(c) "Sırayla Mahsup Et": geçen yılın (bugünün yılı − 1) mahsupsuz aylarını en eskiden başlayarak tek tek, her ayı kendi ay sonu tarihli fişle mahsup eder (her fiş bugünkü KDV Mahsup Fişi kuralınla);
o yıl zaten devredildiyse adım YOK (ret). Tek yıllık dosyada yıl seçimi fark etmez. Kararın örneği (Kasım / Aralık / Ocak) ile (1) mahsuplu devirde devirli = devirsiz, (2) mahsupsuz Aralık'ta devir RET,
mahsuptan sonra kabul; ayrıca iki yıllık örnek (önceki yılın mahsupsuz ayı → uyarı, devir sürer).

### 1.2 KDV Özeti'nde atlanan ay (S-KDV7-1 = B)
{K['S-KDV7-1']}

KÂHİNE DÜŞEN: modelinde KDV Özeti (ay ay devreden / ödenecek) varsa: atlanan (mahsup edilmeden geçilmiş) ay, kendisinden SONRA mahsup fişi olan bir aysa hiç adım almaz (devreden ve azalış o ayda
gösterilmez; fişli ay fişin gösterdiğini, sonraki ay kalanı gösterir). Yoksa yalnız belgene yaz (DENENMEYEN).

### 1.3 Stok devri — değer ve K günü fiyatı (S-D4A4-1 = A, S-D4B1-1 = A, S-D4A6-2 = A)
{K['S-D4A4-1']}

{K['S-D4B1-1']}

{K['S-D4A6-2']}

KÂHİNE DÜŞEN: (a) devir her ürüne TEK açılış satırı yazar; açılış DEĞERİ arşivin K kapanış değeriyle kuruşu kuruşuna aynıdır (birim fiyat yalnız gösterim; miktar × yuvarlanmış birim fiyat
DEĞİL); devir denetimi değer üzerinden karşılaştırır — 300 Adet / 1.000,00 TL örneğinde açılış 1.000,00, 519'a fark 0. (b) Değer tabanı kart fiyatı olan ürünün K değeri K GÜNÜNDEKİ kart fiyatıyla
(7 Adet × 100,00 = 700,00; devir günü fiyatı 120,00 sonucu değiştirmez). (c) Fiyat geçmişi programda yokken (2.5.2'ye K'den sonra geçilmiş) K'den sonra değişmiş kart fiyatı: BİLİNEN SINIR — bu sınıf
SUS (anahtar adıyla), senaryo açılmaz.

### 1.4 Hesabı atanmamış banka / POS bakiyesi devirde (S-D4B2-1 = A)
{K['S-D4B2-1']}

KÂHİNE DÜŞEN: devir DURMAZ; 102.00 / 108.00 bakiyesi yeni yılda AYNI atanmamış alt hesaba K+1 tarihli açılışla, karşı hesap 519; devirli = devirsiz (örnek 700,00).
Modelinde bugün bu sınıf için bir devir reddi varsa kalkar (eski → yeni, karar numarasıyla).

### 1.5 Bankaya geçmemiş POS satışı devirde (S-D4A11-2 = A)
{K['S-D4A11-2']}

KÂHİNE DÜŞEN: devir DURMAZ. Komisyonu SATIŞTA yazılan (banka POS'u) bekleyen tutar yeni yıla İKİ satırla açılır: bekleyen brüt (örnek 800) borç + daha önce yazılmış komisyon (20) için ters satır;
net açılış 780 = eski yılın defteri. Komisyonu AKTARIMDA yazılan (ödeme kuruluşu) bekleyen tutar tek satır brüt (800). Yeni yılda bankaya geçişte brüt / komisyon ayrımı devirsizdeki gibi
(aktarımın brüt / komisyon / net tutarları devirli = devirsiz).

### 1.6 Açılış Eşleştirme'de 590 (S-DKDV-1 = B)
{K['S-DKDV-1']}

KÂHİNE DÜŞEN: Açılış Eşleştirme ile 590'a yazılan tutar YILIN kârının parçasıdır: arşivde 590 = 22.373,00 (örnek); devir denetimi planın dönem sonucunu 590 / 591 açılışıyla BİRLİKTE karşılaştırır
(devir durmaz); yeni yıla 22.373,00 geçmiş yıl kârı olarak aktarılır.

### 1.7 Kural Farkı Düzeltme'nin önerisi — fiş tamamen fazlaysa (S-SONDA-K1 = A)
{K['S-SONDA-K1']}

KÂHİNE DÜŞEN: modelinde Kural Farkı Düzeltme önerisi (kural_farki raporu / öneri alanı) varsa: etkin fişin TAMAMI fazlaysa (kilitli dönemde düzeltilecek fark kalmadıysa) öneri YENİ FİŞ DEĞİL,
"fazla fiş: <fiş> — Ters Kaydet" (kilit hangi günde olursa olsun; kilitsizken de); fişin yalnız bir KISMI fazlaysa bugünkü fark fişi önerisi. 2.5.1'den gelen "kilitsiz + etkin fiş" durumu senaryoyla
kurulur (2.5.1'in izin verdiği sıra: fiş → kilidi kaldır → yeniden kilitle).

### 1.8 Eski kurallı kilit dönemindeki Excel kartı (S-DKA611-1 = A) — defter tarafı
{K['S-DKA611-1']}

KÂHİNE DÜŞEN (iki kâhin AYNI kural): 2.5.0'dan önceki kural sürümüyle kilitlenmiş dönemde Kayıt Tarihi bulunan Excel / Sheets kartının ödenen kısmı hem defterde hem cari tarafta YÜKLEME GÜNÜNDE kalır
(kilitli dönemin Cari Mizanı = 120; örnekte ikisi 2.400); öbür kartlarda (kilitsiz ya da 2.5.0 ve sonrası kurallı kilit) S-SUR7-1 = A düzeni (Kayıt Tarihi) sürer. Kilit kural sürümü senin dilinde
"donem_kilitle {{kural}}" ile kurulur — yoksa SÜRÜCÜ İÇİN'e yaz.

## 2. CARİ KÂHİNİ — BAKIM 36

### 2.1 Devir açılışı olan carinin türü (S-D4A1-1 = A)
{K['S-D4A1-1']}

KÂHİNE DÜŞEN: devirli dosyada, devir açılış satırı olan carinin türü değiştirilemez (RET — devirsiz dosyada ≤ K hareketi olan caride bugünkü ret ile aynı kural); açılışı olmayan caride bugünkü gibi.

### 2.2 Devri Yenile — tahsilatın altına düşen kalem (S-YEN-1 = A)
{K['S-YEN-1']}

KÂHİNE DÜŞEN: Yenile DURUR (ret + çakışma: tahsilat, tutarı, düzeltilen kalem, yeni tutarı); cari bakiye ve kalem tutarları DEĞİŞMEZ. Bağ düzeltildikten sonra Yenile kabul. Modelinde Devri Yenile adımı
varsa (çakışma reddi var) bu sınıfı ekle; yoksa §4 dil eki yetkisiyle.

### 2.3 Kilitten sonraki iade / Mahsup Et — taksitli fatura ve alış yönü (S-KS35-2 = A, S-KS35-6 = A)
{K['S-KS35-2']}

{K['S-KS35-6']}

KÂHİNE DÜŞEN: (a) S-KS35-2: kilit sınırında bağ kuralı (§46 / §47) taksitli faturanın KENDİ kartına da aynen — kart KÜÇÜLMEZ; örnekte kart 900, taksit 3 300 açık (vade 01.04), bakiye 300.
(b) S-KS35-6: S-K3-1 = A'nın alış yönü simetrik — örnekte açık S1 250, S2 150, Verilen Avans 150, bakiye 550 (01.02'de); GECİKMİŞ 550 (S-K4B2-1 = A, aşağıda — kararın örnek metnindeki 400 bu satırda geçmez). Devirli dosyada (kilit yerine devir sınırı) AYNI kural (S-K4B2-4 = A, aşağıda): senaryonu kur.
YANITLANAN SORULAR (05.12.2026 03:35 UTC — kullanıcı AYNEN: "önerini uygula" = dördü de öneri A; kaynak 2.5.2 iş listesi C S-K4B2-1..4 + D BM-SORU-15): (i) S-K4B2-1 = A: yukarıdaki örnekte 01.02'deki GECİKMİŞ tutar 550 — mahsuptan kesilen 150 bağsız ödeme kalemi gibi gecikmişe girer (S96 = A ile tutarlı; kalemler toplamı = bakiye); bakiye 550 ve açık kalemler (S1 250, S2 150, Verilen Avans 150) aynen. (ii) S-K4B2-2 = A: Mahsup Et'in iki belgesi de kilitli dönemdeyse yeni kural YOK — kilitli dönemin iki belgesi kilit anındaki hâlinde kalır, yalnız mahsubun girildiği taraf ölçülür; bu sınıfta senaryo açma. (iii) S-K4B2-4 = A: devirli dosyada aynı mahsup (Aralık alışına Ocak'ta Mahsup Et) — S-KS35-6 = A devirde de geçerli, ≤K belgenin K'deki netleşmesi yerinde kalır: M1'in 01.01 değeri 250, 01.02 değeri 550 (S-T2-1 = B'nin örneği bu değerlerle). (iv) S-K4B2-3 = A (2.5.1'in yazdığı iade verisi olduğu gibi kalır) modeline girmez.

### 2.4 Cari Mizanı'nda devir sütunu (S-D4A2345-1 = A)
{K['S-D4A2345-1']}

KÂHİNE DÜŞEN: modelinde Cari Mizanı varsa: dönem başı yeni yılın ilk günüyse devir satırları cari başına NET Devir sütununda; Dönem Borç / Alacak yalnız yeni yılın hareketleri; başlangıç ilk günden
sonraysa bugünkü gibi (devir + aradaki hareketler Devir'de). Cari ekstresi iki satır kalır.

### 2.5 Alacak Yaşlandırma devirli = devirsiz (S-D4A11-3 = A)
{K['S-D4A11-3']}

KÂHİNE DÜŞEN: devir kalemi yaşlandırmada ASIL hareket gününü taşır — devirli dosyanın yaşlandırması devirsizle aynı (örnek: 28.12 Borç Yaz 700, vade 10.02 → iki dosyada '1–30 Gün'; Toplam Gecikmiş
iki dosyada 19.800). Modelinde yaşlandırma yoksa yalnız belgene yaz.

### 2.6 Excel taksit açılışı — Tahsilat raporlarının ayı ve Cari Listesi (S-SUR7-2 = A, S-BKT2-1 = A)
{K['S-SUR7-2']}

{K['S-BKT2-1']}

KÂHİNE DÜŞEN: (a) S-SUR7-2: cari DEFTER (ekstre, mizan, tarihli bakiye, Vade Takip) Kayıt Tarihi'nde (S-SUR7-1 = A — §47'de); TAHSİLAT RAPORLARI (Cari Bazında Tahsilat, Taksit Tahsilatları, Cari
ekranının Tahsilat'ı) 'Önceden Ödenen (Açılış)'ı YÜKLEME GÜNÜNDE gösterir. (b) S-BKT2-1: Cari Listesi'nin Tahsilat'ı ve kartı açılışı İÇERİR (S-GRT-1 ile aynı kural); yalnız açılışı olan cari 'Bu Dönemde
Ödeme Yapanlar'da görünür; Grup Özeti satırı = süzülmüş Liste kartı. Modelinde bu raporlar yoksa yalnız belgene yaz (DENENMEYEN).

### 2.7 Eski kurallı kilit dönemindeki Excel kartı — cari tarafı (S-DKA611-1 = A)
Karar metni ve kâhine düşen 1.8'de (iki kâhin AYNI kural).

## 3. BU BAKIMA GİRMEYENLER
- Gider Ödemesi'nin bütün kuralları ve soruları (S-KS35-3 / 4 / 5, S-DKKCSE-1): Gider Ödemesi kodu SONRAKİ SÜRÜME alındı (kullanıcı 04.12.2026). Bakım 35'te kurulan Gider Ödemesi senaryolarına DOKUNMA.
- Gelir Tablosu / Bilanço düzeltmesi ve ekranları: SONRAKİ SÜRÜME (kullanıcı 04.12.2026). Bu konuda yeni kural / senaryo açılmaz.
- Ödeme Hatırlatma ve WhatsApp kâhini: SONRAKİ SÜRÜME / ayrı bakım.
- Yanıtı gelmemiş sorular: hiçbiri işlenmez (SUS bile açılmaz).

## 4. DİL EKİ YETKİSİ (BAŞ MİMAR KARARI, 04.12.2026)
Bu bakımda YENİ DİL ADIMI / ALANI EKLENEBİLİR, yalnız şunlar için: (a) Sırayla Mahsup Et (1.1); (b) devirde bankaya geçmemiş POS satışı ve hesabı atanmamış banka / POS bakiyesi için gereken
alanlar (1.4, 1.5); (c) Kural Farkı Düzeltme önerisinin "fazla fiş" çıktısı (1.7); (d) Devri Yenile'nin tahsilat çakışması (2.2 — adım yoksa); (e) kilit kural sürümü (1.8 — alan yoksa); (f) Cari Mizanı
devir sütunu / yaşlandırma / Cari Listesi alanları (2.4–2.6 — yalnız rapor modelde zaten varsa). Başka her yeni adım gerekirse EKLEME — SUS + DENENMEYEN + raporda "SÜRÜCÜ İÇİN" satırı. Her yeni adım / alan
raporun "SÜRÜCÜ İÇİN" bölümünde alan alan (adım adı, alanlar, anlamı, beklenen ret kodları).
"""

YASAK_SOZ = ['server/', 'client/', '.mjs', 'invoice-math', 'general-ledger', 'preflight', 'unlockBlock', 'accounts.manage', 'report-center',
             'lineAccount', 'pg-tasarim', 'pg-rapor', 'docs/devir/', 'docs/kanit/', 'kanit/2026', '-rapor.md']
for s in YASAK_SOZ:
    assert s not in KARARLAR, 'karar girdisinde yasak söz: ' + s

KC36 = f"""Sen DestekOfis projesinde KÂHİN TOPLU BAKIMI ajanısın (2.5.2; devir / POS / kilit kısmı): CARİ KÂHİNİ BAKIMI 36 (`test/bagimsiz/cari/`) + MUHASEBE KÂHİNİ BAKIMI 16 = DEVİR BAKIMI K-D 4 (`test/bagimsiz/muhasebe/`). PARA ÇEKİRDEĞİNİN kodu görmeyen temiz oda modelleri. PROGRAMIN KODUNU GÖRMEZSİN (ders 5, 40). Eforun high. Yanıtın Türkçe. Temiz bağlamla YALNIZ bu bakımın girdisini işlersin (ders 46). Programla karşılaştırma koşusu SENİN işin DEĞİL (ana oturum yapar).

{KURALLAR_KULLANICI}

## Girdi
Tek YENİ karar kaynağın: `{ANA}/{DEVAM}/kc36-kararlar.md` (TAMAMINI oku — ana ağaçtan oku, kopyalama; başındaki OKUMA KURALI bağlayıcı). Önceki kararlar YALNIZ kâhinlerin kendi belgelerinden.

## Hazırlık
1. Kendi ağacında (kendi commit'in YOKKEN) `git reset --hard {TABAN_KC}`; `git log --oneline -1` ile doğrula. `git log --oneline -1 -- test/bagimsiz/cari/KARARLAR.md` ve `git log --oneline -1 -- test/bagimsiz/muhasebe/README.md` ikisi de kâhin toplu bakımı 35'in son hâlini (efd1256a7) göstermeli; değilse DUR ve bildir. G3 tabanı {TABAN_KC}. `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK).
2. ÖNCE oku: `CLAUDE.md` (dersler 1–59; özellikle 5, 6, 7, 13, 16, 22, 31, 38, 40, 43, 44, 52, 53, 54, 55, 56, 59), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md`, girdi dosyası; `test/bagimsiz/muhasebe/README.md` ('Kaynaklar', 'Senaryo dili', 'Model kapsamı', seçim tablosu, 'Değişmezler', 'KARAR GEREKİYOR', 'DENENMEYEN'; K-D, K-D 2, K-D 3 ve bakım 15 bölümlerinin TAMAMI; 'KDV', 'mahsup', 'stok', '102.00', '108.00', 'POS', '590', 'Kural Farkı', 'Excel', 'Yenile' geçen yerler); `test/bagimsiz/cari/KARARLAR.md` (başlıklar; §44–§47 TAMAMI; 'devir', 'Yenile', 'tür', 'iade', 'Mahsup Et', 'taksit', 'Excel', 'Tahsilat', 'yaşlandırma', 'Mizan' geçen bölümler — başlık + arama); kâhinlerin 'Kaynaklar' listesindeki kural kitabı ve devir planı bölümleri. Büyük dosyada tam okuma yerine başlık + arama (uzun satırlı belgede düzenli ifadeli grep takılabilir — python ile satır satır).

## Yasaklar (bağımsızlık — ders 5, 40)
- OKUNMAZ: `server/`, `client/`, `bulut/`, `packaging/`, `tools/` (yalnız `tools/kanit.mjs` ÇALIŞTIRILIR), programın `test/*.test.mjs` dosyaları, `test/e2e/`, `test/mutabakat/`, `test/bagimsiz/muhasebe-surucu/` (sürücü — OKUNMAZ, KOŞULMAZ), `test/bagimsiz/whatsapp-248/` ve öbür kâhinler, `test/bagimsiz/cari/YAPIM-ASAMASI.json` ve `BILINEN.json`; `docs/2.5.0-IS-LISTESI*`, `docs/2.5.1-IS-LISTESI*`, `docs/2.5.2-IS-LISTESI*` (HER sürümü — eski commit'teki hâli dahil); `docs/devir/**` (bu görevin girdisi `kc36-kararlar.md` ve kendi rapor dosyan HARİÇ — `d4*`, `d5*`, `kilit*`, `bkt*`, `dk-*`, `sur*`, `kc35-*`, `pg-*`, `SONRAKI-SURUM-AKTARIM.md` KESİNLİKLE okunmaz); `docs/erp/*-TASARIM.md`, `docs/erp/BILANCO.md` ve kâhinlerin 'Kaynaklar' listesinde OLMAYAN `docs/erp/` dosyaları; `docs/kanit/` altında başka ajanların dosyaları; git geçmişinin içeriği (yalnız kendi commit'lerin ve kâhin klasörlerinin `git log --oneline`'ı). CLAUDE.md'nin 'Açık iş' bölümünde programın durumu hakkında gördüğün hiçbir şey kural / beklenti kaynağı DEĞİLDİR.
- Cari kâhininin `kos.mjs`'i programı koşar: yalnız var olan adımların olay / alan EŞLEMESİNİ görmek için okunabilir, KOŞULMAZ, DEĞİŞTİRİLMEZ (`npm run test:kahin-cari` / `test:kahin-defter`'i ana oturum koşar). Yapım aşaması listesine DOKUNMA (ana oturum birleşimde üretir).
- YAZABİLECEĞİN: yalnız `test/bagimsiz/cari/**` (YAPIM-ASAMASI.json / BILINEN.json / kos.mjs HARİÇ), `test/bagimsiz/muhasebe/**`, `docs/kanit/<bugünün tarihi>/kc36-*` ve `{DEVAM}/kc36-rapor.md`. Başka her şey YASAK.

## İş (sırayla)
0. KURAL BAŞINA YORUM (KODDAN ÖNCE, AYRI commit — ders 40): muhasebe README'ye 'Kâhin bakımı 16 / K-D 4 (2.5.2 …)' bölümü, cari KARARLAR.md'ye yeni '## 48. 2.5.2 — Cari kâhini bakımı 36 …' bölümü. Girdinin her maddesi (muhasebe: 1.1–1.8; cari: 2.1–2.7) için: modelde bugün ne var, ne değişir, hangi alan SUS'a döner / SUS'tan çıkar, hangi eski beklenti değişir (eski → yeni, karar numarasıyla), kararın hangi sözüne dayanır; zaten işlenmişse 'zaten var — §X', yeniden işleme; konusu modelde yoksa 'kapsam dışı — <neden>' (DENENMEYEN).
1. DİL EKİ (girdi §4'ün yetkisiyle, yalnız orada sayılanlar) + MODEL: 1.1 (devredilen yıl durdurur / önceki yıllar uyarır / Sırayla Mahsup Et), 1.2, 1.3 (tek açılış satırı, K günü fiyatı, BİLİNEN SINIR'ın SUS'u), 1.4, 1.5, 1.6, 1.7, 1.8 + 2.7, 2.1–2.6. Var olan alanların anlamı değişiyorsa 'SÜRÜCÜ İÇİN'de alan alan yaz.
2. SENARYOLAR: her yeni / değişen kural için EN AZ bir elle senaryo; beklenenler ELLE (model koşulmadan; hesap yorumda) — girdinin örnekleri AYNEN (KDV Kasım / Aralık / Ocak: mahsuplu devirde Ocak devreden 400 / sonraki döneme 320, mahsupsuz Aralık'ta devir RET; iki yıllık dosyada önceki yılın mahsupsuz ayı uyarı + devir sürer; Sırayla Mahsup Et; S-KDV7-1 V3 / V6 (Temmuz 0, Ağustos 200 / 700, Eylül 500 / 200, Bu Yıl 3.300); 300 Adet / 1.000,00 TL; 7 Adet × 100,00 = 700,00; 102.00 = 700,00; POS 800 / 20 → 780; 590 örneği 22.373,00; 22.300,00 TL fazla fiş; Excel kartı 2.400 / 600, kilit 30.11.2026, eski kurallı kilit; S-D4A1-1 tür reddi; S-YEN-1 1.000 / 800 / 600; S-KS35-2 900 / 300; S-KS35-6 S1 250, S2 150, avans 150, gecikmiş 400, bakiye 550; S-D4A11-3 28.12 / 700 / '1–30 Gün'; S-SUR7-2 15.06 / 12.000 / 4.000, 30.11 bakiyesi 8.000,00). Her kabul verisi AYIRT EDİCİ (ders 59): her senaryonun yorumunda 'hangi yanlış kod bu testi geçerdi?' sorusunun yazılı yanıtı (ör. stokta yuvarlanmış birim fiyat × miktar 999,99 verir; tarih yerine vade, devir günü yerine hareket günü farklı dilime düşmeli). Rastgele üreticilere yeni adımlar DÜŞÜK oranla (tohumlu; eski tohumların beklenenleri yalnız yeni kuralın alanlarında değişebilir).
3. ÖZ TEST + MUTASYON: her yeni / değişen kuralın tersi en az bir mutant — örnek: önceki yılın mahsupsuz ayı da devri durdursun (S-D4A8-2 A); devredilen yılın mahsupsuz ayı yalnız uyarsın (S-D4A2-1 C); Sırayla Mahsup Et bugünün tarihli tek fiş yazsın / yanlış yılı alsın; atlanan ay adım alsın (S-KDV7-1 A); stok açılışı miktar × yuvarlanmış birim fiyat (S-D4A4-1 B) ya da iki satır; K değeri devir günü fiyatıyla (S-D4B1-1 B); 102.00 / 108.00 devri durdursun (S-D4B2-1 B); bekleyen POS tek satır net (S-D4A11-2 B); 590 tutarı 570'e (S-DKDV-1 A); tamamen fazla fişte yeni fiş önerilsin (S-SONDA-K1 B); eski kurallı kilitte ödenen kısım Kayıt Tarihi'ne taşınsın (S-DKA611-1 B); açılışlı carinin türü değişsin (S-D4A1-1 B); Yenile kalemi kapatıp avans yazsın (S-YEN-1 B); taksitli faturanın kartı küçülsün (S-KS35-2 B); alış yönü bugünkü okumada kalsın (S-KS35-6 B); devir satırları Dönem Borç / Alacak'a (S-D4A2345-1 B); devirli yaşlandırma vadeden (S-D4A11-3 C); Tahsilat raporu Kayıt Tarihi'nde (S-SUR7-2 B); Cari Listesi açılış hariç (S-BKT2-1 B). Her biri en az bir testte BEKLENEN NEDENLE kırmızı (iletisi okunur — ders 38). Önceki bakımların mutantları hâlâ yakalanıyor mu (yaşayan mutant adıyla; beklenen bedelse gerekçesiyle). Yeni mutantları ayrı koş; TAM mutasyon EN SONDA bir kez (iki saat dilimi AYRI arka plan işleri, her biri kendi sınırıyla — ders 55).
4. ESKİ KÂHİN KIRMIZISI: değişiklikten ÖNCE `git archive HEAD test/bagimsiz/muhasebe test/bagimsiz/cari | tar -x -C {SP}/kc36-<kısa>/eski/` (benzersiz klasör — ders 23, 25); yeni senaryolar eski modelde BEKLENEN NEDENLE kırmızı (yeni dil adımında 'bilinmeyen adım' da beklenen nedendir — yaz).
5. G3: cari kâhininde bakım 35'e, muhasebe kâhininde bakım 15'e (taban {TABAN_KC}) göre değişen / yeni / kalkan beklenenler senaryo senaryo; girdinin maddelerinin alanları DIŞINDA BEKLENMEYEN 0. SUS'a dönen / SUS'tan çıkan her anahtar adıyla ve maddesiyle.
6. TOPLU SORULAR: kararların söylemediği HER alt durum raporun 'KULLANICIYA SORULMALI' bölümünde TEK listede (durum, en küçük örnek, iki okuma, her okumada bakiye ve ilgili sayılar; çok uç durumsa üçüncü seçenek 'Uç durum böyle kalsın (BİLİNEN SINIR)'; 'Yaygın programlarda nasıl' — belgesi okunmadıysa 'okunmadı'); o alanlarda SUS. Önceki bakımlarda sorulanları YİNELEME.

## Yöntem
- Kâhinlerin testleri iki TZ (TZ=UTC ve TZ=Europe/Istanbul): `KANIT_DIR={SP}/kc36-<kısa>/kanit node tools/kanit.mjs kos kc36-<ad> -- python3 -I -B <dosya>` (muhasebe: kendi README'sindeki öz test / mutasyon komutları; cari: kendi README / KARARLAR'ındaki öz test ve mutasyon komutları). Ölçüm DIŞI HER koşu `flock -s -w 3600 {SP}/olcum.lock timeout -k 5 <sn> <komut>` altında (süre sınırı flock'un İÇİNDE; tek seferlik bekleme, döngü YOK).
- TEST BÖLME (kullanıcı 02.12.2026, AYNEN: "kapsayıcı kopmasına önlem olarak sen ve ajanlar 30 dakikayı geçecek testleri bölerek yapın"): tahmini süresi 30 dakikayı aşacak HER koşu (tam mutasyon, geniş tarama, tohum dizisi) ≤ ~30 dk'lık PARÇALARA bölünür; her parça kendi `kanit.mjs kos` kaydıyla (adın sonunda `-p<n>`) AYRI koşulur, biter bitmez kanıtı 'Kanıt:' commit'iyle kaydedilip yedek dalına gönderilir. Süresi bilinmeyen koşu önce küçük örnekle ölçülür. Parça tablosu raporda; eksik / yarım parça varsa sonuç BELİRSİZ (ders 2). Arka plan koşusu en çok 2 saat; sınır ölçülen sürenin 1,5 katından kısa olmaz (ders 55).
- Yük: önce `cat /proc/loadavg` (koşu başlatmayla AYNI adımda gönderme); 4'ün üstündeyse tek seferlik bekle (`timeout 600 bash -c 'until [ "$(cut -d" " -f1 /proc/loadavg | cut -d. -f1)" -lt 4 ]; do sleep 20; done'`), sonra yeniden oku. `free -g`'de kullanılabilir bellek 2 GB'ın altındaysa yük koşusu başlatma. Disk 5 GB'ın altına düşmez (`df -h /`). /tmp üzerinde boyut ölçme / tarama komutu koşma. Bu iş başka iki ajanla AYNI ANDA çalışır (kullanıcı kabul etti): yükü kendin artırma — mutasyonu iki TZ'de aynı anda koşma, parçaları sırayla koş.
- Kanıt (ham çıktılar) `docs/kanit/<bugünün tarihi>/kc36-*` altında, ayrı 'Kanıt:' commit'leriyle. Not defterin BENZERSİZ: `{SP}/kc36-<kısa>/`.

{kurallar('kc36', kod=False, taban=TABAN_KC)}

## Rapor (son iletin; Türkçe; kısa cümle, madde, tablo)
EN BAŞTA beş-altı cümlelik sonuç. Sonra: madde madde yorum (1.1–1.8, 2.1–2.7; 'zaten var' ve 'kapsam dışı' olanlar dahil); yeni dil adımları / alanları ve SÜRÜCÜ İÇİN (alan alan; anlamı değişen var olan alanlar; değişmediyse 'değişmedi'); SUS'a dönen / SUS'tan çıkan anahtarların TAM listesi (kâhin + senaryo + anahtar + madde); yeni / değişen elle senaryolar ve değerleri (tablo; her birinde 'hangi yanlış kod geçerdi' yanıtı — ders 59); öz test + mutasyon sayıları iki TZ (çıkış kodlarıyla, parça tablosuyla); eski modelde kırmızı + nedenleri; yaşayan mutantlar; G3 dökümü (beklenmeyen 0); KULLANICIYA SORULMALI; BAŞ MİMAR KARARI GEREKİYOR; SONRAKİ SÜRÜME; DENENMEYEN; OKUNAN DOSYALARIN TAM LİSTESİ (satır aralıklarıyla — bağımsızlık denetimi için); değişen yollar; commit listesi; dal ucu ve yedek dalının son commit'i; ana oturumun yeniden koşacağı komutlar (her biri tek satır, süresiyle).
"""

if __name__ == '__main__':
    for ad, metin in (('kc36-kararlar.md', KARARLAR), ('kc36-istem.txt', KC36)):
        yol = ANA + '/' + DEVAM + '/' + ad
        open(yol, 'w', encoding='utf-8').write(metin)
        print('yazıldı', yol, len(metin))
