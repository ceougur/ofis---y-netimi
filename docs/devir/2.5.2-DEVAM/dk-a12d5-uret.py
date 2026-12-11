#!/usr/bin/env python3
# 2.5.2 D4a TUR 12 + D5 TUR 1 BİRLEŞİMİ için TEK dar kontrol görev metni: dk-a12d5-istem.txt — fark t252-a12d5-oncesi..t252-a12d5-birlesim (belge dışı).
# Kararlar 2.5.2 iş listesinden AYNEN (d4a13-uret.py'nin çekim bölümü — d4a12 / d4a11 / … zinciri — AYNEN + bu farka özgü D satırları).
# Düzeltme ajanlarının görev metni / girdisi / raporu (R*_ çekimleri KULLANILMAZ) / tasarım notu / kanıtı, önceki dar kontrollerin raporları ve ana oturumun
# yeniden koşu kanıtı VERİLMEZ (prensip §3, §9). Ana oturum, 04.12.2026.
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/dk-a12d5-uret.py   (ÖNCE: yerel etiketler t252-a12d5-oncesi = birleşimden önceki çalışma dalı ucu, t252-a12d5-birlesim =
#           birleşim commit'i, t252-a12d5-sinama = sınama ağacı (7a2b6adc8); iş listesi D'de BM-A12D5-KABUL)
import subprocess
ANA = '/home/user/ofis---y-netimi'
_d13 = open(ANA + '/docs/devir/2.5.2-DEVAM/d4a13-uret.py', encoding='utf-8').read()
_son = 'D4A13 = f"""'
assert _d13.count(_son) == 1, 'd4a13 çekim bölümü bulunamadı'
exec(_d13[:_d13.index(_son)])  # ortak.py (SP, DEVAM, KURALLAR_KULLANICI) + IS2 + satir() + KARARLAR_D4A2, BM_SORU1, BM_D4A* …, S11 / Y, BM_D4A12_1, BM_DKA611, BM_SORU13


def tek(anahtar, metin=IS2):
    satirlar = [l for l in metin.split('\n') if anahtar in l]
    assert len(satirlar) == 1, f'{anahtar!r}: {len(satirlar)} satır'
    return satirlar[0]


BM_D4A11_1 = tek('BM-D4A11-1 (D4a TUR 11 RAPORU')
BM_SORU10 = tek('BM-SORU-10 (kullanıcı 17:0x UTC')
S11M = '\n'.join(tek(f'- S-D4A11-{k} (SORULACAK') for k in (1, 2, 3))
BM_SORU11 = tek('17:24 UTC — BM-SORU-11 (')
BM_SORU12 = tek('17:42 UTC — BM-SORU-12 (')
BM_D5_0 = tek('— BM-D5-0 (DEVİR YERİ')
BM_D5_1 = tek('BM-D5-1 (D5 TUR 1 RAPORU')
BM_KABUL = tek('BM-A12D5-KABUL (')
for _e in ('t252-a12d5-oncesi', 't252-a12d5-birlesim', 't252-a12d5-sinama', 't252-d4a12-taban', 't252-d5-taban', 'v2.5.1'):
    assert subprocess.run(['git', '-C', ANA, 'rev-parse', '--verify', '-q', _e], capture_output=True).returncode == 0, 'etiket yok: ' + _e

AD = 'dk-a12d5'
ARALIK = 't252-a12d5-oncesi..t252-a12d5-birlesim'
YASAK = ("düzeltme ajanlarının görev metinleri, üreticileri, raporları ve tasarım notları (`docs/devir/2.5.2-DEVAM/d4a*`, `d4b*`, `d4c*`, `d5*`, `dv-*`, `dy*`, `kilit*`, "
         "`docs/devir/2.5.1-DEVAM/**`), dar kontrollerin görev metinleri ve raporları (`docs/devir/2.5.2-DEVAM/dk-*` — bu dosya dahil), kanıtları (`docs/kanit/2026-12-0*/d4a*`, `d4b*`, "
         "`d4c*`, `d5*`, `dv*`, `dy*` — farkta da görünürler, AÇMA), ana oturumun yeniden koşu ve ölçüm kanıtı (`docs/kanit/2026-12-0*/ana-*`) ve not defteri (`" + SP + "/ana-*/`, `"
         + SP + "/k252-*/`, `" + SP + "/d4a*/`, `" + SP + "/dy*/`, `" + SP + "/d5*/`); süren ajanların çalışma ağaçları ve kopyaları (`" + ANA + "/.claude/worktrees/**`, `/dev/shm/d4a13-*` — "
         "gelecek turların kodu, bu farkın parçası DEĞİL); iş listesinin KAYIT dosyası; kâhinlerin MODEL kodu (`test/bagimsiz/cari/model.py`, `test/bagimsiz/cari/uretici.py`, "
         "`test/bagimsiz/defter/kahin.py`, `test/bagimsiz/muhasebe/**/*.py`, `test/bagimsiz/devir/**/*.py`) — koşucuları (`npm run test:kahin-cari`, `npm run test:kahin-defter`, "
         "`test/bagimsiz/muhasebe-surucu/**`) okuyabilir ve koşabilirsin; `docs/erp/BILANCO.md`")
DK = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin — 2.5.2 D4a TUR 12 + D5 TUR 1 BİRLEŞİMİ (YIL SONU DEVRİ — Şirket Verisini Sıfırla'nın devirli dosyadaki davranışı, devirli dosyada cari türü / evrak notu / devir satırının düzenlenemezliği / Genel Bakış 'Bu Ay'; ve Yıl Sonu Devri EKRANI — sihirbaz, arşiv görünümü, 'bu dönem arşivde' notu, Devri Geri Al ekranı; para çekirdeğine dokunur; eforun high); yalnız HATA ararsın, düzeltme / commit / push YAPMAZSIN, çalışma ağacının izlenen dosyalarına dokunmazsın. Yanıtın Türkçe.

ÖNCE oku: `CLAUDE.md` (anayasa, test kuralı, dersler 1–59, DEVİR NEDEN DURDU), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (TAMAMI — §3 senin kuralların), `docs/devir/DEVIR-PLANI.md` (plan — devrin ne yapması gerektiği; §6 D5 satırı ekranın tarifidir). OKUMA (bağımsızlık — prensip §3; yalnız farkı, kararları, planı ve programın kendisini kullan): {YASAK}.
KAPSAM (DURMA KURALI — yalnız bu fark): depo {ANA}; kendi ağacında `git reset --hard t252-a12d5-birlesim` ve `git log --oneline -1` ile doğrula; `git diff {ARALIK} -- . ':!docs'` — İKİ turun birlikte birleşimi (sınama ağacı t252-a12d5-sinama; çalışma dalına çakışmasız): (A) D4a TUR 12 (sunucu — tabanı t252-d4a12-taban): Şirket Verisini Sıfırla devirli dosyada (KDV açılışı / arşiv başvurusu, kilidin devir tabanına inmesi, kilit sıfırlamadan SONRA ayrı işlemde), devirli dosyada kapalı kartlı carinin türü ve Ocak'ta işlem görmüş devir evrakının notu devir cümlesiyle, devir satırının düzenlenemez işareti, Genel Bakış 'Bu Ay'ın devir açılışını saymaması; (B) D5 TUR 1 (yalnız istemci — tabanı t252-d5-taban): Yönetim › Yıl Sonu Devri (Başlangıç → Ön Denetim → Ön İzleme → Onay → İşlem → Sonuç; Devir Raporu ekran / PDF / Excel), arşiv görünümü (salt okunur), 'bu dönem arşivde' notu (Rapor Merkezi, Genel Bakış Mizan, Cari kartı), Devri Geri Al ekranı. ÖNEMLİ: bu birleşimle devir EKRANI çalışma dalına girer — kullanıcı devri ekrandan YAPABİLİR hâle gelir; devirsiz dosyada sayfa yapısı ve sayılar eskiyle birebir olmalı (güncellemeyle BÜTÜN müşterilere gider — en yüksek öncelik orası).
KULLANICI KARARLARI VE BAŞ MİMAR KARARLARI (AYNEN — devrin temel kararları):
{KARARLAR_D4A2}
{BM_SORU1}
KAPSAM KARARLARI (AYNEN):
{BM_SORU11}
{BM_SORU12}
D4a TUR 12'YE GİDEN KARARLAR (AYNEN, sırayla):
{BM_D4A11_1}
{S11M}
{BM_SORU10}
D5 TUR 1'E GİDEN KARARLAR (AYNEN):
{BM_D5_0}
BU FARKIN RAPOR OKUMALARI (AYNEN — ajanların bildirdiği, ana oturum yeniden koşmadan KANIT DEĞİL; burada yalnız 'ne yapıldığı iddia ediliyor' ve verilmiş baş mimar kararları için):
{BM_D4A12_1}
{BM_D5_1}
ÖNCEKİ DAR KONTROLÜN KARARLARI (AYNEN — kodları bu farkta DEĞİL, D4a TUR 13'te; bugünkü davranış 'bilinen' — yalnız 'bu fark onları kötüleştirdi mi' gözüyle bak):
{BM_DKA611}
{BM_SORU13}
BU FARKA ÖZGÜ (2.5.2, AYNEN — ana oturumun yeniden koşusu, hız kabul ölçümü, ekran yürüyüşü ve kâhin karşılaştırması; kanıt VERİLMEZ, sayılar karar metnindedir):
{BM_KABUL}
{KURALLAR_KULLANICI}
KULLANICI (03.12.2026 ~09:40 UTC, AYNEN): "BİZ ŞUAN 2.5.1 SÜRÜMÜNÜ KULLANIYORUZ"; (04.12.2026 19:04 UTC, AYNEN): "2.5.1 son sürüm" — eski veri denemesi 2.5.1'in GERÇEK koduyla (etiket v2.5.1, ayrı seyrek kopya, programı çalıştırıp API'sinden girerek) üretilmiş veride yapılır; elle yazılmış veri yalnız ek denetimdir.
BAŞ MİMAR YORUMLARI (DEĞERLENDİR — karar metnine uyuyor mu; uymuyorsa ya da iki okuma çıkıyorsa raporda 'KULLANICIYA SORULMALI'):
(a) DEVİRSİZ DOSYA: farkın devirsiz dosyada değiştirdiği her yolu `git diff` + `git grep` ile bul (ders 10) — Şirket Verisini Sıfırla (devirsiz dosyada eskiyle aynı mı: zorunlu yedek, onay kutusunun şirket koduyla dolu gelmesi, kilit, KDV açılışı), Genel Bakış 'Bu Ay', cari detay / evrak kartı, cari türü değişikliği, Rapor Merkezi / Genel Bakış Mizan / Cari kartı (D5'in 'arşivde' notu devirsiz dosyada HİÇ görünmemeli, sayfa yapısı birebir), Yönetim sekmeleri (devirsiz dosyada 'Yıl Sonu Devri' sekmesinin durum ekranı yanlış bir şey yazmıyor mu) — her biri için devirsiz dosyada t252-a12d5-oncesi ↔ birleşim aynı mı (iki TZ; ders 13, 22); fark varsa hangi karar metni onu istiyor.
(b) EKRANDAN DEVİR (en önemli yeni yol): 2.5.1'in gerçek koduyla üretilmiş dolu veride (12+ ay, iki şirket, kilitli dönem, Kural Farkı Düzeltme Fişi, şüpheli alacak, çek / senet, POS, banka, stok, KDV mahsubu yapılmış / yapılmamış ay) ekrandan devir: insan hızı + gerçek tıklama + Tab (ders 12); her adımın sayıları (Ön İzleme ↔ Sonuç ↔ Devir Raporu ekran / PDF / Excel ↔ yeni yılın cari bakiye / kasa / banka / stok / KDV açılışı) aynı mı; ikinci sekmede aynı anda devir ya da aynı anda yazma; işlem sırasında sayfa yenileme / ağ kesilmesi / sunucu kapanması; Devri Geri Al'dan sonra sayılar devirden önceki ile aynı mı; arşiv görünümünde ZORLA yazma (istek uydurarak) sunucu reddediyor mu (BM-D5-1 (4): sunucu tarafı D4c TUR 2'ye — bugün reddetmiyorsa bulgu sınıfını ve turunu yaz). ŞU AN BİLİNEN: 'pos-bekleyen' durdurması yerinde (TUR 13'ün işi) — o durdurmanın ekranda dört alanlı, açık Türkçe göründüğünü denetle.
(c) DEVİR NEDEN DURDU: ekranın gösterdiği HER durdurma ve ret iletisi (ön denetim, uygulama hatası, geri alma / yenileme reddi, arşivde yazma reddi) — dört alan (ne oldu / neden duruyor / ne yapmalı / nereye), açık Türkçe, ekranın adlarıyla, iç kod / İngilizce / ISO tarih yok; 'nereye' gerçekten açılabilen bir ekran mı (BM-D5-1 (1): sunucunun 'Ayarlar › Yıl Sonu Devri' cümlesi D4c TUR 2'de düzelecek — bugün yanlış yeri gösterdiği 'bilinen'; başka yanlış yer varsa bulgu); 'ne yapmalı' gerçekten yapılabilir mi (çıkmaz yok); birden çok neden birlikte listeleniyor mu; Devir Raporu'nda da yer alıyor mu; durduran neden varken İleri gerçekten pasif ve nedeni görünür yazı mı.
(d) ŞİRKET VERİSİNİ SIFIRLA (TUR 12 İş 5a): devirli dosyada sıfırlama — kilit K'den ilerideyken / tam K'deyken / K'den gerideyken; 100 bin satırlık devirli veride Mutabakat kapısı; yarıda kesilme (kilit işleminden önce / sonra süreç öldürme — iki işlemin arasında kalan durum kullanıcıya ne gösterir, yeniden sıfırlama düzeltir mi; BM-D4A12-1 (3)(c): kesinti BİLİNEN SINIR, TUR 13 O2'de zorlanıyor — yalnız yeni bir yol varsa bulgu); sıfırlamadan sonra yedekten geri yükleme; iki şirket (diğer şirketin verisi değişmiyor mu).
(e) GÖRÜNÜM (ders 57): yeni sekme / düğme / kutu komşularıyla aynı yazı ailesi, punto, yükseklik, çerçeve mi — ekran görüntüsünde ve hesaplanmış stille; yazım düzeni (her sözcüğün ilk harfi büyük — `test/yazim-duzeni.test.mjs`, `test/e2e/senaryo-211.mjs`); dar ekran.
(f) SIFIRLAMA İLETİSİ (ana oturumun ekran yürüyüşünden — BM-A12D5-EKRAN-1, ORTA; DEĞERLENDİR): devirli dosyada Şirket Verisini Sıfırla'dan sonra ekran 'Dönem kilidi (31.12.2026) kaldırıldı.' diyor; ana oturumun okumasına göre kilit veri tabanında devir sınırında kalıyor (sunucu yanıtı kaldırılan kilit alanında önceki günü döndürüyor, ekran onu 'kaldırıldı' diye yazıyor). Bunu kendin GERÇEK programda üret (kilit K'den ilerideyken / tam K'deyken; sıfırlamadan sonra kilidin yeri veri tabanından ve ekrandan okunur); iletinin kilidin gerçek yerini söyleyip söylemediğini, devirsiz dosyada iletinin eskisiyle aynı kalıp kalmadığını yaz. Sınıfı sen belirle; ana oturumun sınıfı (ORTA) bağlayıcı değil.
NE ARA: (1) DEVİRSİZ DOSYADA DAVRANIŞ DEĞİŞMEMELİ ((a)); (2) EKRANDAN DEVİR ((b)) — sayılarla; (3) DEVİR NEDEN DURDU ((c)); (4) SIFIRLAMA ((d)); (5) KOMŞULAR (ders 10): değişen ortak yardımcıları (cari türü, evrak notu, Genel Bakış özeti, sıfırlama, kilit, istemcinin rapor sayfası yardımcıları) kullanan HER çağıran `git grep` ile; yedek / geri yükleme, mobil özet, yetkisiz kullanıcı (yönetici olmayan rol Yıl Sonu Devri'ni görüyor / yapabiliyor mu); (6) TESTLER: yeni testler eski kodda (t252-a12d5-oncesi) beklenen nedenle kırmızı mı (ders 38), mutasyonda rastlantıyla geçen test, yaşayan mutant (bilinen: TUR 12 M8, D5 M8 — ikisi de karar metninde); ders 59 — her kabul testinin verisi olası yanlış yolları AYIRT EDİYOR mu: 'hangi yanlış kod bu testi geçerdi?' sorusunu her yeni kabul testi için kendin yanıtla, geçeni sayılarla yaz; ders 39 (pencere seçicisi), ders 34 (soruyu kendiliğinden yanıtlayan yardımcı ürün davranışını gizliyor mu); Windows'ta dosya taşıyan / kilitleyen test — ders 48; dosya adları ders 33; (7) prensip §3 genel listesi: iki kişi aynı anda, yarıda kesilme, eski sürümden gelen veri.
YÖNTEM: prensip §3 — her bulgu GERÇEK programda betikle zorla üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; gerçek dış servis YOK), çıktıda sayı; eski kod AYRI SEYREK kopyada (/dev/shm bellektir: `git worktree add --detach --no-checkout /dev/shm/{AD}-eski t252-a12d5-oncesi` → `git -C <yer> sparse-checkout set server client test tools package.json package-lock.json .github docs` → `git -C <yer> checkout`; 2.5.1 için aynı düzenle `/dev/shm/{AD}-v251` etiket v2.5.1; ders 23, 54; kaynak tarayan testler `.github` ve `docs` ister; işin bitince `git worktree remove` zorlamasız); not defterin BENZERSİZ: `{SP}/{AD}/` (ders 25). Koşular `bash {SP}/yuk-kilit.sh timeout -k 5 <sn> <komut>` (kibar paylaşılan ölçüm kilidi), ölçüm `flock -x -w 2400 {SP}/olcum.lock` aynı kilit; önce `cat /proc/loadavg`, 4'ün üstündeyse tek seferlik bekle; 30 dakikayı aşacak koşu ≤ 30 dk'lık parçalara bölünür (kullanıcı 02.12, AYNEN: "kapsayıcı kopmasına önlem olarak sen ve ajanlar 30 dakikayı geçecek testleri bölerek yapın"). `node_modules` için `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK); tarayıcı `PLAYWRIGHT_BROWSERS_PATH={SP}/pw-1194`; ekran denemesinde tarayıcının saati sunucunun sahte saatiyle aynı güne alınır (istemci 'bugün'ü tarayıcıdan okur — ders 14). Tam `npm test` YOK. 100 bin satırlık temiz veri: `{SP}/ana-kabul/temiz-100k` (OKUNUR, YAZILMAZ; kopyası kendi klasöründe, bellekte). `pkill` / `killall` / joker `rm` YOK; yalnız kendi tam yolun silinir (ders 36). GIT_DIR / GIT_WORK_TREE VERME (ders 54). Disk 5 GB'ın altına düşmez (şu an sınırda — büyük veri yalnız /dev/shm'de, bellek boş 2 GB'ın altına inmez). Kapsayıcı yenilenirse arka plan işleri ve /dev/shm silinir — ara sonuçlarını not defterindeki klasörüne yaz; rapor taslağının her bölümü biter bitmez not defterine yazılır.
RAPOR (son iletin): her bulgu için sınıf (YÜKSEK / ORTA / DÜŞÜK), dosya:satır, betik yolu + çıktı (sayılarla), kök neden, eski kodda durum (gerileme mi, önceden var mı), en küçük düzeltme önerisi ve hangi tura girmesi gerektiği (D4a TUR 14 / D4c TUR 2 / D5 TUR 2 / Kilit 4b-2'den sonraki tur / ayrı küçük tur); para / kapama / defter kuralı gerekiyorsa 'KULLANICIYA SORULMALI' (iki seçenek + öneri + sayılar; uç durumsa 'Uç durum böyle kalsın (BİLİNEN SINIR)'); sonra DOĞRULANMADI ve DENENMEYEN; 'SONRAKİ SÜRÜME' (programı / kullanıcıyı etkilemeyenler — 20.11 kuralı). Bulgu yoksa açıkça 'YÜKSEK / ORTA YOK'. Okuduğun dosyaların listesi (bağımsızlık denetimi için). Betiklerini ve ham çıktılarını not defterinde bırak (ana oturum yeniden üretir). Kendi arka plan işin sürerken rapor vermeden BİTİRME.
"""

if __name__ == '__main__':
    yol = ANA + '/' + DEVAM + '/dk-a12d5-istem.txt'
    open(yol, 'w', encoding='utf-8').write(DK)
    print('yazıldı', yol, len(DK))
