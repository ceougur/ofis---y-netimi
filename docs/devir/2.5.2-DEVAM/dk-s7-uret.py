#!/usr/bin/env python3
# 2.5.2 SÜRDÜRME PLANI 7. ADIM — TEK dar kontrol görev metni: dk-s7-istem.txt — fark t252-s7-oncesi..t252-s7-d (belge dışı) + çalışma dalındaki üç test commit'i (CIK 595a76c3d, O2 6b9b79fff, ZIP d87eea1ed).
# KULLANICI KARARLARI: S-LIMIT-2 = A (TEK dar kontrol; KAYIT), SÜRDÜRME PLANI 7. adım (iş listesi A), BM-KTA-1 (4), BM-KTA2-PAKET (9), BM-SORU-21..26 (D).
# 7. ADIM = KTB + KTA-X + KTA-HAZIR + KTA-2 + KTA-POS + KTA-IADE + KTA-POS2 + G1 (+ kâhin bakımı KC-38'in getirdiği koşucu / yapım aşaması listesi) + CI listesi; sınama ağacı t252-s7-d.
# Kararlar AYNEN: devrin temel + kapsam kararları dk-d1-istem.txt'den (afaceb482; dk-d2-uret.py'deki NOT), kalanı 2.5.2 iş listesinden (C / D satırları ve A'nın SÜRDÜRME PLANI).
# Düzeltme ajanlarının görev metni / girdisi / raporu / tasarım notu / kanıtı, önceki dar kontrollerin raporları, KAYIT ve ana oturumun yeniden koşu kanıtı VERİLMEZ
# (prensip §3, §9). Ana oturum, 10.12.2026.
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/dk-s7-uret.py   (yerel etiketler t252-s7-oncesi = s7-d'ye giren çalışma dalı ucu 476cae1d2, t252-s7-d = sınama ağacı;
#           iş listesi D'de BM-S7D ve BM-S7B1-R, C'de S7B1-B yazılmış olmalı)
import subprocess
ANA = '/home/user/ofis---y-netimi'
exec(open(ANA + '/docs/devir/2.5.2-DEVAM/ortak.py', encoding='utf-8').read())  # SP, DEVAM, KURALLAR_KULLANICI
IS2 = open(ANA + '/docs/2.5.2-IS-LISTESI.md', encoding='utf-8').read()


def tek(anahtar, metin=IS2):
    satirlar = [l for l in metin.split('\n') if anahtar in l]
    assert len(satirlar) == 1, f'{anahtar!r}: {len(satirlar)} satır'
    return satirlar[0]


_r = subprocess.run(['git', '-C', ANA, 'show', 'afaceb482:docs/devir/2.5.2-DEVAM/dk-d1-istem.txt'], capture_output=True, text=True)
assert _r.returncode == 0, 'dk-d1-istem.txt (afaceb482) okunamadı'
_D1 = _r.stdout


def _arasi(bas, son):
    i = _D1.find(bas); assert i >= 0 and _D1.find(bas, i + 1) < 0, bas
    j = _D1.find(son, i + len(bas)); assert j > i, son
    return _D1[i + len(bas):j].strip('\n')


TEMEL = _arasi('KULLANICI KARARLARI VE BAŞ MİMAR KARARLARI (AYNEN — devrin temel kararları):\n', '\nKAPSAM KARARLARI (AYNEN):\n')
assert TEMEL.count('\nDEVİR NEDEN DURDU (AYNEN): ') == 1 and 'BM-SORU-1 (kullanıcı AYNEN' in TEMEL, 'temel karar bloğu beklenen biçimde değil'
KAPSAM_D1 = _arasi('\nKAPSAM KARARLARI (AYNEN):\n', '\n(A) KİLİT AİLESİNİN KARARLARI (AYNEN, sırayla):\n')
assert KAPSAM_D1.count('\n') == 2 and 'BM-SORU-11 (' in KAPSAM_D1 and 'BM-SORU-18 (' in KAPSAM_D1, 'kapsam bloğu beklenen biçimde değil'
_IS_SATIR = set(IS2.split('\n'))
for _s in KAPSAM_D1.split('\n'):
    assert _s in _IS_SATIR, 'iş listesindeki satır değişmiş: ' + _s[:80]

for _e in ('t252-s7-oncesi', 't252-s7-d', 't252-s7-a', 't252-kta2-taban', 't252-ktapos2-taban', 't252-g1-taban', 't252-kc38-taban', 't252-ktb-taban', 't252-d2b', 'v2.5.1'):
    assert subprocess.run(['git', '-C', ANA, 'rev-parse', '--verify', '-q', _e], capture_output=True).returncode == 0, 'etiket yok: ' + _e
_ust = subprocess.run(['git', '-C', ANA, 'rev-parse', 't252-s7-d^2'], capture_output=True, text=True).stdout.strip()
_onc = subprocess.run(['git', '-C', ANA, 'rev-parse', 't252-s7-oncesi^{commit}'], capture_output=True, text=True).stdout.strip()
assert _ust and _ust == _onc, 't252-s7-oncesi, t252-s7-d birleşiminin ikinci ebeveyni değil'
for _c in ('595a76c3d', '6b9b79fff', 'd87eea1ed', 'f0ddf68a5', '53cbdc316', '171c5ccf7', 'bfa7d0816', '8b792e41c', 'b3f69c1e5', '54553459a', '068f98305', '3b695420d', 'c7c0927f9', 'a95d08a5f'):
    assert subprocess.run(['git', '-C', ANA, 'merge-base', '--is-ancestor', _c, 't252-s7-d'], capture_output=True).returncode == 0, 's7-d atası değil: ' + _c

_IS = IS2


def _blok(bas, son):
    i = _IS.find(bas); assert i >= 0 and _IS.find(bas, i + 1) < 0, bas
    j = _IS.find(son, i); assert j > i, son
    return _IS[i:j].strip()


# KULLANICI KARARLARI (C — AYNEN)
Q_D4A11 = '\n'.join(tek(f'- S-D4A11-{k} (') for k in (1, 2, 3))
Q_DKA611 = tek('- S-DKA611-1 (')
Q_SUR7 = '\n'.join(tek(f'- S-SUR7-{k} (') for k in (1, 2))
Q_DKD2 = '\n'.join(tek(f'- S-DKD2-{k} (') for k in (1, 2, 3))
Q_KTAH = '\n'.join(tek(f'- S-KTAH-{k} (') for k in (1, 2))
Q_KTAX = tek('- S-KTAX-1 (')
Q_KC37 = tek('- S-KC37-1 (')
Q_KTB = tek('- S-KTB-1 (')
Q_KTA2 = tek('- S-KTA2-1 (')
Q_KTAPOS = '\n'.join(tek(f'- S-KTAPOS-{k} (') for k in (1, 2))
Q_KS38 = '\n'.join(tek(f'- KS38-{k} (') for k in (1, 2, 3))
Q_S7B1 = tek('- S7B1-B (')
BM_SORU = '\n'.join(tek(f'UTC — BM-SORU-{k} (') for k in (21, 22, 23, 24, 25, 26))
BM_SORU13 = tek('— BM-SORU-13 (')
# 7. ADIMIN PARÇALARI (D — AYNEN, sırayla)
PARCA = '\n'.join(tek(k) for k in (
    '— BM-KTA-1 (', 'BM-KTAH-R 10.12.2026', 'BM-KTB-0 10.12.2026', '— BM-KTAX-R (', '— BM-KTAX-YK (',
    'UTC — BM-KTA2-PAKET (BM-SORU-21', '— BM-KTA3-0 (', 'UTC — BM-KTB-R (KTB RAPORU', '— BM-KTB-YK (', '— BM-KTB-O2 (',
    '— BM-KTA2-R (', '— BM-KTA2-YK (', '— BM-KTAPOS-R (', '— BM-KTAPOS-YK (', '— BM-KTAPOS2-0 (', '— BM-KTAIADE-R (', '— BM-KTAIADE-YK (',
    '— BM-G1-0 (', '— BM-KTAPOS2-R (', '— BM-G1-R (', 'BM-CIK-R 10.12', 'BM-CIK-B 10.12', '— BM-CI1170-1 ('))
# 7. ADIMIN SINAMASI VE BİLİNEN SINIFLAR (D — AYNEN, sırayla)
SINAMA = '\n'.join(tek(k) for k in (
    '— BM-S7-B1 (', 'BM-S7-B1 EK:', '— BM-S7B1-0 (', 'UTC — BM-S7B1-R (', 'UTC — BM-D3GV-1 (', 'UTC — BM-S7B-ESKI (',
    'UTC — BM-KC38-R (KC-38 RAPORU', 'UTC — BM-KC38-YK (', 'UTC — BM-KS38-OLC (', 'UTC — BM-S7C-KAHIN (', 'UTC — BM-D82 (', 'UTC — BM-KOSUCU-IADE (',
    'UTC — BM-KALEM-KALAN (', 'UTC — BM-S7D ('))
SURDURME = _blok('### SÜRDÜRME PLANI', 'DURUM ÖZETİ — DALGA 2')

AD = 'dk-s7'
ARALIK = 't252-s7-oncesi..t252-s7-d'
YASAK = ("düzeltme / inceleme ajanlarının görev metinleri, üreticileri, raporları ve tasarım notları (`docs/devir/2.5.2-DEVAM/` altında `ktb*`, `kta*`, `ktapos*`, `ktaiade*`, `g1*`, `cik*`, `s7b1*`, `kc3*`, "
         "`sur*`, `d4*`, `d5*`, `kilit*`, `hiz*`, `surdurme*`; `docs/devir/2.5.1-DEVAM/**`), dar kontrollerin görev metinleri ve raporları (`docs/devir/2.5.2-DEVAM/dk-*` — bu dosya dahil), "
         "kanıtları (`docs/kanit/2026-12-*/` — farkta da görünürler, AÇMA), ajanların yedek dalları (`claude/ajan-252-*` — kendi dalın HARİÇ), ana oturumun yeniden koşu ve ölçüm kanıtı "
         "(yedek dalı `claude/ajan-252-ana`, `" + SP + "/ana-*`, `/tmp/claude-0/s/**`), öbür ajanların klasörleri (`" + SP + "/` altında `ktb`, `kta2`, `ktapos`, `ktapos2`, `ktaiade`, `g1`, "
         "`kc37-a`, `kc38-a`, `kc38-tmp`, `s7b1`, `ci1166`, `dk-d2`, `ana-dk2`, `kapi-olcum`, `sur8`), süren ajanların çalışma ağaçları (`" + ANA + "/.claude/worktrees/**` — kendi ağacın HARİÇ); "
         "iş listesinin KAYIT dosyası; `docs/erp/BILANCO.md`. KÂHİN: kâhin MODEL kodunu (`test/bagimsiz/muhasebe/**` ve `test/bagimsiz/cari/` altındaki model dosyaları) incelemen GEREKMEZ — "
         "kâhin koşucularını (`npm run test:kahin-cari`, `npm run test:kahin-defter`) koşabilir, farkın koşucu (`test/bagimsiz/cari/kos.mjs`) ve yapım aşaması listesi "
         "(`test/bagimsiz/cari/YAPIM-ASAMASI.json`) kısmını OKURSUN (ders 34, 40). Muhasebe sürücüsünü (`test/bagimsiz/muhasebe-surucu/**`) aynı anda başka bir ajan (sürücü bakımı 8) "
         "işliyor: koşabilirsin, YAZMA")

DK = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin — 2.5.2 SÜRDÜRME PLANI 7. ADIM BİRLEŞİMİ (TEK dar kontrol — kullanıcı kararı S-LIMIT-2 = A, BM-KTA-1 (4), BM-KTA2-PAKET (9); para çekirdeğine dokunur; eforun high): DEVİR KOD TURU B (KTB — Sırayla Mahsup Et, Mutabakat'ın yeni 'Kilit Günündeki Cari Bakiyeleri' denetimi, iki şirket sınaması, TUR 11 kabulleri), KTA-X (K'de bankaya geçmemiş POS satışının yeni yıla taşınması), KTA-HAZIR (devirli dosyada Mahsup Et'in devir kalemi; bakiyesi 0 carinin türü), KTA-2 (mahsuptan sonra değişmiş ayın devri, kilitten sonraki POS iadesinin ayrı kalemi, borç sırasının iade bağı, Devri Yenile POS izli dosyada, 'Devir Denetimi Tutmadı' iletisi, cari silme), KTA-POS (POS tahsilatı türlerinin devri, uç durum iletileri, Devir Raporu'nun bekleyen POS bölümü), KTA-IADE (devirden sonra geçen yılın faturasına iade; devirli Açık Faturalar'da açık iade belgesi), KTA-POS2 (kayıt / stok satışı kaynaklı bekleyen POS'un devri, göç 67), G1 (2.5.0'dan önce kilitlenmiş dönemdeki Excel kartının cari tarafı) + çalışma dalındaki üç test düzeltmesi (CIK, O2, ZIP) + CI listesi + cari kâhin koşucusunun iade adımı + yapım aşaması listesi. Yalnız HATA ararsın; düzeltme YAPMAZSIN, programın ve testlerin izlenen dosyalarına dokunmazsın. Yanıtın Türkçe. Kendi arka plan işin sürerken rapor vermeden BİTİRME — uzun koşuyu arka planda başlattıysan bitişini ön planda bekle (`timeout 580 tail --pid=<pid> -f /dev/null`, gerekirse art arda).

ÖNCE oku: `CLAUDE.md` (anayasa, test kuralı, dersler 1–60, DEVİR NEDEN DURDU), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (TAMAMI — §3 senin kuralların), `docs/devir/DEVIR-PLANI.md` (plan — devrin ne yapması gerektiği). OKUMA (bağımsızlık — prensip §3; yalnız farkı, kararları, planı ve programın kendisini kullan): {YASAK}.
KAPSAM (DURMA KURALI — yalnız bu fark): depo {ANA}; kendi ağacında `git reset --hard t252-s7-d` ve `git log --oneline -1` ile doğrula (c319431b4); `git diff {ARALIK} -- . ':!docs'` — 7. adımın çalışma dalına TEK birleşimle girecek ağacı (t252-s7-d = yerel sınama ağacı; çalışma dalı t252-s7-oncesi = 476cae1d2 onun ikinci ebeveyni). EK OLARAK çalışma dalına daha önce girmiş üç TEST commit'i de bu dar kontrolün kapsamında: `git diff 595a76c3d^1 595a76c3d -- . ':!docs'` (CIK birleşimi — Windows Node 22'nin iki test düzeltmesi + EDM gerçek düzenek aracı; BM-CIK-R / -B), `git show 6b9b79fff` (KTB'nin iki şirket / şirket klasörü silen testi O2, erken — BM-KTB-O2), `git show d87eea1ed` (ZIP uyum testi: unzip yoksa Windows'un tar.exe'si — BM-CI1170-1). Farkın parçaları (her birinin kendi ucuyla ayrı da bakabilirsin; uçlar ve tabanlar s7-d'nin atası): KTA-X `c7c0927f9..f0ddf68a5`; KTA-HAZIR `t252-d2b..53cbdc316`; KTB `a95d08a5f..171c5ccf7`; KTA-2 `t252-kta2-taban..bfa7d0816`; KTA-POS `t252-kta2-taban..8b792e41c`; KTA-IADE `t252-kta2-taban..b3f69c1e5`; KTA-POS2 `t252-ktapos2-taban..54553459a`; G1 `t252-g1-taban..068f98305`; kâhin bakımı KC-38 `t252-kc38-taban..3b695420d` (yalnız `test/bagimsiz/**` — kâhin modelini incelemezsin, bkz. OKUMA); ana oturumun üç yerel commit'i `t252-s7-c..2877b669a` (CI / yayın / paket listesine beş yeni uçtan uca senaryo; cari kâhin koşucusunun iade adımı; yapım aşaması listesi 620 → 622). ÖNEMLİ: bu birleşim güncellemeyle BÜTÜN müşterilere gider — DEVİRSİZ dosyada sayılar ve sayfa yapısı eskiyle birebir olmalı (en yüksek öncelik orası); kullanıcılar bugün 2.5.1 kullanıyor.
KULLANICI KARARLARI VE BAŞ MİMAR KARARLARI (AYNEN — devrin temel kararları):
{TEMEL}
KAPSAM KARARLARI (AYNEN):
{KAPSAM_D1}
SÜRDÜRME PLANI (iş listesi A — AYNEN; 7. adım bu dar kontrolü içerir):
{SURDURME}
7. ADIMIN KAPSAMINI VEREN KULLANICI KARARLARI (AYNEN, sırayla):
{Q_D4A11}
{Q_DKA611}
{BM_SORU13}
{Q_SUR7}
{Q_DKD2}
{Q_KTAH}
{Q_KTAX}
{Q_KC37}
{Q_KTB}
{Q_KTA2}
{Q_KTAPOS}
{Q_KS38}
{Q_S7B1}
{BM_SORU}
7. ADIMIN PARÇALARI — BAŞ MİMAR KARARLARI, RAPOR OKUMALARI VE ANA OTURUMUN YENİDEN KOŞULARI (AYNEN, sırayla; sayılar karar metnindedir, kanıt VERİLMEZ):
{PARCA}
7. ADIMIN BİRLEŞİK SINAMASI VE BİLİNEN SINIFLAR (AYNEN, sırayla):
{SINAMA}
{KURALLAR_KULLANICI}
KULLANICI (03.12.2026 ~09:40 UTC, AYNEN): "BİZ ŞUAN 2.5.1 SÜRÜMÜNÜ KULLANIYORUZ"; (04.12.2026 19:04 UTC, AYNEN): "2.5.1 son sürüm" — eski veri denemesi 2.5.1'in GERÇEK koduyla (etiket v2.5.1, ayrı kopya, programı çalıştırıp API'sinden girerek) üretilmiş veride yapılır; elle yazılmış veri yalnız ek denetimdir.
BİLİNEN — BULGU SAYMA (birleşik düzeltme turunda ya da kullanıcı yanıtında; yukarıdaki D satırlarında yazılı): S7-B1 ailesi — yeni Mutabakat denetiminin üç dosyadaki beş kırmızı alt testi ve sınıfları A / B / C (BM-S7B1-R: A ağırlık / öğüt, B Excel kartının 'ters sırası' — S7B1-B = C: BİLİNEN SINIR, program değişmez, iki alt test sınırı açıkça iddia ederek birleşik turda yeşile döner (BM-SORU-26), C test beklentisi) ve denetimin kapı ailesi ('all'); d82 — kilit yokken yazılan iadenin belgesinin açık görünmemesi (BM-D82; kâhin farkı 3 kayıt); ayrı POS iadesi kaleminin Kalan'ı (BM-KALEM-KALAN; 4 kayıt); d81 / d86 / d87 kart gösterimi (KS38-3 = A — program bugünkü gibi kalır, kâhin sonraki toplu bakımda; 6 kayıt); KS38-1 = A / KS38-2 = B (program bugünkü gibi kalır; kâhin sonraki toplu bakımda — BM-SORU-25); KTB'nin birleşik tura yazılan kalanları (BM-KTB-R); KTA-2'nin kalanları (BM-KTA2-R / -YK: plan okuyucusunun KDV yaması, S-KTA2-1 = B'nin kodu, (e)-iv); KTA-IADE'nin baş mimar maddeleri 1–3 (BM-KTAIADE-R); KTA-POS2'nin §19 / §23 maddeleri ve sürücüde kayıt / stok POS'un yazılamaması (BM-KTAPOS2-R); 'En çok null Adet' iletisi; d3 gerçek veri testinin KDV beklentisi (BM-D3GV-1); S-KTB-1 = A ile kabul edilen Mutabakat yavaşlaması (BİLİNEN SINIR). AMA aynı kökten BAŞKA bir yanlış (başka belge türü, başka ekran, başka sayı, başka veri türü) YENİ bulgudur — sayılarla yaz.
BAŞ MİMAR YORUMLARI (DEĞERLENDİR — karar metnine uyuyor mu; uymuyorsa ya da iki okuma çıkıyorsa raporda 'KULLANICIYA SORULMALI'):
(a) DEVİRSİZ DOSYA: farkın değiştirdiği her yolu `git diff` + `git grep` ile bul (ders 10) — borç sırası / açık kalem kuyruğu, Alacak Yaşlandırma, Cari kartı / Ekstre / Cari Mizanı (G1'in seçeneği varsayılan kapalı mı), Ana Defter ve devir POS bloğu, faturalar (iade dalı ve penceresi), stok, Genel Bakış, profil, şirket sıfırlama, Rapor Merkezi, Raporlar, plan aktarımı, POS / komisyon / banka hesapları, KDV Özeti ve Sırayla Mahsup Et, Mutabakat Testi; her biri için DEVİRSİZ dosyada t252-s7-oncesi ↔ t252-s7-d sayılar aynı mı (iki TZ; ders 13, 22) — 2.5.1'in gerçek koduyla üretilmiş veride de; fark varsa hangi karar metni onu istiyor.
(b) PARA ÇEKİRDEĞİ — BORÇ SIRASI (KTA-2; S-KC37-1 = B, S-K4B3-2 = B / d81): bağlı tahsilatın kilitten sonraki POS iadesi faturayı açmıyor, iade günü vadeli ayrı borç kalemi; kilitsiz dönemde S-SUR-1 = B AYNEN (iade asıl tahsilattan düşer); iade bağının kilit dalı yalnız kilit VARKEN yazılmış iadeye. Uçlar: iade günü = kilit günü / kilit + 1; iki iade; kısmi iade; iade Düzenle / Sil; Kilidi Kaldır → Koy; aynı günde tahsilat + iade (ders 31 — sıra kimlikle değil olay sınıfı + yazım sırasıyla); kilit + devir; 2.5.1 verisi (S-KTA2-1 = B: 2.5.1'in kilit varken yazdığı iade güncellemede sessizce değişmemeli — kodu birleşik turda; BUGÜNKÜ davranışı sayılarla yaz).
(c) DEVİR POS (KTA-X, KTA-POS, KTA-POS2; S-D4A11-2 = A, S-KTAX-1 = A, S-KTAPOS-1 = B, S-KTAPOS-2 = A): K'de bankaya geçmemiş POS (fatura peşini, cari tahsilatı, kayıt tahsilatı, stok satışı) yeni yıla brüt + ters komisyon satırıyla; iz satırlarını (devir rolü 'pos') HER okuyucu süzüyor mu — ödemeler / stok hareketleri / POS satışları tablolarını okuyan BÜTÜN yollar `git grep` ile (Kasa, Banka, POS Mutabakatı, Tahsilat raporları, stok değerleme, Genel Bakış, mobil özet, yedek / geri yükleme, Devri Geri Al / Devri Yenile); kısmen taşınmış kayda iadenin üst sınırı kaydın bütünü (S-KTAPOS-1 = B) ve ret iletisi; dört uç durumun iletisi DEVİR NEDEN DURDU'nun dört alanıyla, 'bekletin' yalnız beklemenin devri gerçekten açtığı yerde; Devir Raporu'nun bekleyen POS bölümü = yeni yılın POS Mutabakatı; göç 67 yalnız ekleyici mi (2.5.1 dosyasında göç zinciri, NOT NULL DEFAULT, geri yükleme ve eski yedek).
(d) DEVİR İADE (KTA-IADE; S-DKD2-3 = A, S-KTAH-1 = A): devirden sonra geçen yılın faturasına iade — pencere, arşive salt okunur başvuru, açık kalem okuyucusu, devir planının iade kalemi; devirli Açık Faturalar'da açık iade belgesi; devirli = devirsiz (kart, bakiye, Açık Faturalar, Alacak Yaşlandırma, Cari Mizanı); d82'nin (BİLİNEN) KOMŞULARI: aynı kök başka belge türünde (alış iadesi, stoklu fatura, e-Belge numaralı fatura) ya da başka ekranda başka sayı üretiyor mu.
(e) KTA-2'NİN ÖBÜR YOLLARI (S-DKD2-1 = A, S-DKD2-2 = A, S-KTAH-2 = A): Devri Yenile POS izli dosyada (önceki çift ya da yenilenmiş çift — yarım durum yok); mahsuptan sonra değişmiş Aralık KDV'sinin devri durdurması ve iletisi (planın KDV okuması birleşik turda — BİLİNEN; ön denetimin bugünkü davranışını sayılarla yaz); devredilmiş yılda hareketi olan carinin silinmesi (yanıt kodu + gövde + veri tabanı — ders 3); 'Devir Denetimi Tutmadı' iletisinin 'Ne Oldu'su açık Türkçe mi.
(f) KTA-HAZIR (BM-D4C4-9 = A, KS36-2 = A): devirli dosyada Mahsup Et'in devir kalemiyle alış faturasını kapatması; bakiyesi 0 ama ≤ K hareketi olan carinin tür işareti ve tür değiştirme reddi; eski testin uyarlamasında (devir-d4a12-is5 5a) BEKLENTİ GEVŞEDİ mi (eski hâliyle yan yana); hız kuşkusu (devirli Cari Listesi, kuru koşu, takaslı devir — BM-KTAH-R (3)).
(g) KTB: Sırayla Mahsup Et (S-D4A8-2 = B + C) — ilk aydan sırayla, bir ay reddedilince durma ve ileti, kilit, iki kişi aynı anda, yarıda kesilme (kısmen yazılmış fişler), yetkisiz rol; Mutabakat'ın yeni denetimi — S7-B1'in A / B / C sınıfları DIŞINDA yanlış alarm (KTB'nin ölçtüğü dört veri türünün dışı: eski sürümlerin gerçek koduyla yazılmış kilitli dosyalar, Excel / Sheets kartları, POS iz satırları, devirli dosya, G1 sınıfı) ve kapı maliyeti (ailesi 'all' — tabanda sapma varken açılıştan sonraki İLK yazım tam kapıya düşüyor; 100 bin satırlık temiz veride süre, (k)'daki kurallarla); O2 testi gerçekten iki şirketi ayırt ediyor mu; TUR 11 kabulleri.
(h) G1 (S-DKA611-1 = A): 2.5.0'dan önce kilitlenmiş dönemde Kayıt Tarihi de yükleme günü de kilidin içinde olan Excel kartının ödenen kısmı cari tarafta yükleme gününde (Ana Defter ve 2.5.1 ile aynı); öbür alt sınıflar (Kayıt Tarihi içeride / yükleme dışarıda; ikisi de dışarıda; Kayıt Tarihi yüklemeden SONRA — S7B1-B = C, BİLİNEN SINIR) DEĞİŞMEDİ mi; seçenek yalnız gereken iki çağrıda mı (öbür çağıranlar `git grep`); devirli hâl, Kural Farkı Düzeltme ön izlemesi.
(i) TESTLER: yeni testler eski kodda beklenen nedenle kırmızı mı (ders 7, 38 — eski kopyaya yalnız yeni test girer, ders 51); ders 59 — her kabul testinin verisi olası yanlış yolları AYIRT EDİYOR mu ('hangi yanlış kod bu testi geçerdi?' — kendin yanıtla, geçeni sayılarla yaz); bilerek değiştirilen eski testlerde BEKLENTİ GEVŞEDİ mi; dosya silen / taşıyan / kilitleyen testler Windows'ta (ders 48 — O2 şirket klasörü siler; ZIP'in tar.exe yolu gerçekten ZIP'i açıp içeriği denetliyor mu, unzip ile aynı ölçütle mi; CIK'in iki düzeltmesi); dosya adları (ders 33); CI listesi (ders 37 — farka giren her uçtan uca senaryo ci.yml / release.yml / package.json listesinde mi, değilse adıyla CI DIŞI); kaynak tarayıcılar (ders 58).
(j) KÂHİN TARAFI (ders 34, 40): cari kâhin koşucusunun iade adımı (83887143b'nin farkı) programın bir yanlışını GİZLİYOR mu — koşucu iadenin ayrı kalemini kendi bulup kaydediyor; programın yanıtı kalemi vermeseydi koşucu ne yapardı; yapım aşaması listesinin 12 yeni kaydı (üç paket) gerçekten yukarıdaki bilinen sınıflar mı, kapanan 10 kayıt gerçekten kapandı mı (ana oturum `npm run test:kahin-cari` ve `npm run test:kahin-defter`'i s7-d'de iki TZ'da koştu — BM-S7D, çıkış 0; toptan YENİDEN KOŞMA; kuşkun bir kayda / sınıfa özgüyse onu dar betikle sına; çıkış 0 olmayan bir koşu görürsen fark yeni bulgudur).
(k) HIZ: değişen okuma yolları (Mutabakat Testi — S-KTB-1 = A ile kabul edilen düzeyin üstünde mi; devirli Cari Listesi; devir ön izlemesi ve kuru koşu; Açık Faturalar; Alacak Yaşlandırma; Ana Defter; POS Mutabakatı) — kötüleşme kuşkusu varsa 100 bin satırlık temiz veri `{SP}/temiz-100k` (OKUNUR, YAZILMAZ; kopyası kendi klasöründe, DİSKTE); ölçüm yalnız yük ≤ 2 iken, `flock -x -w 2400 {SP}/olcum.lock`; önce / sonra AYNI veri kopyasıyla (ders 15, 52, 53).
(l) ESKİ VERİ: 2.5.1'in gerçek koduyla üretilmiş dosya (kilitli dönem, Excel kartı, POS, iade, KDV mahsubu) bu sürüme açılınca: göç zinciri, Mutabakat, borç sırası, Açık Faturalar, devir ön izlemesi — sessiz para hareketi YOK mu (S-KTA2-1 = B'nin ilkesi).
(m) DENENMEYEN'LER (yukarıdaki D satırlarında 'DENENMEYEN' / 'DOĞRULANMADI' diye yazılanlardan programı etkileyenler — DENE): özellikle KTA-POS2'nin sürücüde ölçülemeyen kayıt / stok POS devri (programın dışa açık uçlarıyla), iki şirket (biri devirli öbürü devirsiz), Devri Geri Al sonrası uçtan uca, yetkisiz rol, kilit + 1 günü yazılan iade.
NE ARA: (1) DEVİRSİZ DOSYADA DAVRANIŞ DEĞİŞMEMELİ ((a)); (2) PARA / DEFTER ((b), (c), (d), (h)) — sayılarla; (3) DEVİR (POS, iade, Yenile, ön denetim, iletiler — DEVİR NEDEN DURDU'nun dört alanı, açık Türkçe, ekranın adlarıyla, iç kod / İngilizce / ISO tarih yok); (4) MUTABAKAT ve KAPI ((g)); (5) TESTLER ve KÂHİN TARAFI ((i), (j)); (6) KOMŞULAR (ders 10, 60): değişen ortak yardımcıları (borç sırası, açık kalem okuyucusu, iz satırı süzgeci, POS okuyucuları, KDV mahsup ucu, Mutabakat denetim listesi ve kapı ailesi, G1 seçeneği, göç 67) kullanan HER çağıran `git grep` ile; para çekirdeğine dokunduğu için mutabakat ve güvenilirlik testleri komşudur (ders 60) — ana oturum onları komşu taramasında koşuyor (tam test UTC, komşu İstanbul — BM-S7D); sen yalnız bir kuşkunu sınayan tek dosyayı / tek tohumu koş (`npm run test:mutabakat` / `test:guvenilirlik` varsayılanlarıyla uzun koşu YOK — onlar son adayda GitHub'da); (7) prensip §3 genel listesi: iki kişi aynı anda, yarıda kesilme, eski sürümden gelen veri, sıra değiştir, sil + aynı adla yeniden aç.
YÖNTEM: prensip §3 — her bulgu GERÇEK programda betikle zorla üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; gerçek dış servis YOK), çıktıda sayı; eski kod AYRI kopyada DİSKTE (`git worktree add --detach {SP}/{AD}/eski t252-s7-oncesi` → `ln -s {ANA}/node_modules {SP}/{AD}/eski/node_modules`; 2.5.1 için aynı düzenle `{SP}/{AD}/v251` etiket v2.5.1 — iki eski kopyayı aynı anda tutma, biri bitince `git worktree remove` zorlamasız; ders 23, 54; `git archive` KULLANMA — etiketler görünmez); test geçici dosyaları `TMPDIR={SP}/{AD}/tmp`; not defterin BENZERSİZ: `{SP}/{AD}/` (ders 25). BELLEK GRUBU (iş listesi D BM-ORTAM-OOM / -2): ana oturumun ve bütün ajanların süreçleri TEK bellek grubunu paylaşır (~13,7 GB) ve `/dev/shm` bu sınıra sayılır — `/dev/shm` KULLANILMAZ; ağır koşudan önce `free -g` ve `cat /proc/loadavg` okunur, kullanılabilir bellek 2 GB'ın altında ya da yük 4'ün üstündeyse ağır koşu BAŞLATILMAZ (tek seferlik bekle); öldürülen koşu ('Killed', sinyal 9) BELİRSİZ sayılır, yeniden koşulur (ders 2). Koşular `bash {SP}/yuk-kilit.sh timeout -k 5 <sn> <komut>` (ölçüm kilidini paylaşılan alır; çıkış 75 = bir ölçüm sürdü, sonra yeniden koş), ölçüm `flock -x -w 2400 {SP}/olcum.lock`; 30 dakikayı aşacak koşu ≤ 30 dk'lık parçalara bölünür (kullanıcı 02.12, AYNEN: "kapsayıcı kopmasına önlem olarak sen ve ajanlar 30 dakikayı geçecek testleri bölerek yapın"). Aynı makinede sürücü bakımı 8 ajanı ve ana oturumun sınama koşuları çalışıyor — yükü kendin artırma, ağır koşuları sırayla. `npm ci` YOK; tarayıcı `PLAYWRIGHT_BROWSERS_PATH={SP}/pw-1194`; ekran denemesinde tarayıcının saati sunucunun sahte saatiyle aynı güne alınır (ders 14). Tam `npm test` YOK. ANA OTURUMUN / CI'NİN KOŞULARI (kullanıcı 10.12.2026 ~16:29 UTC, AYNEN: "2 saattir ajan neyin kök nedenini arıyor bulamadı" — iş listesi D BM-S7B1-R): tam `npm test` (beş parça, UTC), iki TZ komşu taraması, ci.yml'nin ve CI dışı listenin BÜTÜN uçtan uca senaryoları (iki TZ), kâhin koşucuları, 100 bin satırlık önce / sonra hız ölçümü ve ekran yürüyüşü ana oturumda ve CI'de ZATEN koşuluyor (BM-S7D) — bunları toptan YENİDEN KOŞMA; yalnız bir kuşkuyu sınayan ya da bir bulguyu zorla üreten DAR betik / tek senaryo / tek test dosyası koş (bulgunun eski kodda durumu için de yalnız o betik). Zamanını farkı okumaya, `git grep` komşu taramasına ve bulguyu üretmeye ayır. `pkill` / `killall` / joker `rm` YOK; yalnız kendi tam yolun silinir (ders 36). GIT_DIR / GIT_WORK_TREE VERME (ders 54). Disk 5 GB'ın altına düşmez.
KESİNTİYE KARŞI (kullanıcı 02.12.2026, AYNEN: "ortam kopmasına karşı çalışacak ajanlar iş bitince hep yüklesin"; 03.12.2026, AYNEN: "oertam kopması tam bir baş belası, bu yüzden ajanların biten işleri hemen kaydetmesi çok önemli değil mi"): kapsayıcı DİSKİYLE birlikte yenilenebilir. Rapor taslağın `{DEVAM}/{AD}-rapor.md`, betiklerin ve ham çıktıların `docs/kanit/2026-12-10/{AD}/` altında; HER bölüm / bulgu biter bitmez yalnız bu yolları commit et (`git add <yol>`; `-A` / `-u` / `commit -a` YOK — ders 44) ve kendi yedek dalına gönder: `git push origin HEAD:refs/heads/claude/ajan-252-{AD}` (ağ hatasında 2 / 4 / 8 / 16 sn bekleyip en çok 4 kez; zorlama YOK). Programın ve testlerin dosyalarına commit YOK; çalışma dalına, master'a ve etiketlere PUSH YOK. Taslakta 'SÜREN KOŞU' satırı (koşu adı, başlangıç saati, çıktı yolu) koşu başlarken yazılır, bitince sonuçla değiştirilir. Commit iletisi sonunda TAM olarak şu iki satır (model adı HİÇBİR yerde yazılmaz):
  Co-Authored-By: Claude <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og
RAPOR (son iletin; aynı zamanda `{DEVAM}/{AD}-rapor.md`): her bulgu için sınıf (YÜKSEK / ORTA / DÜŞÜK), dosya:satır, betik yolu + çıktı (sayılarla), kök neden, eski kodda durum (GERİLEME mi, önceden var mı — t252-s7-oncesi ve v2.5.1), en küçük düzeltme önerisi ve hangi işe girmesi gerektiği (birleşik düzeltme turu / BİLİNEN SINIR / sonraki sürüm); para / kapama / defter kuralı gerekiyorsa 'KULLANICIYA SORULMALI' (iki seçenek + öneri + sayılar; uç durumsa 'Uç durum böyle kalsın (BİLİNEN SINIR)'); BAŞ MİMAR YORUMLARI (a)–(m)'nin her biri için bir satır (denendi / denenmedi + betik); sonra DOĞRULANMADI ve DENENMEYEN; 'SONRAKİ SÜRÜME' (programı / kullanıcıyı etkilemeyenler — 20.11 kuralı). Bulgu yoksa açıkça 'YÜKSEK / ORTA YOK'. Okuduğun dosyaların listesi (bağımsızlık denetimi için). Yedek dalının son commit'i (`git ls-remote origin claude/ajan-252-{AD}`).
"""

if __name__ == '__main__':
    yol = ANA + '/' + DEVAM + '/dk-s7-istem.txt'
    open(yol, 'w', encoding='utf-8').write(DK)
    print('yazıldı', yol, len(DK))
