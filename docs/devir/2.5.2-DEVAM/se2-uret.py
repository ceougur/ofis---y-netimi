#!/usr/bin/env python3
# 2.5.2 SÜRÜCÜ EŞLEMESİ 2 (SE2) görev metni: se2-istem.txt. KÂHİN TOPLU BAKIMI KC-35'in yeni dil adımları (POS iadesi, Gider Ödemesi) ve
# BM-252-YA-1 / -2 'eşleme' kayıtları için cari koşucu + muhasebe sürücüsü eşlemesi (köprü ajanı; programı ve kâhinin ÇIKTISINI görür, kâhinin
# MODEL kodunu okumaz, ikisini de DEĞİŞTİRMEZ). Kararlar iş listesinden / CLAUDE.md'den / 2.5.1 iş listesinden AYNEN çekilir (D BM-KC35-2).
# Şablon: 2.5.1 kseml-uret.py (CARİ SÜRÜCÜ EŞLEMESİ) + 2.5.2 sur7-uret.py. Ana oturum, 03.12.2026.
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/se2-uret.py
import subprocess
ANA = '/home/user/ofis---y-netimi'
exec(open(ANA + '/docs/devir/2.5.2-DEVAM/ortak.py', encoding='utf-8').read())
IS2 = open(ANA + '/docs/2.5.2-IS-LISTESI.md', encoding='utf-8').read()
IS1 = open(ANA + '/docs/2.5.1-IS-LISTESI.md', encoding='utf-8').read()
CL = open(ANA + '/CLAUDE.md', encoding='utf-8').read()

def satir(anahtar, metin=IS2):
    i = metin.find(anahtar); assert i >= 0, anahtar
    assert metin.find(anahtar, i + 1) < 0, 'tekil değil: ' + anahtar
    b = metin.rfind('\n', 0, i) + 1; e = metin.find('\n', i)
    return metin[b:e].strip()

BM_KC35_2 = satir('— BM-KC35-2 (KC-35 BİRLEŞİM BİÇİMİ')
BM_KC35_0 = satir('— BM-KC35-0 (KÂHİN TOPLU BAKIMI')
BM_KC35_1 = satir('— BM-KC35-1 (KÂHİN TOPLU BAKIMI KC-35 RAPORU')
K_KS35 = satir('KULLANICI KARARI 03.12.2026 14:12 UTC — S-KS35')
BM_YA1 = satir('BM-252-YA-1 (yapım aşaması listesi')
BM_YA2 = satir('— BM-252-YA-2 (yapım aşaması listesi, kâhin 34 birleşimi)')
BM_PG = satir('— PG RAPORU (docs/devir/2.5.2-DEVAM/pg-rapor.md')
K_PG = satir('S-PG-1 … S-PG-9 YANITLANDI')
BM_K4B0 = satir('— BM-K4B-0 (KİLİT TUR 4b BÖLÜMÜ')
Q = [satir('- ' + k + ' (SORULACAK') for k in ('S-K3-1', 'S-K3-2', 'S-KLDK-1', 'S-KLDK-2', 'S-SUR7-1', 'S-KS35-2', 'S-KS35-3', 'S-KS35-4', 'S-KS35-5', 'S-KS35-6')]
SSUR1 = satir('S-SUR-1 (', IS1)
BM_KS251 = satir('BAŞ MİMAR KARARI 28.11 03:52 UTC (CARİ SÜRÜCÜ EŞLEMESİ raporu', IS1)
ZINCIR = satir('TEK BORÇ SIRASI ZİNCİRİ (BAŞ MİMAR KARARI', IS1)
YAPIM = satir('YAPIM AŞAMASI LİSTESİ KURALI (sürer)', CL)

TABAN = 't252-se2-taban'
_uc = subprocess.run(['git', '-C', ANA, 'rev-parse', '--short=9', TABAN], capture_output=True, text=True)
assert _uc.returncode == 0, 'etiket yok: ' + TABAN
UC = _uc.stdout.strip()
KK = SP + '/k252-kc35'
SORULAR = '\n'.join(Q)

SE2 = f"""Sen DestekOfis projesinde 2.5.2'nin SÜRÜCÜ EŞLEMESİ 2 (SE2) ajanısın (köprü — programın kodunu GÖRÜRSÜN; eforun high). Kodu görmeyen iki bağımsız kâhin (cari kâhini bakım 35 + muhasebe kâhini bakım 15 = KÂHİN TOPLU BAKIMI KC-35) dile yeni adımlar ekledi (POS ile tahsilat ve POS iadesi, Gider Ödemesi, Karşılığını Yaz, işaretli ödemenin Düzenle'si) ve bazı var olan alanların anlamını değiştirdi. Programı koşturan cari koşucu bu adımları BİLMİYOR: ana oturumun koşusunda `npm run test:kahin-cari` 'koşucu işlemi bilmiyor: tahsilat_iade' ile DURDU — bu yüzden KC-35 çalışma dalına giremiyor. Senin işin YALNIZ iki köprüde (cari koşucu ve muhasebe sürücüsü) bu adımları programın VAR OLAN uçlarına eşlemek, programda henüz olmayan özellikleri AÇIKÇA 'yapım aşaması'na ayırmak, her farkı paketine bağlamak ve yapım aşaması listesini yeniden üretmektir. Kâhinin beklentisine ve programın koduna DOKUNMAZSIN (bağımsız doğrulama prensibi). Temiz bağlamla yalnız aşağıdaki işler (ders 46).

{hazirlik(kod=False, taban=TABAN, taban_ne=f"{UC} — ana oturumun KC-35 sınama birleşimi: çalışma dalı b96ce987 + KC-35 dal ucu t252-kc35-uc (bea847516); ana dala HENÜZ girmedi")}
3. Sonra oku: cari koşucu `test/bagimsiz/cari/kos.mjs` (TAMAMI — adım dağıtımı, yanıt / ret okuma, kimlik eşlemesi, `--yapim-asamasi-yaz`, paket etiketi, SINIF DIŞI işareti) ve `test/bagimsiz/cari/YAPIM-ASAMASI.json` (açıklama + kural + paketler); kâhinin dil tanımı `test/bagimsiz/SENARYO-DILI.md` ve cari `test/bagimsiz/cari/KARARLAR.md` §47 (bakım 35; uzun satırlı — python ile satır satır oku), muhasebe kâhininin README'sinde YALNIZ 'güncel kurallar dizini', bakım 15'in bölümü ve 'sürücü için çıktı sözleşmesi'; KC-35 raporu `{DEVAM}/kc35-rapor.md` (YALNIZ 'Yeni dil adımları / alanları ve SÜRÜCÜ İÇİN', 'Gider Ödemesi senaryoları', 'SUS'a DÖNEN / SUS'tan ÇIKAN anahtarlar' bölümleri); yeni / değişen senaryolar `test/bagimsiz/cari/senaryolar/` (d76–d80, gp01–gp03 ve etiketi değişen d17 / d18 / d22 / d23 / d26 / d33 / d63 — adım biçimi ve beklenen ret / neden alanı) ve muhasebe kâhininin yeni senaryoları (gp01–gp05-b15, s157–s162 — beklenenleriyle); muhasebe sürücüsü `test/bagimsiz/muhasebe-surucu/` (`kos.mjs` başındaki açıklama TAMAMI, `program.mjs`, `karsilastir.py`, `siniflama.json`, `gerileme.py`) ve 2.5.2'nin son sürücü raporu `{DEVAM}/sur7-rapor.md` (eşleme tablosu, sınıflar, komutlar); 2.5.1 cari sürücü eşlemesinin raporu `docs/devir/2.5.1-DEVAM/kseml-rapor.md`; programda POS ile tahsilat ve POS İşlemleri › İade, hareket silme / düzeltme, fatura düzenleme, taksit kartı silme ve Mahsup Et uçları (`git grep` — istemcinin bu düğmeleri çağırdığı yer: kullanıcının ekranda yaptığı istekle AYNI uç kullanılır). Kâhinlerin MODEL kodunu (`model.py`, `oz-test.py`, `mutasyon.py`, `uretici.py`) OKUMA — çıktıyı (senaryo + beklenen + karşılaştırma sonucu) kullan.

## Durum (bilmen gereken)
- ANA OTURUMUN KOŞUSU (03.12 16:09–16:25 UTC; ağaç = senin tabanın; ham çıktılar OKUNUR, kanıtın KENDİ koşundur): `npm run test:kahin-defter` UTC 187 / 187; `npm run test:kahin-cari` iki TZ'de aynı: d75'e kadar koştu, d76'da 'Error: koşucu işlemi bilmiyor: tahsilat_iade' ile DURDU (sonraki senaryolar — d76–d80, gp01–gp03 … — HİÇ karşılaştırılmadı); durmadan önce 25 ✖: hepsi `k1:takvim:hareket:<id>` etiketi (kâhin 'Verilen Avans (Karşılığı Girilmedi)' ↔ program 'Tahsil Edilecek Borç'; c14a, c14e, d17, d18, d22, d23, d26, d33, d63); d71'de KIK kartı 'YAPIM AŞAMASI DEĞİŞTİ' (liste program 30.000 / kâhin 60.000 → şimdi 30.000 / 90.000; paket 'K1–K5 birleşik tur') + taksit 'ödenen' farkları (bir kısmı 'SINIF DIŞI') + bir 'KAPANDI'; d72'de SK-63 kayıtları (xta atlanan / kapsanan / oluşan) 'KAPANDI'. Ham çıktılar: `{KK}/kanit/kc35-kahin-cari-program-U.konsol`, `…-I.konsol`, `{KK}/kanit/kc35-kahin-defter-program-U.konsol`; fark dosyaları geçicidir (bellekte; kopmada silinir).
- Programda BUGÜN: Gider Ödemesi (ödemeye 'Gider Ödemesi' işareti, Gider Türü, Karşılığını Yaz, işaretli ödemenin Düzenle'si, takvim etiketi 'Verilen Avans (Karşılığı Girilmedi)', devir raporunda karşılığı girilmemiş avans bilgisi) YOK — GÖ kod turu yapacak (TEK BORÇ SIRASI ZİNCİRİ'nin sonu). KİLİT TUR 4b-2'nin tek borç sırası maddeleri (S-KLDK-2, S-K3-1, S-KS35-2, S-KS35-6) YOK. POS ile tahsilat ve POS İşlemleri › İade VAR (S-SUR-1 = B kuralı 2.5.1'de kodlandı mı — kodu ve testleri okuyarak DOĞRULA, tahmin etme). KİLİT TUR 4b-1 (ayrı birleşir; senin tabanında YOK) Dönem Kilidi ret iletilerinin METNİNİ değiştiriyor → eşlemede ileti METNİNE dayanma, yanıtın kod / neden alanını oku.

## Kararlar (AYNEN)
{BM_KC35_2}
{BM_KC35_0}
{BM_KC35_1}
{K_KS35}
{BM_YA1}
{BM_YA2}
{BM_PG}
{K_PG}
{BM_K4B0}
2.5.1 CARİ SÜRÜCÜ EŞLEMESİ BAŞ MİMAR KARARI (AYNEN): {BM_KS251}
2.5.1 S-SUR-1 (POS iadesi; AYNEN): {SSUR1}
YANITLANMIŞ SORULAR (AYNEN — kodu yapılmamış olanlar yapım aşaması PAKETİNE bağlanır; yeni soru AÇMAZ):
{SORULAR}
TEK BORÇ SIRASI ZİNCİRİ (2.5.1, AYNEN; senin işin program dosyalarına dokunmaz): {ZINCIR}
{KURALLAR_KULLANICI}

## YAPIM AŞAMASI LİSTESİ KURALI (CLAUDE.md, AYNEN)
{YAPIM}

## DOSYA SINIRI
YAZABİLİRSİN: `test/bagimsiz/cari/kos.mjs` (yeni adımların eşlemesi, ret / neden okuması, 'program özelliği yok' işareti, SK-63 sınıfının karşılaştırma dışı alanları), `test/bagimsiz/cari/YAPIM-ASAMASI.json` (yalnız `--yapim-asamasi-yaz` çıktısı + kuralın elle paket etiketi — her elle etiket raporda tek tek), `test/bagimsiz/muhasebe-surucu/**`, kanıt, rapor. YAZAMAZSIN: iki kâhinin modeli, öz testi, kararları, senaryoları, üreticisi, mutasyonu ve README'si (`test/bagimsiz/cari/**` ve `test/bagimsiz/muhasebe/**` — yukarıdaki iki cari dosya dışında) — kâhinin beklentisi DEĞİŞMEZ; programın kodu (`server/**`, `client/**`, göçler); `.github/**`, `package.json`, `tools/**`. Program bir adımı karşılayamıyorsa (uç yok) ya da adımın programdaki karşılığı iki okumalıysa DUR → 'BAŞ MİMAR KARARI GEREKİYOR' (sürücüde tahminle eşleme yapılmaz). Programda olmayan Gider Ödemesi adımı için programa uç YAZILMAZ; koşucu adımı 'program özelliği yok — Gider Ödemesi (GÖ)' diye işaretler ve DURMAZ; o adımdan sonraki her fark yapım aşaması paketi 'Gider Ödemesi (GÖ)' olur (işaret sessiz atlama DEĞİLDİR: koşu çıktısında senaryo / adım / paket görünür ve kayıt listede durur — GÖ turu eşlemeyi yazınca KAPANDI olur).

## İşler (her adım bitince commit + yedek dalı)
0. NASIL BOZULUR (koddan ÖNCE, commit): adım yanlış kayda eşlenir (aynı caride iki POS tahsilatı; aynı adlı iki cari); program reddeder ama sürücü başarı sayar (ders 3 — yanıt kodu + gövde + veri tabanındaki sayı); ret nedeni ileti metninden okunur ve metin değişince eşleme sessizce kayar (4b-1); 'program özelliği yok' işareti gerçek bir eşleme hatasını gizler (işaret yalnız kâhin dilinde Gider Ödemesi olan adımlara); aşan POS iadesi; kilitli dönemde adım; iki saat dilimi; sunucu yeniden başlatma / yedek geri yükleme sonrası kimlik eşlemesi.
1. EŞLEME TABLOSU (rapor taslağının başına, koddan ÖNCE, commit): yeni / anlamı değişen her dil adımı ve çıktı alanı (cari ve muhasebe; KC-35 raporunun 'SÜRÜCÜ İÇİN' listesi + senaryolarda gördüğün öbürleri) ↔ programın DIŞA AÇIK ucu / yanıt alanı; yeni RET kodları / nedenleri ↔ programın 409 / ret yanıtı (anlamıyla — ad benzerliği yetmez); programda karşılığı OLMAYANLAR 'program özelliği yok — <paket>'; ölçülemeyenler 'ÖLÇÜLEMEDİ' + neden.
2. KIRMIZI ÖNCE: tabanda `npm run test:kahin-cari` (UTC) — d76'da 'koşucu işlemi bilmiyor' iletisini kendin gör (ders 38); muhasebe sürücüsünü yeni muhasebe senaryolarıyla koş (`npm run test:surucu-muhasebe` — komutun seçeneklerini `kos.mjs`'ten oku) ve yeni olay / red kodlarında nasıl davrandığını yaz.
3. CARİ EŞLEME: `tahsilat {{yol: "pos"}}` (POS ile tahsilat), `tahsilat_iade` (POS İşlemleri › İade; aşan iade → ret nedeni S-SUR-1) programın ekran uçlarına; BM-252-YA-1 / -2'nin 'eşleme' kayıtları (hareket silme / düzeltme, fatura düzenleme, taksit kartı silme, Mahsup Et — d69 / d71 / d73 / d74) için ret NEDENİ yanıtın kod / neden alanından (hangi alandan okunduğu rapora; alan yoksa ve ileti metnine bağlanmak zorundaysan bunu açıkça yaz — kırılgan, 'BAŞ MİMAR KARARI GEREKİYOR'); Gider Ödemesi adımları (`odeme {{gider}}`, `odeme_duzenle`, `karsiligini_yaz` ve karşılık satırı `<ödeme>:k` üstündeki silme / düzeltme) → 'program özelliği yok — Gider Ödemesi (GÖ)'; SK-63 sınıfında (`adim:<id>:olusan / tasinanAdet / tasinanTutar / kapsanan / atlanan`) kâhinin YAZMADIĞI alanlar karşılaştırılmaz. Var olan adımların davranışı DEĞİŞMEZ (gerileme: 4. adımda d01–d75 sayıları tabanla aynı olmalı, yalnız yeni eşlemenin etkilediği kayıtlar değişir — değişen her kaydı listele).
4. KÂHİN ↔ PROGRAM (cari): `npm run test:kahin-cari` iki TZ (TZ=UTC, TZ=Europe/Istanbul) — koşucu SONUNA kadar koşmalı. Her fark sınıflanır: (a) sürücü hatası → düzelt; (b) programın bugünkü kodu kararı henüz uygulamıyor → bekleyen PAKET (KİLİT TUR 4b-2 — kuralın kimliğiyle S-KLDK-2 / S-K3-1 / S-KS35-2 / S-KS35-6; Gider Ödemesi (GÖ); Ç5-C; K1–K5 birleşik tur; …) — d71 KIK kartının değeri değişen kaydı ve 'SINIF DIŞI' farklar dahil, her biri hangi kararın hangi maddesiyle; kararı iş listesinde göremiyorsan 'AYRIŞTIRILMADI' DEĞİL, raporda 'BAŞ MİMAR KARARI GEREKİYOR'; (c) açıklanmamış → ders 6: yeniden üret, kök neden yaz, çalışma dalının bugünkü kodunda (tabanın ilk atası b96ce987) ve KC-35 öncesi kâhinde (`t252-kc35-taban`) ne olduğunu yaz; programın kendi hatası görünüyorsa 'PROGRAM BULGUSU' (düzeltme YOK; örnek sayılarla, en üstte).
5. MUHASEBE SÜRÜCÜSÜ: bakım 15'in yeni olay türleri / red kodları — `pos_iade` + `POS_IADE_ASIMI` (cari S-SUR-1 ile aynı sınıf) eşlenir; Gider Ödemesi olayları (`odeme {{gider_odemesi}}`, `duzenle`, `karsiligini_yaz`, devir raporu `KARSILIGI_GIRILMEMIS_AVANS` bilgisi) → U 'Gider Ödemesi (GÖ)'; `KILIDI_AC_DUZELTME_FISI` nedeninin anlam değişikliği; yeni senaryoların (gp01–gp05-b15, s157–s162) HER farkı bir sınıfa (AYNI / U (paket) / P / K / R / SUSMA / ÖLÇÜLEMEDİ) — SINIFLANMADI = 0, iki TZ. Devir senaryolarında sürücü bakımı 7'nin sayıları DEĞİŞMEMELİ (gerileme aracıyla, sayılarıyla).
6. YAPIM AŞAMASI LİSTESİ: kuraldaki gibi `--yapim-asamasi-yaz`; tabanın listesiyle fark dökümü (yeni / kapanan / değeri değişen — kayıt kayıt, paketiyle) kanıta; her yeni kayıt paketine; adım REDDİ olan kayıtlarda programın ret iletisi ayrıca okunur ve rapora AYNEN; 'AYRIŞTIRILMADI' 0. Liste yazıldıktan sonra `npm run test:kahin-cari` iki TZ YEŞİL (listede olmayan fark 0, koşucu durmadan sona kadar).
7. DİŞ (sürücünün dişi — ders 7): cari koşucuda en az beş mutant (geçici, commit'lenmez; kanıta çıktı): `tahsilat_iade` hiçbir şey yapmasın; aşan iade reddi başarı sayılsın; POS tahsilatı havale ucuna gitsin; 'program özelliği yok' işareti Gider Ödemesi OLMAYAN bir adıma da uygulansın; ret nedeni yanlış alandan okunsun — her biri kâhin-cari'de (liste yazılmışken) KIRMIZI olmalı. Muhasebe sürücüsünde var olan öz denetim bozmaları aynen kırmızı + yeni: `POS_IADE_ASIMI` eşlemesi bozulunca, yeni olay türü atlanınca KIRMIZI. Yakalanmayan mutant = eksik eşleme / eksik senaryo (raporda, kâhine girdi olarak).
8. KOMŞULAR: iki kâhinin öz testi YALNIZ koşulur (`python3 -I test/bagimsiz/cari/oz-test.py`, `python3 -I test/bagimsiz/muhasebe/test_model.py`) iki TZ; `npm run test:kahin-defter` iki TZ; CI'nin kâhin adımlarının komutları (ci.yml'yi OKU, değiştirme) yerelde aynen.

## Kabul
A tabanda koşucu 'koşucu işlemi bilmiyor' ile duruyor (ileti), eşlemeden sonra bilinmeyen adım 0 ve koşucu iki TZ'de sona kadar koşuyor; B kâhin-cari iki TZ yeşil, listede olmayan fark 0, her liste kaydı paketli (AYRIŞTIRILMADI 0), 'program özelliği yok' işareti yalnız Gider Ödemesi adımlarında; C mutantlar yakalanır (cari ≥ 5 + muhasebe sürücüsü bozmaları); D `git diff {TABAN} -- server client` BOŞ; E `git diff {TABAN} -- test/bagimsiz/cari ':!test/bagimsiz/cari/kos.mjs' ':!test/bagimsiz/cari/YAPIM-ASAMASI.json'` BOŞ ve `git diff {TABAN} -- test/bagimsiz/muhasebe` BOŞ; F iki öz test + kahin-defter iki TZ yeşil; G muhasebe sürücüsünde yeni senaryolarda SINIFLANMADI 0 iki TZ, devir senaryolarında gerileme yok.

{kurallar('se2', taban=TABAN)}
- Muhasebe sürücüsünü en çok 2 paralel süreçle koş; geçici veri `TMPDIR` kendi benzersiz klasörün (`/dev/shm/se2-*` ya da not defterinde `{SP}/se2/`). Tam `npm test` YOK.

{rapor()}
Ek rapor başlıkları: eşleme tablosu; sınıflama tablosu (senaryo × sınıf, iki TZ; cari ve muhasebe ayrı); yapım aşaması fark dökümü (yeni / kapanan / değeri değişen, paketleriyle); PROGRAM BULGUSU; 'KİLİT TUR 4b-2'YE', 'GÖ'YE', 'Ç5-C'YE' (programın yapması gerekenler, kural kimliğiyle); kâhin bakımına girdi listesi.
"""

if __name__ == '__main__':
    import re
    yol = ANA + '/' + DEVAM + '/se2-istem.txt'
    assert not re.search(r'\{[A-Z_]+\}', SE2), 'doldurulmamış yer tutucu'
    open(yol, 'w', encoding='utf-8').write(SE2)
    print('yazıldı', yol, len(SE2))
