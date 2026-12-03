#!/usr/bin/env python3
# 2.5.2 Ç6-ÖN (Gelir Tablosu / Bilanço düzeltmesi: muhasebe sürücüsünün mali tablo eşlemesi + Gelir Tablosu BULGU-1) görev metni — iş listesi A madde 18.
# Kaynak: 2.5.2 iş listesi A (madde 18 / 19, Ç6 satırı, KESME ÇİZGİSİ) ve B (GELİR TABLOSU / BİLANÇO); 2.5.1 iş listesi (27.11 19:58, S-1 = A, 27.11 11:31 (1));
# 2.5.0 iş listesi (Ç6 SÜRÜCÜ BAKIMI, BM 22.11 04:54, BM 22.11 18:19, BM 21.11 09:49 ORTA-2, BM 20.11 11:37, BM 19.11 07:21, BİLİNEN SINIR);
# 2.5.2 iş listesi D (BM-K4A-2, BM-DKK4B1-1 (3)); Ç6-HESAP tur 4 + 5 dar kontrol raporunun BULGU-1 bölümü (dk-c6h45-rapor.md). Kararlar AYNEN çekilir. Ana oturum, 03.12.2026.
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/c6on-uret.py   (TABAN etiketi: t252-c6on-taban = t252-se2-sinama1)
ANA = '/home/user/ofis---y-netimi'
exec(open(ANA + '/docs/devir/2.5.2-DEVAM/ortak.py', encoding='utf-8').read())

def oku(yol):
    return open(ANA + '/' + yol, encoding='utf-8').read()

IS2 = oku('docs/2.5.2-IS-LISTESI.md')
IS1 = oku('docs/2.5.1-IS-LISTESI.md')
IS0 = oku('docs/2.5.0-IS-LISTESI.md')
DK45 = oku('docs/devir/2.5.0-DEVAM/dk-c6h45-rapor.md')

def satir(anahtar, metin):
    i = metin.find(anahtar); assert i >= 0, anahtar
    assert metin.find(anahtar, i + 1) < 0, 'tekil değil: ' + anahtar
    b = metin.rfind('\n', 0, i) + 1; e = metin.find('\n', i)
    return metin[b:e].strip()

def parca(anahtar, bas, son, metin):
    s = satir(anahtar, metin); a = s.find(bas); assert a >= 0, bas
    if son is None:
        return s[a:].strip()
    e = s.find(son, a + len(bas)); assert e >= 0, son
    return s[a:e].strip()

def blok(bas, son, metin):
    a = metin.find(bas); assert a >= 0 and metin.find(bas, a + 1) < 0, bas
    e = metin.find(son, a); assert e >= 0, son
    return metin[a:e + len(son)].strip()

# 2.5.2
A_C6 = satir('| Ç6 | Ç6-ÖN (sürücü eşlemesi + Gelir Tablosu BULGU-1)', IS2)
A18 = satir('18. Gelir Tablosu / Bilanço düzeltmesi (Ç6-ÖN)', IS2)
A19 = satir('19. Gelir Tablosu / Bilanço ekranları (Ç6-EKRAN)', IS2)
KESME = satir('Limit / takvim sıkışırsa bu SIRAYLA çıkar:', IS2)
B_GTB = satir('- GELİR TABLOSU / BİLANÇO (KULLANICI KARARI 27.11 19:58 UTC', IS2)
S2521 = (parca('önerinin içinde bilanço işide var doğrumu?', '- KULLANICI KARARI 02.12.2026 08:23 UTC', ' — tek sürüm', IS2) + ' … '
         + parca('önerinin içinde bilanço işide var doğrumu?', 'Bilanço sorusunun yanıtı', ' Başlık ve bekleme', IS2))
BMK4A2 = parca('BAŞ MİMAR KARARI 03.12.2026 09:45 UTC — BM-K4A-2', 'OKUMA:', ' Devir iletisinde de', IS2)
DKK4B1_3 = parca('(3) ÖNCEDEN VAR, 4b-1\'DEN BAĞIMSIZ', '(3) ÖNCEDEN VAR', ' (4) DOĞRULANMADI', IS2)
# 2.5.1
K2711 = satir('- KULLANICI KARARI 27.11 19:58 UTC (AYNEN: "gelir tablosu/bilanço işini', IS1)
S1A = parca('KULLANICI KARARI 27.11 07:07 UTC', 'KULLANICI KARARI 27.11 07:07 UTC', ' S-2 = A', IS1)
BM2711_1 = parca('BAŞ MİMAR DEĞERLENDİRMESİ 27.11 11:31 UTC', '(1) devirle gelen', ' (2) S-2', IS1)
# 2.5.0
SB = satir('(22.11 18:19, D 22.11 18:19) Ç6 SÜRÜCÜ BAKIMI', IS0)
B192 = satir('(Ç6-HESAP tur 4 + 5 dar kontrolü, 22.11; rapor dk-c6h45-rapor.md) ZORUNLU Ç6-EKRAN İLE', IS0)
BS196 = satir("BİLİNEN SINIR (2.5.0 teslim notuna; 2.5.1'de Ç6-EKRAN ile)", IS0)
BM1819 = satir('BAŞ MİMAR ÖNERİSİ 22.11 18:19 UTC', IS0)
BM0454 = satir('BAŞ MİMAR KARARI 22.11 04:54 UTC (Ç6-HESAP TUR 4 + 5 DAR KONTROLÜ', IS0)
ORTA2 = parca('BAŞ MİMAR KARARI 21.11 09:49 UTC (Ç6-HESAP DAR KONTROLÜ', 'ORTA-2 —', ' ORTA-3 —', IS0)
SKE = parca('BAŞ MİMAR KARARI 20.11 11:37 UTC (Ç6-HESAP TUR 2', '(SÜRÜCÜ / KÂHİN EŞLEMESİ)', ' (EKRAN)', IS0)
SB4 = parca('BAŞ MİMAR KARARI 19.11 07:21 UTC (Ç6-HESAP GÖREV METNİ', 'SÜRÜCÜ BAKIMI 4 =', ' Görev metni üreteci', IS0)
# BULGU-1 (dar kontrol raporu, AYNEN)
BULGU1 = blok('## BULGU-1 — ORTA', '**YÜKSEK yok. Başka ORTA yok.**', DK45)

TABAN = 't252-c6on-taban'
AD = 'c6on'
METIN = f"""Sen DestekOfis projesinde 2.5.2'nin Ç6-ÖN ajanısın (Gelir Tablosu / Bilanço düzeltmesi — iş listesi A madde 18; eforun high). İki iş, ikisi de Ç6-EKRAN'dan (Gelir Tablosu ve Bilanço ekranları) ÖNCE ZORUNLU: (A) MUHASEBE SÜRÜCÜSÜNÜN MALİ TABLO EŞLEMESİ — bugün muhasebe sürücüsü Gelir Tablosu, Bilanço ve dönem sonu değerlemesinde YALNIZ hesap bakiyelerini karşılaştırıyor; kodu görmeyen muhasebe kâhini ise kalemleri (Gelir Tablosu A … DNK, Bilanço I.A … V.G, V.K), tahmini satışların maliyetini, Kesin Değil nedenlerini ve bilgi satırlarını da üretiyor. Senin işin bu çıktıları programın VAR OLAN uçlarıyla eşlemek ve her farkı sınıflamak (köprü — programın kodunu GÖRÜRSÜN, kâhinin beklentisine DOKUNMAZSIN). (B) GELİR TABLOSU BULGU-1 — Dönem Kilidi düzeltme fişinin yılının başından önceye geri çekilmişken fişi içeren Gelir Tablosu'nda 'Kural Değişikliği Farkı' nedeni hiç çıkmıyor (Bilanço aynı gün KALAN ile gösteriyor); karar metni açık, düzeltme + testi. Ekran YOK (Ç6-EKRAN ayrı tur). Temiz bağlamla yalnız aşağıdaki işler (ders 46).

KULLANIM (kullanıcının haftalık kullanım hakkı — S-252-HIZ-1 = A): gereksiz okuma / koşu yok; belgeleri yalnız işine gereken bölümüyle oku (uzun satırlı belgelerde python ile satır satır); her bitmiş adımı hemen commit edip yedek dalına gönder.

{hazirlik(kod=False, taban=TABAN, taban_ne="t252-se2-sinama1 = 04cd95816 — ana oturumun sınama birleşimi: çalışma dalı (KİLİT 4b-1 dahil) + D4a TUR 2–5 ucu + KC-35 kâhin toplu bakımı + sürücü eşlemesi 2 (SE2); ana oturumun yeniden koşusu sürüyor, çalışma dalına HENÜZ girmedi — muhasebe sürücüsünde SE2 ile çakışmamak için bu taban")} Kâhinlerin MODEL kodunu (`model.py`, `oz-test.py`, `test_model.py`, `mutasyon.py`, `uretici.py`, `senaryolar_elle.py`) OKUMA — çıktıyı (senaryo + beklenen + karşılaştırma sonucu) ve README'nin aşağıda adı geçen bölümlerini kullan.
3. Sonra oku (yalnız gereken bölümler): muhasebe sürücüsü `test/bagimsiz/muhasebe-surucu/` (`kos.mjs` başındaki açıklama TAMAMI, `program.mjs`, `karsilastir.py` — özellikle 'gelir_tablosu' / 'bilanco' / 'degerleme' raporlarının bugünkü karşılaştırması ve 'yalnız … karşılaştırıldı' notları, 'D4-YENI-YIL-BILANCO' sınıfı —, `siniflama.json`, `gerileme.py`); muhasebe kâhininin README'sinde (`test/bagimsiz/muhasebe/README.md`) YALNIZ 'güncel kurallar dizini', rapor adımları ve 'Çıktı anahtarları' satırları (Bilanço / Gelir Tablosu kalemleri, `gecmis_yillar_kar` / `gecmis_yillar_zarar`, Kesin Değil kodları, `bilgi`), değişmezler listesi ve sürücü için çıktı sözleşmesi; 2.5.2'nin son iki sürücü raporu `docs/devir/2.5.2-DEVAM/se2-rapor.md` ve `sur7-rapor.md` (eşleme tablosu, sınıflar, komutlar, beklenen sayılar); Ç6-HESAP tasarımı `docs/erp/C6-HESAP-TASARIM.md` §5 (Gelir Tablosu), §6 (Bilanço), §7 (Kesin Değil ve dipnotlar), §11 (TAMAMI — §11.2 BULGU-1'in kuralı); programın mali tablo kodu `server/lib/financial-statements.mjs` ve uçları (`git grep -n "financial-statements"`), Kural Farkı Düzeltme Fişi planı (`ruleDiffCorrectionPlan` — YALNIZ OKUMA) ve Dönem Kilidi'nin geri alma kuralı (S-KLDK-1; yeni kodda etkin fiş varken kilidin fişin düzelttiği günden önceye alınması — kodu ve testleri okuyarak DOĞRULA, tahmin etme); 2.5.1 verisi üreten tablo testi `test/kilit4b1-tablo-252.test.mjs` (v2.5.1 etiketinden ayrı kopya kurma düzeni — senin testinin örneği).

## Durum (bilmen gereken)
- Gelir Tablosu ve Bilanço programda EKRANSIZ (yalnız sunucu uçları); hesapları Dönem Kilidi dondurmasında çalışır; tablolar okunurken hesaplanır (saklanmaz) → bir formül düzeltmesi geçmiş kilitli dönemleri de doğru okutur (BM 22.11 18:19, aşağıda AYNEN). Ç6-HESAP (tur 1–5) ana dalda, dar kontrolleri kapandı.
- BULGU-1'in DURUMU YENİ KODDA API'DEN KURULAMAYABİLİR: 2.5.2'nin kilit paketi etkin düzeltme fişi varken kilidin fişin düzelttiği günden önceye alınmasını REDDEDİYOR; 2.5.1'in GERÇEK KODU reddetmiyordu (BM-K4A-2 (2), aşağıda AYNEN) → kullanıcıların (bugün 2.5.1'de) verisinde bu durum VAR OLABİLİR. Bu yüzden BULGU-1'in test verisi v2.5.1'in GERÇEK koduyla (ayrı kopya — ders 23; `git worktree add --detach`, `GIT_DIR` YOK — ders 54) API'den üretilir, sonra yeni kodla açılır. Yeni kodda reddin kendisini de (yanıt kodu + gövde) bir kez ölç ve rapora yaz.
- KOMŞU DURUM (aynı kuralın ucu): 2.5.1 etkin fiş varken kilidin TAMAMEN KALDIRILMASINA da izin veriyordu (BM-DKK4B1-1 (3), aşağıda AYNEN — dar kontrol bu veride karma ↔ baştan farkı buldu; o farkın Mutabakat Testi / Kural Farkı ekranı yanını ana oturum ayrıca inceliyor, SENİN kapsamın değil). Senin kapsamın: o veride Gelir Tablosu ve Bilanço'nun nedeni / bilgi satırı ne diyor.
- Muhasebe sürücüsünde SE2'nin koyduğu Gider Ödemesi işareti (GÖ'süz kâhin geçişi) GÖ kod turuna kadar DURUR — kaldırma, değiştirme (BM-SE2-1 (5)).

## Kararlar (AYNEN)
İŞ LİSTESİ (2.5.2 A): {A_C6}
{A18}
{A19}
KESME ÇİZGİSİ (2.5.2 A): {KESME}
KAPSAM (2.5.2 B, AYNEN): {B_GTB}
KULLANICI KARARI (2.5.1, AYNEN): {K2711}
KULLANICI KARARI 02.12 (S-252-1; 2.5.2 D, AYNEN): {S2521}
Ç6 SÜRÜCÜ BAKIMI (2.5.0, AYNEN): {SB}
SÜRÜCÜ BAKIMI 4'ÜN TANIMI (BM 19.11 07:21, AYNEN): {SB4}
SÜRÜCÜ / KÂHİN EŞLEMESİ (BM 20.11 11:37, AYNEN): {SKE}
BAŞ MİMAR ÖNERİSİ 22.11 18:19 (2.5.0, AYNEN): {BM1819}
BAŞ MİMAR KARARI 22.11 04:54 — BULGU-1 (2.5.0, AYNEN): {BM0454}
BULGU-1 (2.5.0 B, AYNEN): {B192}
BİLİNEN SINIR — HIZ (2.5.0 B, AYNEN): {BS196}
ORTA-2 — BULGU-1'İN DAYANDIĞI KURAL (BM 21.11 09:49, AYNEN): {ORTA2}
S-1 = A (2.5.1, AYNEN): {S1A}
S-1 = A'NIN BİLANÇO GÖSTERİMİ (BM 27.11 11:31 (1), AYNEN): {BM2711_1}
BM-K4A-2 (2.5.2 D, AYNEN): {BMK4A2}
BM-DKK4B1-1 (3) (2.5.2 D, AYNEN): {DKK4B1_3}

BULGU-1 — DAR KONTROL RAPORUNUN BÖLÜMÜ (docs/devir/2.5.0-DEVAM/dk-c6h45-rapor.md, AYNEN; satır numarası ve 'en küçük düzeltme' 22.11'deki koda göredir — bugünkü kodda yeniden bul, öneriyi körü körüne uygulama):
{BULGU1}

## DOSYA SINIRI
YAZABİLİRSİN: `server/lib/financial-statements.mjs` (YALNIZ BULGU-1 ve aynı kuralın komşu durumu — §11.2'nin KALAN'ı; KALAN'ın tanımı Yönetim'in planıyla TEK formül, ikinci formül YOK); `test/bagimsiz/muhasebe-surucu/**` (mali tablo eşlemesi); yeni testler (`test/c6on-*.test.mjs`) ve onların fikstür / yardımcıları; kanıt; rapor; tasarım notu. YAZAMAZSIN: kâhinlerin modeli, öz testi, kararları, senaryoları, üreticisi, mutasyonu, README'si (`test/bagimsiz/muhasebe/**`, `test/bagimsiz/cari/**`) — kâhinin beklentisi DEĞİŞMEZ (ders 40); `server/**`'ın başka dosyaları, `client/**`, göçler; `.github/**`, `package.json`, `tools/**`. Eşlemede programın bir kalemi / alanı yoksa ya da karşılığı iki okumalıysa DUR → 'BAŞ MİMAR KARARI GEREKİYOR' (sürücüde tahminle eşleme yapılmaz). Eşlemenin bulduğu BULGU-1 DIŞINDAKİ program hataları DÜZELTİLMEZ: 'PROGRAM BULGUSU' (örnek sayılarla, raporun en üstünde; sonraki temiz tur düzeltir).
ÇALIŞAN ÖBÜR AJAN (ÇAKIŞMA OLURSA DUR, raporda yaz): devir yeri — D4a TUR 6 (devir göçleri ve devir dosyaları; muhasebe sürücüsünü yalnız KOŞAR). Sırada (senden sonra birleşebilir): KİLİT TUR 4b-2 (Dönem Kilidi / tek borç sırası), Gider Ödemesi turu (sürücüdeki GÖ işaretini kaldıracak).

## İşler (her adım bitince commit + yedek dalı)
0. NASIL BOZULUR + kısa tasarım notu (koddan ÖNCE, commit; `{DEVAM}/c6on-tasarim.md`): kilit yeri × fiş yeri × tablo dönemi (fiş [a, b] içinde / dışında; kilit fişin yılının başından önce / fişin düzelttiği gün / kaldırılmış; KALAN = 0 / ≠ 0; tek ve iki etkin fiş; ters kaydedilmiş fiş); dört sınıf (kasa, pos, stok, elle borç-alacak — BULGU-1 tablosu); iki saat dilimi; ay / yıl sonu günleri (ders 13); 2.5.1'in gerçek koduyla üretilmiş veri; kâhin kalemi yanlış program alanına eşlenir; işaret (borç / alacak, aktif / pasif) ters eşlenir; Kesin Değil kodu / bilgi satırı karşılaştırılmaz ve fark sessizce kaybolur; sürücünün yeni karşılaştırması var olan hesap bakiyesi karşılaştırmasını değiştirir (gerileme).
1. EŞLEME TABLOSU (rapor taslağının başına, koddan ÖNCE, commit): kâhinin Gelir Tablosu kalemleri, Bilanço kalemleri (`gecmis_yillar_kar` / `gecmis_yillar_zarar` ve S-1 = A gösterimi dahil), tahmini satışların maliyeti, Kesin Değil kodları, `bilgi` listesi ve dönem sonu değerlemesi ↔ programın DIŞA AÇIK yanıt alanları (anlamıyla — ad benzerliği yetmez); programda karşılığı OLMAYANLAR 'program özelliği yok — <paket>' (ör. Ç6-EKRAN'a ait gösterim); ölçülemeyenler 'ÖLÇÜLEMEDİ' + neden.
2. TABAN ÖNCE: tabanda muhasebe sürücüsü (`npm run test:surucu-muhasebe` — komutun seçeneklerini `kos.mjs`'ten oku; TEST BÖLME: senaryo kümelerine böl, her parça ≤ ~30 dk) iki TZ → tabanın sayıları (kanıt). BULGU-1 durumunu 2.5.1'in gerçek koduyla üretilmiş veride yeni kodla aç ve dar kontrol tablosunun dört sınıfını kendin yeniden üret (ders 38: Gelir Tablosu'nda neden YOK, Bilanço'da KALAN ile — sayılarla); yeni kodda aynı durumu API'den kurmayı dene (reddin yanıt kodu + gövdesi).
3. SÜRÜCÜ EŞLEMESİ: `karsilastir.py` / `program.mjs` mali tablo kalemlerini, tahmini SMM'yi, Kesin Değil / bilgi satırlarını ve değerlemeyi karşılaştırır; her yeni fark bir sınıfa: AYNI / U (paket) / P (programın yazılı karara aykırı davranışı → PROGRAM BULGUSU) / K (kâhin okuması karar metnine aykırı ya da eksik → kâhin bakımına girdi; kâhin DEĞİŞMEZ) / R (kararların söylemediği tablo / para kuralı → 'KULLANICIYA SORULMALI', ders 43) / SUSMA / ÖLÇÜLEMEDİ — SINIFLANMADI = 0, iki TZ. Var olan karşılaştırmalar (yevmiye, mizan, büyük defter, hesap bakiyeleri, devir senaryoları) DEĞİŞMEZ: `gerileme.py` ile tabanla karşılaştır, değişen her kaydı listele (yalnız yeni mali tablo karşılaştırmasının eklediği kayıtlar değişebilir). 'D4-YENI-YIL-BILANCO' sınıfının yeni karşılaştırmayla ne olduğunu yaz. Her P / K / R örnek senaryo + kalem + iki sayıyla.
4. BULGU-1 TESTİ (koddan ÖNCE; kalıcı, `test/c6on-*.test.mjs`): veri 2.5.1'in gerçek koduyla (v2.5.1 etiketinin ayrı kopyası; `kilit4b1-tablo-252`'nin düzeni — etiket yoksa test ATLANMAZ, açıkça başarısız olur ya da kapının 'atlanan yok' kuralına takılır: o testin yaptığını aynen yap) API'den üretilir: dört sınıf × (KALAN ≠ 0 ve KALAN = 0) × tablo dönemi (fiş içinde / fiş dışında — kilitli eski yıl ve fişten önceki dönem); beklenen: fiş dönemin içindeyse Gelir Tablosu'nun nedeni KALAN tutarla (Bilanço'nunla aynı hesaplar — 6 / 7 ve 153), KALAN = 0'da neden düşer + bilgi satırı; dönem dışında neden AYNEN; tabloların TUTARLARI değişmez (yalnız neden / bilgi), Aktif = Pasif; Bilanço'nun yanıtı tabanla BİREBİR. KOMŞU: kilidi kaldırılmış + etkin fiş (2.5.1 verisi) — Gelir Tablosu ve Bilanço ne diyor, ölç; §11.2'nin metni bu durumu AÇIKÇA kapsıyorsa ('KALAN ≠ 0 → neden KALAN tutarla'; 'Fiş YOKSA (ya da t fişten önce) davranış AYNEN') aynı düzeltmeye girer, kapsamıyorsa ya da iki okumalıysa KODLAMA → 'KULLANICIYA SORULMALI' (iki seçenek + öneri + her okumada hangi sayı ne olur + 'Uç durum böyle kalsın (BİLİNEN SINIR)'). Testler tabanda BEKLENEN NEDENLE kırmızı (iletisi okunur — ders 38), iki TZ.
5. BULGU-1 DÜZELTMESİ: en küçük değişiklik; KALAN'ın okuması yalnız bu seyrek durumda (fiş dönemin içinde ve kilit dönem başından önce / kaldırılmış). Fişsiz şirketin ve bugünkü bütün durumların yanıtı BİREBİR (eşdeğerlik testi: tabanla yeni kodun Gelir Tablosu / Bilanço yanıtları, BULGU-1 durumu dışındaki her sınıfta bayt bayt).
6. ESKİ SÜRÜMLE SINIF TABLOSU (ders 53 (b); KALICI test): v2.5.1'in gerçek kodu ile yeni kod AYNI veride (2.5.1'in koduyla üretilmiş) — kayıt türü (kasa, pos, stok, elle borç-alacak, fatura; tek yıl / kilitli eski yıl + açık yıl — 2.5.1'de devir işlemi YOK, devirli veri bu tabloya girmez) × fişsiz / fiş içinde / fiş dışında / BULGU-1 / kilitsiz: Gelir Tablosu ve Bilanço kalemleri + neden / bilgi; fark YALNIZ BULGU-1 satırlarında ve yalnız neden / bilgi alanında; her başka fark bir karar numarasıyla açıklanır ya da birleşmez.
7. DİŞ (ders 7): (a) düzeltmede en az üç mutant (geçici, commit'lenmez; kanıta çıktı): koşul eski hâline (yalnız kilit ≥ dönem başı) döner; KALAN yerine ham fark yazılır; fişin dönem içinde olma süzgeci kalkar — her biri yeni testte KIRMIZI; (b) sürücüde en az dört mutant: bir Gelir Tablosu kalemi yanlış anahtara eşlenir; bir Bilanço kaleminin işareti ters; Kesin Değil kodu karşılaştırılmaz; tahmini SMM alanı atlanır — her biri sürücü koşusunda (ilgili senaryolarda) KIRMIZI. Yakalanmayan mutant = eksik test / eksik senaryo (raporda; kâhine girdi olarak).
8. KOMŞULAR (ders 10; `git grep` ile tam liste, tahminle değil): mali tablo testleri (`c6h-*`), kural farkı testleri (`kural-farki-*`), donmuş defter / kilit testleri, Bilanço / Gelir Tablosu'nu okuyan her yol (devir modülünün Gelir Tablosu'nu çağırmadığını `git grep` ile DOĞRULA — 2.5.1 BM 27.11 19:58 (3)); `npm run test:kahin-defter` iki TZ; muhasebe sürücüsünün devir senaryolarında sürücü bakımı 7 / SE2 sayıları DEĞİŞMEZ.
9. HIZ (ders 47, 53 (a); değişen yol): temiz-100k'da (`{SP}/ana-kabul/temiz-100k` — OKUNUR, YAZILMAZ; kendi benzersiz kopyan) `flock -x {SP}/olcum.lock` ile, yük ≤ 2'de (/proc/loadavg rapora — ders 52): Gelir Tablosu ve Bilanço (i) fişsiz, (ii) fiş dönem içinde (BİLİNEN SINIR ×1,12–1,20 — KÖTÜLEŞMEMELİ), (iii) BULGU-1 durumu (yeni okuma; ölç); taban ↔ yeni, ABBA, en az 3 tur; kötüleşen yol varsa DUR ve raporla.

## Kabul
A BULGU-1 testleri tabanda BEKLENEN NEDENLE kırmızı (Gelir Tablosu'nda neden yok — iletisi okunur), yenide yeşil, iki TZ, dört sınıf, 2.5.1'in gerçek koduyla üretilmiş veride; B eşdeğerlik: BULGU-1 durumu dışında Gelir Tablosu / Bilanço yanıtları tabanla BİREBİR; C eski sürüm sınıf tablosu: fark yalnız BULGU-1'in neden / bilgi alanında; D sürücü: yeni mali tablo karşılaştırmasında SINIFLANMADI 0 iki TZ, var olan karşılaştırmalarda gerileme yok (gerileme aracının sayıları); E mutantlar yakalanır (düzeltme ≥ 3, sürücü ≥ 4); F `git diff {TABAN} -- client` BOŞ; `git diff {TABAN} -- server` yalnız `server/lib/financial-statements.mjs`; `git diff {TABAN} -- test/bagimsiz/muhasebe test/bagimsiz/cari` BOŞ; G komşular + `npm run test:kahin-defter` iki TZ yeşil; H hız: kötüleşen yol yok.

{KURALLAR_KULLANICI}

{kurallar(AD, kod=True, taban=TABAN)}

{rapor()}
Rapora AYRICA: eşleme tablosu (kâhin çıktı anahtarı ↔ program alanı ↔ durum); sınıflama tablosu (senaryo kümesi × sınıf × sayı, iki TZ) ve P / K / R listeleri (her biri senaryo, kalem, kâhin ↔ program sayısı, dayandığı karar); BULGU-1'in sayı tablosu (sınıf × dönem × önce / sonra neden metni ve tutarı — Bilanço ile yan yana); eski sürüm sınıf tablosu; yeni kodda kilit geri almanın reddi (yanıt kodu + gövde); 'kâhin bakımına girdi' listesi (kâhin ajanı kodu görmez: karar metni + senaryo + iki sayı, program kodu YOK).
"""

if __name__ == '__main__':
    yol = ANA + '/' + DEVAM + '/c6on-istem.txt'
    open(yol, 'w', encoding='utf-8').write(METIN)
    print('yazıldı', yol, len(METIN))
