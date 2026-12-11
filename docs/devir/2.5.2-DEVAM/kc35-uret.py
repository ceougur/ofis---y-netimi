#!/usr/bin/env python3
# 2.5.2 KÂHİN TOPLU BAKIMI (BAĞIMLILIK ÖZETİ 16 / A tablosu KC-35): CARİ KÂHİNİ BAKIMI 35 + MUHASEBE KÂHİNİ BAKIMI 15 — karar girdisi + görev metni.
# Kodu GÖRMEYEN ajan (ders 5, 40). Karar metinleri iş listesi C'den AYNEN çekilir; Gider Ödemesi kuralları ana oturumun özeti (PG tasarımının kâhin
# girdisi taslağı + kullanıcı yanıtları; program dosya / alan adı YOK). Ana oturum, 03.12.2026.
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/kc35-uret.py   → docs/devir/2.5.2-DEVAM/kc35-kararlar.md + kc35-istem.txt
import re
ANA = '/home/user/ofis---y-netimi'
exec(open(ANA + '/docs/devir/2.5.2-DEVAM/ortak.py', encoding='utf-8').read())
IS2 = open(ANA + '/docs/2.5.2-IS-LISTESI.md', encoding='utf-8').read()
TABAN_KC = 't252-kc35-taban'

def satir(anahtar, metin=IS2):
    i = metin.find(anahtar); assert i >= 0, anahtar
    assert metin.find(anahtar, i + 1) < 0, 'tekil değil: ' + anahtar
    b = metin.rfind('\n', 0, i) + 1; e = metin.find('\n', i)
    return metin[b:e].strip()

S_K3_1 = satir('- S-K3-1 (SORULACAK')
S_K3_2 = satir('- S-K3-2 (SORULACAK')
S_SUR7_1 = satir('- S-SUR7-1 (SORULACAK')
S_KLDK_1 = satir('- S-KLDK-1 (SORULACAK')
S_KLDK_2 = satir('- S-KLDK-2 (SORULACAK')
S_GRT_1 = satir('- S-GRT-1 (SORULACAK')
_SAT = IS2.split('\n')
PG = []
for n in range(1, 10):
    bul = [l.strip() for l in _SAT if l.startswith('  S-PG-%d ' % n)]
    assert len(bul) == 1, ('S-PG', n, len(bul))
    PG.append(bul[0])

KARARLAR = f"""# CARİ KÂHİNİ BAKIMI 35 + MUHASEBE KÂHİNİ BAKIMI 15 — KARAR GİRDİSİ (2.5.2; TOPLU KÂHİN BAKIMI; ana oturum yazdı, 03.12.2026)

Bu dosya bu bakımın TEK yeni karar kaynağıdır (CLAUDE.md ders 5, 40, 43). Önceki kararlar YALNIZ kâhinlerin kendi belgelerinden okunur (cari: `test/bagimsiz/cari/KARARLAR.md`; muhasebe: `test/bagimsiz/muhasebe/README.md`).
OKUMA KURALI (bağlayıcı): aşağıdaki soru metinleri iş listesinden AYNEN alınmıştır; içlerindeki "bugün …", "program …", "ölçüldü …", "kod …", "2.5.1 kodunda …" cümleleri programın DAVRANIŞININ
ÖLÇÜMÜDÜR — kural kaynağı DEĞİLDİR; kural, satır başındaki "YANITLANDI … = X" ile seçilen şıktır. "Sayılar ajanın türettiği" diye yazılan örnek sayıları sen kendin ELLE hesaplarsın; tutmazsa
kuralın metnine göre hesapladığını yaz, farkı raporda göster. Bir kuralın iki okuması çıkarsa KODLAMA — raporda "KULLANICIYA SORULMALI" (o alanlarda SUS).

## 0. Yanıtların dayanağı (kullanıcının kendi iletileri, AYNEN)
- 02.12.2026 13:30 UTC, AYNEN: "önerilerini uygula" — Gider Ödemesi soruları S-PG-1 … S-PG-9 (hepsi öneriyle: S-PG-1 … S-PG-8 = A, S-PG-9 = B).
- 03.12.2026 03:57 UTC, AYNEN: "sorularına önerini uygula" — S-KLDK-1, S-KLDK-2, S-K3-1, S-K3-2, S-SUR7-1 (hepsi A) ve bu bakıma girmeyen devir soruları.
- 03.12.2026 05:55 UTC, AYNEN: "önerilerinide uygula sıkıştırma öncesi" — S-GRT-1 = A.
- 27.11.2026 16:16 UTC, AYNEN: "önerilerini uygula açık sorulara" — S-SUR-1 = B (POS iadesi; kararın metni cari kâhininin KARARLAR §46'sında zaten var — Y34-7).

## 1. CARİ KÂHİNİ — BAKIM 35

### 1.1 Gider Ödemesi ("Karşılığını da Yaz") — S-PG-1 … S-PG-9 = öneriler (YENİ ÖZELLİK; program bugün bunu YAPMIYOR)
Ortak örnek (soruların hepsinde): ev sahibine (cari türü Diğer, açık borcu yok) 16.10'da 9.000 TL havale. Bugün (özellik yokken) sonuç: bakiye Borçlu 9.000, Vade Takip'te 9.000'lik kalem, gider 0.
Kullanıcının seçtiği şıklar (iş listesindeki soru satırları AYNEN; seçilen şık: S-PG-1 … S-PG-8 = A, S-PG-9 = B):
{chr(10).join('- ' + s for s in PG)}

KURALLAR (ana oturumun özeti — yanıtlar yerine konmuş hâli):
- G1. Ödeme formunda "Gider Ödemesi" işareti konursa ödeme İKİ hareket yazar: aynı tarihli bir Alacak (karşılık; carinin alacağı — "ödenecek" yönünde) ve Ödeme. Karşılık önce, ödeme sonra (aynı günün sırasında karşılık ödemeden ÖNCE).
  Karşılığın bir Gider Türü vardır (aşağıdaki liste; carinin varsayılanıyla gelir, değiştirilebilir).
- G2. Karşılık tutarı (S-PG-3 = A): ödeme − ödeme tarihinde carinin açık "ödenecek" kalemlerinin toplamı (alt sınır 0). Önce açık borç kapanır, kalan karşılık olur.
  Örnek (S-PG-3): 01.10 elle Alacak Yaz 3.000 (Eylül kirası); 16.10 ödeme 12.000, işaretli → 3.000 açık borcu kapatır, karşılık 9.000, bakiye 0.
- G3. (BAŞ MİMAR KARARI BM-PG-1) Karşılık ile ödemenin karşılık tutarı kadar kısmı TEK BORÇ SIRASININ ve fatura kapamasının GİRDİSİNDE birlikte çıkar (ikisi 0'a iner): hiçbir borç kalemiyle
  netleşmez, hiçbir kalemi kapatmaz, avans sayılmaz, mahsup adayı olmaz. Ödemenin KALAN kısmı bugünkü bağsız ödeme kuralıyla dağılır. Kapama sırasına yeni bağ türü EKLENMEZ — bugünkü kapama
  sırası değişmez, yalnız yeni çift birbirini kapatır. Cari bakiyesine ikisi de girer (net etki: kalan kısım kadar).
- G4. Açık borcu olmayan caride tam gider ödemesi: bakiye değişmez; Vade Takip / takvim / zil / nakit akışında kalem YOK; gecikmiş borç değişmez. Ortak örnekte: bakiye 0, Vade Takip'te kalem yok.
- G5. Ödeme silinince karşılık da silinir; geri alınınca ikisi birlikte döner; karşılık tek başına silinemez / düzeltilemez (RET; ekstrede karşılık satırında düzelt / sil yok).
- G6. Ödeme düzeltmesi (S-PG-8 = A): tarih ve cari karşılığa taşınır; tutar değişince KAYITTAKİ bölünme korunur — açık borca giden kısım SABİT, karşılık = yeni tutar − o kısım (alt sınır 0).
  Örnek (S-PG-8): S-PG-3 örneği, ödeme 12.000 → 10.000 düzeltilir → açık borca giden 3.000 aynı, karşılık 7.000, bakiye 0. İşaret kaldırılınca karşılık silinir, ödeme bağsız ödeme olur.
- G7. Sonradan "Karşılığını Yaz" (S-PG-5 = A, S-PG-6 = A): işaretsiz girilmiş (karşılığı girilmemiş) bir ödemenin "Verilen Avans" kalemine sonradan karşılık yazılır — tutar kalemin KALANI
  (ödemenin sonradan bir faturayla kısmen kapanmış kısmı karşılığa girmez), tarih ÖDEMENİN tarihi. Tek kalem ya da toplu (seçilenler): yazılabilenler TEK işlemde birlikte yazılır; yazılamayanlar nedeniyle
  ayrı listelenir ve yazılmaz — nedenler: "Dönem kilitli (<tarih>'e kadar) — önce Dönem Kilidi'ni kaldırın" (kalemin ödeme tarihi kilitli dönemde), "Devirden önceki yıl" (arşiv yılı kalemi),
  "Çek / senetle ödeme". Karşılığı sonradan yazılan ödeme G1–G6'daki çifttir (ödeme silinince karşılık da).
  Örnek (S-PG-5): 16.10 ödemesi (işaretsiz, 9.000 avans), Dönem Kilidi 31.10'a kadar, bugün 02.12 → kalem YAZILAMAYANLAR'da (dönem kilitli), sayılar değişmez; kilit kalkınca Karşılığını Yaz →
  16.10 tarihli 9.000 karşılık, bakiye 0, Vade Takip'te kalem yok.
- G8. Kalemin etiketi (S-PG-6 = A): karşılığı girilmemiş ödemenin alacak kalemi "Verilen Avans (Karşılığı Girilmedi)" (öbür alacak kalemleri bugünkü gibi "Tahsil Edilecek Borç"); zil grubu
  "Karşılığı Girilmedi". Tutar, gün ve durum DEĞİŞMEZ — yalnız metin (modelinde kalem rolü / etiketi yoksa bu madde yalnız KARARLAR'a yazılır).
- G9. İşaret yalnız cari türü Tedarikçi ve Diğer olan caride (Müşteri türlü caride RET). Çek / Senetle ödemede işaret YOK (S-PG-4 = A; RET). Faturaya ya da iadeye BAĞLI ödemede ve POS İadesi'nde
  işaret YOK (RET). Mobil Ödeme formunda da aynı kural (S-PG-7 = A — kanal fark etmez).
- G10. Devir (S-PG-9 = B): devirden önceki yılda karşılığı girilmemiş avans devir ön izlemesinde BİLGİ satırı verir, devir DURMAZ; devirden sonra arşiv yılı kalemi için Karşılığını Yaz YOK
  (G7'nin "Devirden önceki yıl" nedeni). ≤K'deki karşılık + ödeme çifti arşivde kalır ve yeni yıla açık kalem TAŞIMAZ (bakiyesi 0).
- G11. Dönem Kilidi: kilitli döneme karşılık yazılmaz, oradan silinmez (çifte birlikte uygulanır — iki hareket birlikte reddedilir).

GİDER TÜRÜ LİSTESİ (S-PG-1 = A; karşılığın gider hesabı — muhasebe kâhini için, bkz. 2.1):
Kira, Elektrik Su ve Doğalgaz, İnternet ve Telefon, Kırtasiye ve Ofis Malzemesi, Yakıt ve Ulaşım, Bakım ve Onarım, Danışmanlık Muhasebe ve Hukuk, Yemek ve İkram, Sigorta, Yazılım ve Abonelik,
Temizlik ve Güvenlik, Maaş ve Personel → 770 · Reklam ve Pazarlama, Nakliye ve Kargo → 760 · Diğer Giderler ve türsüz → 770.90. Demirbaş, Banka Masrafları, POS ve Ödeme Kuruluşu Komisyonları
listede YOK (seçilemez).

Senaryo önerileri (kendin kurarsın; beklenenler ELLE): tam gider ödemesi (ortak örnek); açık Alacak Yaz + aşan ödeme (S-PG-3); aynı gün Borç Yaz + gider ödemesi (aynı gün netleşme kuralı karşılığa
DOKUNMAZ); gider ödemesinden SONRA girilen, ödemeden önceye tarihli alış faturası (fatura açık kalır, karşılık kapalı kalır); silme / geri alma; düzeltme (tutar, tarih, cari; işaret kaldırma);
eski avansa sonradan Karşılığını Yaz (kısmen faturayla kapanmış olanı dahil — kalanı kadar); kilitli dönem (YAZILAMAYANLAR); Müşteri türlü caride / çekle / faturaya bağlı ödemede işaret RET.

### 1.2 POS iadesi (S-SUR-1 = B) — DİL ADIMI BU BAKIMDA (BAŞ MİMAR KARARI, 03.12.2026)
Kural metni KARARLAR §46'da (Y34-7) zaten var: POS ile alınmış tahsilatın (kısmi) iadesi, iade edilen TAHSİLATI azaltır; tahsilatın kapattığı fatura / kalem o kadar KENDİ VADESİYLE yeniden açılır
(ayrı borç kalemi DEĞİL). Bakım 34 raporunda dil adımı olmadığı için kodlamadın ve bir dil eki önerdin (tahsilatı, tutarı ve tarihi alan bir iade adımı). KARAR: bu bakımda o dil eki EKLENİR ve kural
kodlanır (elle senaryo + rastgele üreticide düşük oranla). Kararın örneği: fatura 3.577,42; POS tahsilatı 189,00; 12.11'de POS iadesi 10,00 → fatura 627,63 açık, kendi vadesiyle; 12.11'de gecikmiş 627,63.
İade, tahsilatın tutarını aşamaz (aşan iade RET). Programın sürücü eşlemesi senin işin DEĞİL — yeni adımı raporun "SÜRÜCÜ İÇİN" bölümünde alan alan yaz.

### 1.3 SK-63 = C — SUSMA (bakım 34 yalnız metnini ekledi)
SK-63 = C ("uç durum böyle kalsın — kâhin SUSAR, program değişmez"): Tablodan Aktar ile açılan mevcut borç kartının carinin öbür kartının taksitini içine alıp almaması. Bakım 34 KARARLAR'a metni yazdı,
ama Tablodan Aktar özetinin (atlanan / kapsanan / oluşan sayıları — senin d72 senaryondaki Tablodan Aktar adımı) beklenenleri hâlâ yazılıyor. Bu bakımda o sınıfın beklenenleri SUS'a alınır
(SUS'a dönen her anahtar adıyla G3'te).

### 1.4 S-K3-2 = A — KİLİT SIRASI (kâhinin okuması DEĞİŞİR)
{S_K3_2}
KÂHİNE DÜŞEN: KARARLAR §46 Y34-6 (a)'daki okuman (geri alınmış zincirde eski kilit günü bağ sınırında SAYILMAZ, bağ önceliği) DEĞİŞİR → hiç geri alınmamış eski kilit günü (örnekte 31.03), sonraki
bir bağın sınırında SAYILIR. Kararın senaryosunu (kilit 31.03 → 31.12 → 30.06'ya geri; 15.05 tarihli bağ) elle kur, beklenenleri kendin hesapla (örnekteki sayılar ölçülmemiş türetmedir).

### 1.5 S-K3-1 = A — kâhinin bugünkü okuması (DEĞİŞMEZ)
{S_K3_1}
KÂHİNE DÜŞEN: A senin okumandır. Modelinde zaten böyleyse "zaten var — §X" yaz, yeniden işleme; SUS ise SUS'tan çıkar ve beklenenleri yaz.

### 1.6 S-KLDK-2 = A — kilitten sonra kilitli dönemdeki faturaya BAĞLI iade
{S_KLDK_2}
KÂHİNE DÜŞEN: kilitten SONRA tarihli, kilitli dönemdeki bir faturaya BAĞLI iade, kilitten sonra bağlanan tahsilat gibi davranır (S-T4-1 = A çizgisi — KARARLAR §44 / §46'daki kilit sınırında bağ kuralı):
kilit anındaki kapanış yerinde kalır, iadenin tutarı bağsız gibi en eski açık borca gider.

### 1.7 S-SUR7-1 = A — Excel / Sheets taksit kartının ödenmiş kısmının TARİHİ
{S_SUR7_1}
KÂHİNE DÜŞEN: modelinde Excel / Sheets kartının "önceden ödenen" kısmı bir tarih / hareket olarak varsa o tarih kartın Kayıt Tarihi'dir (yükleme günü DEĞİL). Modelin bunu tarihsiz tutuyorsa
"kapsam dışı — tarih yok" yaz.

### 1.8 S-GRT-1 = A — rapor toplamı (yalnız modelinde rapor toplamı varsa)
{S_GRT_1}
Beklenti cümlesi (kod turunun raporundan, yalnız karar metninden): "Grup Bazında Tahsilat ve Gecikme raporunun Tahsilat sütunu ve TOPLAM'ı, Excel'den gelen açılışı (Önceden Ödenen) İÇERİR. 'Önceden
Ödenen (Açılış)' Nakit / POS / Havale / Çek / Senet gibi kırılım sütunudur; kırılımların toplamı = Tahsilat. Cari ekranındaki Grup Özeti'nin Tahsilat'ı da aynı kuraldır. Kararın örneğinde (A Grubu:
Excel'den 1.200 TL / 4 taksit, Ödenen 300; karttan 200 nakit; ikinci cari 100 nakit) grup raporu Tahsilat 600 = Cari Bazında Tahsilat 600 = Grup Özeti 600; Taksit Tahsilatları 500 (yalnız taksit tarafı)."
KÂHİNE DÜŞEN: modelinde grup / tahsilat raporu toplamı YOKSA yalnız KARARLAR'a kural olarak yaz, senaryo ve dil eki AÇMA (DENENMEYEN'e). Varsa kuralı uygula.

## 2. MUHASEBE KÂHİNİ — BAKIM 15

### 2.1 Gider Ödemesi (1.1'in defter tarafı; S-PG-1 = A, S-PG-2 = A, S-PG-9 = B)
- M1. Karşılık maddesi: B gider hesabı / A carinin kontrol hesabı (cari türüne göre); tarih karşılığın tarihi; KDV YOK. Gider hesabı Gider Türü'nün hesabı (1.1'deki liste: 770 / 760;
  Diğer Giderler ve türsüz → 770.90).
- M2. Ödeme maddesi DEĞİŞMEZ (nakit B cari / A 100; havale B cari / A 102 alt hesabı; kredi kartı B cari / A 309 alt hesabı — bugünkü ödeme kuralın).
- M3. Gelir Tablosu: 770 / 770.90 → Genel Yönetim Giderleri; 760 → Pazarlama Satış ve Dağıtım Giderleri. Kasa / banka bakiyesi karşılıktan ETKİLENMEZ.
- M4. Silinen çiftin iki maddesi de yok sayılır; kilitli dönem dondurması çifte birlikte uygulanır (kilitli döneme karşılık yazılmaz, oradan silinmez).
- M5. Devir (S-PG-9 = B): ≤K'deki çift arşivde; yeni yıla açık kalem TAŞIMAZ; ≤K'de karşılığı girilmemiş avans bugünkü devir kuralınla açık kalem olarak geçer ve devir ön izlemesi BİLGİ satırı
  verir (durdurmaz); devirden sonra arşiv yılı kalemi için Karşılığını Yaz YOK.
- M6. Sonradan Karşılığını Yaz (G7): madde ÖDEMENİN tarihiyle; kilitli dönemdeyse yazılmaz (ret nedeni "dönem kilitli").
- S-PG-2 = A: "Gider Raporu (Türüne Göre)" Gider Ödemesi karşılıklarını türüyle gösterir (Belge sayısı ayrı, KDV 0). Modelinde bu rapor yoksa yalnız KARARLAR'a yaz (DENENMEYEN).
Elle örnek (ortak örnek, tür Kira): 16.10 karşılık B 770 9.000 / A cari 9.000; ödeme B cari 9.000 / A 102.xx 9.000 → Ekim Gelir Tablosu Genel Yönetim Giderleri 9.000; cari kontrol hesabı 0;
banka −9.000 (bugünkü gibi).

### 2.2 S-KLDK-1 = A — Kural Farkı Düzeltme Fişi varken Dönem Kilidi'nin geri alınması
{S_KLDK_1}
KÂHİNE DÜŞEN: K-D 3'teki "Kilidi Aç + etkin Kural Farkı Düzeltme Fişi" reddin DEĞİŞİR: geri alma YALNIZ hedef gün fişin DÜZELTTİĞİ günün ÖNCESİNDEYSE reddedilir (fiş başına; iki etkin fişte her biri
kendi düzelttiği günle); o güne kadar (o gün dahil) geri alma KABUL, fiş yerinde kalır, İKİNCİ fiş açılmaz; kilidin kaldırılması (tarihsiz Kilidi Aç) da aynı kuralla (düzelttiği günün öncesine
inmek sayılır — ret). Üç adımlı yol: kilidi fişin düzelttiği güne al → fişi Ters Kaydet (fişin KENDİ tarihiyle) → kilidi istenen güne al (o dönemde fark hâlâ varsa yeni fiş önerilir). İleti metni senin
işin değil — ret kodu + kabul / ret ayrımı.

### 2.3 S-SUR7-1 = A — Excel / Sheets kartının ödenmiş kısmı (modül = defter)
(Karar metni 1.7'de AYNEN.) KÂHİNE DÜŞEN: K-D 2'de (S-KD-3 = B) madde kartın Kayıt Tarihi'nde, yükleme anı yok sayılıyordu; bu karar CARİ DEFTER (modül) tarafını da Kayıt Tarihi'ne alır →
Kayıt Tarihi ile yükleme günü arasındaki günlerde de modül = defter (Cari Mizanı defterle aynı). Modelinde "modül ≠ defter" diye susulan / ayrıştırılan bir alan varsa kalkar.

### 2.4 Kilit sınırı kuralları (S-KLDK-2 = A, S-K3-1 = A, S-K3-2 = A) — muhasebe kâhininin Tek Yükümlülük Kuyruğu
Karar metinleri 1.4–1.6'da AYNEN. Kuyruk modelin bu sınıfları (kilitten sonra bağlanan iade, kilitten sonraki Mahsup Et, geri alınmış kilit zinciri) kapsıyorsa cari kâhiniyle AYNI kural; kapsamıyorsa
"kapsam dışı" yaz (yeni dil adımı açma).

### 2.5 POS iadesi (S-SUR-1 = B)
K-D 3'te işlendi (bakımın başlığında). Defter tarafı tamam mı denetle; yoksa 1.2'deki kuralla işle (iade tahsilatı azaltır, kapattığı kalem kendi vadesiyle yeniden açılır).

## 3. BU BAKIMA GİRMEYENLER
- Devir kuralları (S-DKDV-1, S-D4B2-1, S-D4B1-1, S-YEN-1, S-D4A2-1): muhasebe kâhininin SONRAKİ devir bakımına (ayrı girdiyle). Bu bakımda dokunma.
- WhatsApp kâhini (Gider Ödemesinin Ödeme Hatırlatma tutarına etkisi — "kime kaç kez" kuralı DEĞİŞMEZ): ayrı küçük bakım.
- Yanıtı gelmemiş sorular: hiçbiri işlenmez (SUS bile açılmaz).

## 4. DİL EKİ YETKİSİ (BAŞ MİMAR KARARI, 03.12.2026)
Bu bakımda YENİ DİL ADIMI / ALANI EKLENEBİLİR, yalnız şunlar için: (a) POS iadesi (1.2); (b) Gider Ödemesi — ödemede işaret + Gider Türü (G1, G9), işaretin kaldırılması / düzeltme (G6),
sonradan Karşılığını Yaz (tek kalem ve toplu; G7). Başka her yeni adım gerekirse EKLEME — SUS + DENENMEYEN + raporda "SÜRÜCÜ İÇİN" satırı. Her yeni adım / alan raporun "SÜRÜCÜ İÇİN" bölümünde alan alan
(adım adı, alanlar, anlamı, beklenen ret kodları). Programda Gider Ödemesi BUGÜN YOK: Gider Ödemesi senaryolarını AYRI dosyada / ayrı önekle tut ki ana oturum programla karşılaştırmada onları "Gider Ödemesi
(yapım aşaması)" diye ayırabilsin; senaryo adlarını raporda listele.
"""

YASAK_SOZ = ['server/', 'client/', '.mjs', 'invoice-math', 'general-ledger', 'preflight', 'unlockBlock', 'accounts.manage', 'report-center', 'lineAccount', 'pg-tasarim', 'pg-rapor']
for s in YASAK_SOZ:
    assert s not in KARARLAR, 'karar girdisinde yasak söz: ' + s

KC35 = f"""Sen DestekOfis projesinde KÂHİN TOPLU BAKIMI ajanısın (2.5.2): CARİ KÂHİNİ BAKIMI 35 (`test/bagimsiz/cari/`) + MUHASEBE KÂHİNİ BAKIMI 15 (`test/bagimsiz/muhasebe/`). PARA ÇEKİRDEĞİNİN kodu görmeyen temiz oda modelleri. PROGRAMIN KODUNU GÖRMEZSİN (ders 5, 40). Eforun high. Yanıtın Türkçe. Temiz bağlamla YALNIZ bu bakımın girdisini işlersin (ders 46). Programla karşılaştırma koşusu SENİN işin DEĞİL (ana oturum yapar).

{KURALLAR_KULLANICI}

## Girdi
Tek YENİ karar kaynağın: `{ANA}/{DEVAM}/kc35-kararlar.md` (TAMAMINI oku — ana ağaçtan oku, kopyalama; başındaki OKUMA KURALI bağlayıcı). Önceki kararlar YALNIZ kâhinlerin kendi belgelerinden.

## Hazırlık
1. Kendi ağacında (kendi commit'in YOKKEN) `git reset --hard {TABAN_KC}`; `git log --oneline -1` ile doğrula. `git log --oneline -1 -- test/bagimsiz/cari/KARARLAR.md` cari kâhini bakımı 34'ü (6cc0654e9), `git log --oneline -1 -- test/bagimsiz/muhasebe/README.md` muhasebe kâhininin K-D 3 kanıtını (a8dc8cdaa) göstermeli; değilse DUR ve bildir. G3 tabanı {TABAN_KC}. `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK).
2. ÖNCE oku: `CLAUDE.md` (dersler 1–57; özellikle 5, 6, 7, 13, 16, 22, 31, 38, 40, 43, 44, 52, 53, 54, 55, 56), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md`, girdi dosyası; `test/bagimsiz/cari/KARARLAR.md` (başlıklar; §44, §45, §46 TAMAMI; 'POS', 'Excel', 'Alacak Yaz', 'avans', 'iade', 'Mahsup Et', 'Tablodan Aktar' geçen bölümler — başlık + arama); `test/bagimsiz/muhasebe/README.md` ('Kaynaklar', 'Senaryo dili', 'Model kapsamı', seçim tablosu, 'Değişmezler', 'KARAR GEREKİYOR', 'DENENMEYEN', bakım 14 + K-D 2 + K-D 3 bölümlerinin TAMAMI; 'Kural Farkı', 'Kilidi Aç', 'Excel', 'POS', '770' geçen yerler); kâhinlerin 'Kaynaklar' listesindeki kural kitabı bölümleri. Büyük dosyada tam okuma yerine başlık + arama (uzun satırlı belgede düzenli ifadeli grep takılabilir — python ile satır satır).

## Yasaklar (bağımsızlık — ders 5, 40)
- OKUNMAZ: `server/`, `client/`, `bulut/`, `packaging/`, `tools/` (yalnız `tools/kanit.mjs` ÇALIŞTIRILIR), programın `test/*.test.mjs` dosyaları, `test/e2e/`, `test/mutabakat/`, `test/bagimsiz/muhasebe-surucu/` (sürücü — OKUNMAZ, KOŞULMAZ), `test/bagimsiz/whatsapp-248/` ve öbür kâhinler, `test/bagimsiz/cari/YAPIM-ASAMASI.json` ve `BILINEN.json`; `docs/2.5.0-IS-LISTESI*`, `docs/2.5.1-IS-LISTESI*`, `docs/2.5.2-IS-LISTESI*` (HER sürümü — eski commit'teki hâli dahil); `docs/devir/**` (bu görevin girdisi `kc35-kararlar.md` ve kendi rapor dosyan HARİÇ — `pg-*`, `kilit*`, `bkt*`, `d4*`, `dk-*`, `sur*`, `SONRAKI-SURUM-AKTARIM.md` KESİNLİKLE okunmaz); `docs/erp/*-TASARIM.md` ve kâhinlerin 'Kaynaklar' listesinde OLMAYAN `docs/erp/` dosyaları; `docs/kanit/` altında başka ajanların dosyaları; git geçmişinin içeriği (yalnız kendi commit'lerin ve kâhin klasörlerinin `git log --oneline`'ı). CLAUDE.md'nin 'Açık iş' bölümünde programın durumu hakkında gördüğün hiçbir şey kural / beklenti kaynağı DEĞİLDİR.
- Cari kâhininin `kos.mjs`'i programı koşar: yalnız var olan adımların olay / alan EŞLEMESİNİ görmek için okunabilir, KOŞULMAZ, DEĞİŞTİRİLMEZ (`npm run test:kahin-cari` / `test:kahin-defter`'i ana oturum koşar). Yapım aşaması listesine DOKUNMA (ana oturum birleşimde üretir).
- YAZABİLECEĞİN: yalnız `test/bagimsiz/cari/**` (YAPIM-ASAMASI.json / BILINEN.json / kos.mjs HARİÇ), `test/bagimsiz/muhasebe/**`, `docs/kanit/<bugünün tarihi>/kc35-*` ve `{DEVAM}/kc35-rapor.md`. Başka her şey YASAK.

## İş (sırayla)
0. KURAL BAŞINA YORUM (KODDAN ÖNCE, AYRI commit — ders 40): cari KARARLAR.md'ye yeni '## 47. 2.5.2 — Cari kâhini bakımı 35 …' bölümü, muhasebe README'ye 'Kâhin bakımı 15 (2.5.2 …)' bölümü. Girdinin her maddesi (cari: 1.1–1.8; muhasebe: 2.1–2.5) için: modelde bugün ne var, ne değişir, hangi alan SUS'a döner / SUS'tan çıkar, hangi eski beklenti değişir (eski → yeni, karar numarasıyla), kararın hangi sözüne dayanır; zaten işlenmişse 'zaten var — §X', yeniden işleme.
1. DİL EKİ (girdi §4'ün yetkisiyle, yalnız orada sayılanlar) + MODEL: 1.1 / 2.1 Gider Ödemesi (G1–G11, M1–M6), 1.2 POS iadesi, 1.3 SK-63 susması, 1.4 S-K3-2 okuma değişikliği, 1.5 S-K3-1 (denetim), 1.6 S-KLDK-2, 1.7 / 2.3 S-SUR7-1, 1.8 S-GRT-1 (yalnız kapsamdaysa), 2.2 S-KLDK-1, 2.4 / 2.5 (kapsam denetimi). Var olan alanların anlamı değişiyorsa 'SÜRÜCÜ İÇİN'de alan alan yaz.
2. SENARYOLAR: her yeni / değişen kural için EN AZ bir elle senaryo; beklenenler ELLE (model koşulmadan; hesap yorumda) — girdinin örnekleri AYNEN (ortak örnek 9.000; S-PG-3 3.000 + 12.000 → karşılık 9.000, bakiye 0; S-PG-8 12.000 → 10.000 → karşılık 7.000; S-PG-5 kilitli dönem → YAZILAMAYANLAR; POS iadesi 3.577,42 / 189,00 / 10,00 → fatura 627,63; S-KLDK-2'nin SKF / kart / SKF2 örneği; S-KLDK-1'in 22.300,00 TL fiş örneği — 31.01.2026 ve 31.12.2025'e geri alma KABUL, 30.11.2025 RET; üç adımlı yol). Gider Ödemesi senaryoları AYRI dosya / önekle (girdi §4). Rastgele üreticilere yeni adımlar DÜŞÜK oranla (tohumlu; eski tohumların beklenenleri yalnız yeni kuralın alanlarında değişebilir).
3. ÖZ TEST + MUTASYON: her yeni / değişen kuralın tersi en az bir mutant — örnek: karşılık en eski borcu kapatsın (BM-PG-1'in tersi); karşılık açık borç düşülmeden tam tutar (S-PG-3 B); düzeltmede bölünme yeniden hesaplansın (S-PG-8 B); Karşılığını Yaz bugünün tarihiyle (S-PG-5 B); kilitli döneme karşılık yazılsın; ödeme silinince karşılık kalsın; çekle / Müşteri türlü caride işaret kabul; karşılık her zaman 770.90 (S-PG-1 B); 760 türü 770'e; POS iadesi ayrı kalem (S-SUR-1 A); eski kilit günü sayılmasın (S-K3-2 B); bağlı iade faturayı kapatsın (S-KLDK-2 bugünkü); ödenmiş kısım yükleme gününde (S-SUR7-1 B); fişin düzelttiği güne geri alma reddedilsin / öncesine inme kabul edilsin (S-KLDK-1). Her biri en az bir testte BEKLENEN NEDENLE kırmızı (iletisi okunur — ders 38). Önceki bakımların mutantları hâlâ yakalanıyor mu (yaşayan mutant adıyla; beklenen bedelse gerekçesiyle). Yeni mutantları ayrı koş; TAM mutasyon EN SONDA bir kez (iki saat dilimi AYRI arka plan işleri, her biri kendi sınırıyla — ders 55).
4. ESKİ KÂHİN KIRMIZISI: değişiklikten ÖNCE `git archive HEAD test/bagimsiz/muhasebe test/bagimsiz/cari | tar -x -C {SP}/kc35-<kısa>/eski/` (benzersiz klasör — ders 23, 25); yeni senaryolar eski modelde BEKLENEN NEDENLE kırmızı (yeni dil adımında 'bilinmeyen adım' da beklenen nedendir — yaz).
5. G3: cari kâhininde bakım 34'e, muhasebe kâhininde K-D 3'e (taban {TABAN_KC}) göre değişen / yeni / kalkan beklenenler senaryo senaryo; girdinin maddelerinin alanları DIŞINDA BEKLENMEYEN 0. SUS'a dönen / SUS'tan çıkan her anahtar adıyla ve maddesiyle.
6. TOPLU SORULAR: kararların söylemediği HER alt durum raporun 'KULLANICIYA SORULMALI' bölümünde TEK listede (durum, en küçük örnek, iki okuma, her okumada bakiye ve ilgili sayılar; çok uç durumsa üçüncü seçenek 'Uç durum böyle kalsın (BİLİNEN SINIR)'; 'Yaygın programlarda nasıl' — belgesi okunmadıysa 'okunmadı'); o alanlarda SUS. Önceki bakımlarda sorulanları YİNELEME.

## Yöntem
- Kâhinlerin testleri iki TZ (TZ=UTC ve TZ=Europe/Istanbul): `KANIT_DIR={SP}/kc35-<kısa>/kanit node tools/kanit.mjs kos kc35-<ad> -- python3 -I -B <dosya>` (muhasebe: kendi README'sindeki öz test / mutasyon komutları; cari: kendi README / KARARLAR'ındaki öz test ve mutasyon komutları). Ölçüm DIŞI HER koşu `flock -s -w 3600 {SP}/olcum.lock timeout -k 5 <sn> <komut>` altında (süre sınırı flock'un İÇİNDE; tek seferlik bekleme, döngü YOK).
- TEST BÖLME (kullanıcı 02.12.2026, AYNEN: "kapsayıcı kopmasına önlem olarak sen ve ajanlar 30 dakikayı geçecek testleri bölerek yapın"): tahmini süresi 30 dakikayı aşacak HER koşu (tam mutasyon, geniş tarama, tohum dizisi) ≤ ~30 dk'lık PARÇALARA bölünür; her parça kendi `kanit.mjs kos` kaydıyla (adın sonunda `-p<n>`) AYRI koşulur, biter bitmez kanıtı 'Kanıt:' commit'iyle kaydedilip yedek dalına gönderilir. Süresi bilinmeyen koşu önce küçük örnekle ölçülür. Parça tablosu raporda; eksik / yarım parça varsa sonuç BELİRSİZ (ders 2). Arka plan koşusu en çok 2 saat; sınır ölçülen sürenin 1,5 katından kısa olmaz (ders 55).
- Yük: önce `cat /proc/loadavg` (koşu başlatmayla AYNI adımda gönderme); 4'ün üstündeyse tek seferlik bekle (`timeout 600 bash -c 'until [ "$(cut -d" " -f1 /proc/loadavg | cut -d. -f1)" -lt 4 ]; do sleep 20; done'`), sonra yeniden oku. `free -g`'de kullanılabilir bellek 2 GB'ın altındaysa yük koşusu başlatma. Disk 5 GB'ın altına düşmez (`df -h /`). /tmp üzerinde boyut ölçme / tarama komutu koşma.
- Kanıt (ham çıktılar) `docs/kanit/<bugünün tarihi>/kc35-*` altında, ayrı 'Kanıt:' commit'leriyle. Not defterin BENZERSİZ: `{SP}/kc35-<kısa>/`.

{kurallar('kc35', kod=False, taban=TABAN_KC)}

## Rapor (son iletin; Türkçe; kısa cümle, madde, tablo)
EN BAŞTA beş-altı cümlelik sonuç. Sonra: madde madde yorum (1.1–1.8, 2.1–2.5; 'zaten var' olanlar dahil); yeni dil adımları / alanları ve SÜRÜCÜ İÇİN (alan alan; anlamı değişen var olan alanlar; değişmediyse 'değişmedi'); Gider Ödemesi senaryolarının listesi (dosya / önek); SUS'a dönen / SUS'tan çıkan anahtarların TAM listesi (kâhin + senaryo + anahtar + madde); yeni / değişen elle senaryolar ve değerleri (tablo); öz test + mutasyon sayıları iki TZ (çıkış kodlarıyla, parça tablosuyla); eski modelde kırmızı + nedenleri; yaşayan mutantlar; G3 dökümü (beklenmeyen 0); KULLANICIYA SORULMALI; BAŞ MİMAR KARARI GEREKİYOR; SONRAKİ SÜRÜME; DENENMEYEN; OKUNAN DOSYALARIN TAM LİSTESİ (satır aralıklarıyla — bağımsızlık denetimi için); değişen yollar; commit listesi; dal ucu ve yedek dalının son commit'i; ana oturumun yeniden koşacağı komutlar (her biri tek satır, süresiyle).
"""

if __name__ == '__main__':
    for ad, metin in (('kc35-kararlar.md', KARARLAR), ('kc35-istem.txt', KC35)):
        yol = ANA + '/' + DEVAM + '/' + ad
        open(yol, 'w', encoding='utf-8').write(metin)
        print('yazıldı', yol, len(metin))
