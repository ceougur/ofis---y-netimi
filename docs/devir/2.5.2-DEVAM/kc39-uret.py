#!/usr/bin/env python3
# 2.5.2 KÂHİN TOPLU BAKIMI — CARİ KÂHİNİ BAKIMI 39 + MUHASEBE KÂHİNİ BAKIMI 19 (devir bakımı K-D 7) — karar girdisi + görev metni.
# SÜRDÜRME PLANI 7. adımın birleşik düzeltme turuyla AYNI ANDA (D BM-SORU-25 'KÂHİN TARAFI sonraki TOPLU kâhin bakımında';
# BM-SORU-26 (4); TOPLU KÂHİN BAKIMI kuralı; S-YER-1 = A — kâhin bakımı üçüncü ajan). Kodu GÖRMEYEN ajan (ders 5, 40).
# Karar metinleri iş listesi C'den AYNEN çekilir (yalnız soru satırının baş parantezi — kaynak / ölçüm / kod turu bilgisi — atılır;
# S7B1-B'nin süreç kuyruğu da atılır). Kod turlarının raporlarındaki ÖLÇÜLMÜŞ sayılar ve kod ajanlarının yazdığı kural cümleleri
# girdiye KONMAZ (ders 5, 32, 40) — G1 / KTA-IADE / KTA-POS2 raporlarının 'kâhin bakımına girdi' bölümleri bu yüzden AYNEN girmez:
# karşılıkları kullanıcı kararları + senaryo kurulumu (veri, sıra, tarih) olarak yazılır. Ana oturum, 10.12.2026.
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/kc39-uret.py   → docs/devir/2.5.2-DEVAM/kc39-kararlar.md + kc39-istem.txt
import subprocess
ANA = '/home/user/ofis---y-netimi'
exec(open(ANA + '/docs/devir/2.5.2-DEVAM/ortak.py', encoding='utf-8').read())
IS2 = open(ANA + '/docs/2.5.2-IS-LISTESI.md', encoding='utf-8').read()
TABAN_KC = 't252-s7-d'        # 7. adımın sınama ağacı (KC-38 dahil); birleşik turun da tabanı
TABAN_UC = 'c319431b4'
SON_CARI = '979d98e67'        # KC-38'in cari KARARLAR.md'ye son dokunan commit'i (taban ağacında)
SON_MUH = '3b695420d'         # KC-38'in muhasebe README'sine son dokunan commit'i (taban ağacında)


def git_(*a):
    return subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True, check=True).stdout.strip()


assert git_('rev-parse', TABAN_KC + '^{commit}').startswith(TABAN_UC), 'taban etiketi kaydı'
assert git_('log', '--format=%H', '-1', TABAN_KC, '--', 'test/bagimsiz/cari/KARARLAR.md').startswith(SON_CARI)
assert git_('log', '--format=%H', '-1', TABAN_KC, '--', 'test/bagimsiz/muhasebe/README.md').startswith(SON_MUH)
_k = git_('show', TABAN_KC + ':test/bagimsiz/cari/KARARLAR.md')
assert '\n## 50. 2.5.2 — Cari kâhini bakımı 38' in _k and '\n## 51.' not in _k, 'cari KARARLAR son bölümü'
_m = git_('show', TABAN_KC + ':test/bagimsiz/muhasebe/README.md')
assert '\n## Kâhin bakımı 18 / K-D 6 ' in _m and 'Kâhin bakımı 19' not in _m, 'muhasebe README son bölümü'


def satir(anahtar, metin=IS2):
    i = metin.find(anahtar); assert i >= 0, anahtar
    assert metin.find(anahtar, i + 1) < 0, 'tekil değil: ' + anahtar
    if anahtar.startswith('\n'):
        i += 1  # satır başını arayan anahtar: '\n' önceki satıra ait
    b = metin.rfind('\n', 0, i) + 1; e = metin.find('\n', i)
    return metin[b:e].strip()


def karar(kod, yanit, bas=None):
    """Soru satırı ('- KOD (' ile başlar): baş parantez (kayıt / kaynak bilgisi) atılır, soru + seçenekler + sayılar AYNEN.
    Yanıtın satırdaki kayıtla aynı olduğu denetlenir."""
    s = satir('\n- ' + kod + ' (')
    j = s.find('): '); assert j > 0, kod
    bas_par = s[:j]
    assert ('YANITLANDI' in bas_par) and ('= ' + yanit + ' (' in bas_par or '= ' + yanit + ' ' in bas_par), kod + ': yanıt kaydı tutmuyor'
    return '**' + kod + ' = ' + yanit + '** — ' + s[j + 3:].strip()


K = {
    'KS38-1': karar('KS38-1', 'A'),
    'KS38-2': karar('KS38-2', 'B'),
    'KS38-3': karar('KS38-3', 'A'),
    'S-KTA2-1': karar('S-KTA2-1', 'B'),
    'S-KTAPOS-1': karar('S-KTAPOS-1', 'B'),
    'S-KTAPOS-2': karar('S-KTAPOS-2', 'A'),
}
# S7B1-B: sorunun sonundaki süreç kuyruğu (programın sınama / birleşim durumu) kâhine gitmez — kural ve seçenekler AYNEN kalır.
_s = karar('S7B1-B', 'C')
_kes = '; 7. adım bu farkın iki kırmızı alt testi'
assert _s.count(_kes) == 1 and _s.count('Yanıta kadar ne kodda ne kâhinde kesinleşir') == 1
K['S7B1-B'] = _s[:_s.find(_kes)] + '.'
assert K['S7B1-B'].endswith('Yanıta kadar ne kodda ne kâhinde kesinleşir.'), K['S7B1-B'][-80:]

KARARLAR = f"""# CARİ KÂHİNİ BAKIMI 39 + MUHASEBE KÂHİNİ BAKIMI 19 (DEVİR BAKIMI K-D 7) — KARAR GİRDİSİ (2.5.2; devir / POS / kilit kısmının dördüncü bakımı; ana oturum yazdı, 10.12.2026)

Bu dosya bu bakımın TEK yeni karar kaynağıdır (CLAUDE.md ders 5, 40, 43). Önceki kararlar YALNIZ kâhinlerin kendi belgelerinden okunur (cari: `test/bagimsiz/cari/KARARLAR.md` — son bakım 38 = §50;
muhasebe: `test/bagimsiz/muhasebe/README.md` — son bakım 18 / K-D 6).
OKUMA KURALI (bağlayıcı): aşağıdaki soru metinleri iş listesinden AYNEN alınmıştır (yalnız baştaki kayıt / kaynak parantezi ve S7B1-B'nin sonundaki süreç cümlesi atıldı); içlerindeki "program …", "bugün …",
"ölçüm …", "ÖLÇÜLDÜ …", "sınama …", "s7-c / s7-d …", "2.5.1'de …", "2.5.2'nin şimdiki kodu …" cümleleri programın DAVRANIŞININ ÖLÇÜMÜDÜR — kural kaynağı DEĞİLDİR; kural, satır başındaki "= X" ile seçilen
şıktır (seçeneğin kendi cümlesi). Kullanıcı kararının kendi örnek sayılarını ELLE yeniden hesaplarsın; tutmazsa kuralın metnine göre hesapladığını yaz, farkı raporda göster. "SENARYO VERİSİ" başlıklı
satırlar yalnız KURULUMDUR (veri, sıra, tarih): beklenen değerleri SEN kendi modelinle, kararlardan hesaplarsın — girdide beklenen sayı verilmediyse uydurma, hesapla. Bir kuralın iki okuması çıkarsa
KODLAMA — raporda "KULLANICIYA SORULMALI" (o alanlarda SUS). Modelinde bir kararın konusu (rapor, ekran, sütun, adım) HİÇ yoksa yalnız kuralı belgene yaz, senaryo ve dil eki AÇMA (DENENMEYEN'e,
nedeniyle) — §4'ün yetkisi dışında. "devirli = devirsiz" ölçütü devir planının ve senin belgelerinin değişmezidir; bu girdide yeni bir kural değil, kararların ölçütü olarak geçer.

## 0. Yanıtların dayanağı (kullanıcının kendi iletileri, AYNEN)
- 10.12.2026 16:03 UTC, AYNEN: "Önerilerini uygula" — KS38-1 = A, KS38-2 = B, KS38-3 = A (o an açık üç soru; üçü öneriyle yazılmıştı; para / kapama kuralı kullanıcının kendi iletisiyle — ders 43).
- 10.12.2026 16:23 UTC, AYNEN: "C şıkkı" — S7B1-B = C.
- 10.12.2026 10:21 UTC, AYNEN: "önerini uygula" — S-KTA2-1 = B.
- 10.12.2026 11:10 UTC, AYNEN: "ÖNERİLERİNİ YAP" — S-KTAPOS-1 = B, S-KTAPOS-2 = A.
- 10.12.2026 03:46 UTC, AYNEN: "devam et, ajanları kaldığı yerden devam ettir. soruların için önerilerini uygula." — S-KTAH-1 = A (bakım 38 §1.2'de işlendi; 1.7 bunun iade belgesi eşi).
- Kullanıcı 04.12.2026 19:04 UTC, AYNEN: "2.5.1 son sürüm" — "eski sürümden gelen veri" senaryoları 2.5.1 (ve öncesi) düzeniyle kurulur.

## 1. CARİ KÂHİNİ — BAKIM 39

### 1.1 Kilitli / devredilmiş dönemdeki BAĞSIZ ya da taksit kartlı POS tahsilatının kilitten sonraki iadesi (KS38-1 = A)
{K['KS38-1']}

KÂHİNE DÜŞEN: bakım 38'de bu sınıfta açılan SUS KALKAR. Kural: bakım 38 §1.1'in (S-KC37-1 = B — bağlı tahsilat) ayrı borç kalemi BAĞSIZ tahsilata ve taksit kartına bağlı POS tahsilatına da uygulanır —
kilitli / devredilmiş dönemin kapanışları değişmez, iade tutarında iade günü vadeli AYRI borç kalemi açılır. Devirli dosyada da aynı (devirli = devirsiz). Alt durumlar (her biri ayrı cari — ders 59):
(i) kilitli, devirsiz dosya — bağsız tahsilat; (ii) devirli dosya — bağsız tahsilat (tahsilat devredilen yılda); (iii) taksit kartına bağlı POS tahsilatı (kilitli dönemde), kilitten sonra kısmi iade —
var olan adımlarınla kurulabiliyorsa (kurulamıyorsa DENENMEYEN, nedeniyle; §4).
SENARYO VERİSİ: kararın örneği AYNEN, yıl 2026 → 2027 (F1 300 vade 01.12.2026; F2 200 vade 10.12.2026; 05.12.2026 bağsız POS tahsilatı 500; kilit / K 31.12.2026; 08.01.2027 iade 200). Kararın kendi sayıları
(F1 / F2 açık 0; carinin 200'lük tek kalemi vade 08.01.2027; 20.01.2027'de gecikmiş 200; yaşlandırmada 0–30 gün) ELLE doğrulanır. (iii) için kart ve vadeleri SEN seç — ders 59: A ile B'yi (iade
kart taksitini / faturayı geri açar) hem açık kalemde hem yaşlandırma diliminde ayıran bakış günü.

### 1.2 Ayrı POS iadesi kalemi yazıldıktan sonra kilit kaldırılır ya da tahsilattan önceki bir güne alınırsa (KS38-2 = B)
{K['KS38-2']}

KÂHİNE DÜŞEN: bakım 38'de bu sınıfta açılan SUS KALKAR. Kural: ayrı kalem kilitli dönemi korumak içindir; kilit kalkınca ya da tahsilattan ÖNCEKİ bir güne alınınca ayrı kalem KALKAR, iade
asıl faturayı (S-SUR-1 = B kuralınla) açar — fatura kendi vadesiyle açık görünür. Kilit değişmeden iadenin düzenlenmesi bu sınıf DEĞİLDİR (bakım 37'nin S-K4B4-1 = A kuralı AYNEN).
SENARYO VERİSİ: kararın örneği senin d85 C2 senaryon (F2 500 vade 20.09; 05.10 bağlı POS tahsilatı 500; kilit 31.10; 05.11 iade 100; sonra kilit 03.10'a alınır) — kararın sayıları (F2 100 açık, vade
20.09, gecikmiş 100, bakiye 100) ELLE doğrulanır. Ders 59 eşleri (ayrı cariler): kilit TAMAMEN kaldırılır; kilit tahsilatla iade ARASINDAKİ bir güne alınır (tahsilat hâlâ kilitli dönemde); kilit
önce tahsilattan önceye alınır, sonra yeniden tahsilatı kapsayan güne getirilir. Son iki eşte kendi kurallarından TEK okuma çıkmıyorsa 'KULLANICIYA SORULMALI' (iki okuma + her birinde açık kalem,
vade, gecikmiş; çok uç olduğu için üçüncü seçenek 'Uç durum böyle kalsın (BİLİNEN SINIR)') ve o alanlarda SUS.

### 1.3 Kilit yokken yazılmış (kilit sonradan konmuş) satış iadesinde Mevcut Borç kartının gösterimi (KS38-3 = A)
{K['KS38-3']}

KÂHİNE DÜŞEN: bakım 38'in 1.6 için verdiği tek okuma (Y38-4 — kart toplamı 300, tahsil edilen 0) bu kararla GERİ ALINIR: kilit yokken yazılmış iadede kart Toplam 600 / Ödenen 300 / Kalan 300
(kararın 'İKİ SEÇENEKTE AYNI' sayıları AYNEN geçerli). d81 / d86 / d87'de kart toplamı ve tahsil edilen eski → yeni, anahtar anahtar. Hangi kuralının bu sonucu verdiğini yaz (bakım 38'in
girdisindeki iki okumadan hangisi — dayandığın sözlerle); kural değişikliği yalnız bu sınıfla sınırlı (kilit VARKEN yazılan iade — S-KLDK-2 = A / S-K4B3-2 = B — DEĞİŞMEZ).
SENARYO VERİSİ: kararın örneği (senin d81 senaryon) AYNEN; bakış günleri 15.01 / 15.03 / 15.04 (kararın gecikmiş sayıları 300 / 400 / 600) ve kartın vadelerinden birinin ertesi günü.

### 1.4 2.5.1'in Dönem Kilidi varken yazdığı (yazım anı işareti olmayan) satış iadesi (S-KTA2-1 = B)
{K['S-KTA2-1']}

KÂHİNE DÜŞEN: belgene kural olarak yaz — 2.5.1 ve öncesinin yazdığı iade 2.5.1'deki gibi kalır; kilit kuralları (S-KLDK-2 = A, S-K4B3-2 = B, bakım 38 §1.1) yalnız 2.5.2'nin YAZDIĞI iadeye.
SENARYO AÇMA: senin dilin bir iadeyi 'eski sürümün yazdığı' diye kuramaz; bu sınıfın bağımsız beklentisi 2.5.1'in gerçek kodudur (eski sürüm fark testi — ana oturum). DENENMEYEN'e nedeniyle yaz.

### 1.5 Devirli dosyada kısmen bankaya geçmiş POS kaydına yeni yılda iadenin üst sınırı (S-KTAPOS-1 = B)
{K['S-KTAPOS-1']}

KÂHİNE DÜŞEN (cari): modelinde POS iadesinin üst sınırı (aşan iade RET) VARSA devirli dosyada sınır devirsizdeki gibi kaydın BÜTÜNÜ (önceki iadeler — devredilen yıldakiler dahil — düşülür); yoksa
yalnız belgene yaz (kapsam dışı — DENENMEYEN). Muhasebe tarafı 2.3'te.
SENARYO VERİSİ: kararın örneği, yıl 2026 → 2027 (15.10.2026 1.200 POS, 3 taksit 400; iki taksit 2026'da bankaya geçer; K 31.12.2026; 10.01.2027 iade 300; 15.01.2027 iade 500) — devirli / devirsiz.
Ders 59: ardından 20.01.2027'de 450'lik üçüncü iade (kaydın bütününü aşar → iki dosyada RET) ve yalnız taşınan kısmı sayan okumayı ayıran 500'lük iade.

### 1.6 Kayıt tahsilatı ve stok satışından alınmış, K'de bankaya geçmemiş POS'un yeni yıla taşınması (S-KTAPOS-2 = A)
{K['S-KTAPOS-2']}

KÂHİNE DÜŞEN (cari): bakım 38 §1.7 (S-KTAX-1 = A) bu iki türü zaten saymıştı; bu karar kapsamın 2.5.2'de yapıldığını söyler. Modelinde kayıt / stok yoksa 'kapsam dışı' AYNEN; varsa 'zaten var — §X'
ya da eksik alt durumu ekle: taksitlerinin bir kısmı K'den önce bankaya geçmiş; K'den önce kendi kısmi iadesi olmuş.

### 1.7 K'de açık iade belgesinin devri (BAŞ MİMAR KARARI — devirli = devirsiz; S-KTAH-1 = A ile aynı yön)
BAŞ MİMAR KARARI (10.12.2026; devirli dosyanın sınamasında görüldü): devredilen yılda yazılmış ve K'de AÇIK kalan iade belgesi — satış iadesi (biz müşteriye borçluyuz) ve alıştan iade (tedarikçi bize
borçlu) — yeni yıla kendi açık kalemiyle geçer; yeni yıldaki Açık Faturalar / Açık Alacak / Açık Borç / gecikmiş / yaşlandırma devirli = devirsiz. Karşı yönlü açık belgeyle yalnız Mahsup Et kapatır
(S-KTAH-1 = A — bakım 38 §1.2). Modelin bunu zaten veriyorsa 'zaten var — §X' yaz, yalnız senaryo ekle.
SENARYO VERİSİ: K = 31.12.2026; ayrı cariler — (a) 10.11.2026 satış faturası 500, 15.11.2026 tahsilat 500, 01.12.2026 faturaya bağlı satış iadesi 120 (iade açık kalır); (b) aynı, ama tahsilat 450
(fatura iadeden önce 50 açık); (c) alış faturası 400, ödeme 400, 05.12.2026 bağlı alıştan iade 100. Devirli / devirsiz; yeni yılda iki bakış günü (biri 31.01.2027'den sonra).
Ders 59: (a)'da iadenin açık kalemini yok sayan model ile faturayı yeniden açan modeli ayıran alan.

### 1.8 Ters sıralı Excel kartının 'Excel'de ödenmiş' kısmının günü (S7B1-B = C)
{K['S7B1-B']}

KÂHİNE DÜŞEN (cari): dilinde Excel kartı yoksa (bakım 36–37) kapsam dışı — belgene yalnız 'S7B1-B = C — BİLİNEN SINIF' notu (aşağıda 2.5).

## 2. MUHASEBE KÂHİNİ — BAKIM 19 (DEVİR BAKIMI K-D 7)

### 2.1 Bağsız / taksit kartlı POS tahsilatının kilitten sonraki iadesi — defter ve kalem tarafı (KS38-1 = A)
Karar 1.1'de AYNEN. KÂHİNE DÜŞEN: yeni defter kuralı YOK — iadenin fişi bugünkü POS iadesi kuralınla (bakım 18 İ18-1'in bağsız eşi); modelin açık kalem / gecikmiş taşıyorsa bu sınıftaki SUS
KALKAR (ayrı kalem, iade günü vadeli); devirli = devirsiz. Senaryo verisi 1.1 ile aynı.

### 2.2 Kilit kalkınca / tahsilattan önceki güne alınınca ayrı kalem kalkar (KS38-2 = B)
Karar 1.2'de AYNEN. KÂHİNE DÜŞEN: modelindeki 'kalem yazıldığı andaki kilitle' okuması bu sınıfta B'ye DÖNER (eski → yeni, anahtar anahtar); defter fişleri değişmez. Ders 59 eşleri 1.2 ile aynı;
tek okuma çıkmayan eşte aynı soru (1.2 ile TEK soru) ve SUS.

### 2.3 Devirli dosyada POS iadesinin üst sınırı (S-KTAPOS-1 = B)
Karar 1.5'te AYNEN. KÂHİNE DÜŞEN: senin POS iadesi aşım reddin devirli dosyada kaydın bütününü (devredilen yıldaki iadeler dahil) sayıyorsa 'zaten var — bakım 18 §X' yaz ve kararın örneğini
senaryo olarak ekle; saymıyorsa düzelt (eski → yeni). Senaryo verisi 1.5 ile aynı (iki taksit 2026'da bankaya geçmiş; 400 yeni yıla taşınmış; Ocak 2027'de bankaya geçiş satırları ve iadelerin
fişleri devirli = devirsiz).

### 2.4 Kayıt / stok kaynaklı bekleyen POS'un devri (S-KTAPOS-2 = A)
Karar 1.6'da AYNEN. KÂHİNE DÜŞEN: bakım 18 §2.3 (S-KTAX-1 = A + S-D4A11-2 = A — dört tür) bu iki türü kapsıyorsa 'zaten var — §X'; eksik alt durumu ekle: (i) kayıt tahsilatı POS 900 (3 × 300),
ilk taksit 20.12.2026'da bankaya geçmiş, kalanı K'de bekliyor; (ii) aynı kayıtta 15.12.2026'da 100 kısmi POS iadesi; (iii) stok satışı POS 500, valör 05.01.2027 — K = 31.12.2026, iki komisyon
türünden modelinde olanlar; devirli / devirsiz (açılış ve Ocak'taki aktarım satırları, 108 / 102 / 653, 120). Beklenenleri SEN hesaplarsın.

### 2.5 Ters sıralı Excel kartı (S7B1-B = C)
Karar 1.8'de AYNEN. KÂHİNE DÜŞEN: senin S-SUR7-1 = A kuralın (ödenmiş kısım Kayıt Tarihi'nde — 'modül = defter') DEĞİŞMEZ, ters sırada da (ders 40 — kâhin programa uydurulmaz). Kullanıcı C'yi
seçti: ters sırada programın cari tarafı ile senin kuralın arasındaki fark BİLİNEN SINIR'dır — belgene 'S7B1-B = C — BİLİNEN SINIF' adıyla yaz (KDV-DAHIL-ISKONTO / KASA-ACILIS-649 gibi: kural
değişmez, karşılaştırmada bu sınıfın farkı adıyla ayrılır). YENİ DİL ADIMI AÇMA: modelinde ters sıra (yüklemeden SONRA ileri alınan Kayıt Tarihi) yoksa senaryo DENENMEYEN (nedeniyle); varsa
kararın örneğini senaryo yap (10.11.2025 yükleme — Toplam 3.000, Ödenen 600, Kayıt Tarihi 10.11.2025; 20.01.2026'da Kayıt Tarihi 15.01.2026'ya düzeltilir) ve hangi alanların bu sınıfa düştüğünü yaz.

### 2.6 Muhasebe tarafında değişmeyenler
- KS38-3 = A (kart gösterimi) ve S-KTA2-1 = B (2.5.1'in yazdığı iade): fişler değişmez; modelin açık kalem / kart taşımıyorsa 'kapsam dışı', taşıyorsa 1.3 / 1.4 ile AYNI kural.
- 1.7 (K'de açık iade belgesinin devri): açılış bakiyeleri (120 / 320) devirli = devirsiz zaten değişmezin; 'zaten var — §X'.

## 3. BU BAKIMA GİRMEYENLER
- S-DKA611-1 = A'nın 'ikisi de içeride' alt sınıfı (2.5.0'dan önce kilitlenmiş dönemdeki Excel kartı): bakım 37 §1.6'da işlendi — yeni iş YOK ('zaten var — §X').
- Ayrı POS iadesi kaleminin 'Kalan'ı ve fazla ödenmiş taksitli faturaya kilitsiz iade: bakım 37–38'deki beklentilerin AYNEN (değişmez).
- İleti cümleleri, ekran adları, Mutabakat'ın iç denetimleri, 'Sırayla Mahsup Et' düğmesi: kâhinin işi değil.
- Gider Ödemesi, Gelir Tablosu / Bilanço, Ödeme Hatırlatma: SONRAKİ SÜRÜME (bakım 36 §3 AYNEN).
- Yanıtı gelmemiş soru: YOK (10.12.2026 16:23 UTC'den beri açık soru yok).

## 4. DİL EKİ YETKİSİ (BAŞ MİMAR KARARI, 10.12.2026)
Bu bakımda YENİ DİL ADIMI AÇILMAZ; var olan adımlara yeni ALAN da eklenmez — tek istisna: 1.1 (iii) taksit kartına bağlı POS tahsilatı, YALNIZ kart ve POS adımların zaten varsa ve aralarında
bağ kurmak bir alanla yapılabiliyorsa. Başka her eksik: SUS + DENENMEYEN + raporda "SÜRÜCÜ İÇİN" satırı (adım adı, alanlar, anlamı, beklenen ret kodları).
"""

YASAK_SOZ = ['server/', 'client/', '.mjs', 'invoice-math', 'general-ledger', 'preflight', 'unlockBlock', 'accounts.manage', 'report-center',
             'lineAccount', 'pg-tasarim', 'pg-rapor', 'docs/devir/2', 'docs/kanit/', 'kanit/2026', '-rapor.md', '/dev/shm', 'sonda', '.txt',
             'plan.mjs', 'apply', 'obligation', 'lock-guide', 'hof-', 'kuyruk', 'archive_refs', 'KC-38 raporu', '§25', 'integrity',
             'party:', 'invoice:offset', 'yedek-ana', '/root/', 'g1-rapor', 'kta2-', 'ktapos', 'YAPIM', 'BILINEN.json', 'kos.mjs']
for s in YASAK_SOZ:
    assert s not in KARARLAR, 'karar girdisinde yasak söz: ' + s

KC39 = f"""Sen DestekOfis projesinde KÂHİN BAKIMI ajanısın (2.5.2; devir / POS / kilit kısmının dördüncü bakımı — TOPLU): CARİ KÂHİNİ BAKIMI 39 (`test/bagimsiz/cari/`) + MUHASEBE KÂHİNİ BAKIMI 19 = DEVİR BAKIMI K-D 7 (`test/bagimsiz/muhasebe/`). PARA ÇEKİRDEĞİNİN kodu görmeyen temiz oda modelleri. PROGRAMIN KODUNU GÖRMEZSİN (ders 5, 40). Eforun high. Yanıtın Türkçe. Temiz bağlamla YALNIZ bu bakımın girdisini işlersin (ders 46). Programla karşılaştırma koşusu SENİN işin DEĞİL (ana oturum yapar).

{KURALLAR_KULLANICI}

## Girdi
Tek YENİ karar kaynağın: `{ANA}/{DEVAM}/kc39-kararlar.md` (TAMAMINI oku — ana ağaçtan oku, kopyalama; başındaki OKUMA KURALI bağlayıcı). Önceki kararlar YALNIZ kâhinlerin kendi belgelerinden.

## Hazırlık
1. Kendi ağacında (kendi commit'in YOKKEN) `git reset --hard {TABAN_KC}`; `git log --oneline -1` ile doğrula ({TABAN_UC} olmalı). `git log --oneline -1 -- test/bagimsiz/cari/KARARLAR.md` {SON_CARI}'i, `git log --oneline -1 -- test/bagimsiz/muhasebe/README.md` {SON_MUH}'yi göstermeli (kâhin bakımı 38'in son hâli); değilse DUR ve bildir. G3 tabanı {TABAN_KC}. `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK).
2. ÖNCE oku: `CLAUDE.md` (dersler 1–60; özellikle 5, 6, 7, 13, 16, 22, 31, 38, 40, 43, 44, 52, 53, 54, 55, 56, 59), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md`, girdi dosyası; `test/bagimsiz/muhasebe/README.md` ('Kaynaklar', 'Senaryo dili', 'Model kapsamı', seçim tablosu, 'Değişmezler', 'KARAR GEREKİYOR', 'DENENMEYEN'; bakım 17 / K-D 5 ve bakım 18 / K-D 6 bölümlerinin TAMAMI; 'POS', 'iade', 'kilit', 'kalem', 'gecikmiş', 'S-SUR', 'Excel', 'Kayıt Tarihi', 'BİLİNEN', 'KDV-DAHIL', 'KASA-ACILIS', 'kayıt', 'stok', '108', '653' geçen yerler); `test/bagimsiz/cari/KARARLAR.md` (başlıklar; §48–§50 TAMAMI; 'POS', 'iade', 'S234', 'S237', 'S239', 'S-SUR-1', 'C13.4', 'bağlar önce', 'Y25-3', 'Y38-', 'kilit', 'kart', 'Mahsup Et', 'devir', 'Açık Fatura', 'Açık Borç', 'yaşlandırma', 'gecikmiş', 'd81', 'd85', 'd86', 'd87' geçen bölümler — başlık + arama); kâhinlerin 'Kaynaklar' listesindeki kural kitabı ve devir planı bölümleri (`docs/devir/DEVIR-PLANI.md` — 'Kaynaklar'da sayılan bölümler). Büyük dosyada tam okuma yerine başlık + arama (uzun satırlı belgede düzenli ifadeli grep takılabilir — python ile satır satır).

## Yasaklar (bağımsızlık — ders 5, 40)
- OKUNMAZ: `server/`, `client/`, `bulut/`, `packaging/`, `tools/` (yalnız `tools/kanit.mjs` ÇALIŞTIRILIR), programın `test/*.test.mjs` dosyaları, `test/e2e/`, `test/mutabakat/`, `test/guvenilirlik/`, `test/fixtures/`, `test/bagimsiz/muhasebe-surucu/` (sürücü — OKUNMAZ, KOŞULMAZ), `test/bagimsiz/whatsapp-248/` ve öbür kâhinler, `test/bagimsiz/cari/YAPIM-ASAMASI.json` ve `BILINEN.json`; `docs/2.5.0-IS-LISTESI*`, `docs/2.5.1-IS-LISTESI*`, `docs/2.5.2-IS-LISTESI*` (HER sürümü — eski commit'teki hâli dahil); `docs/devir/**` (bu görevin girdisi `kc39-kararlar.md`, kendi rapor dosyan ve 'Kaynaklar'daki `docs/devir/DEVIR-PLANI.md` HARİÇ — `d4*`, `d5*`, `kilit*`, `kta*`, `ktb*`, `bkt*`, `dk-*`, `sur*`, `g1*`, `s7*`, `birlesik*`, `kc35-*`, `kc36-*`, `kc37-*`, `kc38-*`, `pg-*`, `ortam/`, `SONRAKI-SURUM-AKTARIM.md` KESİNLİKLE okunmaz); `docs/erp/*-TASARIM.md`, `docs/erp/BILANCO.md` ve kâhinlerin 'Kaynaklar' listesinde OLMAYAN `docs/erp/` dosyaları; `docs/kanit/` altında başka ajanların dosyaları; `{SP}/` altında yalnız `yuk-kilit.sh` okunur (öbür her şey — ana oturumun yeniden üretim betikleri ve ham çıktıları dahil — OKUNMAZ); git geçmişinin içeriği (yalnız kendi commit'lerin ve kâhin klasörlerinin `git log --oneline`'ı). CLAUDE.md'nin 'Açık iş' bölümünde programın durumu hakkında gördüğün hiçbir şey kural / beklenti kaynağı DEĞİLDİR.
- Cari kâhininin `kos.mjs`'i programı koşar: yalnız var olan adımların olay / alan EŞLEMESİNİ görmek için okunabilir, KOŞULMAZ, DEĞİŞTİRİLMEZ (`npm run test:kahin-cari` / `test:kahin-defter`'i ana oturum koşar). Yapım aşaması listesine DOKUNMA (ana oturum birleşimde üretir).
- YAZABİLECEĞİN: yalnız `test/bagimsiz/cari/**` (YAPIM-ASAMASI.json / BILINEN.json / kos.mjs HARİÇ), `test/bagimsiz/muhasebe/**`, `docs/kanit/<bugünün tarihi>/kc39-*` ve `{DEVAM}/kc39-rapor.md`. Başka her şey YASAK.

## İş (sırayla)
0. KURAL BAŞINA YORUM (KODDAN ÖNCE, AYRI commit — ders 40): muhasebe README'ye 'Kâhin bakımı 19 / K-D 7 (2.5.2 …)' bölümü, cari KARARLAR.md'ye yeni '## 51. 2.5.2 — Cari kâhini bakımı 39 …' bölümü. Girdinin her maddesi (cari: 1.1–1.8; muhasebe: 2.1–2.6; §3'tekiler 'girmeyen') için: modelde bugün ne var, ne değişir, hangi alan SUS'a döner / SUS'tan çıkar, hangi eski beklenti değişir (eski → yeni, karar numarasıyla), kararın hangi sözüne dayanır; zaten işlenmişse 'zaten var — §X', yeniden işleme; konusu modelde yoksa 'kapsam dışı — <neden>' (DENENMEYEN). 1.3'te bakım 38'in tek okumasının geri alınışı ve yeni sonucun hangi kuralından çıktığı bu commit'te (dayandığın sözlerle).
1. MODEL: 1.1 (SUS kalkar — bağsız ve kartlı), 1.2 / 2.2 (SUS kalkar — kilit değişince ayrı kalem kalkar), 1.3 (d81 / d86 / d87 kart gösterimi), 1.5 / 2.3, 1.6 / 2.4, 1.7, 2.1, 2.5 (BİLİNEN SINIF adı). Var olan alanların anlamı değişiyorsa 'SÜRÜCÜ İÇİN'de alan alan yaz. §4 dışında yeni dil adımı / alanı YOK.
2. SENARYOLAR: her yeni / değişen kural ve her KAPSAM EKİ için EN AZ bir elle senaryo; beklenenler ELLE (model koşulmadan; hesap yorumda) — kullanıcı kararlarının örnekleri AYNEN (KS38-1: F1 / F2 açık 0, 200'lük tek kalem vade 08.01, 20.01'de gecikmiş 200, yaşlandırmada 0–30 gün; KS38-2: F2 100 açık, vade 20.09, gecikmiş 100, bakiye 100; KS38-3: bakiye 600, SKF2 300 açık, kart Toplam 600 / Ödenen 300 / Kalan 300, taksit kalanları 0 / 100 / 200, gecikmiş 300 / 400 / 600), 'SENARYO VERİSİ' satırlarının kurulumları (beklenenleri SEN hesaplarsın). Her kabul verisi AYIRT EDİCİ (ders 59): her senaryonun yorumunda 'hangi yanlış kod bu testi geçerdi?' sorusunun yazılı yanıtı. Devirli senaryolar iki dosyalı (devirli / devirsiz) ve iki saat dilimine duyarlı tarih seç (gece yarısı İstanbul ↔ UTC; ders 13). Rastgele üreticilere bu bakımda yeni adım EKLEME (20.11 kuralı — sonraki sürüme).
3. ÖZ TEST + MUTASYON: her yeni / değişen kuralın tersi en az bir mutant — örnek: bağsız POS tahsilatının kilitten sonraki iadesi en son kapanan faturayı geri açsın (KS38-1 B); kilit tahsilatın önüne alınınca ayrı kalem kalsın (KS38-2 A); kilit yokken yazılan iade kartın toplamını küçültsün (KS38-3 B); devirli dosyada POS iade sınırı yalnız taşınan kısım olsun (S-KTAPOS-1 A); K'de açık iade belgesi devirde kaybolsun / asıl faturayı yeniden açsın; kayıt / stok POS'unun bankaya geçmiş kısmı da açılışa girsin. Her biri en az bir testte BEKLENEN NEDENLE kırmızı (iletisi okunur — ders 38). Önceki bakımların mutantları hâlâ yakalanıyor mu (yaşayan mutant adıyla; beklenen bedelse gerekçesiyle). Yeni mutantları ayrı koş; TAM mutasyon EN SONDA bir kez (iki saat dilimi AYRI arka plan işleri, her biri kendi sınırıyla, SIRAYLA — ders 55).
4. ESKİ KÂHİN KIRMIZISI: değişiklikten ÖNCE `git archive HEAD test/bagimsiz/muhasebe test/bagimsiz/cari | tar -x -C {SP}/kc39/eski/` (benzersiz klasör — ders 23, 25; DİSKTE); yeni / değişen senaryolar eski modelde BEKLENEN NEDENLE kırmızı — İKİ saat diliminde (bakım 38'de yalnız UTC koşulmuştu); yalnız KAPSAM EKİ olan ve eski modelde yeşil kalan senaryo 'kapsam eki — eski modelde de yeşil' diye adıyla yazılır (kırmızı beklenmez).
5. G3: cari kâhininde bakım 38'e, muhasebe kâhininde bakım 18'e (taban {TABAN_KC}) göre değişen / yeni / kalkan beklenenler senaryo senaryo; girdinin maddelerinin alanları DIŞINDA BEKLENMEYEN 0. SUS'a dönen / SUS'tan çıkan her anahtar adıyla ve maddesiyle.
6. TOPLU SORULAR: kararların söylemediği HER alt durum raporun 'KULLANICIYA SORULMALI' bölümünde TEK listede (durum, en küçük örnek, iki okuma, her okumada bakiye ve ilgili sayılar; çok uç durumsa üçüncü seçenek 'Uç durum böyle kalsın (BİLİNEN SINIR)'; 'Yaygın programlarda nasıl' — belgesi okunmadıysa 'okunmadı'); o alanlarda SUS. Önceki bakımlarda sorulanları YİNELEME.

## Yöntem
- Kâhinlerin testleri iki TZ (TZ=UTC ve TZ=Europe/Istanbul): `KANIT_DIR={SP}/kc39/kanit node tools/kanit.mjs kos kc39-<ad> -- python3 -I -B <dosya>` (muhasebe: kendi README'sindeki öz test / mutasyon komutları; cari: kendi README / KARARLAR'ındaki öz test ve mutasyon komutları). Ölçüm DIŞI HER koşu `bash {SP}/yuk-kilit.sh timeout -k 5 <sn> <komut>` altında (paylaşımlı kilit; süre sınırı sarıcının İÇİNDE; bekleyen bir ölçüm varsa sarıcı ona yol verir — çıkış 75 = 'ölçüm sürdü, sonra yeniden koş'; tek seferlik, döngü YOK). Sarıcının kullanımını `head -30 {SP}/yuk-kilit.sh` ile oku. Ana oturum bu sırada hız ölçümü yapıyor olabilir: sarıcı seni bekletir — bu sürede kural yorumu, senaryo yazımı ve elle hesap gibi kilitsiz işleri sürdür.
- TEST BÖLME (kullanıcı 02.12.2026, AYNEN: "kapsayıcı kopmasına önlem olarak sen ve ajanlar 30 dakikayı geçecek testleri bölerek yapın"): tahmini süresi 30 dakikayı aşacak HER koşu (tam mutasyon, geniş tarama, tohum dizisi) ≤ ~30 dk'lık PARÇALARA bölünür; her parça kendi `kanit.mjs kos` kaydıyla (adın sonunda `-p<n>`) AYRI koşulur, biter bitmez kanıtı 'Kanıt:' commit'iyle kaydedilip yedek dalına gönderilir. Süresi bilinmeyen koşu önce küçük örnekle ölçülür. Parça tablosu raporda; eksik / yarım parça varsa sonuç BELİRSİZ (ders 2). Arka plan koşusu en çok 2 saat; sınır ölçülen sürenin 1,5 katından kısa olmaz (ders 55).
- Yük: önce `cat /proc/loadavg` (koşu başlatmayla AYNI adımda gönderme); 4'ün üstündeyse tek seferlik bekle (`timeout 600 bash -c 'until [ "$(cut -d" " -f1 /proc/loadavg | cut -d. -f1)" -lt 4 ]; do sleep 20; done'`), sonra yeniden oku. `free -g`'de kullanılabilir bellek 2 GB'ın altındaysa yük koşusu başlatma. Disk 5 GB'ın altına düşmez (`df -h /`). /tmp üzerinde boyut ölçme / tarama komutu koşma. Bu iş başka ajanlarla (birleşik düzeltme turunun iki kod ajanı, muhasebe sürücü bakımı) ve ana oturumun ölçümleriyle AYNI ANDA çalışır: yükü kendin artırma — mutasyonu iki TZ'de aynı anda koşma, parçaları sırayla koş.
- Kanıt (ham çıktılar) `docs/kanit/<bugünün tarihi>/kc39-*` altında, ayrı 'Kanıt:' commit'leriyle. Not defterin BENZERSİZ ve DİSKTE: `{SP}/kc39/` (`TMPDIR={SP}/kc39/tmp`).

{kurallar('kc39', kod=False, taban=TABAN_KC)}

## Rapor (son iletin; Türkçe; kısa cümle, madde, tablo)
EN BAŞTA beş-altı cümlelik sonuç. Sonra: madde madde yorum (1.1–1.8, 2.1–2.6; 'zaten var' ve 'kapsam dışı' olanlar dahil; §3 'girmeyen' satırları tek satırla); 1.3'te geri alınan okuma ve yeni sonucun dayanağı; SÜRÜCÜ İÇİN (alan alan; anlamı değişen var olan alanlar; değişmediyse 'değişmedi'); SUS'a dönen / SUS'tan çıkan anahtarların TAM listesi (kâhin + senaryo + anahtar + madde); yeni / değişen elle senaryolar ve değerleri (tablo; her birinde 'hangi yanlış kod geçerdi' yanıtı — ders 59); öz test + mutasyon sayıları iki TZ (çıkış kodlarıyla, parça tablosuyla); eski modelde kırmızı + nedenleri, iki TZ (kapsam ekleri ayrı); yaşayan mutantlar; G3 dökümü (beklenmeyen 0); KULLANICIYA SORULMALI; BAŞ MİMAR KARARI GEREKİYOR; SONRAKİ SÜRÜME; DENENMEYEN; OKUNAN DOSYALARIN TAM LİSTESİ (satır aralıklarıyla — bağımsızlık denetimi için); değişen yollar; commit listesi; dal ucu ve yedek dalının son commit'i; ana oturumun yeniden koşacağı komutlar (her biri tek satır, süresiyle).
"""

if __name__ == '__main__':
    for ad, metin in (('kc39-kararlar.md', KARARLAR), ('kc39-istem.txt', KC39)):
        yol = ANA + '/' + DEVAM + '/' + ad
        open(yol, 'w', encoding='utf-8').write(metin)
        print('yazıldı', yol, len(metin), 'karakter', metin.count('\n') + 1, 'satır')
