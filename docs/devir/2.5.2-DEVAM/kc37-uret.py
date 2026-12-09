#!/usr/bin/env python3
# 2.5.2 KÂHİN BAKIMI — DEVİR / POS / KİLİT KISMI, DALGA 2 SONRASI (SÜRDÜRME PLANI 4. adım; kullanıcı 05.12.2026 18:53 UTC + 09.12.2026 "devam"):
# CARİ KÂHİNİ BAKIMI 37 + MUHASEBE KÂHİNİ BAKIMI 17 (devir bakımı K-D 5) — karar girdisi + görev metni.
# Kodu GÖRMEYEN ajan (ders 5, 40). Karar metinleri iş listesi C'den AYNEN çekilir (yalnız soru satırının baş parantezi — kaynak /
# ölçüm dosyası bilgisi — atılır). Kod turlarının raporlarındaki ÖLÇÜLMÜŞ sayılar girdiye KONMAZ (kâhin programa uydurulmaz — ders 40);
# yalnız senaryo kurulumu (veri, sıra, tarih) ve kullanıcı kararlarının kendi örnek sayıları verilir. Ana oturum, 09.12.2026.
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/kc37-uret.py   → docs/devir/2.5.2-DEVAM/kc37-kararlar.md + kc37-istem.txt
ANA = '/home/user/ofis---y-netimi'
exec(open(ANA + '/docs/devir/2.5.2-DEVAM/ortak.py', encoding='utf-8').read())
IS2 = open(ANA + '/docs/2.5.2-IS-LISTESI.md', encoding='utf-8').read()
TABAN_KC = 't252-d2b'
SON_KAHIN = '9cc6cc2a3'


def satir(anahtar, metin=IS2):
    i = metin.find(anahtar); assert i >= 0, anahtar
    assert metin.find(anahtar, i + 1) < 0, 'tekil değil: ' + anahtar
    if anahtar.startswith('\n'):
        i += 1  # satır başını arayan anahtar: '\n' önceki satıra ait
    b = metin.rfind('\n', 0, i) + 1; e = metin.find('\n', i)
    return metin[b:e].strip()


def karar(kod, yanit, bas=None):
    """Soru satırı ('- KOD (' ile başlar): baş parantez (kayıt / kaynak bilgisi) atılır, soru + seçenekler + sayılar AYNEN.
    bas: baş parantezin içinde de '): ' geçiyorsa sorunun başladığı söz (o sözden itibaren AYNEN)."""
    s = satir('\n- ' + kod + ' (')
    if bas:
        j = s.find(bas); assert j > 0, kod
        return '**' + kod + ' = ' + yanit + '** — ' + s[j:].strip()
    j = s.find('): '); assert j > 0, kod
    return '**' + kod + ' = ' + yanit + '** — ' + s[j + 3:].strip()


K = {
    'S-DKD1-1': karar('S-DKD1-1', 'A'),
    'KS36-1': karar('KS36-1', 'A — S-DKD1-1 = A ile BU NOKTADA GERİ ALINDI (aşağıda)'),
    'S-K4B3-1': karar('S-K4B3-1', 'C'),
    'S-K4B3-2': karar('S-K4B3-2', 'B').replace(' (kanıt kilit4b3-sonda17.txt)', ' (kanıt dosyasının adı atıldı)'),
    'S-K4B4-1': karar('S-K4B4-1', 'A'),
    'KS36-2': karar('KS36-2', 'A'),
    'S-DKK4A-1': karar('S-DKK4A-1', 'A', bas='nasıl ilerleyelim? A (ÖNERİ)'),
}

KARARLAR = f"""# CARİ KÂHİNİ BAKIMI 37 + MUHASEBE KÂHİNİ BAKIMI 17 (DEVİR BAKIMI K-D 5) — KARAR GİRDİSİ (2.5.2; devir / POS / kilit kısmının ikinci bakımı; ana oturum yazdı, 09.12.2026)

Bu dosya bu bakımın TEK yeni karar kaynağıdır (CLAUDE.md ders 5, 40, 43). Önceki kararlar YALNIZ kâhinlerin kendi belgelerinden okunur (cari: `test/bagimsiz/cari/KARARLAR.md` — son bakım 36 = §48;
muhasebe: `test/bagimsiz/muhasebe/README.md` — son bakım 16 / K-D 4).
OKUMA KURALI (bağlayıcı): aşağıdaki soru metinleri iş listesinden AYNEN alınmıştır (yalnız baştaki kayıt / kaynak parantezi ve bir kanıt dosyası adı atıldı); içlerindeki "program …", "yeni kod …", "taban …", "ölçüldü …",
"2.5.1'de …" cümleleri programın DAVRANIŞININ ÖLÇÜMÜDÜR — kural kaynağı DEĞİLDİR; kural, satır başındaki "= X" ile seçilen şıktır. Kullanıcı kararının kendi örnek sayılarını ELLE yeniden hesaplarsın;
tutmazsa kuralın metnine göre hesapladığını yaz, farkı raporda göster. "SENARYO VERİSİ" başlıklı satırlar yalnız KURULUMDUR (veri, sıra, tarih): beklenen değerleri SEN kendi modelinle, kararlardan hesaplarsın
— girdide beklenen sayı verilmediyse uydurma, hesapla. Bir kuralın iki okuması çıkarsa KODLAMA — raporda "KULLANICIYA SORULMALI" (o alanlarda SUS). Modelinde bir kararın konusu (rapor, ekran,
sütun, adım) HİÇ yoksa yalnız kuralı belgene yaz, senaryo ve dil eki AÇMA (DENENMEYEN'e, nedeniyle) — §4'ün yetkisi dışında.

## 0. Yanıtların dayanağı (kullanıcının kendi iletileri, AYNEN)
- 03.12.2026 14:55 UTC, AYNEN: "önerini uygula," — S-DKK4A-1 = A.
- 05.12.2026 07:14 UTC, AYNEN: "önerini uygula" — S-K4B3-1 = C, S-K4B3-2 = B, KS36-1 = A, KS36-2 = A.
- 05.12.2026 11:08 UTC, AYNEN: "önerilerini uygula" — S-K4B4-1 = A.
- 05.12.2026 15:12 UTC, AYNEN: "önerilerini uygula, yeni tur açma" — S-DKD1-1 = A (KS36-1 = A bu noktada GERİ ALINDI).
- Kullanıcı 04.12.2026 19:04 UTC, AYNEN: "2.5.1 son sürüm" — "eski sürümden gelen veri" senaryoları 2.5.1 (ve öncesi) düzeniyle kurulur.

## 1. CARİ KÂHİNİ — BAKIM 37

### 1.1 Mahsup Et'ten doğan Verilen Avans ve gecikmiş borç (S-DKD1-1 = A; KS36-1 geri alındı)
{K['S-DKD1-1']}

{K['KS36-1']}

KÂHİNE DÜŞEN: Mahsup Et'ten doğan Verilen Avans gecikmiş borca GİRER — kalemler toplamı = bakiye (S96 = A ile tutarlı). S-DKD1-1'in örneğinde 01.02.2027'de bakiye 550, GECİKMİŞ 550. Bakım 36'da bu
noktada SUS açıldıysa (KS36-1 sorusu yüzünden) KALKAR; bakım 36 girdisinin 'GECİKMİŞ 550' cümlesi (S-KS35-6 örneği) ile bu örnek AYNI kural. Devirli dosyada (kilit yerine devir sınırı; S-K4B2-4 = A)
aynı örnek: senaryonu kur.

### 1.2 Kilitten sonraki iade — hangi iade kartı küçültmez (S-K4B3-2 = B, S-K4B4-1 = A, S-K4B3-1 = C)
{K['S-K4B3-2']}

{K['S-K4B4-1']}

{K['S-K4B3-1']}

KÂHİNE DÜŞEN: (a) 'Kilitten sonra kilitli faturaya yazılan iade kartı küçültmez' kuralı (bakım 35–36'daki §46 / §47 bağ kuralı ve S-KS35-2) YALNIZ iade dönem kilidi VARKEN yazıldıysa uygulanır.
Kilit YOKKEN yazılan iade — sonradan kilit konsa da — eskisi gibi kartı küçültür. (b) Ölçü iadenin İLK YAZILIŞ anıdır: kilitsizken yazılıp kilitten sonra Düzenle ile değiştirilen iade yine kartı
küçültür (S-K4B4-1'in örneği: kart 300, cari bakiye 0). (c) S-K4B3-1 = C: iadenin kapattığı kısmın ayrı gösterimi ('İade ile Kapandı', Hareketler'de iade satırı, ayrı gösterge) 2.5.2'de YOK —
bu gösterim alanlarında SUS (anahtar adıyla), kartın taksit dağılımı (a)'ya göre. Cari bakiye ve gecikmiş üç durumda aynı kuraldan.
DEVİRLİ DOSYA (S-K4B3-2 = B'nin devir sınırındaki karşılığı — kilit yerine devir sınırı): K'den önce kesilmiş TAKSİTLİ faturaya K'den SONRA ve devirden ÖNCE, dönem kilidi YOKKEN bağlı iade
yazılmış dosyada devir yapılır: devirli = devirsiz (kart taksitleri, bakiye, gecikmiş, açık kalemler).
SENARYO VERİSİ (devirli): K = 31.12.2026; taksitli satış faturası K'den önce (üç taksit, Şubat / Mart / Nisan vadeli); K'den önce bir tahsilat; 03.01.2027'de (kilit yok) faturaya bağlı iade
(bir taksit tutarı kadar); 04.01.2027 tahsilat; sonra devir. Ayırt edici seç (ders 59): iadenin küçülttüğü taksit ile tahsilatın kapattığı taksit farklı vadede olsun.

### 1.3 Açılış satırı olmayan carinin türü (KS36-2 = A)
{K['KS36-2']}

KÂHİNE DÜŞEN: devirli dosyada, K ve öncesinde hareketi olan ama K bakiyesi 0 olduğu için devir açılış satırı OLMAYAN carinin türü değiştirilemez (RET — devirsiz dosyada ≤ K hareketi olan
caride bugünkü ret ile aynı; devirli = devirsiz). Hiç hareketi olmayan caride değiştirilebilir (iki dosyada). Kararın kendisi 'kâhin kodu değişmez' diyor: modelin bu sınıfı zaten reddediyorsa
'zaten var' yaz, yalnız senaryo ekle.
SENARYO VERİSİ: cari 05.11.2026 Borç Yaz 100; 20.11.2026 tahsilat 100 (K bakiyesi 0); K = 31.12.2026 devir; yeni yılda tür değiştir. Yanına hiç hareketsiz cari (ayırt edici).

### 1.4 Devirli Alacak Yaşlandırma — devir kalemi asıl hareket gününde (S-D4A11-3 = A — bakım 36 §2.5; KAPSAM EKİ)
Karar bakım 36'nın girdisinde (S-D4A11-3 = A); kural AYNEN. Bakım 36'nın senaryolarında vadesi hareket gününden FARKLI devir cari kalemi ve vadesiz kalem birlikte YOK — kapsam eki.
SENARYO VERİSİ (bugün 05.01.2027; devirli ve devirsiz iki dosya): Borç Yaz 20.11.2026, vade 01.03.2027, 700; Borç Yaz 01.10.2026 vadesiz, 300; satış faturası 20.12.2026, vade 15.02.2027, 400.
Beklenen: her satırın dilimi devirli = devirsiz (kendi modelinin devirsiz hesabından). Ders 59: hareket günü / devir günü (01.01) / vade üç ayrı dilime düşmeli — düşmüyorsa tarihleri sen değiştir.
Modelinde yaşlandırma yoksa yalnız belgene yaz (DENENMEYEN).

### 1.5 Devirli dosyada K'de açık iade belgesi (BAŞ MİMAR KARARI — devirli = devirsiz ölçütü; D5 TUR 3 sunucu bulgusu 1)
BAŞ MİMAR KARARI (05.12.2026 11:39 UTC; kullanıcıya gösterildi): K'de açık iade belgesinin (alıştan iade alacağı / satıştan iade borcu) devirden sonra Açık Faturalar'dan düşmesi devirli ≠ devirsiz
olduğu için HATA sayıldı (S-D4A11-3 = A'nın ölçütü: devirli dosyanın açık kalem / yaşlandırma görünümü devirsizle aynı; para hareketi yok, carinin bakiyesi iki dosyada aynı).
KÂHİNE DÜŞEN: modelinde Açık Faturalar (açık kalem listesi, Açık Alacak / Açık Borç) varsa: devirli dosyada K'de açık iade belgesi açık kalem olarak görünür, Kalan = devirsizdeki Kalan; Açık
Alacak / Açık Borç ve Alacak Yaşlandırma dilimi devirli = devirsiz. SUS: iade belgesinin 'Fatura Tutarı' (belge toplamı) alanı devirli dosyada (belgenin asıl toplamı arşiv yılında — gösterim
kuralı kod turunda belirlenecek). Satıştan iadenin ayrı kalem olup olmayacağı yalnız GÖSTERİM ise kuralı devirli = devirsiz'den çıkar; iki okuma çıkarsa KULLANICIYA SORULMALI.
SENARYO VERİSİ: alış faturası Kasım 2026, ona bağlı alıştan iade 16.12.2026 (K'de açık, karşılığı ödenmemiş) 120; ayrı caride satış faturası ve ona bağlı satıştan iade 16.12.2026 (K'de açık) 120;
K = 31.12.2026; yeni yılda bir geri ödeme (iade alacağının bir kısmı) — devirli / devirsiz iki dosya. Modelinde açık kalem listesi yoksa yalnız belgene yaz.

### 1.6 Eski kurallı kilit dönemindeki Excel kartı — 'ikisi de içeride' alt sınıfı (S-DKA611-1 = A — bakım 36 §1.8 / §2.7; KAPSAM EKİ)
Karar bakım 36'nın girdisinde (S-DKA611-1 = A); kural AYNEN. BAŞ MİMAR OKUMASI (05.12.2026 02:42 UTC; kullanıcıya gösterildi): kararın metni ('2.5.0'dan önce kilitlenmiş dönemdeki Excel kartında ödenen kısım
cari tarafta da eski yerinde kalır (2.5.1'deki gibi, Ana Defter'le uyumlu)') kartın Kayıt Tarihi VE yükleme gününün İKİSİNİN DE eski kurallı kilidin İÇİNDE olduğu alt sınıfı da KAPSAR — tek okuma.
KÂHİNE DÜŞEN: dört sınıf birlikte (ders 59): (a) Kayıt Tarihi kilit içinde, yükleme günü kilitten sonra; (b) bakım 36'nın öbür sınıfı; (c) ikisi de eski kurallı kilidin içinde; (d) kilitsiz dosya (ya da
2.5.0 ve sonrası kurallı kilit). (a)–(c)'de ödenen kısım cari tarafta ve defterde AYNI yerde (eski kuralın yeri); kilitli dönemin Cari Mizanı 120 bakiyesi = Ana Defter 120. (d)'de S-SUR7-1 = A düzeni.
Devirli dosyada aynı (devirli = devirsiz). Bakım 36'da (c) kurulduysa 'zaten var' yaz.

### 1.7 Fazla ödeme varken kilitli faturanın iadesi düzenlenince kart (DALGA 1 dar kontrolünün DÜŞÜK-2'si — 'AÇIKÇA DENE')
BAŞ MİMAR KARARI (05.12.2026 15:12 UTC; kullanıcı 'yeni tur açma' dedi): bu durum için 2.5.2'de kod turu AÇILMAZ (BİLİNEN SINIR + sonraki sürüm); kâhin durumu açıkça KURAR ve kendi beklentisini
yazar — ana oturum programla karşılaştırır, fark çıkarsa yalnız teslim notunun BİLİNEN SINIRLAR'ına gider.
SENARYO VERİSİ: kilitli dönemde taksitli satış faturası 900; fatura tutarını AŞAN tahsilat (fazla ödeme 50); dönem kilidi; faturaya bağlı iade İKİ çeşitle — (i) kilit VARKEN yazılmış,
(ii) kilit YOKKEN yazılmış, sonra kilit konmuş; ikisinde de iade sonra Düzenle ile tutar değiştirir. Beklenen: 1.2 (a)–(c) ve S-KS35-2 = A'dan (kart küçülmez; bakiye ve gecikmiş kalemler toplamından). Kartın gösterim alanlarında S-K4B3-1 = C'nin SUS'u.

## 2. MUHASEBE KÂHİNİ — BAKIM 17 (DEVİR BAKIMI K-D 5)

### 2.1 Kural Farkı Düzeltme adımları — ön denetim = Dönem Kilidi (S-DKK4A-1 = A)
{K['S-DKK4A-1']}

KÂHİNE DÜŞEN: Kural Farkı Düzeltme'nin önerdiği ADIM DİZİSİ (Ters Kaydet / kilidi geri al / hedef) tek kuraldan, kilidin ŞİMDİKİ yerinden hesaplanır: ileri adım yok, 'en erken' yalnız geri yönde.
Devir ön denetiminin kural farkı adımları ile Dönem Kilidi'nin (Kilit Koy / Kilidi Kaldır reddi) adımları AYNI dizidir (iki ayrı kural değil). Modelinde bu adım dizisi varsa (bakım 15–16'daki kural
farkı / kilit senaryoları) tek tablo senaryosu: kilit yerleri × bir ve iki etkin fiş, adım dizisi ELLE; iletinin cümlesi senin işin değil — yalnız adım türleri, sırası ve tarihleri.
SENARYO VERİSİ (devir ÖNCESİ dosya, kesim günü K = 31.12.2026; devir ön denetimi ve Dönem Kilidi aynı veride): fiş 1 01.01.2027 (31.12.2026'yı düzeltir); fiş 2 04.01.2027 (03.01.2027'yi düzeltir); kilit yerleri 31.12.2026 / 02.01.2027 / 03.01.2027 /
06.01.2027 (bir fiş: ilk ikisi; iki fiş: son ikisi); ayrıca 2.5.1 düzeniyle (2.4.9 kilidi + fiş 01.12.2026, kilit 02.01.2027) Kilidi Kaldır yolu. Adım dizisini SEN hesaplarsın.

### 2.2 Devredilmiş yılın ayına KDV mahsubu (BAŞ MİMAR KARARI — devir planının genel kuralı; S-D4A8-2 = B + C ile birlikte)
BAŞ MİMAR KARARI (05.12.2026 08:52 UTC — D5 TUR 2 raporunun sunucu bulgusu; kullanıcıya bildirildi): devir tabanı (K) ve öncesindeki ay devredilmiş yıldadır (hareketleri arşivde); yeni yıl dosyasında o aya KDV Mahsup Fişi
yazılamaz — RET, fiş yazılmaz (kilitli ayın bugünkü reddiyle aynı sınıf). Önceki yılların mahsupsuz ayları bilgi listesi (S-D4A8-2 = B) bakım 16'da.
KÂHİNE DÜŞEN: modelinde devirli dosyada KDV mahsubu adımı varsa: ≤ K ayına mahsup RET (fiş sayısı değişmez, 191 / 391 / 190 / 360 değişmez); K'den sonraki aya mahsup bugünkü gibi. Bakım 16'da
kurulduysa 'zaten var'.

### 2.3 Kural Farkı Düzeltme Fişinden sonra devir (BAŞ MİMAR KARARI — devirli = devirsiz; D4a TUR 13 yeni bulgusu B1)
BAŞ MİMAR KARARI (05.12.2026 00:07 UTC; kullanıcıya gösterildi): eski kurallı (2.4.9) kilit + kilitten sonra yüklenmiş Excel kartı olan dosyada kullanıcı Kural Farkı Düzeltme Fişi'ni yazınca devir DURMAZ;
devir yapılır, yeni yılın denetimi tutar, devirli = devirsiz (519, 120, Cari Mizanı). Fişin düzelttiği fark devirde BİR kez sayılır.
KÂHİNE DÜŞEN: senaryo — 2.4.9 düzeninde kilit, kilitten sonra Excel kartı (Kayıt Tarihi kilit içinde), kendi modelinin önerdiği Kural Farkı Düzeltme Fişi, sonra devir. Beklenen: devirli = devirsiz
(519 açılışı, 120, Cari Mizanı); fişin tutarı SENİN modelinden. Ders 59: fişi iki kez sayan ya da yanlış alt hesaba bağlayan model kırmızı vermeli.

### 2.4 Bankaya geçmemiş POS satışı — yeni yıldaki satırlar (S-D4A11-2 = A — bakım 36 §1.5; KAPSAM EKİ)
Karar bakım 36'nın girdisinde (S-D4A11-2 = A); kural AYNEN. Kapsam eki: devirden SONRA yeni yılda olan adımlar.
SENARYO VERİSİ: K = 31.12.2026; K'de bankaya geçmemiş POS satışı 800 iki türde — (i) komisyonu SATIŞTA yazılan banka POS'u (komisyon 20), (ii) komisyonu AKTARIMDA yazılan ödeme kuruluşu
(komisyon 20); valör 05.01.2027 (bankaya geçiş yeni yılda); ayrıca (iii) K'de bekleyen satışın 08.01.2027'de iadesi (kısmi, 200). Beklenen: açılış (bakım 16 §1.5) + Ocak'taki aktarım / iade
satırlarının brüt / komisyon / net tutarları ve 108 / 102 / 653 bakiyeleri devirli = devirsiz; carinin (120) bakiyesi ve açık kalemleri devirli = devirsiz. Ders 59: komisyonu iki kez yazan, ödeme kuruluşunu
banka POS'u gibi işleyen, bekleyen tutarı net açan model kırmızı vermeli.

## 3. BU BAKIMA GİRMEYENLER
- Ekran / ileti / sıfırlama işleri (modelinde yoksa): Şirket Verisini Sıfırla'nın devirli dosyadaki kilit yanıtı; Kasa ve Genel Bakış 'Bugün' göstergesinin devir açılışını saymaması; Devri Yenile'nin
  takas kesilmesi iletileri; çakışma iletisinin cümlesi. İletinin metni kâhinin işi değildir. Modelinde bunlardan biri VARSA yalnız 'kapsam dışı — ekran / ileti' yaz.
- Gider Ödemesi, Gelir Tablosu / Bilanço, Ödeme Hatırlatma: SONRAKİ SÜRÜME (bakım 36 §3 AYNEN).
- 102.00 'Hesabı Atanmamış Banka' kovası: bakım 36'daki kararla SUS AYNEN (bu sürümde program değişmez).
- Yanıtı gelmemiş sorular: hiçbiri işlenmez (SUS bile açılmaz).

## 4. DİL EKİ YETKİSİ (BAŞ MİMAR KARARI, 09.12.2026)
Bu bakımda YENİ DİL ADIMI / ALANI EKLENEBİLİR, yalnız şunlar için: (a) iadenin yazıldığı andaki kilit durumu / ilk yazılış anı (1.2 — alan yoksa); (b) açık iade belgesinin açık kalem alanları (1.5 —
yalnız açık kalem listesi modelde zaten varsa); (c) Kural Farkı adım dizisinin karşılaştırılabilir çıktısı (2.1 — adım dizisi modelde zaten varsa); (d) devirli dosyada POS aktarımı / iadesi (2.4 —
bakım 16'nın POS alanları yetmiyorsa). Başka her yeni adım gerekirse EKLEME — SUS + DENENMEYEN + raporda "SÜRÜCÜ İÇİN" satırı. Her yeni adım / alan raporun "SÜRÜCÜ İÇİN" bölümünde alan alan
(adım adı, alanlar, anlamı, beklenen ret kodları).
"""

YASAK_SOZ = ['server/', 'client/', '.mjs', 'invoice-math', 'general-ledger', 'preflight', 'unlockBlock', 'accounts.manage', 'report-center',
             'lineAccount', 'pg-tasarim', 'pg-rapor', 'docs/devir/', 'docs/kanit/', 'kanit/2026', '-rapor.md', '/dev/shm', 'sonda', '.txt',
             'plan.mjs', 'apply', 'obligation', 'lock-guide', 'hof-']
for s in YASAK_SOZ:
    assert s not in KARARLAR, 'karar girdisinde yasak söz: ' + s

KC37 = f"""Sen DestekOfis projesinde KÂHİN BAKIMI ajanısın (2.5.2; devir / POS / kilit kısmının ikinci bakımı): CARİ KÂHİNİ BAKIMI 37 (`test/bagimsiz/cari/`) + MUHASEBE KÂHİNİ BAKIMI 17 = DEVİR BAKIMI K-D 5 (`test/bagimsiz/muhasebe/`). PARA ÇEKİRDEĞİNİN kodu görmeyen temiz oda modelleri. PROGRAMIN KODUNU GÖRMEZSİN (ders 5, 40). Eforun high. Yanıtın Türkçe. Temiz bağlamla YALNIZ bu bakımın girdisini işlersin (ders 46). Programla karşılaştırma koşusu SENİN işin DEĞİL (ana oturum yapar).

{KURALLAR_KULLANICI}

## Girdi
Tek YENİ karar kaynağın: `{ANA}/{DEVAM}/kc37-kararlar.md` (TAMAMINI oku — ana ağaçtan oku, kopyalama; başındaki OKUMA KURALI bağlayıcı). Önceki kararlar YALNIZ kâhinlerin kendi belgelerinden.

## Hazırlık
1. Kendi ağacında (kendi commit'in YOKKEN) `git reset --hard {TABAN_KC}`; `git log --oneline -1` ile doğrula. `git log --oneline -1 -- test/bagimsiz/cari/KARARLAR.md` ve `git log --oneline -1 -- test/bagimsiz/muhasebe/README.md` ikisi de kâhin bakımı 36'nın son hâlini ({SON_KAHIN}) göstermeli; değilse DUR ve bildir. G3 tabanı {TABAN_KC}. `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK).
2. ÖNCE oku: `CLAUDE.md` (dersler 1–60; özellikle 5, 6, 7, 13, 16, 22, 31, 38, 40, 43, 44, 52, 53, 54, 55, 56, 59), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md`, girdi dosyası; `test/bagimsiz/muhasebe/README.md` ('Kaynaklar', 'Senaryo dili', 'Model kapsamı', seçim tablosu, 'Değişmezler', 'KARAR GEREKİYOR', 'DENENMEYEN'; K-D 3, bakım 15 ve bakım 16 / K-D 4 bölümlerinin TAMAMI; 'Kural Farkı', 'kilit', 'KDV', 'mahsup', 'POS', '108', '653', '519', 'Excel' geçen yerler); `test/bagimsiz/cari/KARARLAR.md` (başlıklar; §44–§48 TAMAMI; 'devir', 'tür', 'iade', 'Mahsup Et', 'gecikmiş', 'avans', 'taksit', 'Excel', 'yaşlandırma', 'Açık Fatura' geçen bölümler — başlık + arama); kâhinlerin 'Kaynaklar' listesindeki kural kitabı ve devir planı bölümleri. Büyük dosyada tam okuma yerine başlık + arama (uzun satırlı belgede düzenli ifadeli grep takılabilir — python ile satır satır).

## Yasaklar (bağımsızlık — ders 5, 40)
- OKUNMAZ: `server/`, `client/`, `bulut/`, `packaging/`, `tools/` (yalnız `tools/kanit.mjs` ÇALIŞTIRILIR), programın `test/*.test.mjs` dosyaları, `test/e2e/`, `test/mutabakat/`, `test/fixtures/`, `test/bagimsiz/muhasebe-surucu/` (sürücü — OKUNMAZ, KOŞULMAZ), `test/bagimsiz/whatsapp-248/` ve öbür kâhinler, `test/bagimsiz/cari/YAPIM-ASAMASI.json` ve `BILINEN.json`; `docs/2.5.0-IS-LISTESI*`, `docs/2.5.1-IS-LISTESI*`, `docs/2.5.2-IS-LISTESI*` (HER sürümü — eski commit'teki hâli dahil); `docs/devir/**` (bu görevin girdisi `kc37-kararlar.md` ve kendi rapor dosyan HARİÇ — `d4*`, `d5*`, `kilit*`, `kta*`, `bkt*`, `dk-*`, `sur*`, `kc35-*`, `kc36-*`, `pg-*`, `SONRAKI-SURUM-AKTARIM.md` KESİNLİKLE okunmaz); `docs/erp/*-TASARIM.md`, `docs/erp/BILANCO.md` ve kâhinlerin 'Kaynaklar' listesinde OLMAYAN `docs/erp/` dosyaları; `docs/kanit/` altında başka ajanların dosyaları; git geçmişinin içeriği (yalnız kendi commit'lerin ve kâhin klasörlerinin `git log --oneline`'ı). CLAUDE.md'nin 'Açık iş' bölümünde programın durumu hakkında gördüğün hiçbir şey kural / beklenti kaynağı DEĞİLDİR.
- Cari kâhininin `kos.mjs`'i programı koşar: yalnız var olan adımların olay / alan EŞLEMESİNİ görmek için okunabilir, KOŞULMAZ, DEĞİŞTİRİLMEZ (`npm run test:kahin-cari` / `test:kahin-defter`'i ana oturum koşar). Yapım aşaması listesine DOKUNMA (ana oturum birleşimde üretir).
- YAZABİLECEĞİN: yalnız `test/bagimsiz/cari/**` (YAPIM-ASAMASI.json / BILINEN.json / kos.mjs HARİÇ), `test/bagimsiz/muhasebe/**`, `docs/kanit/<bugünün tarihi>/kc37-*` ve `{DEVAM}/kc37-rapor.md`. Başka her şey YASAK.

## İş (sırayla)
0. KURAL BAŞINA YORUM (KODDAN ÖNCE, AYRI commit — ders 40): muhasebe README'ye 'Kâhin bakımı 17 / K-D 5 (2.5.2 …)' bölümü, cari KARARLAR.md'ye yeni '## 49. 2.5.2 — Cari kâhini bakımı 37 …' bölümü. Girdinin her maddesi (cari: 1.1–1.7; muhasebe: 2.1–2.4) için: modelde bugün ne var, ne değişir, hangi alan SUS'a döner / SUS'tan çıkar, hangi eski beklenti değişir (eski → yeni, karar numarasıyla), kararın hangi sözüne dayanır; zaten işlenmişse 'zaten var — §X', yeniden işleme; konusu modelde yoksa 'kapsam dışı — <neden>' (DENENMEYEN).
1. DİL EKİ (girdi §4'ün yetkisiyle, yalnız orada sayılanlar) + MODEL: 1.1 (SUS kalkar — gecikmiş 550), 1.2 (iadenin yazıldığı andaki kilit; ilk yazılış anı; gösterim SUS'u; devirli karşılığı), 1.3, 1.4, 1.5, 1.6, 1.7, 2.1–2.4. Var olan alanların anlamı değişiyorsa 'SÜRÜCÜ İÇİN'de alan alan yaz.
2. SENARYOLAR: her yeni / değişen kural ve her KAPSAM EKİ için EN AZ bir elle senaryo; beklenenler ELLE (model koşulmadan; hesap yorumda) — kullanıcı kararlarının örnekleri AYNEN (S-DKD1-1: bakiye 550, gecikmiş 550; S-K4B4-1 A: kart 300, bakiye 0), 'SENARYO VERİSİ' satırlarının kurulumları (beklenenleri SEN hesaplarsın). Her kabul verisi AYIRT EDİCİ (ders 59): her senaryonun yorumunda 'hangi yanlış kod bu testi geçerdi?' sorusunun yazılı yanıtı. Rastgele üreticilere yeni adımlar DÜŞÜK oranla (tohumlu; eski tohumların beklenenleri yalnız yeni kuralın alanlarında değişebilir).
3. ÖZ TEST + MUTASYON: her yeni / değişen kuralın tersi en az bir mutant — örnek: Mahsup Et avansı gecikmişe girmesin (KS36-1'in geri alınan okuması); kilitsizken yazılan iade de kartı küçültmesin (S-K4B3-2 A); ölçü son düzenleme anı (S-K4B4-1 B); devirli dosyada K'den sonra kilitsiz iade kartı küçültmesin; açılışsız carinin türü değişsin (KS36-2 B); devir kalemi yaşlandırmada vadesinden / devir gününden; devirli dosyada açık iade açık kalemden düşsün; 'ikisi de içeride' alt sınıfı Kayıt Tarihi'ne taşınsın; Kural Farkı adım dizisinde ileri adım / ön denetim ile Dönem Kilidi farklı dizi; ≤ K ayına mahsup kabul; Kural Farkı fişi devirde iki kez; POS'ta komisyon iki kez / ödeme kuruluşu banka POS'u gibi / Ocak iadesi ters değil. Her biri en az bir testte BEKLENEN NEDENLE kırmızı (iletisi okunur — ders 38). Önceki bakımların mutantları hâlâ yakalanıyor mu (yaşayan mutant adıyla; beklenen bedelse gerekçesiyle). Yeni mutantları ayrı koş; TAM mutasyon EN SONDA bir kez (iki saat dilimi AYRI arka plan işleri, her biri kendi sınırıyla — ders 55).
4. ESKİ KÂHİN KIRMIZISI: değişiklikten ÖNCE `git archive HEAD test/bagimsiz/muhasebe test/bagimsiz/cari | tar -x -C {SP}/kc37-<kısa>/eski/` (benzersiz klasör — ders 23, 25); yeni / değişen senaryolar eski modelde BEKLENEN NEDENLE kırmızı (yeni dil adımında 'bilinmeyen adım' da beklenen nedendir — yaz); yalnız KAPSAM EKİ olan ve eski modelde yeşil kalan senaryo 'kapsam eki — eski modelde de yeşil' diye adıyla yazılır (kırmızı beklenmez).
5. G3: cari kâhininde bakım 36'ya, muhasebe kâhininde bakım 16'ya (taban {TABAN_KC}) göre değişen / yeni / kalkan beklenenler senaryo senaryo; girdinin maddelerinin alanları DIŞINDA BEKLENMEYEN 0. SUS'a dönen / SUS'tan çıkan her anahtar adıyla ve maddesiyle.
6. TOPLU SORULAR: kararların söylemediği HER alt durum raporun 'KULLANICIYA SORULMALI' bölümünde TEK listede (durum, en küçük örnek, iki okuma, her okumada bakiye ve ilgili sayılar; çok uç durumsa üçüncü seçenek 'Uç durum böyle kalsın (BİLİNEN SINIR)'; 'Yaygın programlarda nasıl' — belgesi okunmadıysa 'okunmadı'); o alanlarda SUS. Önceki bakımlarda sorulanları YİNELEME.

## Yöntem
- Kâhinlerin testleri iki TZ (TZ=UTC ve TZ=Europe/Istanbul): `KANIT_DIR={SP}/kc37-<kısa>/kanit node tools/kanit.mjs kos kc37-<ad> -- python3 -I -B <dosya>` (muhasebe: kendi README'sindeki öz test / mutasyon komutları; cari: kendi README / KARARLAR'ındaki öz test ve mutasyon komutları). Ölçüm DIŞI HER koşu `bash {SP}/yuk-kilit.sh timeout -k 5 <sn> <komut>` altında (paylaşımlı kilit; süre sınırı sarıcının İÇİNDE; bekleyen bir ölçüm varsa sarıcı ona yol verir — çıkış 75 = 'ölçüm sürdü, sonra yeniden koş'; tek seferlik, döngü YOK). Sarıcının kullanımını `head -30 {SP}/yuk-kilit.sh` ile oku.
- TEST BÖLME (kullanıcı 02.12.2026, AYNEN: "kapsayıcı kopmasına önlem olarak sen ve ajanlar 30 dakikayı geçecek testleri bölerek yapın"): tahmini süresi 30 dakikayı aşacak HER koşu (tam mutasyon, geniş tarama, tohum dizisi) ≤ ~30 dk'lık PARÇALARA bölünür; her parça kendi `kanit.mjs kos` kaydıyla (adın sonunda `-p<n>`) AYRI koşulur, biter bitmez kanıtı 'Kanıt:' commit'iyle kaydedilip yedek dalına gönderilir. Süresi bilinmeyen koşu önce küçük örnekle ölçülür. Parça tablosu raporda; eksik / yarım parça varsa sonuç BELİRSİZ (ders 2). Arka plan koşusu en çok 2 saat; sınır ölçülen sürenin 1,5 katından kısa olmaz (ders 55).
- Yük: önce `cat /proc/loadavg` (koşu başlatmayla AYNI adımda gönderme); 4'ün üstündeyse tek seferlik bekle (`timeout 600 bash -c 'until [ "$(cut -d" " -f1 /proc/loadavg | cut -d. -f1)" -lt 4 ]; do sleep 20; done'`), sonra yeniden oku. `free -g`'de kullanılabilir bellek 2 GB'ın altındaysa yük koşusu başlatma. Disk 5 GB'ın altına düşmez (`df -h /`). /tmp üzerinde boyut ölçme / tarama komutu koşma. Bu iş başka ajanlarla AYNI ANDA çalışır: yükü kendin artırma — mutasyonu iki TZ'de aynı anda koşma, parçaları sırayla koş.
- Kanıt (ham çıktılar) `docs/kanit/<bugünün tarihi>/kc37-*` altında, ayrı 'Kanıt:' commit'leriyle. Not defterin BENZERSİZ: `{SP}/kc37-<kısa>/`.

{kurallar('kc37', kod=False, taban=TABAN_KC)}

## Rapor (son iletin; Türkçe; kısa cümle, madde, tablo)
EN BAŞTA beş-altı cümlelik sonuç. Sonra: madde madde yorum (1.1–1.7, 2.1–2.4; 'zaten var' ve 'kapsam dışı' olanlar dahil); yeni dil adımları / alanları ve SÜRÜCÜ İÇİN (alan alan; anlamı değişen var olan alanlar; değişmediyse 'değişmedi'); SUS'a dönen / SUS'tan çıkan anahtarların TAM listesi (kâhin + senaryo + anahtar + madde); yeni / değişen elle senaryolar ve değerleri (tablo; her birinde 'hangi yanlış kod geçerdi' yanıtı — ders 59); öz test + mutasyon sayıları iki TZ (çıkış kodlarıyla, parça tablosuyla); eski modelde kırmızı + nedenleri (kapsam ekleri ayrı); yaşayan mutantlar; G3 dökümü (beklenmeyen 0); KULLANICIYA SORULMALI; BAŞ MİMAR KARARI GEREKİYOR; SONRAKİ SÜRÜME; DENENMEYEN; OKUNAN DOSYALARIN TAM LİSTESİ (satır aralıklarıyla — bağımsızlık denetimi için); değişen yollar; commit listesi; dal ucu ve yedek dalının son commit'i; ana oturumun yeniden koşacağı komutlar (her biri tek satır, süresiyle).
"""

if __name__ == '__main__':
    for ad, metin in (('kc37-kararlar.md', KARARLAR), ('kc37-istem.txt', KC37)):
        yol = ANA + '/' + DEVAM + '/' + ad
        open(yol, 'w', encoding='utf-8').write(metin)
        print('yazıldı', yol, len(metin))
