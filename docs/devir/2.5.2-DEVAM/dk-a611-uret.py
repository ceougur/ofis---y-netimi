#!/usr/bin/env python3
# 2.5.2 D4a TUR 6 + 7 + 8 + 9 + 10 + 11 BİRLEŞİMİ (+ BM-CI-3 test düzeltmesi) için TEK dar kontrol görev metni: dk-a611-istem.txt — fark t252-a611-oncesi..t252-a611-birlesim
# (belge dışı) + BM-CI-3'ün iki test commit'i. Kararlar 2.5.2 iş listesinden AYNEN (d4a12-uret.py'nin çekim bölümü — d4a11 / d4a10 / … zinciri — AYNEN + bu farka özgü D satırları).
# Düzeltme ajanlarının görev metni / girdisi / raporu (R*_ çekimleri KULLANILMAZ) / tasarım notu / kanıtı, önceki dar kontrollerin rapor bölümleri (DK_B* KULLANILMAZ — kararları
# D satırlarında) ve ana oturumun yeniden koşu kanıtı VERİLMEZ (prensip §3, §9). Ana oturum, 04.12.2026.
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/dk-a611-uret.py   (ÖNCE: yerel etiketler t252-a611-oncesi = birleşimden önceki çalışma dalı ucu, t252-a611-birlesim = birleşim
#           commit'i, t252-a611-sinama1 = sınama ağacı; iş listesi D'de BM-A611-KABUL)
import subprocess
ANA = '/home/user/ofis---y-netimi'
_d12 = open(ANA + '/docs/devir/2.5.2-DEVAM/d4a12-uret.py', encoding='utf-8').read()
_son = 'BM_D4A11_1 = satir('
assert _d12.count(_son) == 1, 'd4a12 çekim bölümü bulunamadı'
exec(_d12[:_d12.index(_son)])  # ortak.py (SP, DEVAM, KURALLAR_KULLANICI) + IS2 + satir() + KARARLAR_D4A2, BM_D4A5_1 … BM_D4A10_1, BM_SORU3/4/6/7/8, S_* …


def tek(anahtar, metin=IS2):
    satirlar = [l for l in metin.split('\n') if anahtar in l]
    assert len(satirlar) == 1, f'{anahtar!r}: {len(satirlar)} satır'
    return satirlar[0]


BM_D4A11_1 = tek('BM-D4A11-1 (D4a TUR 11 RAPORU')
BM_SORU10 = tek('BM-SORU-10 (kullanıcı 17:0x UTC')
S11 = '\n'.join(tek(f'- S-D4A11-{k} (SORULACAK') for k in (1, 2, 3))
BM_CI_3 = tek('BM-CI-3 (CI #1156')
BM_CI_3_2 = tek("BM-CI-3-2 (BM-CI-3'ün DÜZELTMESİ")
BM_DY1_2 = tek('BM-DY1-2 (DY1 RAPORU')
BM_DY2_1 = tek('BM-DY2-1 (DY2')
BM_DY3_2 = tek('BM-DY3-2 (DY3')
BM_KABUL = tek('BM-A611-KABUL (')
for _e in ('t252-a611-oncesi', 't252-a611-birlesim', 't252-a611-sinama1', 'v2.5.1', '66e52fdeb', '6adc425a8'):
    assert subprocess.run(['git', '-C', ANA, 'rev-parse', '--verify', '-q', _e], capture_output=True).returncode == 0, 'etiket yok: ' + _e

AD = 'dk-a611'
ARALIK = 't252-a611-oncesi..t252-a611-birlesim'
YASAK = ("düzeltme ajanlarının görev metinleri, üreticileri, raporları ve tasarım notları (`docs/devir/2.5.2-DEVAM/d4a*`, `d4b*`, `d4c*`, `d5*`, `dv-*`, `dy*`, `docs/devir/2.5.1-DEVAM/**`), "
         "devir dar kontrollerinin görev metinleri ve raporları (`docs/devir/2.5.2-DEVAM/dk-*` — bu dosya dahil), kanıtları (`docs/kanit/2026-12-0*/d4a*`, `d4b*`, `d4c*`, `dv*`, `dy*` — "
         "farkta da görünürler, AÇMA), ana oturumun yeniden koşu ve ölçüm kanıtı (`docs/kanit/2026-12-0*/ana-*`) ve not defteri (`" + SP + "/ana-*/`, `" + SP + "/k252-*/`, `"
         + SP + "/d4a*/`, `" + SP + "/dy*/`); süren ajanların çalışma ağaçları (`" + ANA + "/.claude/worktrees/**` — gelecek turların kodu, bu farkın parçası DEĞİL); iş listesinin KAYIT "
         "dosyası; kâhinlerin MODEL kodu (`test/bagimsiz/cari/model.py`, `test/bagimsiz/cari/uretici.py`, `test/bagimsiz/defter/kahin.py`, `test/bagimsiz/muhasebe/**/*.py`, "
         "`test/bagimsiz/devir/**/*.py`) — koşucuları (`npm run test:kahin-cari`, `npm run test:kahin-defter`, `test/bagimsiz/muhasebe-surucu/**`) okuyabilir ve koşabilirsin; "
         "`docs/erp/BILANCO.md`")
DK = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin — 2.5.2 D4a TUR 6 + 7 + 8 + 9 + 10 + 11 BİRLEŞİMİ (YIL SONU DEVRİ — ön denetim, devri uygulayan çekirdek, göç, defter / açılış, devirli dosyanın raporları; para çekirdeği; eforun high) + BM-CI-3 test düzeltmesi; yalnız HATA ararsın, düzeltme / commit / push YAPMAZSIN, çalışma ağacının izlenen dosyalarına dokunmazsın. Yanıtın Türkçe.

ÖNCE oku: `CLAUDE.md` (anayasa, test kuralı, dersler 1–59, DEVİR NEDEN DURDU), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (TAMAMI — §3 senin kuralların), `docs/devir/DEVIR-PLANI.md` (plan — devrin ne yapması gerektiği). OKUMA (bağımsızlık — prensip §3; yalnız farkı, kararları, planı ve programın kendisini kullan): {YASAK}.
KAPSAM (DURMA KURALI — yalnız bu fark): depo {ANA}; kendi ağacında `git reset --hard t252-a611-birlesim` ve `git log --oneline -1` ile doğrula; (A) `git diff {ARALIK} -- . ':!docs'` — ALTI devir turunun birlikte birleşimi (sınama ağacı t252-a611-sinama1; çalışma dalına çakışmasız): TUR 6 (ön denetim iletileri, ödeme rolü, kayıt tahsilatı, stok değeri, KDV Özeti, Tablodan Aktar, 2.5.1 zinciri), TUR 7 (bekleyen işlerin sınıfı, evrak künyesi, Kural Farkı etkin fiş, ödeme sözü, ön izleme nedenleri, Devri Yenile okuyucusu), TUR 8 (KDV mahsubu), TUR 9 (ileti, KDV devreden, KG-17, sürücü 7), TUR 10 (Cari Mizanı, kapı, KDV kapsamı, sürücü 7) ve TUR 11 (Alacak Yaşlandırma, Alt Hesap Mizanı, Rapor Merkezi gerilemesinin geri alınması — İş R, harf büyüklüğü denetimi — İş T); (B) BM-CI-3 test düzeltmesi: `git diff 66e52fdeb 6adc425a8 -- test` (iki e2e'nin tarih kutusu yardımcısı; ürün kodu değişmedi). BUGÜN kullanıcı devri YAPAMAZ (devir sihirbazı ekranı henüz yok — D5); ama bu farkın GÖÇLERİ ve devirsiz dosyaya dokunan her değişikliği (cari, banka tahsilatı, yükümlülük girişi, Ana Defter, Mutabakat, açılış, yaşlandırma, stok değeri, Rapor Merkezi istemcisi) güncellemeyle BÜTÜN müşterilerin verisinde çalışır — en yüksek öncelik orası.
KULLANICI KARARLARI VE BAŞ MİMAR KARARLARI (AYNEN — devrin temel kararları):
{KARARLAR_D4A2}
{BM_SORU1}
BU FARKIN TURLARINA GİDEN KARARLAR (AYNEN, sırayla):
{BM_D4A5_1}
{BM_D4A2345_BIR}
{BM_DKD4A2345}
{BM_SORU3}
{S_D4A6_2}
{S_SUR7_2}
{S_D4A2345_1}
{BM_D4A6_1}
{BM_D4A7_2}
{BM_D4A8_3}
{S_D4A8_2}
{BM_SORU4}
{BM_DY1_2}
{BM_D4A9_4}
{BM_D4A9_5}
{BM_SORU6}
{BM_DKBKT3_1}
{BM_DKBKT3_2}
{S_DKBKT3_1}
{BM_SORU7}
{BM_SORU8}
{S_DERS33_1}
{BM_D4A10_1}
{BM_DY2_1}
{BM_DY3_2}
{BM_D4A11_1}
BM-CI-3 (AYNEN):
{BM_CI_3}
{BM_CI_3_2}
KULLANICIYA SORULAN VE YANITLANAN — KODU BU FARKTA YOK (D4a TUR 12'de; bu farkta bugünkü davranış 'bilinen' — değerlendirme, yalnız 'TUR 12 bunu bozmadan yapabilir mi' gözüyle bak):
{S11}
{BM_SORU10}
BU FARKA ÖZGÜ (2.5.2, AYNEN — ana oturumun yeniden koşusu, hız kabul ölçümü, ekran yürüyüşü ve kâhin karşılaştırması; kanıt VERİLMEZ, sayılar karar metnindedir):
{BM_KABUL}
{KURALLAR_KULLANICI}
KULLANICI (03.12.2026 ~09:40 UTC, AYNEN): "BİZ ŞUAN 2.5.1 SÜRÜMÜNÜ KULLANIYORUZ" — eski veri denemesi 2.5.1'in GERÇEK koduyla (etiket v2.5.1, ayrı seyrek kopya, programı çalıştırıp API'sinden girerek) üretilmiş veride yapılır; elle yazılmış veri yalnız ek denetimdir.
BAŞ MİMAR YORUMLARI (DEĞERLENDİR — karar metnine uyuyor mu; uymuyorsa ya da iki okuma çıkıyorsa raporda 'KULLANICIYA SORULMALI'):
(a) DEVİRSİZ EŞDEĞERLİK (BM-A611-KABUL): devirsiz 100 bin veride 31 yolun yanıtı birleşimden önce ve sonra bayt bayt aynı ölçüldü. Ölçülen yolların DIŞINDA kalan ve bu farkın devirsiz dosyada değiştirdiği yolları `git diff` + `git grep` ile bul (ders 10): Ana Defter / açılış satırları, Mutabakat Testi'nin yeni maddeleri, yükümlülük girişinin (taksit / borç yaz / tahsilat) yeni denetimleri, banka tahsilatı, yaşlandırma, stok değeri, Cari Mizanı — her biri için devirsiz dosyada t252-a611-oncesi ↔ birleşim aynı mı (iki TZ; ders 13, 22); fark varsa hangi karar metni onu istiyor.
(b) GÖÇ — BÜTÜN MÜŞTERİLER: farkın yeni göçleri 2.5.1'in GERÇEK koduyla üretilmiş dolu veride (12+ ay, iki şirket, kilitli dönem, Kural Farkı Düzeltme Fişi, şüpheli alacak, çek / senet, POS, banka, stok): yarıda kesilme (süreç öldürme), disk dolu, kilitli dosya, iki kez çalışma (eşgüçlülük), yedekten geri yükleme (eski yedek yeni programa; göçlü yedek geri yüklenince), şema sürüm kapısı (`test/sema-kapisi-bs7*`) — sayılar (cari bakiye, kasa, mizan, Mutabakat) göçten önce = sonra.
(c) DEVİRLİ DOSYANIN RAPORLARI: Alacak Yaşlandırma (S10 — vadeli Borç Yaz — bilinen fark, karar metninde), Alt Hesap Mizanı, Cari Mizanı'nın Devir sütunu, KDV Özeti (devreden), Hesap Planı Mizanı — devirli = devirsiz kuralı karar metinlerinde nasıl yazılıysa öyle mi; aynı hesabı okuyan BAŞKA raporlar (Rapor Merkezi listesindeki cari / KDV / stok raporları, PDF / Excel) aynı kuralla mı.
(d) DEVİR NEDEN DURDU: bu farkın eklediği / değiştirdiği HER durdurma ve ret iletisi — dört alan, açık Türkçe, ekranın adlarıyla, iç kod / İngilizce / ISO tarih yok; 'nereye' gerçekten açılabilen bir ekran mı (menü yolu programda VAR mı); 'ne yapmalı' gerçekten yapılabilir mi (çıkmaz yok); birden çok neden birlikte listeleniyor mu; Devir Raporu'nda da yer alıyor mu.
(e) RAPOR MERKEZİ (İş R; S-DKBKT3-1 = B): istemcideki tek değişiklik BKT-3'ün o ekrandaki kısmını geri alıyor — ağ hatası / sunucu hatası sonrası yazılan tarih ve arama korunuyor mu; ağ hatası OLMAYAN koşuda canlı yenileme BKT-2 kabulündeki gibi mi; aynı yardımcıyı kullanan öbür ekranlar (BKT-3'ün canlı yükleme düzeltmesi) etkilenmedi mi (ders 10).
(f) BM-CI-3: iki e2e'nin tarih kutusu yardımcısı ürün davranışını gizliyor mu (ders 34) — yardımcı arka plan yenilemesi yarışını BEKLEYEREK mi geçiyor yoksa yarışı test içinde mi yutuyor; ürün tarafında kullanıcının yazdığı tarih aynı yarışta kayboluyor mu (gerçek tıklama + Tab + insan hızı; ders 12).
NE ARA: (1) GÖÇ (yukarıda (b)); (2) DEVİRSİZ DOSYADA DAVRANIŞ DEĞİŞMEMELİ ((a)); (3) DEVİRLİ DOSYA: takaslı devirden sonra yeni yıl — cari / kasa / banka / evrak / stok / KDV açılışları devirsiz yolla aynı sayılar (karar metinlerindeki örnekler), ödeme rolü, kayıt tahsilatı, ödeme sözü, evrak künyesi, Kural Farkı etkin fiş, Tablodan Aktar, bekleyen işlerin sınıfı — sayılarla; devirli dosyada her yazım yolunun kapısı; (4) DEVİR NEDEN DURDU ((d)); (5) KOMŞULAR (ders 10): değişen ortak yardımcıları (iletiler, ön denetim, plan okuyucusu, kapı, açılış, yaşlandırma, Ana Defter) kullanan HER çağıran `git grep` ile; Şirket Verisini Sıfırla, iki şirket, yedek / geri yükleme, mobil özet; (6) TESTLER: yeni testler eski kodda (t252-a611-oncesi) beklenen nedenle kırmızı mı (ders 38), mutasyonda rastlantıyla geçen test, yaşayan mutant; ders 59 — her kabul testinin verisi olası yanlış yolları (dağıtım sırası, tarih yerine vade ya da devir günü, yuvarlama) AYIRT EDİYOR mu: 'hangi yanlış kod bu testi geçerdi?' sorusunu her yeni kabul testi için kendin yanıtla, geçeni sayılarla yaz; Windows'ta dosya taşıyan / kilitleyen test — ders 48; dosya adları ders 33; (7) prensip §3 genel listesi: iki kişi aynı anda, yarıda kesilme, eski sürümden gelen veri.
YÖNTEM: prensip §3 — her bulgu GERÇEK programda betikle zorla üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; gerçek dış servis YOK), çıktıda sayı; eski kod AYRI SEYREK kopyada (/dev/shm bellektir: `git worktree add --detach --no-checkout /dev/shm/{AD}-eski t252-a611-oncesi` → `git -C <yer> sparse-checkout set server client test tools package.json package-lock.json` → `git -C <yer> checkout`; 2.5.1 için aynı düzenle `/dev/shm/{AD}-v251` etiket v2.5.1; ders 23, 54; işin bitince `git worktree remove` zorlamasız); not defterin BENZERSİZ: `{SP}/{AD}/` (ders 25). Koşular `bash {SP}/yuk-kilit.sh timeout -k 5 <sn> <komut>` (kibar paylaşılan ölçüm kilidi), ölçüm `flock -x -w 2400 {SP}/olcum.lock` aynı kilit; önce `cat /proc/loadavg`, 4'ün üstündeyse tek seferlik bekle; 30 dakikayı aşacak koşu ≤ 30 dk'lık parçalara bölünür (kullanıcı 02.12, AYNEN: "kapsayıcı kopmasına önlem olarak sen ve ajanlar 30 dakikayı geçecek testleri bölerek yapın"). `node_modules` için `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK); tarayıcı `PLAYWRIGHT_BROWSERS_PATH={SP}/pw-1194`; ekran denemesinde tarayıcının saati sunucunun sahte saatiyle aynı güne alınır (istemci 'bugün'ü tarayıcıdan okur — ders 14). Tam `npm test` YOK. 100 bin satırlık temiz veri: `{SP}/ana-kabul/temiz-100k` (OKUNUR, YAZILMAZ; kopyası kendi klasöründe, bellekte). `pkill` / `killall` / joker `rm` YOK; yalnız kendi tam yolun silinir (ders 36). GIT_DIR / GIT_WORK_TREE VERME (ders 54). Disk 5 GB'ın altına düşmez (şu an sınırda — büyük veri yalnız /dev/shm'de, bellek boş 2 GB'ın altına inmez). Kapsayıcı yenilenirse arka plan işleri ve /dev/shm silinir — ara sonuçlarını not defterindeki klasörüne yaz; rapor taslağının her bölümü biter bitmez not defterine yazılır.
RAPOR (son iletin): her bulgu için sınıf (YÜKSEK / ORTA / DÜŞÜK), dosya:satır, betik yolu + çıktı (sayılarla), kök neden, eski kodda durum (gerileme mi, önceden var mı), en küçük düzeltme önerisi ve hangi tura girmesi gerektiği (D4a TUR 13 / D4c TUR 2 / D5 / ayrı küçük tur); para / kapama / defter kuralı gerekiyorsa 'KULLANICIYA SORULMALI' (iki seçenek + öneri + sayılar; uç durumsa 'Uç durum böyle kalsın (BİLİNEN SINIR)'); sonra DOĞRULANMADI ve DENENMEYEN; 'SONRAKİ SÜRÜME' (programı / kullanıcıyı etkilemeyenler — 20.11 kuralı). Bulgu yoksa açıkça 'YÜKSEK / ORTA YOK'. Okuduğun dosyaların listesi (bağımsızlık denetimi için). Betiklerini ve ham çıktılarını not defterinde bırak (ana oturum yeniden üretir). Kendi arka plan işin sürerken rapor vermeden BİTİRME.
"""

if __name__ == '__main__':
    yol = ANA + '/' + DEVAM + '/dk-a611-istem.txt'
    open(yol, 'w', encoding='utf-8').write(DK)
    print('yazıldı', yol, len(DK))
