#!/usr/bin/env python3
# 2.5.2 DALGA 1 TEK dar kontrol görev metni: dk-d1-istem.txt — fark t252-d1-oncesi..t252-d1-birlesim (belge dışı).
# KULLANICI KARARI BM-SORU-18 (S-LIMIT-1 = A): "DALGA 1 = kilit 4b-2 / 4b-3 / 4b-4 + D4c TUR 2 / TUR 3 + D5 TUR 2 + KC-36 TEK dar kontrol (birleşimden sonra)".
# BAŞ MİMAR KARARI (iş listesi D, BM-D1-KABUL): HIZ H1 (BAĞIMLILIK 20) de aynı sınama ağacında ve aynı birleşimde çalışma dalına giriyor — her fark dar kontrolden
# geçer (prensip), bu yüzden H1 farkı da bu dalgaya alındı (ayrı dar kontrol açmak limit harcar).
# Kararlar 2.5.2 iş listesinden AYNEN (d4c3-uret.py'nin çekim bölümü — d5t2 / d4c2 / d4a13 / … zinciri — AYNEN + bu farka özgü D / C satırları).
# Düzeltme ajanlarının görev metni / girdisi / raporu / tasarım notu / kanıtı, önceki dar kontrollerin raporları ve ana oturumun yeniden koşu kanıtı VERİLMEZ
# (prensip §3, §9). Ana oturum, 05.12.2026.
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/dk-d1-uret.py   (ÖNCE: yerel etiketler t252-d1-oncesi = birleşimden önceki çalışma dalı ucu, t252-d1-birlesim =
#           birleşim commit'i, t252-snm7 = sınama ağacı; iş listesi D'de BM-D1-KABUL)
import subprocess
ANA = '/home/user/ofis---y-netimi'
_d = open(ANA + '/docs/devir/2.5.2-DEVAM/d4c3-uret.py', encoding='utf-8').read()
_son = 'D4C3 = f"""'
assert _d.count(_son) == 1, 'd4c3 çekim bölümü bulunamadı'
exec(_d[:_d.index(_son)])  # tek, KARARLAR_D4A2, BM_SORU1, NEDEN, WA_252, YER_252, BM_D5_1, BM_SORU11/12, BM_D4C2_0/1, BM_DKA1213_1, BM_A12D5_EKRAN_1, BM_D4A13_1, BM_K4B3_1, BM_KC36_1, KURALLAR_KULLANICI, SP, DEVAM …

for _e in ('t252-d1-oncesi', 't252-d1-birlesim', 't252-snm7', 't252-k4b2-uc', 't252-k4b3-uc', 't252-k4b4-uc', 't252-d4c2-uc', 't252-d4c3-uc', 't252-d5t2-uc', 't252-kc36-uc',
           't252-hiz20-uc', 'v2.5.1'):
    assert subprocess.run(['git', '-C', ANA, 'rev-parse', '--verify', '-q', _e], capture_output=True).returncode == 0, 'etiket yok: ' + _e

# Kilit ailesi (AYNEN)
K_KS35 = tek('S-KS35 (kullanıcı AYNEN: "ÖNERİLERİNİ UYGULA"')
BM_SORU8 = tek('BM-SORU-8 (kullanıcı AYNEN')
BM_SORU15 = tek('/ BM-SORU-15 (kullanıcı AYNEN')
BM_SORU17 = tek('— BM-SORU-17 (kullanıcı AYNEN')
Q_K4B2 = '\n'.join(tek(f'- S-K4B2-{k} (SORULACAK') for k in (1, 2, 3, 4))
Q_K4B3 = '\n'.join(tek(f'- S-K4B3-{k} (SORULACAK') for k in (1, 2))
Q_KS352 = tek('- S-KS35-2 (SORULACAK')
Q_K4B41 = tek('- S-K4B4-1 (YANITLANDI')
BM_SORU19 = tek('— BM-SORU-19 (kullanıcı AYNEN')
BM_K4A_2 = tek('BM-K4A-2 (KİLİT 4a AKIŞ')
BM_K4B2_0 = tek('BM-K4B2-0 (KİLİT TUR 4b-2 GÖREV METNİNİN OKUMASI')
BM_K4B2_1 = tek('BM-K4B2-1 (KİLİT 4b-2 RAPORU')
BM_K4B3_0 = tek('BM-K4B3-0 (KİLİT TUR 4b-3 GÖREV METNİ')
BM_MZ4B3_1 = tek('BM-MZ4B3-1 (ana oturum')
BM_K4B4_0 = tek('BM-K4B4-0 (KİLİT TUR 4b-4 GÖREV METNİ')
BM_K4B4_1 = tek('BM-K4B4-1 (KİLİT 4b-4 RAPORU')
# D4c / D5 (AYNEN)
S_YEN_1 = tek('- S-YEN-1 (SORULACAK')
BM_D4C3_0 = tek('BM-D4C3-0 (D4c TUR 3 BAŞLATMA')
BM_D4C3_1 = tek('BM-D4C3-1 (D4c TUR 3 RAPORU')
BM_D5T2_1 = tek('BM-D5T2-1 (D5 TUR 2 RAPORU')
# KC-36 ve HIZ H1 (AYNEN)
Q_KS36 = '\n'.join(tek(f'- KS36-{k} (SORULACAK') for k in (1, 2))
BM_HIZ20_0 = tek('BM-HIZ20-0 (')
BM_HIZ20_1 = tek('BM-HIZ20-1 (HIZ H1 RAPORU')
BM_SORU16 = tek('— BM-SORU-16 (kullanıcı AYNEN')
BM_SORU18 = tek('— BM-SORU-18 (kullanıcı AYNEN')
# Bu birleşimin kabulü (ana oturum — sayılar karar metninde)
BM_D1_KABUL = tek('BM-D1-KABUL (')

AD = 'dk-d1'
ARALIK = 't252-d1-oncesi..t252-d1-birlesim'
YASAK = ("düzeltme ajanlarının görev metinleri, üreticileri, raporları ve tasarım notları (`docs/devir/2.5.2-DEVAM/d4*`, `d5*`, `dv-*`, `dy*`, `kilit*`, `hiz20*`, `kc36-uret.py`, "
         "`kc36-istem.txt`, `docs/devir/2.5.1-DEVAM/**`), dar kontrollerin görev metinleri ve raporları (`docs/devir/2.5.2-DEVAM/dk-*` — bu dosya dahil), kanıtları (`docs/kanit/2026-12-0*/` altında "
         "`d4*`, `d5*`, `kilit*`, `hiz*`, `kc36*`, `dy*` — farkta da görünürler, AÇMA), ana oturumun yeniden koşu ve ölçüm kanıtı (`docs/kanit/2026-12-0*/ana-*`) ve not defteri (`" + SP + "/ana-*/`, `"
         + SP + "/k252-*/`, `" + SP + "/d4*/`, `" + SP + "/d5*/`, `" + SP + "/kilit*/`, `" + SP + "/dy*/`); süren ajanların çalışma ağaçları ve kopyaları (`" + ANA + "/.claude/worktrees/**`, "
         "`/dev/shm/d5t3-*`, `/dev/shm/ana-*` — gelecek turların kodu ya da ana oturumun ağacı, bu farkın parçası DEĞİL); iş listesinin KAYIT dosyası; `docs/erp/BILANCO.md`. KÂHİN: kâhin model "
         "kodunu (`test/bagimsiz/**`) YALNIZ (F) KC-36 incelemesi için okuyabilirsin — kâhinin karar girdisi `docs/devir/2.5.2-DEVAM/kc36-kararlar.md` (ana oturumun yazdığı, kullanıcı "
         "kararlarından); kâhin koşucularını (`npm run test:kahin-cari`, `npm run test:kahin-defter`, `test/bagimsiz/muhasebe-surucu/**`) koşabilirsin")
DK = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin — 2.5.2 DALGA 1 BİRLEŞİMİ (TEK dar kontrol — kullanıcı kararı BM-SORU-18; para çekirdeğine dokunur; eforun high): DÖNEM KİLİDİ (KİLİT 4b-2 / 4b-3 / 4b-4 — kilitli döneme ait faturaya kilitten sonra yazılan iade ve mahsup, kart küçülmesi, gecikmiş borç, 2.5.1 verisi), DEVRİ YENİLE (D4c TUR 2 / TUR 3 — 001 dahil, Geri Al düzeltmeleri, devirli = devirsiz ekranlar), DEVİR EKRANI (D5 TUR 2 — Devri Yenile ekranı, sıra / ileti düzeltmeleri), KÂHİN BAKIMI (KC-36 — cari kâhini 36 + muhasebe kâhini 16 ve köprüler) ve HIZ H1 (devir ön izlemesinin ve takaslı devrin ana iş parçacığını durduran aşamaları); yalnız HATA ararsın, düzeltme / commit / push YAPMAZSIN, çalışma ağacının izlenen dosyalarına dokunmazsın. Yanıtın Türkçe. Kendi arka plan işin sürerken rapor vermeden BİTİRME — uzun koşuyu arka planda başlattıysan bitişini ön planda bekle (`timeout 580 tail --pid=<pid> -f /dev/null`).

ÖNCE oku: `CLAUDE.md` (anayasa, test kuralı, dersler 1–59, DEVİR NEDEN DURDU), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (TAMAMI — §3 senin kuralların), `docs/devir/DEVIR-PLANI.md` (plan — devrin ne yapması gerektiği). OKUMA (bağımsızlık — prensip §3; yalnız farkı, kararları, planı ve programın kendisini kullan): {YASAK}.
KAPSAM (DURMA KURALI — yalnız bu fark): depo {ANA}; kendi ağacında `git reset --hard t252-d1-birlesim` ve `git log --oneline -1` ile doğrula; `git diff {ARALIK} -- . ':!docs'` — çalışma dalına TEK birleşimle giren sınama ağacı t252-snm7 (çakışmasız). Farkın parçaları (her birinin kendi ucuyla ayrı da bakabilirsin: `git diff <taban>..<uç>`): (A) KİLİT 4b-2 (uç t252-k4b2-uc), 4b-3 (t252-k4b3-uc), 4b-4 (t252-k4b4-uc) — sunucu, mutabakat modeli ve testler; (B) D4c TUR 2 (t252-d4c2-uc) ve TUR 3 (t252-d4c3-uc) — sunucu: Devri Yenile (001 dahil, yeniden başlatmayla), Geri Al düzeltmeleri, devirli dosyada Açık Faturalar / Genel Bakış / Şirketler Özeti; TUR 3'ün sınır dışı iki komşu testinin bilerek değişen yaması; (C) D5 TUR 2 (t252-d5t2-uc) — yalnız istemci: Devri Yenile ekranı ve D5 TUR 1 dar kontrolünün ekran bulguları; (D) KC-36 (t252-kc36-uc) — kâhinler ve köprüler (test/bagimsiz/**; program DEĞİŞMEMELİ); (E) HIZ H1 (t252-hiz20-uc) — devir ön izlemesi ve takaslı devrin ana iş parçacığı. ÖNEMLİ: bu birleşim güncellemeyle BÜTÜN müşterilere gider — DEVİRSİZ ve KİLİTSİZ dosyada sayılar ve sayfa yapısı eskiyle birebir olmalı (en yüksek öncelik orası); kullanıcılar bugün 2.5.1 kullanıyor.
KULLANICI KARARLARI VE BAŞ MİMAR KARARLARI (AYNEN — devrin temel kararları):
{KARARLAR_D4A2}
{BM_SORU1}
DEVİR NEDEN DURDU (AYNEN): {NEDEN}
KAPSAM KARARLARI (AYNEN):
{BM_SORU11}
{BM_SORU12}
{BM_SORU18}
(A) KİLİT AİLESİNİN KARARLARI (AYNEN, sırayla):
{K_KS35}
{Q_KS352}
{BM_SORU8}
{BM_K4A_2}
{BM_K4B2_0}
{Q_K4B2}
{BM_SORU15}
{BM_K4B2_1}
{BM_K4B3_0}
{BM_K4B3_1}
{Q_K4B3}
{BM_SORU17}
{BM_MZ4B3_1}
{BM_K4B4_0}
{BM_K4B4_1}
KULLANICI KARARI (S-K4B4-1 = A; bugünkü kod uygular — karara uymayan davranış bulgudur): {Q_K4B41}
{BM_SORU19}
(B) D4c TUR 2 / TUR 3'E GİDEN KARARLAR (AYNEN):
{S_YEN_1}
{BM_D4C2_0}
{BM_D4C2_1}
{BM_D4C3_0}
{BM_D4C3_1}
(C) D5 TUR 2'YE GİDEN KARARLAR (AYNEN):
{BM_D5_1}
{BM_DKA1213_1}
{BM_A12D5_EKRAN_1}
{BM_D4A13_1}
{BM_D5T2_1}
(D) KC-36 (AYNEN):
{BM_KC36_1}
{Q_KS36}
(E) HIZ H1 (AYNEN):
{BM_HIZ20_0}
{BM_HIZ20_1}
{BM_SORU16}
BU BİRLEŞİMİN KABULÜ (2.5.2, AYNEN — ana oturumun yeniden koşusu, hız kabul ölçümü, ekran yürüyüşü ve kâhin karşılaştırması; kanıt VERİLMEZ, sayılar karar metnindedir):
{BM_D1_KABUL}
{KURALLAR_KULLANICI}
KULLANICI (03.12.2026 ~09:40 UTC, AYNEN): "BİZ ŞUAN 2.5.1 SÜRÜMÜNÜ KULLANIYORUZ"; (04.12.2026 19:04 UTC, AYNEN): "2.5.1 son sürüm" — eski veri denemesi 2.5.1'in GERÇEK koduyla (etiket v2.5.1, ayrı seyrek kopya, programı çalıştırıp API'sinden girerek) üretilmiş veride yapılır; elle yazılmış veri yalnız ek denetimdir.
BAŞ MİMAR YORUMLARI (DEĞERLENDİR — karar metnine uyuyor mu; uymuyorsa ya da iki okuma çıkıyorsa raporda 'KULLANICIYA SORULMALI'):
(a) DEVİRSİZ VE KİLİTSİZ DOSYA: farkın değiştirdiği her yolu `git diff` + `git grep` ile bul (ders 10) — satıştan iade (yeni / Düzenle / iptal), Mahsup Et, taksit kartı, Açık Faturalar, Genel Bakış, Şirketler Özeti, Cari Listesi / Ekstre / Mizan, Ödeme Hatırlatma'nın okuduğu gecikmiş borç, Mutabakat; her biri için kilitsiz ve devirsiz dosyada t252-d1-oncesi ↔ birleşim aynı mı (iki TZ; ders 13, 22); fark varsa hangi karar metni onu istiyor.
(b) KİLİT (A): iadenin işareti yazım anındaki kilitle — kilitsiz yazılıp sonra kilitlenen, kilitliyken yazılan, 2.5.1'in yazdığı (işaretsiz) iade; kilit ileri alınır / geri alınır / kaldırılır; Düzenle (tutar artar / azalır), iptal + yeniden giriş, aynı faturaya iki iade, iki belgesi kilitli mahsup, gecikmiş borç; sınır: fatura günü = kilit günü, iade günü = kilit gününden bir gün sonra; ayın 1'i / yıl sonu. Sayılar: kart toplamı ve taksitleri, cari bakiyesi, Ana Defter 120 / 600 / 610, Mutabakat. 2.5.1'in GERÇEK koduyla üretilmiş veride eski ↔ yeni: değişmesi gereken yalnız karar metninin kapsadığı durumlar mı.
(c) DEVRİ YENİLE (B): 001 dahil, programın yeniden başlatılmasıyla; işlem sırasında süreç öldürme / disk dolu / kilitli dosya (Windows'ta dosya taşıma — ders 48; burada benzetim, gerçek Windows CI'de) — kesinti sonrası ya önceki çift ya yenilenmiş çift mi (yarım durum YOK); iki şirket (diğerinin verisi değişmiyor mu); Geri Al'dan sonra sayılar devirden önceki ile aynı mı; WhatsApp bugünkü kurallarla sürüyor mu (gönderim sayıları yenilemeden önce / sonra); yedekten geri yükleme ile yenileme ardışık.
(d) DEVİR EKRANI (C): Devri Yenile ekranı — insan hızı + gerçek tıklama + Tab (ders 12); her durdurma ve ret iletisi DEVİR NEDEN DURDU'nun dört alanıyla, açık Türkçe, ekranın adlarıyla, iç kod / İngilizce / ISO tarih yok; 'nereye' gerçekten açılabilen ekran mı; görünüm komşularıyla aynı mı (ders 57); yazım düzeni.
(e) KILIT ↔ DEVİR KESİŞİMİ (BM-K4B4-1 (4) — bilinen, D4a TUR 14'e verildi: K'den önceki taksitli faturaya K'den sonra devirden önce bağlı iade → takaslı devir 'fatura ↔ taksit kartı bağı' denetiminde duruyor): bunu bulgu sayma; ama aynı kökten başka bir kilit ↔ devir çıkmazı (mahsup, gecikmiş borç, POS iadesi, Excel kartı) varsa YENİ bulgu, sayılarla.
(f) KC-36 (D): kâhinin her yeni / değişen kuralı karar girdisinin (`kc36-kararlar.md`) METNİNE uyuyor mu; karar metninin söylemediği bir şeyi kâhin kendi mi seçmiş (ders 40 — programdan türetilmiş beklenen = bulgu); köprüler gerçek bir program hatasını 'beklenen ret' sayıp gizliyor mu; yapım aşaması listesi bir program hatasını CI'den gizliyor mu (YÜKSEK); iki kâhin (cari ↔ muhasebe) aynı olayda tutarlı mı; kâhin-cari ve kâhin-defter birleşim ağacında iki TZ yeşil mi. Program (server / client) KC-36 parçasında DEĞİŞMEMELİ.
(g) HIZ H1 (E): ana iş parçacığına sıra veren değişiklik atomik yazmayı bölüyor mu (ders 47: atomik yazmada olay döngüsüne sıra verilmez) — devir sırasında ikinci istek (yazma) gelirse ne oluyor; ön izleme ve devrin SONUÇ sayıları eskiyle birebir mi (100 bin satırlık temiz veri `{SP}/ana-kabul/temiz-100k` — OKUNUR, YAZILMAZ; kopyası kendi klasöründe, bellekte); ölçüm yalnız yük ≤ 2 iken, `flock -x`.
NE ARA: (1) DEVİRSİZ / KİLİTSİZ DOSYADA DAVRANIŞ DEĞİŞMEMELİ ((a)); (2) KİLİT ((b)) — sayılarla; (3) DEVRİ YENİLE ((c)); (4) DEVİR NEDEN DURDU ve ekran ((d)); (5) KÂHİN ((f)) ve HIZ ((g)); (6) KOMŞULAR (ders 10): değişen ortak yardımcıları (iade ↔ kart, tek borç sırası, kilit zinciri, devir dosya çifti, sıfırlama, yedek / geri yükleme, mobil özet) kullanan HER çağıran `git grep` ile; yetkisiz kullanıcı (yönetici olmayan rol Devri Yenile / Geri Al'ı görüyor / yapabiliyor mu); (7) TESTLER: yeni testler eski kodda beklenen nedenle kırmızı mı (ders 38), mutasyonda rastlantıyla geçen test, yaşayan mutant (bilinen: KİLİT 4b-4 Z3 — karar metninde); ders 59 — her kabul testinin verisi olası yanlış yolları AYIRT EDİYOR mu ('hangi yanlış kod bu testi geçerdi?' — kendin yanıtla, geçeni sayılarla yaz); TUR 3'ün sınır dışı iki komşu testinde BEKLENTİ GEVŞEDİ mi (eski hâliyle yan yana); ders 39, 34; Windows'ta dosya taşıyan / kilitleyen test (ders 48); dosya adları (ders 33); (8) prensip §3 genel listesi: iki kişi aynı anda, yarıda kesilme, eski sürümden gelen veri.
YÖNTEM: prensip §3 — her bulgu GERÇEK programda betikle zorla üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; gerçek dış servis YOK), çıktıda sayı; eski kod AYRI SEYREK kopyada (/dev/shm bellektir: `git worktree add --detach --no-checkout /dev/shm/{AD}-eski t252-d1-oncesi` → `git -C <yer> sparse-checkout set server client test tools package.json package-lock.json .github docs` → `git -C <yer> checkout` → `ln -s {ANA}/node_modules <yer>/node_modules`; 2.5.1 için aynı düzenle `/dev/shm/{AD}-v251` etiket v2.5.1 — iki eski kopyayı aynı anda tutma (bellek), biri bitince `git worktree remove` zorlamasız; ders 23, 54; kaynak tarayan testler `.github` ve `docs` ister); test geçici dosyaları `TMPDIR=/dev/shm/{AD}-tmp`; not defterin BENZERSİZ: `{SP}/{AD}/` (ders 25). Koşular `bash {SP}/yuk-kilit.sh timeout -k 5 <sn> <komut>` (kibar paylaşılan ölçüm kilidi), ölçüm `flock -x -w 2400 {SP}/olcum.lock` aynı kilit; önce `cat /proc/loadavg` ve `free -g`, yük 4'ün üstündeyse ya da boş bellek 2 GB'ın altındaysa tek seferlik bekle; 30 dakikayı aşacak koşu ≤ 30 dk'lık parçalara bölünür (kullanıcı 02.12, AYNEN: "kapsayıcı kopmasına önlem olarak sen ve ajanlar 30 dakikayı geçecek testleri bölerek yapın"). `npm ci` YOK; tarayıcı `PLAYWRIGHT_BROWSERS_PATH={SP}/pw-1194`; ekran denemesinde tarayıcının saati sunucunun sahte saatiyle aynı güne alınır (ders 14). Tam `npm test` YOK. `pkill` / `killall` / joker `rm` YOK; yalnız kendi tam yolun silinir (ders 36). GIT_DIR / GIT_WORK_TREE VERME (ders 54). Disk 5 GB'ın altına düşmez; büyük veri yalnız /dev/shm'de. Kapsayıcı yenilenirse arka plan işleri ve /dev/shm silinir — rapor taslağının her bölümü biter bitmez not defterindeki klasörüne yazılır.
RAPOR (son iletin): her bulgu için sınıf (YÜKSEK / ORTA / DÜŞÜK), dosya:satır, betik yolu + çıktı (sayılarla), kök neden, eski kodda durum (GERİLEME mi, önceden var mı), en küçük düzeltme önerisi ve hangi tura girmesi gerektiği (D4a TUR 14 / D5 TUR 3'ten sonraki tur / ayrı küçük kilit turu / sürücü bakımı 8); para / kapama / defter kuralı gerekiyorsa 'KULLANICIYA SORULMALI' (iki seçenek + öneri + sayılar; uç durumsa 'Uç durum böyle kalsın (BİLİNEN SINIR)'); sonra DOĞRULANMADI ve DENENMEYEN; 'SONRAKİ SÜRÜME' (programı / kullanıcıyı etkilemeyenler — 20.11 kuralı). Bulgu yoksa açıkça 'YÜKSEK / ORTA YOK'. Okuduğun dosyaların listesi (bağımsızlık denetimi için). Betiklerini ve ham çıktılarını not defterinde bırak (ana oturum yeniden üretir).
"""

if __name__ == '__main__':
    yol = ANA + '/' + DEVAM + '/dk-d1-istem.txt'
    open(yol, 'w', encoding='utf-8').write(DK)
    print('yazıldı', yol, len(DK))
