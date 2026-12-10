#!/usr/bin/env python3
# 2.5.2 KÂHİN BAKIMI — DEVİR / POS / KİLİT KISMININ ÜÇÜNCÜ BAKIMI (SÜRDÜRME PLANI 7. adımdan önce; kullanıcı 10.12.2026 03:46 UTC BM-SORU-21):
# CARİ KÂHİNİ BAKIMI 38 + MUHASEBE KÂHİNİ BAKIMI 18 (devir bakımı K-D 6) — karar girdisi + görev metni.
# Kodu GÖRMEYEN ajan (ders 5, 40). Karar metinleri iş listesi C'den AYNEN çekilir (yalnız soru satırının baş parantezi — kaynak /
# ölçüm / kod turu bilgisi — atılır). Kod turlarının raporlarındaki ÖLÇÜLMÜŞ sayılar ve kod ajanlarının yazdığı kural cümleleri girdiye
# KONMAZ (ders 5, 32, 40); yalnız senaryo kurulumu (veri, sıra, tarih), kullanıcı kararlarının kendi örnek sayıları ve devir planının
# metni (AYNEN) verilir. d81 kalıntısı (BM-KC37-D81 SONUÇ 2) için programın sayıları VERİLMEZ — kâhin iki karar metnini ve kendi
# kurallarını okur, tek okuma çıkmıyorsa soruyu yazar (ders 43). Ana oturum, 10.12.2026.
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/kc38-uret.py   → docs/devir/2.5.2-DEVAM/kc38-kararlar.md + kc38-istem.txt
ANA = '/home/user/ofis---y-netimi'
exec(open(ANA + '/docs/devir/2.5.2-DEVAM/ortak.py', encoding='utf-8').read())
IS2 = open(ANA + '/docs/2.5.2-IS-LISTESI.md', encoding='utf-8').read()
PLAN = open(ANA + '/docs/devir/DEVIR-PLANI.md', encoding='utf-8').read()
TABAN_KC = 't252-kc38-taban'   # KC-37 birleşimi (çalışma dalı) — etiket birleşimde konur, etiket defterine yazılır
SON_KAHIN = '09a8076fa'         # KC-37'nin iki kâhin belgesine son dokunan commit'i (KARARLAR.md ve muhasebe README aynı)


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
    'S-KC37-1': karar('S-KC37-1', 'B'),
    'S-KTAH-1': karar('S-KTAH-1', 'A'),
    'S-KTAH-2': karar('S-KTAH-2', 'A'),
    'S-DKD2-1': karar('S-DKD2-1', 'A'),
    'S-DKD2-2': karar('S-DKD2-2', 'A'),
    'S-DKD2-3': karar('S-DKD2-3', 'A'),
    'S-KTAX-1': karar('S-KTAX-1', 'A'),
    'S-KLDK-2': karar('S-KLDK-2', 'A'),
    'S-K4B3-2': karar('S-K4B3-2', 'B').replace(' (kanıt kilit4b3-sonda17.txt)', ' (kanıt dosyasının adı atıldı)'),
    'S-D4A11-2': karar('S-D4A11-2', 'A'),
}

# Devir planı G14 'G13 yanıtları (1)' — AYNEN (satır sonları birleştirilir; plan kâhinlerin 'Kaynaklar'ında)
_i = PLAN.find('- G13 yanıtları: (1) Ocak'); assert _i > 0
_e = PLAN.find(' (2) kapanış sırası', _i); assert _e > _i
G13_1 = ' '.join(PLAN[_i + len('- G13 yanıtları: '):_e].split())
assert G13_1.startswith('(1) Ocak\'ta Aralık faturasının iadesi') and G13_1.endswith('e-Belge\'de asıl belgeye başvuru.'), G13_1

KARARLAR = f"""# CARİ KÂHİNİ BAKIMI 38 + MUHASEBE KÂHİNİ BAKIMI 18 (DEVİR BAKIMI K-D 6) — KARAR GİRDİSİ (2.5.2; devir / POS / kilit kısmının üçüncü bakımı; ana oturum yazdı, 10.12.2026)

Bu dosya bu bakımın TEK yeni karar kaynağıdır (CLAUDE.md ders 5, 40, 43). Önceki kararlar YALNIZ kâhinlerin kendi belgelerinden okunur (cari: `test/bagimsiz/cari/KARARLAR.md` — son bakım 37 = §49;
muhasebe: `test/bagimsiz/muhasebe/README.md` — son bakım 17 / K-D 5).
OKUMA KURALI (bağlayıcı): aşağıdaki soru metinleri iş listesinden AYNEN alınmıştır (yalnız baştaki kayıt / kaynak parantezi ve bir kanıt dosyası adı atıldı); içlerindeki "program …", "bugün …", "ölçüm …", "sınama …",
"tabanda …", "2.5.1'de …" cümleleri programın DAVRANIŞININ ÖLÇÜMÜDÜR — kural kaynağı DEĞİLDİR; kural, satır başındaki "= X" ile seçilen şıktır. Kullanıcı kararının kendi örnek sayılarını ELLE yeniden hesaplarsın;
tutmazsa kuralın metnine göre hesapladığını yaz, farkı raporda göster. "SENARYO VERİSİ" başlıklı satırlar yalnız KURULUMDUR (veri, sıra, tarih): beklenen değerleri SEN kendi modelinle, kararlardan hesaplarsın
— girdide beklenen sayı verilmediyse uydurma, hesapla. Bir kuralın iki okuması çıkarsa KODLAMA — raporda "KULLANICIYA SORULMALI" (o alanlarda SUS). Modelinde bir kararın konusu (rapor, ekran,
sütun, adım) HİÇ yoksa yalnız kuralı belgene yaz, senaryo ve dil eki AÇMA (DENENMEYEN'e, nedeniyle) — §4'ün yetkisi dışında. "devirli = devirsiz" ölçütü devir planının ve senin belgelerinin
değişmezidir (devirden sonra yeni yıl dosyasındaki her cari / defter sayısı, devir yapılmamış aynı veriyle aynı); bu girdide yeni bir kural değil, kararların ölçütü olarak geçer.

## 0. Yanıtların dayanağı (kullanıcının kendi iletileri, AYNEN)
- 10.12.2026 03:46 UTC, AYNEN: "devam et, ajanları kaldığı yerden devam ettir. soruların için önerilerini uygula." — S-KC37-1 = B, S-KTAH-1 = A, S-KTAH-2 = A, S-DKD2-1 = A, S-DKD2-2 = A, S-DKD2-3 = A,
  S-KTAX-1 = A (o an açık bütün sorular; para / kapama soruları kullanıcının kendi iletisiyle — ders 43).
- 05.12.2026 18:47 UTC, AYNEN: "önerini yap" — S-LIMIT-3 = A (kapsam kararı: devirli dosyada Mahsup Et'in devir kalemiyle alış faturasını kapatmaması düzeltilir — aşağıda 1.3).
- 03.12.2026 03:57 UTC, AYNEN: "sorularına önerini uygula" — S-KLDK-2 = A (1.6 için).
- 05.12.2026 07:14 UTC, AYNEN: "önerini uygula" — S-K4B3-2 = B (1.6 için).
- 04.12.2026 17:15 UTC, AYNEN: "küçültmeden yapalım o zaman tur 12 yi" + seçim ekranında "A … (Öneri)" — S-D4A11-2 = A (1.7 ve 2.3 için).
- Kullanıcı 04.12.2026 19:04 UTC, AYNEN: "2.5.1 son sürüm" — "eski sürümden gelen veri" senaryoları 2.5.1 (ve öncesi) düzeniyle kurulur.

## 1. CARİ KÂHİNİ — BAKIM 38

### 1.1 Kilitli / devredilmiş dönemde POS'la tahsil edilmiş faturanın yeni yıldaki POS iadesi (S-KC37-1 = B)
{K['S-KC37-1']}

KÂHİNE DÜŞEN: bakım 35–37'den gelen bu sınıftaki SUS (cari kalem raporları) KALKAR. Kural: asıl tahsilatı (POS) kilitli ya da devredilmiş dönemde olan ve o tahsilatla kapanmış satış faturası, kilitten /
K'den SONRAKİ bir POS iadesiyle (kısmen) geri ödenince faturanın kendisi KAPALI kalır; iade tutarında AYRI bir borç kalemi açılır (adı kararın sözüyle 'POS İadesi <iade günü>', vadesi iade günü);
Açık Faturalar'da yalnız gerçekten açık faturalar görünür. Bakiye ve gecikmiş kalemler toplamından. Devirli dosyada da aynı (devirli = devirsiz). Alt durumlar (her biri ayrı cari — ders 59):
(i) kilitli, devirsiz dosya; (ii) devirli dosya, POS K'den ÖNCE bankaya geçmiş; (iii) devirli dosya, POS K'de bankaya geçmemiş (S-D4A11-2 = A açılışıyla — 1.7 / 2.3 ile birlikte kur).
KİLİTSİZ VE DEVİRSİZ İKİZ (fatura kilitli / devredilmiş dönemde DEĞİL): bu karar o sınıfı DEĞİŞTİRMEZ — senin önceki kararların AYNEN; orada kural yoksa SUS kalır ve 'KULLANICIYA SORULMALI'ya
yazılır (önceki bakımlarda sorulmadıysa).
SENARYO VERİSİ: kararın örneği AYNEN (15.12.2026 F0 100, vade 25.01.2027; 30.12.2026 F1 800 satış, aynı gün POS'la tahsil; kilit / K 31.12.2026; 08.01.2027 POS iadesi 200). Bakış günlerini SEN
seç — ders 59: A ile B'yi hem Açık Faturalar'da hem kalemin vadesinden doğan YAŞLANDIRMA DİLİMİNDE ayıran en az bir gün (iki vade arasında 9 gün var: dilim sınırını aradan geçiren bir gün seç);
kararın kendi sayıları (bakiye 300, 20.01'de gecikmiş 200) senaryonda ELLE doğrulanır.

### 1.2 Devirli dosyada karşı yönlü açık belgeler (S-KTAH-1 = A)
{K['S-KTAH-1']}

KÂHİNE DÜŞEN: karşı yönlü iki açık belge (devredilmiş yıldan gelen açık satış faturasının devir kalemi ile yeni yıldaki açık alış faturası) birbirini YALNIZ Mahsup Et ile kapatır; devirli dosyada
Açık Faturalar, Açık Alacak / Açık Borç ve Alacak Yaşlandırma satırı devirsizle AYNI. Bakım 37 §1.5'in (devirli dosyada açık kalem = devirsiz) karşı yön eki. Modelin bunu zaten veriyorsa
'zaten var' yaz, yalnız senaryo ekle.
SENARYO VERİSİ: kararın örneği (devredilen yılda 1.200 açık satış faturası; 05.01.2027 aynı cariden 600 açık alış faturası; devirli / devirsiz iki dosya); aynı veride sonra 06.01.2027'de 600'lük
Mahsup Et (ders 59: mahsuptan önce ve sonra iki bakış).

### 1.3 Devirli dosyada Mahsup Et devir kalemiyle alış faturasını kapatır (BAŞ MİMAR KARARI — devirli = devirsiz; kullanıcı S-LIMIT-3 = A ile kapsama aldı)
BAŞ MİMAR KARARI (05.12.2026; devirli dosyanın sınamasında görüldü; kullanıcı 05.12.2026 18:47 UTC "önerini yap" ile düzeltmeyi bu sürümün kapsamına aldı): devirli dosyada Mahsup Et, devredilmiş
yıldan gelen cari devir kalemiyle (alacağımız) yeni yıldaki alış faturasını (borcumuz) KAPATIR — faturanın açık / ödenen durumu devirsizle AYNI (cari bakiyesi ve defter iki dosyada zaten aynıydı;
ayrılan yalnız alış faturasının kapanmasıydı). Ölçüt: devirli = devirsiz.
KÂHİNE DÜŞEN: devirli dosyada Mahsup Et'in kapattığı belgeler ve tutarlar devirsizle aynı — alış faturası mahsup tutarı kadar kapanır, devir kalemi o kadar azalır; Açık Faturalar / Açık Alacak /
Açık Borç / gecikmiş devirli = devirsiz. Bakım 36'nın Mahsup Et alış yönü kuralları (S-KS35-6 = A ve S-K4B2-1 / -2 / -4 = A — devirde de ≤ K belgenin K'deki netleşmesi yerinde kalır) AYNEN.
Modelin bunu zaten veriyorsa 'zaten var' yaz, yalnız senaryo ekle.
SENARYO VERİSİ: K = 31.12.2026; cari Kasım 2026'da 1.000 satış faturası (K'de açık); 05.01.2027 aynı cariden 400 alış faturası; 06.01.2027 Mahsup Et (alış faturası ↔ devir kalemi, 400); devirli /
devirsiz. Ders 59 için ayrıca: kısmi mahsup (250) ve devir kaleminden BÜYÜK alış faturası (1.500; mahsup 1.000 — fazlası açık kalır).

### 1.4 Devirden sonra geçen yılın faturasına iade — cari tarafı (S-DKD2-3 = A)
{K['S-DKD2-3']}

DEVİR PLANI G14 'G13 yanıtları' (1), AYNEN: "{G13_1}"
KÂHİNE DÜŞEN (cari): devirli dosyada K'den SONRA devredilmiş yılın satış faturasına (ve alış faturasına) iade YAZILABİLİR (asıl faturaya arşivdeki başvuruyla); iade önce o faturanın açık
kalemini (devir kalemi) kapatır, fazlası kendi kuralınla (devirsiz dosyadaki aynı iade gibi). Ölçüt devirli = devirsiz: bakiye, açık kalemler, gecikmiş, yaşlandırma ve — asıl fatura taksitliyse ya da
bir Mevcut Borç kartının içindeyse — kartın taksitleri (S234 / S237 / Y35-13'ün iadenin YAZILDIĞI andaki kilit ölçüsü AYNEN). Modelin devirli dosyada kartın küçülmesini kuramıyorsa o alanlarda
SUS + DENENMEYEN (nedeniyle), bakiye / açık kalem değerle.
SENARYO VERİSİ: kararın sınamasının kurulumu — 01.12.2026 taksitli satış faturası 900 (2 adet; 3 taksit × 300; vadeleri SEN seç — ders 59: iadenin küçülttüğü taksit ile tahsilatın kapattığı taksit
ayrı vadede), Aralık 2026 tahsilatı 300, K = 31.12.2026, 04.01.2027'de 1 adet iade; devirli / devirsiz. Ayrıca: alış faturasına iade (alıştan iade); açık kalemini AŞAN iade (fazla); aynı faturaya iki
iade (biri devirden önce, biri sonra).

### 1.5 Devirli dosyada devredilmiş yılda hareketi olan carinin silinmesi (S-KTAH-2 = A)
{K['S-KTAH-2']}

KÂHİNE DÜŞEN: modelinde cari silme adımı VARSA: devirli dosyada devredilmiş yılda hareketi olan cari (bakiyesi 0 olsa da) SİLİNMEZ (RET; veri değişmez) — devirsiz dosyadaki 'hareketi olan cari
silinmez' kuralının aynısı; hareketsiz cari ve ilk hareketi K'den sonra olan cari devirsizdeki kuralla. İletinin cümlesi senin işin değil. Modelinde silme yoksa yalnız belgene yaz (kapsam dışı —
DENENMEYEN).
SENARYO VERİSİ: cari 05.11.2026 Borç Yaz 100; 20.11.2026 tahsilat 100 (K bakiyesi 0); K = 31.12.2026; devir; yeni yılda sil. Yanına (ders 59): hiç hareketi olmayan cari; yalnız yeni yılda hareketi olan
ve bakiyesi sonra 0'lanan cari.

### 1.6 d81 kalıntısı — kilitsizken yazılmış iadenin Mevcut Borç kartını küçültmesi: kartın toplamı ve tahsil edileni (S-K4B3-2 = B, S-KLDK-2 = A)
{K['S-KLDK-2']}

{K['S-K4B3-2']}

KÂHİNE DÜŞEN: bakım 37'nin d81 senaryosu (kilitsizken yazılan iade, kilit sonra) kartın TOPLAMI ve TAHSİL EDİLENİ için hangi kuralına dayanıyor — yeniden oku ve yaz. İki karar metninde
'kilitsizken yazılan iade eskisi gibi kartı küçültür' (S-K4B3-2 B) ve 'iade kartı keser (kilitten ÖNCE kesilen iadedeki gibi): kart 300'e iner' (S-KLDK-2'nin B şıkkı) sözleri var; S-KLDK-2'nin
ilk cümlesi (BUGÜN — ölçüm, kural DEĞİL) başka bir dağılım anlatıyor. Senin kendi kuralların: S234 / S237 (kart vadesi en önce gelen açık taksitten küçülür), C13.4 (3) 'bağlar önce', §37 Y25-3
(S239 — iade önce dış açık). SORU: asıl faturanın kartın DIŞINDA kalan kısmını iadeden ÖNCE BAĞSIZ bir tahsilat kapatmışsa, bağlı iade için o dış kısım 'açık' mı ('bağlar önce' → iade dış kısmı
kapatır, bağsız tahsilat sıradaki borca — karta — akar; kart küçülmez) yoksa 'kapalı' mı (zaman sırası → iade S234 ile kartı küçültür)? İki okumada kartın toplamı / tahsil edileni / kalanı, taksit
taksit açık tutar ve vadeler, bakiye ve kartın vadelerinden sonraki iki bakış gününde gecikmiş — ELLE HESAPLA. Kendi kararlarından TEK okuma çıkıyorsa hangi sözüne dayandığını yaz ve modeli ona göre
bırak ya da düzelt (düzeltirsen eski → yeni, anahtar anahtar); iki okuma kalıyorsa 'KULLANICIYA SORULMALI' (iki okuma + her birinde yukarıdaki sayılar; uç durumsa üçüncü seçenek 'Uç durum böyle
kalsın (BİLİNEN SINIR)') ve o iki alanda (kart toplamı, tahsil edilen) SUS. Programın bu senaryodaki sayıları sana VERİLMEZ (ders 40).

### 1.7 Yeni yıla taşınan POS tahsilatları — cari tarafı (S-KTAX-1 = A; S-D4A11-2 = A)
{K['S-KTAX-1']}

KÂHİNE DÜŞEN (cari): kararın dört durumunda (satış faturasının peşin tahsilatı POS'la; taksitlerinin bir kısmı bankaya geçmiş taksitli POS; kayıt tahsilatı; stok satışı) devir YAPILIR; carinin
bakiyesi, açık kalemleri, gecikmiş ve yaşlandırma devirli = devirsiz; POS'un yeni yılda bankaya geçişi cari tarafını değiştirmez. Kararın saydığı veri onarımı isteyen uç durumlar devri durdurmaya
devam eder — modelinde varsa RET senaryosu. Modelinde olmayan tür (ör. kayıt tahsilatı, stok satışı): kapsam dışı (DENENMEYEN, nedeniyle).

## 2. MUHASEBE KÂHİNİ — BAKIM 18 (DEVİR BAKIMI K-D 6)

### 2.1 Mahsuptan sonra değişmiş KDV ayı devri durdurur (S-DKD2-2 = A)
{K['S-DKD2-2']}

KÂHİNE DÜŞEN: devir ön denetimi — devredilen yılın bir ayının KDV mahsubundan SONRA o ayın KDV'si değişmişse (mahsup fişinin tutarları ayın güncel KDV'siyle tutmuyorsa) devir RET (fiş
yazılmaz, yeni yıl açılmaz); bakım 16'nın mahsupsuz ay durdurmasının (S-D4A8-2 = B + C) uzantısı; önceki yılların ayları için S-D4A8-2'nin bilgi kuralı AYNEN (durdurmaz). Kullanıcı o ayın mahsubunu
geri alıp yeniden mahsup edince devir yapılır; yeni yılda devredilen yılın dönemine ait açık KDV tutarı kalmaz (191 / 391 / 190 / 360 açılışı = arşiv kapanışı). İndirilecek KDV'yi AZALTAN eş
(mahsuptan sonra girilen alış iadesi): kararın NOT'u 'kod turunda denenir, farklı davranırsa yeniden sorulur' diyor — bu eşte SUS (DENENMEYEN); kendi beklentini raporda yalnız bilgi olarak yaz.
Modelinde KDV mahsubunun geri alınması yoksa §4 (d).
SENARYO VERİSİ: kararın sınaması AYNEN (Kasım satış 1.000 + 200 KDV ve mahsup; Aralık satış 500 + 100, alış 300 + 60 ve mahsup; sonra 28.12 satış 100 + 20 KDV → devir); ikinci adım: Aralık mahsubu
geri alınır → yeniden mahsup → devir. Ders 59: yalnız mahsupsuz ayı durduran model ilk adımda devri yapar → kırmızı; önceki yılın değişmiş ayını da durduran model → ayrı senaryoda (önceki yılın
mahsuptan sonra değişmiş ayı) kırmızı.

### 2.2 Devirden sonra geçen yılın faturasına iade — defter tarafı (S-DKD2-3 = A)
Karar 1.4'te AYNEN; devir planının metni 1.4'te AYNEN.
KÂHİNE DÜŞEN: iade fişi YENİ yılda (iadenin tarihinde); satış iadesinde planın sözü '610 / 191 ↔ cari'; alış iadesinde senin kural kitabındaki alıştan iade düzeni; KDV iade AYINDA (o ayın mahsubuna
girer); stok yeni yıla girer (stok modelin varsa); arşiv yılına fiş YAZILMAZ. Ölçüt devirli = devirsiz (120 / 320, 610, KDV hesapları, stok). Senin bugünkü satış iadesi fişin planın '610 / 191'
düzeninden farklıysa (ör. KDV'yi başka hesaba yazıyorsa) devirli ile devirsiz bu hesapta ayrışır → BAŞ MİMAR KARARI GEREKİYOR (iki okuma + her birinde hesap bakiyeleri); o hesapta SUS.
SENARYO VERİSİ: 1.4 ile aynı veri (satış ve alış iadesi; açık kalemini aşan iade; aynı faturaya iki iade); Ocak 2027 KDV mahsubu iadeyle birlikte.

### 2.3 Yeni yıla taşınan POS tahsilatları — defter tarafı (S-KTAX-1 = A; S-D4A11-2 = A)
{K['S-D4A11-2']}

KÂHİNE DÜŞEN: S-D4A11-2 = A'nın kuralı (bekleyen POS brüt borç + daha önce yazılmış komisyon için ters satır; açılış bakiyesi eski yılın defteriyle aynı; yeni yılda bankaya geçişte brüt /
komisyon AYNEN) S-KTAX-1 = A'nın dört durumuna da: (i) satış faturasının peşin tahsilatı POS'la; (ii) taksitli POS — bir kısmı K'den önce bankaya geçmiş, kalanı K'de bekliyor (açılışta yalnız
bekleyen kısım); (iii) kayıt tahsilatı POS'la; (iv) stok satışı POS'la. Her birinde iki komisyon türü (satışta yazılan banka POS'u / aktarımda yazılan ödeme kuruluşu) — modelinde olanlar.
Beklenen: açılış ve Ocak'taki aktarım satırları (108 / 102 / 653) ve cari (120) devirli = devirsiz. Kararın saydığı veri onarımı isteyen uç durumlar devri durdurur — modelinde varsa RET senaryosu.
Modelinde olmayan tür: kapsam dışı (DENENMEYEN).
SENARYO VERİSİ: K = 31.12.2026; her tür ayrı işlem, brüt 800, komisyon 20, valör 05.01.2027; (ii) için 3 taksit (300 / 300 / 200), ilki 20.12.2026'da bankaya geçmiş; ayrıca bir türde 08.01.2027'de
kısmi POS iadesi 200 (1.1 ile birlikte — S-KC37-1 = B'nin defter karşılığı; yeni defter kuralı YOK, bugünkü POS iadesi kuralın — bakım 17 §2.4 (iii) — ve devirli = devirsiz).

### 2.4 Kilitli / devredilmiş dönemdeki POS tahsilatının yeni yıldaki iadesi — defter tarafı (S-KC37-1 = B)
Karar 1.1'de AYNEN. KÂHİNE DÜŞEN: yeni defter kuralı yok — iadenin fişi bugünkü POS iadesi kuralınla; devirli = devirsiz. Modelin bu sınıfın defter tarafını SUS'ta tutuyorsa nedeniyle yaz.

## 3. BU BAKIMA GİRMEYENLER
- S-DKD2-1 = A (Devri Yenile'nin kendi iç denetimi):
{K['S-DKD2-1']}
  KÂHİNE DÜŞEN: YOK — Yenile'nin yazma adımının denetimi programın iç denetimidir (yazma adımına bilerek hata katmak kâhinin işi değil). Yenile'den sonra yeni yılın açılışlarının arşiv
  kapanışına eşitliği senin değişmezin (bakım 15–17): 'zaten var — §X' yaz, yeni senaryo AÇMA.
- 'Sırayla Mahsup Et' düğmesi (S-D4A11-1 = A — ekran): ay ay mahsuptan farklı yeni defter kuralı yok; modelinde ay ay mahsup varsa 'zaten var'.
- İleti cümleleri (yanıltıcı 'devri bekletin' cümlesinin düzeltilmesi, dört alanlı durdurma iletileri, silme reddinin cümlesi, iade reddinin cümlesi): iletinin metni kâhinin işi değildir.
- Gider Ödemesi, Gelir Tablosu / Bilanço, Ödeme Hatırlatma: SONRAKİ SÜRÜME (bakım 36 §3 AYNEN).
- 102.00 'Hesabı Atanmamış Banka' kovası: bakım 36'daki kararla SUS AYNEN.
- Yanıtı gelmemiş sorular: hiçbiri işlenmez (SUS bile açılmaz).

## 4. DİL EKİ YETKİSİ (BAŞ MİMAR KARARI, 10.12.2026)
Bu bakımda YENİ DİL ADIMI / ALANI EKLENEBİLİR, yalnız şunlar için: (a) POS iadesinin açtığı ayrı borç kalemi ve vadesi (1.1 — POS iadesi adımı modelde zaten varsa); (b) devirli dosyada
devredilmiş yılın faturasına iade — asıl faturaya arşivdeki başvuru (1.4 / 2.2); (c) cari silme adımı (1.5 — yalnız modelinde carinin yaşam döngüsü zaten varsa); (d) KDV mahsubunun geri alınması
(2.1 — modelde yoksa); (e) POS tahsilatının kaynağı (2.3 — var olan POS / tahsilat adımına bir 'kaynak' alanı olarak: peşin fatura tahsilatı, taksitli POS, kayıt tahsilatı, stok satışı; kayıt ya da
stok modülü dile EKLENMEZ — modelinde yoksa o tür kapsam dışı). Başka her yeni adım gerekirse EKLEME — SUS + DENENMEYEN + raporda "SÜRÜCÜ İÇİN" satırı. Her yeni adım / alan raporun
"SÜRÜCÜ İÇİN" bölümünde alan alan (adım adı, alanlar, anlamı, beklenen ret kodları).
"""

YASAK_SOZ = ['server/', 'client/', '.mjs', 'invoice-math', 'general-ledger', 'preflight', 'unlockBlock', 'accounts.manage', 'report-center',
             'lineAccount', 'pg-tasarim', 'pg-rapor', 'docs/devir/2', 'docs/kanit/', 'kanit/2026', '-rapor.md', '/dev/shm', 'sonda', '.txt',
             'plan.mjs', 'apply', 'obligation', 'lock-guide', 'hof-', 'kuyruk', 'archive_refs', 'KC-37 raporu', '§25']
for s in YASAK_SOZ:
    assert s not in KARARLAR, 'karar girdisinde yasak söz: ' + s

KC38 = f"""Sen DestekOfis projesinde KÂHİN BAKIMI ajanısın (2.5.2; devir / POS / kilit kısmının üçüncü bakımı): CARİ KÂHİNİ BAKIMI 38 (`test/bagimsiz/cari/`) + MUHASEBE KÂHİNİ BAKIMI 18 = DEVİR BAKIMI K-D 6 (`test/bagimsiz/muhasebe/`). PARA ÇEKİRDEĞİNİN kodu görmeyen temiz oda modelleri. PROGRAMIN KODUNU GÖRMEZSİN (ders 5, 40). Eforun high. Yanıtın Türkçe. Temiz bağlamla YALNIZ bu bakımın girdisini işlersin (ders 46). Programla karşılaştırma koşusu SENİN işin DEĞİL (ana oturum yapar).

{KURALLAR_KULLANICI}

## Girdi
Tek YENİ karar kaynağın: `{ANA}/{DEVAM}/kc38-kararlar.md` (TAMAMINI oku — ana ağaçtan oku, kopyalama; başındaki OKUMA KURALI bağlayıcı). Önceki kararlar YALNIZ kâhinlerin kendi belgelerinden.

## Hazırlık
1. Kendi ağacında (kendi commit'in YOKKEN) `git reset --hard {TABAN_KC}`; `git log --oneline -1` ile doğrula. `git log --oneline -1 -- test/bagimsiz/cari/KARARLAR.md` ve `git log --oneline -1 -- test/bagimsiz/muhasebe/README.md` ikisi de kâhin bakımı 37'nin son hâlini ({SON_KAHIN}) göstermeli; değilse DUR ve bildir. G3 tabanı {TABAN_KC}. `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK).
2. ÖNCE oku: `CLAUDE.md` (dersler 1–60; özellikle 5, 6, 7, 13, 16, 22, 31, 38, 40, 43, 44, 52, 53, 54, 55, 56, 59), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md`, girdi dosyası; `test/bagimsiz/muhasebe/README.md` ('Kaynaklar', 'Senaryo dili', 'Model kapsamı', seçim tablosu, 'Değişmezler', 'KARAR GEREKİYOR', 'DENENMEYEN'; bakım 15, bakım 16 / K-D 4 ve bakım 17 / K-D 5 bölümlerinin TAMAMI; 'POS', '108', '653', '102', 'KDV', 'mahsup', 'iade', '610', '191', '391', 'stok', 'Yenile', 'arşiv' geçen yerler); `test/bagimsiz/cari/KARARLAR.md` (başlıklar; §47–§49 TAMAMI; 'POS', 'iade', 'S234', 'S237', 'S239', 'C13.4', 'bağlar önce', 'Mahsup Et', 'devir', 'sil', 'Açık Fatura', 'yaşlandırma', 'gecikmiş' geçen bölümler — başlık + arama); kâhinlerin 'Kaynaklar' listesindeki kural kitabı ve devir planı bölümleri (`docs/devir/DEVIR-PLANI.md` — 'Kaynaklar'da sayılan bölümler + G13 / G14). Büyük dosyada tam okuma yerine başlık + arama (uzun satırlı belgede düzenli ifadeli grep takılabilir — python ile satır satır).

## Yasaklar (bağımsızlık — ders 5, 40)
- OKUNMAZ: `server/`, `client/`, `bulut/`, `packaging/`, `tools/` (yalnız `tools/kanit.mjs` ÇALIŞTIRILIR), programın `test/*.test.mjs` dosyaları, `test/e2e/`, `test/mutabakat/`, `test/fixtures/`, `test/bagimsiz/muhasebe-surucu/` (sürücü — OKUNMAZ, KOŞULMAZ), `test/bagimsiz/whatsapp-248/` ve öbür kâhinler, `test/bagimsiz/cari/YAPIM-ASAMASI.json` ve `BILINEN.json`; `docs/2.5.0-IS-LISTESI*`, `docs/2.5.1-IS-LISTESI*`, `docs/2.5.2-IS-LISTESI*` (HER sürümü — eski commit'teki hâli dahil); `docs/devir/**` (bu görevin girdisi `kc38-kararlar.md`, kendi rapor dosyan ve 'Kaynaklar'daki `docs/devir/DEVIR-PLANI.md` HARİÇ — `d4*`, `d5*`, `kilit*`, `kta*`, `ktb*`, `bkt*`, `dk-*`, `sur*`, `kc35-*`, `kc36-*`, `kc37-*`, `pg-*`, `ortam/`, `SONRAKI-SURUM-AKTARIM.md` KESİNLİKLE okunmaz); `docs/erp/*-TASARIM.md`, `docs/erp/BILANCO.md` ve kâhinlerin 'Kaynaklar' listesinde OLMAYAN `docs/erp/` dosyaları; `docs/kanit/` altında başka ajanların dosyaları; `/root/destek-ortam/` altında yalnız `yuk-kilit.sh` okunur (öbür her şey — ana oturumun yeniden üretim betikleri ve ham çıktıları dahil — OKUNMAZ); git geçmişinin içeriği (yalnız kendi commit'lerin ve kâhin klasörlerinin `git log --oneline`'ı). CLAUDE.md'nin 'Açık iş' bölümünde programın durumu hakkında gördüğün hiçbir şey kural / beklenti kaynağı DEĞİLDİR.
- Cari kâhininin `kos.mjs`'i programı koşar: yalnız var olan adımların olay / alan EŞLEMESİNİ görmek için okunabilir, KOŞULMAZ, DEĞİŞTİRİLMEZ (`npm run test:kahin-cari` / `test:kahin-defter`'i ana oturum koşar). Yapım aşaması listesine DOKUNMA (ana oturum birleşimde üretir).
- YAZABİLECEĞİN: yalnız `test/bagimsiz/cari/**` (YAPIM-ASAMASI.json / BILINEN.json / kos.mjs HARİÇ), `test/bagimsiz/muhasebe/**`, `docs/kanit/<bugünün tarihi>/kc38-*` ve `{DEVAM}/kc38-rapor.md`. Başka her şey YASAK.

## İş (sırayla)
0. KURAL BAŞINA YORUM (KODDAN ÖNCE, AYRI commit — ders 40): muhasebe README'ye 'Kâhin bakımı 18 / K-D 6 (2.5.2 …)' bölümü, cari KARARLAR.md'ye yeni '## 50. 2.5.2 — Cari kâhini bakımı 38 …' bölümü. Girdinin her maddesi (cari: 1.1–1.7; muhasebe: 2.1–2.4; §3'tekiler 'girmeyen') için: modelde bugün ne var, ne değişir, hangi alan SUS'a döner / SUS'tan çıkar, hangi eski beklenti değişir (eski → yeni, karar numarasıyla), kararın hangi sözüne dayanır; zaten işlenmişse 'zaten var — §X', yeniden işleme; konusu modelde yoksa 'kapsam dışı — <neden>' (DENENMEYEN). 1.6'da iki okumanın elle hesabı ve hangi sözüne dayandığın bu commit'te.
1. DİL EKİ (girdi §4'ün yetkisiyle, yalnız orada sayılanlar) + MODEL: 1.1 (SUS kalkar — ayrı POS İadesi kalemi), 1.2, 1.3, 1.4 (devirli dosyada geçen yılın faturasına iade), 1.5, 1.6 (tek okuma çıktıysa), 1.7, 2.1–2.4. Var olan alanların anlamı değişiyorsa 'SÜRÜCÜ İÇİN'de alan alan yaz.
2. SENARYOLAR: her yeni / değişen kural ve her KAPSAM EKİ için EN AZ bir elle senaryo; beklenenler ELLE (model koşulmadan; hesap yorumda) — kullanıcı kararlarının örnekleri AYNEN (S-KC37-1: bakiye 300, 20.01'de gecikmiş 200, Açık Faturalar yalnız F0 100; S-KTAH-1: devirli Açık Alacak 1.200 / Açık Borç 600), 'SENARYO VERİSİ' satırlarının kurulumları (beklenenleri SEN hesaplarsın). Her kabul verisi AYIRT EDİCİ (ders 59): her senaryonun yorumunda 'hangi yanlış kod bu testi geçerdi?' sorusunun yazılı yanıtı. Devirli senaryolar iki dosyalı (devirli / devirsiz) ve iki saat dilimine duyarlı tarih seç (gece yarısı İstanbul ↔ UTC; ders 13). Rastgele üreticilere yeni adımlar DÜŞÜK oranla (tohumlu; eski tohumların beklenenleri yalnız yeni kuralın alanlarında değişebilir).
3. ÖZ TEST + MUTASYON: her yeni / değişen kuralın tersi en az bir mutant — örnek: POS iadesi faturayı yeniden açsın (S-KC37-1 A) / ayrı kalemin vadesi asıl tahsilat gününden; devirli dosyada karşı yönlü belgeler net kapansın (S-KTAH-1 B); devirli dosyada Mahsup Et alış faturasını kapatmasın; devirli dosyada geçen yılın faturasına iade reddedilsin / iade açık kalemi atlayıp en eski borca gitsin / iade fişi arşiv yılına; devirli dosyada hareketli cari silinsin (S-KTAH-2 B); 1.6'da seçmediğin okuma (tek okuma çıktıysa); dört POS türünden birinde devir reddedilsin / taksitli POS'un bankaya geçmiş kısmı da açılışa girsin / net açılış; mahsuptan sonra değişen K yılı ayı devri durdurmasın / önceki yılın değişen ayı da durdursun; iade KDV'si asıl faturanın ayına. Her biri en az bir testte BEKLENEN NEDENLE kırmızı (iletisi okunur — ders 38). Önceki bakımların mutantları hâlâ yakalanıyor mu (yaşayan mutant adıyla; beklenen bedelse gerekçesiyle). Yeni mutantları ayrı koş; TAM mutasyon EN SONDA bir kez (iki saat dilimi AYRI arka plan işleri, her biri kendi sınırıyla — ders 55).
4. ESKİ KÂHİN KIRMIZISI: değişiklikten ÖNCE `git archive HEAD test/bagimsiz/muhasebe test/bagimsiz/cari | tar -x -C {SP}/kc38-<kısa>/eski/` (benzersiz klasör — ders 23, 25); yeni / değişen senaryolar eski modelde BEKLENEN NEDENLE kırmızı (yeni dil adımında 'bilinmeyen adım' da beklenen nedendir — yaz); yalnız KAPSAM EKİ olan ve eski modelde yeşil kalan senaryo 'kapsam eki — eski modelde de yeşil' diye adıyla yazılır (kırmızı beklenmez).
5. G3: cari kâhininde bakım 37'ye, muhasebe kâhininde bakım 17'ye (taban {TABAN_KC}) göre değişen / yeni / kalkan beklenenler senaryo senaryo; girdinin maddelerinin alanları DIŞINDA BEKLENMEYEN 0. SUS'a dönen / SUS'tan çıkan her anahtar adıyla ve maddesiyle.
6. TOPLU SORULAR: kararların söylemediği HER alt durum raporun 'KULLANICIYA SORULMALI' bölümünde TEK listede (durum, en küçük örnek, iki okuma, her okumada bakiye ve ilgili sayılar; çok uç durumsa üçüncü seçenek 'Uç durum böyle kalsın (BİLİNEN SINIR)'; 'Yaygın programlarda nasıl' — belgesi okunmadıysa 'okunmadı'); o alanlarda SUS. Önceki bakımlarda sorulanları YİNELEME. 1.6 iki okumada kalırsa bu listenin İLK maddesi.

## Yöntem
- Kâhinlerin testleri iki TZ (TZ=UTC ve TZ=Europe/Istanbul): `KANIT_DIR={SP}/kc38-<kısa>/kanit node tools/kanit.mjs kos kc38-<ad> -- python3 -I -B <dosya>` (muhasebe: kendi README'sindeki öz test / mutasyon komutları; cari: kendi README / KARARLAR'ındaki öz test ve mutasyon komutları). Ölçüm DIŞI HER koşu `bash {SP}/yuk-kilit.sh timeout -k 5 <sn> <komut>` altında (paylaşımlı kilit; süre sınırı sarıcının İÇİNDE; bekleyen bir ölçüm varsa sarıcı ona yol verir — çıkış 75 = 'ölçüm sürdü, sonra yeniden koş'; tek seferlik, döngü YOK). Sarıcının kullanımını `head -30 {SP}/yuk-kilit.sh` ile oku.
- TEST BÖLME (kullanıcı 02.12.2026, AYNEN: "kapsayıcı kopmasına önlem olarak sen ve ajanlar 30 dakikayı geçecek testleri bölerek yapın"): tahmini süresi 30 dakikayı aşacak HER koşu (tam mutasyon, geniş tarama, tohum dizisi) ≤ ~30 dk'lık PARÇALARA bölünür; her parça kendi `kanit.mjs kos` kaydıyla (adın sonunda `-p<n>`) AYRI koşulur, biter bitmez kanıtı 'Kanıt:' commit'iyle kaydedilip yedek dalına gönderilir. Süresi bilinmeyen koşu önce küçük örnekle ölçülür. Parça tablosu raporda; eksik / yarım parça varsa sonuç BELİRSİZ (ders 2). Arka plan koşusu en çok 2 saat; sınır ölçülen sürenin 1,5 katından kısa olmaz (ders 55).
- Yük: önce `cat /proc/loadavg` (koşu başlatmayla AYNI adımda gönderme); 4'ün üstündeyse tek seferlik bekle (`timeout 600 bash -c 'until [ "$(cut -d" " -f1 /proc/loadavg | cut -d. -f1)" -lt 4 ]; do sleep 20; done'`), sonra yeniden oku. `free -g`'de kullanılabilir bellek 2 GB'ın altındaysa yük koşusu başlatma. Disk 5 GB'ın altına düşmez (`df -h /`). /tmp üzerinde boyut ölçme / tarama komutu koşma. Bu iş başka ajanlarla AYNI ANDA çalışır: yükü kendin artırma — mutasyonu iki TZ'de aynı anda koşma, parçaları sırayla koş.
- Kanıt (ham çıktılar) `docs/kanit/<bugünün tarihi>/kc38-*` altında, ayrı 'Kanıt:' commit'leriyle. Not defterin BENZERSİZ: `{SP}/kc38-<kısa>/`.

{kurallar('kc38', kod=False, taban=TABAN_KC)}

## Rapor (son iletin; Türkçe; kısa cümle, madde, tablo)
EN BAŞTA beş-altı cümlelik sonuç. Sonra: madde madde yorum (1.1–1.7, 2.1–2.4; 'zaten var' ve 'kapsam dışı' olanlar dahil; §3 'girmeyen' satırları tek satırla); 1.6'nın iki okumasının elle hesabı ve vardığın sonuç (dayandığın sözlerle); yeni dil adımları / alanları ve SÜRÜCÜ İÇİN (alan alan; anlamı değişen var olan alanlar; değişmediyse 'değişmedi'); SUS'a dönen / SUS'tan çıkan anahtarların TAM listesi (kâhin + senaryo + anahtar + madde); yeni / değişen elle senaryolar ve değerleri (tablo; her birinde 'hangi yanlış kod geçerdi' yanıtı — ders 59); öz test + mutasyon sayıları iki TZ (çıkış kodlarıyla, parça tablosuyla); eski modelde kırmızı + nedenleri (kapsam ekleri ayrı); yaşayan mutantlar; G3 dökümü (beklenmeyen 0); KULLANICIYA SORULMALI; BAŞ MİMAR KARARI GEREKİYOR; SONRAKİ SÜRÜME; DENENMEYEN; OKUNAN DOSYALARIN TAM LİSTESİ (satır aralıklarıyla — bağımsızlık denetimi için); değişen yollar; commit listesi; dal ucu ve yedek dalının son commit'i; ana oturumun yeniden koşacağı komutlar (her biri tek satır, süresiyle).
"""

if __name__ == '__main__':
    for ad, metin in (('kc38-kararlar.md', KARARLAR), ('kc38-istem.txt', KC38)):
        yol = ANA + '/' + DEVAM + '/' + ad
        open(yol, 'w', encoding='utf-8').write(metin)
        print('yazıldı', yol, len(metin))
