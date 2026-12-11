#!/usr/bin/env python3
# 2.5.2 DALGA 2 TEK dar kontrol görev metni: dk-d2-istem.txt — fark t252-d2-oncesi..t252-d2-birlesim (belge dışı).
# KULLANICI KARARI S-LIMIT-2 = A (05.12.2026 17:16 UTC; KAYIT): DALGA 2 dar kontrolü; SÜRDÜRME PLANI 4. adım (iş listesi A); BM-SIRA-1 / BM-SIRA-2 (D).
# DALGA 2 = D5 TUR 3 (istemci) + D4a TUR 14 + D4c TUR 4; sınama ağacı t252-snm8 + t252-d4a14-uc + t252-d4c4-uc (= dalga2-sinama 09aa28eca) → aday t252-d2b.
# Kararlar AYNEN: devrin temel + kapsam kararları dk-d1-istem.txt'den (afaceb482; aşağıdaki NOT), kalanı 2.5.2 iş listesinden (C / D satırları ve A'nın SÜRDÜRME PLANI).
# Düzeltme ajanlarının görev metni / girdisi / raporu / tasarım notu / kanıtı, önceki dar kontrollerin raporları, KAYIT ve ana oturumun yeniden koşu kanıtı VERİLMEZ
# (prensip §3, §9). Ana oturum, 09.12.2026.
# Çalıştır (BİRLEŞİMDEN SONRA): python3 -I docs/devir/2.5.2-DEVAM/dk-d2-uret.py   (yerel etiketler t252-d2-oncesi = birleşimden önceki çalışma dalı ucu,
#           t252-d2-birlesim = birleşim commit'i; iş listesi D'de BM-D2-KABUL)
# NOT (09.12.2026): dk-d1'in çekim zinciri (d4c3 → … → d4a2) eski yerel etiketleri (t252-d4a2-uc … d4a8-uc, t252-d4a234-sinama1 …) ister; 05.12'deki kapsayıcı
# değişiminde o etiketler kayboldu (etiket defterinde yoklar). Zinciri sahte etiketle canlandırmak yerine devrin TEMEL kararları ve KAPSAM kararları, o zincirin
# 05.12'de ürettiği ve depoya giren dk-d1-istem.txt'den (commit afaceb482) AYNEN alınır; kalan her karar iş listesinden (2.5.2-IS-LISTESI.md) tek satır olarak.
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


TEMEL = _arasi('KULLANICI KARARLARI VE BAŞ MİMAR KARARLARI (AYNEN — devrin temel kararları):\n', '\nKAPSAM KARARLARI (AYNEN):\n')  # D4a TUR 2'nin karar bloğu + BM-SORU-1 + DEVİR NEDEN DURDU
assert TEMEL.count('\nDEVİR NEDEN DURDU (AYNEN): ') == 1 and 'BM-SORU-1 (kullanıcı AYNEN' in TEMEL, 'temel karar bloğu beklenen biçimde değil'
KAPSAM_D1 = _arasi('\nKAPSAM KARARLARI (AYNEN):\n', '\n(A) KİLİT AİLESİNİN KARARLARI (AYNEN, sırayla):\n')  # BM-SORU-11 / 12 / 18
assert KAPSAM_D1.count('\n') == 2 and 'BM-SORU-11 (' in KAPSAM_D1 and 'BM-SORU-18 (' in KAPSAM_D1, 'kapsam bloğu beklenen biçimde değil'
_IS_SATIR = set(IS2.split('\n'))
for _s in KAPSAM_D1.split('\n'):  # her satır iş listesinde bugün de AYNEN duruyor mu (05.12'den beri değişmedi mi)
    assert _s in _IS_SATIR, 'iş listesindeki satır değişmiş: ' + _s[:80]
# Kilit ailesi ve DALGA 1'in karar satırları (AYNEN, iş listesinden)
BM_SORU17 = tek('— BM-SORU-17 (kullanıcı AYNEN')
Q_K4B3 = '\n'.join(tek(f'- S-K4B3-{k} (SORULACAK') for k in (1, 2))
Q_K4B41 = tek('- S-K4B4-1 (YANITLANDI')
BM_SORU19 = tek('— BM-SORU-19 (kullanıcı AYNEN')
Q_KS36 = '\n'.join(tek(f'- KS36-{k} (SORULACAK') for k in (1, 2))
BM_D4C3_1 = tek('BM-D4C3-1 (D4c TUR 3 RAPORU')
BM_D5T2_1 = tek('BM-D5T2-1 (D5 TUR 2 RAPORU')
BM_DKA1213_1 = tek('UTC — BM-DKA1213-1 (')
BM_D4A13_1 = tek('UTC — BM-D4A13-1 (')

for _e in ('t252-d2-oncesi', 't252-d2-birlesim', 't252-d2b', 't252-snm8', 't252-d4a14-uc', 't252-d4c4-uc', 't252-d5t3-uc', 't252-d5t3-taban', 'v2.5.1'):
    assert subprocess.run(['git', '-C', ANA, 'rev-parse', '--verify', '-q', _e], capture_output=True).returncode == 0, 'etiket yok: ' + _e

_IS = IS2


def _blok(bas, son):
    i = _IS.find(bas); assert i >= 0 and _IS.find(bas, i + 1) < 0, bas
    j = _IS.find(son, i); assert j > i, son
    return _IS[i:j].strip()


# DALGA 2'nin kapsam kararları (AYNEN)
BM_D5T3_1 = tek('— BM-D5T3-1 (D5 TUR 3 RAPORU')
Q_DKK4A1 = tek('- S-DKK4A-1 (')
Q_D4A82 = tek('- S-D4A8-2 (')
Q_D4A11 = '\n'.join(tek(f'- S-D4A11-{k} (') for k in (1, 2, 3))
Q_DKA611 = tek('- S-DKA611-1 (')
# DALGA 1 dar kontrolünün sonucu ve kullanıcı kararı (AYNEN)
BM_DKD1_1 = tek('— BM-DKD1-1 (')
Q_DKD1 = tek('- S-DKD1-1 (')
BM_SORU20 = tek('— BM-SORU-20 (kullanıcı AYNEN')
BM_HIZ_D1 = tek('— BM-HIZ-D1 (')
# DALGA 2 raporlarının baş mimar kararları ve bu dalganın düzeni (AYNEN)
BM_D4C4_SINIR = tek('— BM-D4C4-SINIR (')
BM_D4A14_1 = tek('— BM-D4A14-1 (')
SURDURME = _blok('### SÜRDÜRME PLANI', 'DURUM ÖZETİ — DALGA 2')
BM_KTA_1 = tek('— BM-KTA-1 (')
BM_SIRA_1 = tek('— BM-SIRA-1 (')
BM_SIRA_2 = tek('— BM-SIRA-2 (')
BM_D2_KABUL = tek('— BM-D2-KABUL (')
BM_HIZ_D2 = tek('— BM-HIZ-D2 (')
BM_EKRAN_D2 = tek('— BM-EKRAN-D2 (')

AD = 'dk-d2'
ARALIK = 't252-d2-oncesi..t252-d2-birlesim'
YASAK = ("düzeltme ajanlarının görev metinleri, üreticileri, raporları ve tasarım notları (`docs/devir/2.5.2-DEVAM/d4*`, `d5*`, `kta*`, `kilit*`, `hiz*`, `kc3*`, `surdurme*`, "
         "`docs/devir/2.5.1-DEVAM/**`), dar kontrollerin görev metinleri ve raporları (`docs/devir/2.5.2-DEVAM/dk-*` — bu dosya dahil), kanıtları (`docs/kanit/2026-12-0*/` altında "
         "`d4*`, `d5*`, `kilit*`, `hiz*`, `kc3*`, `kta*`, `dy*` — farkta da görünürler, AÇMA), ana oturumun yeniden koşu ve ölçüm kanıtı (`docs/kanit/2026-12-0*/ana-*`, yedek dalı "
         "`claude/ajan-252-ana`, `/dev/shm/ana-yedek/**`, `/dev/shm/r-*.md`, `/tmp/claude-0/s/**`) ve not defteri (`" + SP + "/ana-*/`, `" + SP + "/k252-*/`, `" + SP + "/d4*/`, `"
         + SP + "/d5*/`, `" + SP + "/kilit*/`, `" + SP + "/kta*/`, `" + SP + "/kc3*/`); süren ajanların çalışma ağaçları ve kopyaları (`" + ANA + "/.claude/worktrees/**`, "
         "`/dev/shm/kta*`, `/dev/shm/kc37*`, `/dev/shm/d2*` — gelecek turların kodu ya da ana oturumun ağacı, bu farkın parçası DEĞİL); iş listesinin KAYIT dosyası; `docs/erp/BILANCO.md`. "
         "KÂHİN: bu farkta kâhin DEĞİŞMEDİ; kâhin koşucularını (`npm run test:kahin-cari`, `npm run test:kahin-defter`, `test/bagimsiz/muhasebe-surucu/**`) koşabilirsin, kâhin model kodunu "
         "okumana gerek yok (aynı anda süren kâhin bakımı 37'nin işi)")

DK = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin — 2.5.2 DALGA 2 BİRLEŞİMİ (TEK dar kontrol — kullanıcı kararı S-LIMIT-2 = A; para çekirdeğine dokunur; eforun high): DEVİR EKRANI (D5 TUR 3 — yalnız istemci: Devri Yenile'nin durum alanı, ilk şirkette (001) yeniden başlatma bekleyişi, açılış bildirimi, kılavuzun Yıl Sonu Devri bölümü ve PDF'i), DEVİR CARİ / PARA ÇEKİRDEĞİ (D4a TUR 14 — K'den önceki taksitli faturaya K'den sonra devirden önce kilitsiz yazılan iadenin devri; devirli Alacak Yaşlandırma'da devir kaleminin asıl hareket günü) ve DEVİR ÖN DENETİMİ / İLETİLER / SIFIRLAMA / KDV (D4c TUR 4 — Kural Farkı Düzeltme Fişinden sonra devir, Devri Yenile takas kesilmesinin iletileri, devirli dosyada Şirket Verisini Sıfırla'nın kilit yanıtı, ön denetimin kilit cümlesinin Dönem Kilidi ile tek yerden gelmesi, Kasa ve Genel Bakış 'Bugün' göstergesi, KDV Mahsup Fişi'nin önceki yıl mahsupsuz ay alanı ve devredilmiş aya mahsup reddi, çakışma iletisinde cari adı + belge no); yalnız HATA ararsın, düzeltme / commit / push YAPMAZSIN, çalışma ağacının izlenen dosyalarına dokunmazsın. Yanıtın Türkçe. Kendi arka plan işin sürerken rapor vermeden BİTİRME — uzun koşuyu arka planda başlattıysan bitişini ön planda bekle (`timeout 580 tail --pid=<pid> -f /dev/null`).

ÖNCE oku: `CLAUDE.md` (anayasa, test kuralı, dersler 1–60, DEVİR NEDEN DURDU), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (TAMAMI — §3 senin kuralların), `docs/devir/DEVIR-PLANI.md` (plan — devrin ne yapması gerektiği). OKUMA (bağımsızlık — prensip §3; yalnız farkı, kararları, planı ve programın kendisini kullan): {YASAK}.
KAPSAM (DURMA KURALI — yalnız bu fark): depo {ANA}; kendi ağacında `git reset --hard t252-d2-birlesim` ve `git log --oneline -1` ile doğrula; `git diff {ARALIK} -- . ':!docs'` — çalışma dalına TEK birleşimle giren aday t252-d2b (= çalışma dalı + sınama ağacı t252-snm8 + t252-d4a14-uc + t252-d4c4-uc, çakışmasız) + birleşimde eklenen CI listesi (üç D5 TUR 3 senaryosu — ci.yml / release.yml / package.json; BM-D5T3-1 (7)). Farkın parçaları (her birinin kendi ucuyla ayrı da bakabilirsin): (A) D5 TUR 3 — `git diff t252-d5t3-taban..t252-d5t3-uc` (istemci + uçtan uca senaryolar + kılavuz); (B) D4a TUR 14 — `git diff t252-snm8..t252-d4a14-uc`; (C) D4c TUR 4 — `git diff t252-snm8..t252-d4c4-uc`. ÖNEMLİ: bu birleşim güncellemeyle BÜTÜN müşterilere gider — DEVİRSİZ dosyada sayılar ve sayfa yapısı eskiyle birebir olmalı (en yüksek öncelik orası); kullanıcılar bugün 2.5.1 kullanıyor.
KULLANICI KARARLARI VE BAŞ MİMAR KARARLARI (AYNEN — devrin temel kararları):
{TEMEL}
KAPSAM KARARLARI (AYNEN):
{KAPSAM_D1}
DALGA 2'NİN KAPSAMINI VEREN KARARLAR (AYNEN, sırayla):
{Q_DKK4A1}
{Q_D4A82}
{Q_D4A11}
{Q_DKA611}
{BM_DKA1213_1}
{BM_D4A13_1}
{BM_D4C3_1}
{BM_D5T2_1}
{BM_D5T3_1}
KİLİT AİLESİNDEN BU FARKA DOKUNANLAR (AYNEN):
{Q_K4B3}
{BM_SORU17}
KULLANICI KARARI (S-K4B4-1 = A): {Q_K4B41}
{BM_SORU19}
{Q_KS36}
DALGA 1 DAR KONTROLÜNÜN SONUCU VE KULLANICI KARARI (AYNEN):
{BM_DKD1_1}
{Q_DKD1}
{BM_SORU20}
{BM_HIZ_D1}
DALGA 2 RAPORLARININ BAŞ MİMAR KARARLARI VE BU DALGANIN DÜZENİ (AYNEN):
{BM_D4C4_SINIR}
{BM_D4A14_1}
{SURDURME}
{BM_KTA_1}
{BM_SIRA_1}
{BM_SIRA_2}
BU BİRLEŞİMİN KABULÜ (2.5.2, AYNEN — ana oturumun yeniden koşusu, hız kabul ölçümü, ekran yürüyüşü ve kâhin karşılaştırması; kanıt VERİLMEZ, sayılar karar metnindedir):
{BM_D2_KABUL}
{BM_HIZ_D2}
{BM_EKRAN_D2}
{KURALLAR_KULLANICI}
KULLANICI (03.12.2026 ~09:40 UTC, AYNEN): "BİZ ŞUAN 2.5.1 SÜRÜMÜNÜ KULLANIYORUZ"; (04.12.2026 19:04 UTC, AYNEN): "2.5.1 son sürüm" — eski veri denemesi 2.5.1'in GERÇEK koduyla (etiket v2.5.1, ayrı seyrek kopya, programı çalıştırıp API'sinden girerek) üretilmiş veride yapılır; elle yazılmış veri yalnız ek denetimdir.
BİLİNEN — BULGU SAYMA (SÜRDÜRME PLANI 5. ve 6. adım — kodlanıyor ya da sırada): K'de bankaya geçmemiş POS satışının devri durdurması ('pos-bekleyen'); devirli dosyada açılışsız carinin türünün değişebilmesi (KS36-2); devirli dosyada Mahsup Et'in devir kalemiyle alış faturasını kapatmaması (İş 9); devirli dosyada K'de açık iade belgesinin Açık Faturalar'dan düşmesi (İş 3); 2.4.9 kilidinin içindeki Excel kartının 'ikisi de içeride' alt sınıfı (G1); 'Devir Denetimi Tutmadı' iletisinin teknik cümlesi (B1'in DEVİR NEDEN DURDU yarısı); 'Sırayla Mahsup Et' düğmesinin olmaması; Mutabakat'ta kilit anı cari denetiminin olmaması; iki şirket sınaması; TUR 11 (a)(b) kabulleri. AMA aynı kökten BAŞKA bir çıkmaz (başka belge türü, başka ekran, başka sayı) YENİ bulgudur — sayılarla yaz.
BAŞ MİMAR YORUMLARI (DEĞERLENDİR — karar metnine uyuyor mu; uymuyorsa ya da iki okuma çıkıyorsa raporda 'KULLANICIYA SORULMALI'):
(a) DEVİRSİZ DOSYA: farkın değiştirdiği her yolu `git diff` + `git grep` ile bul (ders 10) — Alacak Yaşlandırma, Kasa ve Genel Bakış 'Bugün', KDV Özeti / KDV Mahsup Fişi ön izleme yanıtı ve penceresi, Şirket Verisini Sıfırla yanıtı ve denetim kaydı, Dönem Kilidi iletileri ve ipucu, Devri Yenile / devir ön denetimi iletileri, şirketler ekranı ve açılış bildirimi; her biri için DEVİRSİZ dosyada t252-d2-oncesi ↔ birleşim aynı mı (iki TZ; ders 13, 22); fark varsa hangi karar metni onu istiyor.
(b) 'BUGÜN' GÖSTERGESİ (D4c — K1): devir açılışını saymayan süzgeç, 1 Ocak'ta yapılmış GERÇEK bir nakit girişini / çıkışını (devir dışı tahsilat, ödeme, virman) da süzüyor mu; devirli dosyanın başka günleri; devirsiz dosyada 1 Ocak; Genel Bakış ile Kasa aynı sayıyı mı veriyor; mobil özet aynı sayıyı mı okuyor.
(c) ŞİRKET VERİSİNİ SIFIRLA (D4c — F): devirli dosyada kilit devir tabanına iner, kaldırılmaz; iki kip (hareketler / hepsi); zorunlu yedekten geri yükleme; sıfırlamadan sonra Devri Geri Al / Devri Yenile; yetkisiz rol; iki şirket (öbürünün kilidi / verisi değişmiyor mu).
(d) KDV (D4c — S-D4A8-2 = B + C, BM-D5T2-1): devredilmiş aya (≤ devir tabanı) mahsup sunucuda REDDEDİLİYOR mu (yanıt kodu + gövde + veri tabanında fiş YOK — ders 3) ve ekranda düğme pasif + görünür neden mi; K'den sonraki aya mahsup bugünkü gibi mi; önceki yıl mahsupsuz ay cümlesi YALNIZ devirli dosyada ve öyle ay varken mi; arşiv dosyası açıkken; ders 57 (yeni cümlenin yazı ailesi / punto komşularıyla).
(e) KİLİT CÜMLESİ TEK YERDEN (D4c — K; S-DKK4A-1 = A): ön denetimin kilit cümlesi ile Dönem Kilidi'nin Kilit Koy / Kilidi Kaldır reddi her kilit yerinde (iki fişin önünde / arasında / ardında / fiş gününde) × bir ve iki etkin fiş × iki TZ × 2.5.1 verisi AYNI mı; Dönem Kilidi iletileri eskiyle bayt bayt aynı mı.
(f) KURAL FARKI FİŞİNDEN SONRA DEVİR (D4c — B1; BM-D4A13-1 (3)): 2.4.9'da kilitlenip sonra Excel kartı yüklenmiş dosyada fiş → devir 'done', yeni yılın Mutabakat'ı yeşil, devirli = devirsiz (519 / 120 / Cari Mizanı); değişmezler artık karma yevmiyeyi okuyor — dosya GERÇEKTEN tutarsızken denetim hâlâ kırmızı veriyor mu (gevşeme yok mu); fişi yanlış alt hesaba bağlayan durum.
(g) DEVRİ YENİLE TAKAS KESİLMESİ (D4c — N): kesinti sonrası ya önceki çift ya yenilenmiş çift (yarım durum YOK); 'Devir Dosyası Kullanımda' ile 'Yenileme Yerine Konurken Kesildi' doğru durumda mı; 001'de bekleyen başka hazırlık; donmuş saatte iki ardışık yenileme; gerçek kilitli dosya Windows'ta (ders 48 — burada benzetim, gerçek Windows CI'de; DOĞRULANMADI yaz).
(h) İADE + DEVİR (D4a — İş 2; S-K4B3-2 = B, S-K4B4-1 = A): K'den önceki taksitli faturaya K'den sonra devirden önce kilitsiz yazılan iade → devir 'done', kart / bakiye / tek borç sırası / Açık Faturalar / Alacak Yaşlandırma devirli = devirsiz; aynı durumda kilit VARKEN yazılmış iade; iki iade; iade Düzenle; iade + kısmi tahsilat; 2.5.1'in GERÇEK koduyla üretilmiş veri.
(i) DEVİRLİ YAŞLANDIRMA (D4a — İş S; S-D4A11-3 = A): devir kalemi (Borç Yaz / Alacak Yaz / Cari Kalemi) asıl hareket gününden, fatura kalemi vadesinden; vadesiz kalem; Excel / tablo kalemi; toplam ve Toplam Gecikmiş devirli = devirsiz; dilim sınırları (30 / 60 / 90 gün tam sınırda), ayın 1'i / yıl sonu (ders 13).
(j) DEVİR EKRANI (D5 TUR 3): Devri Yenile durum alanı, 001'de yeniden başlatma bekleyişi, açılış bildirimi — insan hızı + gerçek tıklama + Tab (ders 12); her ileti DEVİR NEDEN DURDU'nun dört alanıyla, açık Türkçe, ekranın adlarıyla, iç kod / İngilizce / ISO tarih yok; 'nereye' gerçekten açılabilen ekran mı; görünüm komşularıyla aynı mı (ders 57); yazım düzeni; yönetici olmayan rol bu ekranları / bildirimi görüyor mu; kılavuz PDF'i kaynakla aynı (ders 42).
(k) DOĞRULANMADI ÜÇÜ (BM-SIRA-2 — BETİKLE SINA): (1) Devri Yenile'nin (kuru koşu) mutabakat karşılaştırması denetimleri ADA göre eşliyor — yenilemeden sonra kötüleşen (yeşilden kırmızıya dönen ya da sayısı artan) bir denetim gözden kaçıyor mu: kötüleşen bir denetim kurup dene; (2) Devri Yenile'nin yeni yıl dosyasında 'arşiv = açılış' eşitliği koşuluyor mu: yenilemede arşivin kapanışı ile yeni yılın açılışı ayrışan bir durum kurup dene; (3) muhasebe kâhininin s172 ve g16 senaryolarındaki gecikmiş borç beklentisi ile programın değeri (kâhin koşucusu çıktısından) — fark varsa karar metniyle (S-DKD1-1 = A: Mahsup Et'ten doğan Verilen Avans gecikmişe GİRER) hangisi uyuyor. Üretilirse sayılarla; BM-SORU-20 gereği ana oturum kullanıcıya yeni tur sorar.
(l) DENENMEYEN'LER (BM-DKD1-1 (5) — DENE): Devri Yenile kesintisi; iki şirket (biri devirli, öbürü devirsiz — öbürünün verisi ve kilidi değişmiyor mu); Geri Al sonrası uçtan uca (sayılar devirden önceki ile aynı); yetkisiz rol (Devri Yenile / Geri Al / Sıfırla); 2.5.1 verisi; kilit + 1 günü yazılan iade; aynı faturaya iki iade.
(m) HIZ: değişen okuma yolları (Alacak Yaşlandırma, Kasa / Genel Bakış 'Bugün', KDV ön izleme, devir ön izleme) — kabul ölçümünün sayıları karar metninde; kötüleşme kuşkusu varsa 100 bin satırlık temiz veri `{SP}/temiz-100k` (OKUNUR, YAZILMAZ; kopyası kendi klasöründe, bellekte); ölçüm yalnız yük ≤ 2 iken, `flock -x -w 2400 {SP}/olcum.lock`.
NE ARA: (1) DEVİRSİZ DOSYADA DAVRANIŞ DEĞİŞMEMELİ ((a)); (2) PARA / DEFTER ((b), (f), (h), (i)) — sayılarla; (3) DEVRİ YENİLE ve SIFIRLAMA ((c), (g)); (4) DEVİR NEDEN DURDU ve ekran ((d), (j)); (5) DOĞRULANMADI üçü ve DENENMEYEN'ler ((k), (l)); (6) KOMŞULAR (ders 10): değişen ortak yardımcıları (kilit cümlesi, tek borç sırası / iade ↔ kart bağı, yaşlandırma dilimi, 'Bugün' sorguları, devir değişmezleri, devir dosya çifti takası, sıfırlama, yedek / geri yükleme, mobil özet) kullanan HER çağıran `git grep` ile; (7) TESTLER: yeni testler eski kodda beklenen nedenle kırmızı mı (ders 38), mutasyonda rastlantıyla geçen test, yaşayan mutant (bilinen: D4a TUR 14'ün MS1'i — fatura kalemi yaşlandırmada atlama kümesinde, eşdeğer sayıldı; DEĞERLENDİR); ders 59 — her kabul testinin verisi olası yanlış yolları AYIRT EDİYOR mu ('hangi yanlış kod bu testi geçerdi?' — kendin yanıtla, geçeni sayılarla yaz); bilerek değiştirilen komşu testlerde BEKLENTİ GEVŞEDİ mi (eski hâliyle yan yana); ders 39, 34; Windows'ta dosya taşıyan / kilitleyen test (ders 48); dosya adları (ders 33); yeni uçtan uca senaryoların CI listesinde olup olmadığı (ders 37 — CI dışı kalanlar adıyla); (8) prensip §3 genel listesi: iki kişi aynı anda, yarıda kesilme, eski sürümden gelen veri.
YÖNTEM: prensip §3 — her bulgu GERÇEK programda betikle zorla üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; gerçek dış servis YOK), çıktıda sayı; eski kod AYRI SEYREK kopyada (/dev/shm bellektir: `git worktree add --detach --no-checkout /dev/shm/{AD}-eski t252-d2-oncesi` → `git -C <yer> sparse-checkout set server client test tools package.json package-lock.json .github .claude docs` → `git -C <yer> checkout` → `ln -s {ANA}/node_modules <yer>/node_modules`; 2.5.1 için aynı düzenle `/dev/shm/{AD}-v251` etiket v2.5.1 — iki eski kopyayı aynı anda tutma (bellek), biri bitince `git worktree remove` zorlamasız; ders 23, 54; kaynak tarayan testler `.github`, `.claude` ve `docs` ister); test geçici dosyaları `TMPDIR=/dev/shm/{AD}-tmp`; not defterin BENZERSİZ: `{SP}/{AD}/` (ders 25). Koşular `bash {SP}/yuk-kilit.sh timeout -k 5 <sn> <komut>` (kibar paylaşılan ölçüm kilidi; çıkış 75 = bir ölçüm sürdü, sonra yeniden koş), ölçüm `flock -x -w 2400 {SP}/olcum.lock` aynı kilit; önce `cat /proc/loadavg` ve `free -g`, yük 4'ün üstündeyse ya da kullanılabilir bellek 2 GB'ın altındaysa tek seferlik bekle; 30 dakikayı aşacak koşu ≤ 30 dk'lık parçalara bölünür (kullanıcı 02.12, AYNEN: "kapsayıcı kopmasına önlem olarak sen ve ajanlar 30 dakikayı geçecek testleri bölerek yapın"). Aynı makinede üç ajan daha çalışıyor (iki kod ajanı ve kâhin bakımı) — yükü kendin artırma, ağır koşuları sırayla. `npm ci` YOK; tarayıcı `PLAYWRIGHT_BROWSERS_PATH={SP}/pw-1194`; ekran denemesinde tarayıcının saati sunucunun sahte saatiyle aynı güne alınır (ders 14). Tam `npm test` YOK. `pkill` / `killall` / joker `rm` YOK; yalnız kendi tam yolun silinir (ders 36). GIT_DIR / GIT_WORK_TREE VERME (ders 54). Disk 5 GB'ın altına düşmez; büyük veri yalnız /dev/shm'de. KESİNTİYE KARŞI: kapsayıcı yenilenirse arka plan işleri ve /dev/shm silinir — rapor taslağının her bölümü biter bitmez not defterindeki klasörüne (`{SP}/{AD}/rapor-taslak.md`) yazılır; betiklerin de orada.
RAPOR (son iletin): her bulgu için sınıf (YÜKSEK / ORTA / DÜŞÜK), dosya:satır, betik yolu + çıktı (sayılarla), kök neden, eski kodda durum (GERİLEME mi, önceden var mı), en küçük düzeltme önerisi ve hangi işe girmesi gerektiği (SÜRDÜRME PLANI 5. adımın kalanı — KTA-2 / 6. adım Tur B / BİLİNEN SINIR); para / kapama / defter kuralı gerekiyorsa 'KULLANICIYA SORULMALI' (iki seçenek + öneri + sayılar; uç durumsa 'Uç durum böyle kalsın (BİLİNEN SINIR)'); (k)'nın üç maddesi ayrı ayrı (üretildi / üretilmedi + betik); sonra DOĞRULANMADI ve DENENMEYEN; 'SONRAKİ SÜRÜME' (programı / kullanıcıyı etkilemeyenler — 20.11 kuralı). Bulgu yoksa açıkça 'YÜKSEK / ORTA YOK'. Okuduğun dosyaların listesi (bağımsızlık denetimi için). Betiklerini ve ham çıktılarını not defterinde bırak (ana oturum yeniden üretir).
"""

if __name__ == '__main__':
    yol = ANA + '/' + DEVAM + '/dk-d2-istem.txt'
    open(yol, 'w', encoding='utf-8').write(DK)
    print('yazıldı', yol, len(DK))
