#!/usr/bin/env python3
# 2.5.2 D4a TUR 2 + 3 + 4 + 5 BİRLEŞİMİ için TEK dar kontrol görev metni: dk-d4a2345-istem.txt — fark t252-d4a2345-oncesi..t252-d4a2345-birlesim (belge dışı).
# Kararlar 2.5.2 iş listesinden AYNEN (d4a5-uret.py'nin çekim bölümündeki KARAR satırları AYNEN + bu farka özgü D satırları). Düzeltme ajanlarının görev metni /
# girdisi / raporu (d4a4 raporunun bölümleri dahil — R3_* / R4_* KULLANILMAZ) / tasarım notu / kanıtı ve ana oturumun yeniden koşu kanıtı VERİLMEZ (prensip §3, §9).
# Ana oturum, 04.12.2026. Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/dk-d4a2345-uret.py   (ÖNCE: yerel etiketler t252-d4a2345-oncesi = birleşimden önceki
#           çalışma dalı ucu, t252-d4a2345-birlesim = birleşim commit'i; iş listesi D'de BM-D4A2345-HIZ ve BM-D4A2345-EKRAN)
import subprocess
ANA = '/home/user/ofis---y-netimi'
_d5 = open(ANA + '/docs/devir/2.5.2-DEVAM/d4a5-uret.py', encoding='utf-8').read()
_son = "TABAN = 't252-d4a5-taban'"
assert _d5.count(_son) == 1, 'd4a5 çekim bölümü bulunamadı'
exec(_d5[:_d5.index(_son)])  # ortak.py (SP, DEVAM, KURALLAR_KULLANICI, kurallar) + IS2 + KARARLAR_D4A2, BM_SORU1, BM_D4A2_1, BM_D4A2_AK2, BM_D4A3_1, BM_D4A4_1, SORU_D4A4, ZINCIR …
IS2 = open(ANA + '/docs/2.5.2-IS-LISTESI.md', encoding='utf-8').read()
def tek(anahtar, metin=IS2):
    satirlar = [l for l in metin.split('\n') if anahtar in l]
    assert len(satirlar) == 1, f'{anahtar!r}: {len(satirlar)} satır'
    return satirlar[0]
K_D4A4 = tek('KULLANICI KARARI 03.12.2026 13:55 UTC — S-D4A4-1 = A')
BM_D4A5_1 = tek('BM-D4A5-1 (D4a TUR 5 raporu')
BM_HIZ = tek('BM-D4A2345-HIZ (D4a TUR 2 + 3 + 4 + 5')
BM_EKRAN = tek('BM-D4A2345-EKRAN (')
K9 = tek('9. Devir: D4a tur 2 — bekler: 1, 8')
SORU_EKRAN = tek('- S-D4A2345-1 (')
K_SORU3 = tek('KULLANICI KARARI 04.12.2026')
for _e in ('t252-d4a2345-oncesi', 't252-d4a2345-birlesim', 't252-d4a2345-sinama1', 'v2.5.1'):
    assert subprocess.run(['git', '-C', ANA, 'rev-parse', '--verify', '-q', _e], capture_output=True).returncode == 0, 'etiket yok: ' + _e

AD = 'dk-d4a2345'
ARALIK = 't252-d4a2345-oncesi..t252-d4a2345-birlesim'
YASAK = ("düzeltme ajanlarının görev metinleri, üreticileri, raporları ve tasarım notları (`docs/devir/2.5.2-DEVAM/d4a*` — `d4a2-*`, `d4a2d*`, `d4a3-*`, `d4a4-*`, `d4a5-*`, "
         "`d4a5d-*`, `d4a6-*`, `d4a7*`, `d4a8-*`; önceki devir turlarınınkiler de: `d4a1-*`, `d4b*`, `d4c*`, `dv-*`, `docs/devir/2.5.1-DEVAM/**`), devir dar kontrollerinin görev "
         "metinleri ve raporları (`docs/devir/2.5.2-DEVAM/dk-dv-*`, `dk-f-*`, `dk-mbd*`), kanıtları (`docs/kanit/2026-12-0*/d4a*` — farkta da görünürler, AÇMA; "
         "`docs/kanit/2026-12-0*/d4b*`, `d4c*`, `dv*`), ana oturumun yeniden koşu ve ölçüm kanıtı (`docs/kanit/2026-12-0*/ana-*`) ve not defteri (`" + SP + "/k252-d4a*/`, "
         "`" + SP + "/k252-dv*/`, `" + SP + "/d4a*/`); iş listesinin KAYIT dosyası; kâhinlerin MODEL kodu (`test/bagimsiz/cari/model.py`, `test/bagimsiz/cari/uretici.py`, "
         "`test/bagimsiz/defter/kahin.py`, `test/bagimsiz/muhasebe/**/*.py`, `test/bagimsiz/devir/**/*.py`) — koşucuları (`npm run test:kahin-cari`, `npm run test:kahin-defter`, "
         "`test/bagimsiz/muhasebe-surucu/**`) okuyabilir ve koşabilirsin")
DK = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin — 2.5.2 D4a TUR 2 + 3 + 4 + 5 BİRLEŞİMİ (YIL SONU DEVRİ — devri uygulayan çekirdek, göç, defter / açılış; para çekirdeği; eforun high); yalnız HATA ararsın, düzeltme / commit / push YAPMAZSIN, çalışma ağacının izlenen dosyalarına dokunmazsın. Yanıtın Türkçe.

ÖNCE oku: `CLAUDE.md` (anayasa, test kuralı, dersler 1–58, DEVİR NEDEN DURDU), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (TAMAMI — §3 senin kuralların), `docs/devir/DEVIR-PLANI.md` (plan — devrin ne yapması gerektiği). OKUMA (bağımsızlık — prensip §3; yalnız farkı, kararları, planı ve programın kendisini kullan): {YASAK}.
KAPSAM (DURMA KURALI — yalnız bu fark): depo {ANA}; kendi ağacında `git reset --hard t252-d4a2345-birlesim` ve `git log --oneline -1` ile doğrula; `git diff {ARALIK} -- . ':!docs'`. Fark DÖRT devir turunun birlikte birleşimidir (sınama ağacı t252-d4a2345-sinama1, çalışma dalına çakışmasız birleşti — iki tarafın ortak tek dosyası cari yolları, farklı bölümlerde): D4a TUR 2 (devirli dosyada defter / açılış satırları, arşiv başvurusu tablosu, göç, devirli carinin türü, kapı süzgeci), TUR 3 (kuyruk, takas), TUR 4 (bekleyen işler, evrak tahsili, iş parçacığı, kapı, kilit istisnası) ve TUR 5 (Hesabı Atanmamış banka hareketi, dönem sonucu, devir evrakı, şüpheli alacak devri). BUGÜN kullanıcı devri YAPAMAZ (devir sihirbazı ekranı henüz yok — D5); ama bu farkın GÖÇLERİ ve devirsiz dosyaya dokunan her değişikliği güncellemeyle BÜTÜN müşterilerin verisinde çalışır — en yüksek öncelik orası.
KULLANICI KARARLARI VE BAŞ MİMAR KARARLARI (AYNEN):
{KARARLAR_D4A2}
{BM_SORU1}
{BM_D4A2_1}
{BM_D4A2_AK2}
{BM_D4A3_1}
{BM_D4A4_1}
{SORU_D4A4}
{K_D4A4}
{BM_D4A5_1}
BU FARKA ÖZGÜ (2.5.2, AYNEN — ana oturumun hız kabul ölçümü ve ekran yürüyüşü kararları; ölçüm / yürüyüş kanıtı VERİLMEZ, sayılar karar metnindedir):
{BM_HIZ}
{BM_EKRAN}
KULLANICIYA SORULAN VE YANITLANAN (C; ders 43 — yanıt A, kod D4a TUR 9'da, BU FARKTA HENÜZ YOK; bu farkta Devir sütununun bugünkü davranışı 'bilinen'): {SORU_EKRAN}
KULLANICI KARARI (AYNEN — (4) bu soru; (1), (2), (3) başka işler, bu farkta değerlendirilmez; (5) ders 58): {K_SORU3}
İŞ LİSTESİNDEKİ SATIR: {K9}
{KURALLAR_KULLANICI}
KULLANICI (03.12.2026 ~09:40 UTC, AYNEN): "BİZ ŞUAN 2.5.1 SÜRÜMÜNÜ KULLANIYORUZ" — eski veri denemesi 2.5.1'in GERÇEK koduyla (etiket v2.5.1, ayrı seyrek kopya, programı çalıştırıp API'sinden girerek) üretilmiş veride yapılır; elle yazılmış veri yalnız ek denetimdir.
BAŞ MİMAR YORUMLARI (DEĞERLENDİR — karar metnine uyuyor mu; uymuyorsa ya da iki okuma çıkıyorsa raporda 'KULLANICIYA SORULMALI'):
(a) HIZ KABULÜ (BM-D4A2345-HIZ (2)): devirli 100 bin veride Mutabakat ~+%7,5 'kötüleşen birleşmez' kuralına rağmen KABUL edildi — gerekçe karşılaştırılan ara tabanın (D4a TUR 4 tabanı) üç sahte başarısızlık vermesi. Değerlendir: (i) üç başarısızlık gerçekten SAHTE mi (devirli dosyada şüpheli alacak kayıtları, fatura ↔ evrak, Kural Değişikliği Farkı); (ii) Kural Değişikliği Farkı denetiminin devirli dosyada HİÇ üretilmemesi doğru mu, yoksa gerçek bir farkı gizliyor mu (kilitli dönemin donmuş defteri devirli dosyada neden yok); (iii) +%7,5'in kaynağı gerçekten bu denetimlerin artık doğru çalışması mı — devirsiz dosyada ölçülebilir bir kötüleşme var mı.
(b) DEVİRLİ DOSYADA KAPI 'full' (BM-D4A2345-HIZ (3)): her yazım ~2 sn 'taban sapması' nedeniyle tam yoldan. Ana oturumun olası nedeni (DOĞRULANMADI): tabandaki başarısız açılış denetimleri. Kök nedeni bul (hangi denetim, hangi satır), bu farkın kodu mu yoksa önceden mi (D4a TUR 4 tabanında da aynı ölçüldü); kapının yazımı reddetmesi gerekirken geçirdiği ya da geçirmesi gerekirken reddettiği bir durum var mı.
(c) EKRAN YÜRÜYÜŞÜ BULGU-1 (BM-D4A2345-EKRAN; ana oturum carinin türünü değiştirme yolunda yeniden üretti — 'bilinen' sayılır): devirli dosyada kapalı dönem iletilerinin bir kısmı devire uyarlanmış (genel kilit yardımcıları), cari ekranının kendi kilit denetimi uyarlanmamış — 'yönetici dönem kilidini açmalı' önerisi devirli dosyada çıkmaz yol (kilit devir tabanının altına açılamıyor), devirli carinin kendi iletisi hiç görünmüyor. AYNI KALIBI kullanan BÜTÜN yolları bul (`git grep` — ders 10: kilit iletisi üreten her yer; taksit kartı aktarma yolları dahil), her biri için devirli dosyada ne yazıyor, kullanıcıyı hangi adıma götürüyor (DEVİR NEDEN DURDU düzeni: ne oldu / neden / ne yapmalı / nereye; iç kod / İngilizce / ISO tarih yok) — sınıfını ve sayılarını yaz.
(d) DEVİRLİ DOSYADA GEÇEN YIL: yeni yıl dosyasında geçen yılın dönemi seçilince raporlar sıfır gösteriyor (hareketler arşivde). Kullanıcıya arşivi işaret eden bir yazı var mı; Rapor Merkezi'nin 'boş dönemde ipucu' kuralı (anayasa 'Kalıcı ürün kararları — Raporlar') burada nasıl davranıyor — plan (DEVIR-PLANI) bu durum için ne diyor.
(e) BULGU-2 (BM-D4A2345-EKRAN; KG-17 A — ana oturum yeni yıl Hesap Planı Mizanı'nda müşteri hesabında cari başına brüt devir buldu, D4a TUR 9'a — 'bilinen' sayılır) ve S-D4A2345-1 (Cari Mizanı'nın Devir sütunu — kullanıcı yanıtladı: A, kod D4a TUR 9'da): aynı brütlük başka hesaplarda ve raporlarda da var mı (tedarikçi / diğer cari hesapları, Alt Hesap Mizanı, Yevmiye, Ana Defter, yeni yılın Gelir Tablosu = 0 ve Bilanço), arşivdeki K kapanış mizanı ile yeni yıl açılışı hesap hesap eşit mi (DEVIR-PLANI 'açılış farkı fişi'); devir kâhininin koşucusu varsa koşabilirsin (model kodunu OKUMA). Cari Mizanı için kendi seçimini 'doğru' diye yazma — iki okuma çıkarsa 'KULLANICIYA SORULMALI' altında sayılarla.
NE ARA: (1) GÖÇ — BÜTÜN MÜŞTERİLER: farkın göçlerini (şema sürümü artışları) 2.5.1'in GERÇEK koduyla üretilmiş dolu veride (12+ ay, iki şirket, kilitli dönem, Kural Farkı Düzeltme Fişi, şüpheli alacak, çek / senet, POS, banka) çalıştır: göç yarıda kesilirse (süreç öldürme), disk dolu, kilitli dosya, iki kez çalışma (eşgüçlülük), yedekten geri yükleme (eski yedek yeni programa; yeni yedek — göçlü — geri yüklenince), şema sürüm kapısı (`test/sema-kapisi-bs7*`) — sayılar (cari bakiye, kasa, mizan, Mutabakat) göçten önce = sonra; (2) DEVİRSİZ DOSYADA DAVRANIŞ DEĞİŞMEMELİ: Mutabakat, Ana Defter, açılış 519, cari / kasa / banka / evrak ekranları, kapı yolu — t252-d4a2345-oncesi ↔ birleşim bayt bayt (tek beklenen fark: açılış 519 satırında iki yeni sıfır alt kalem — BM-D4A2345-HIZ (1)); iki TZ (ders 13, 22); (3) DEVİRLİ DOSYA: takaslı devirden sonra yeni yıl — cari / kasa / banka / evrak / stok açılışları devirsiz yolla aynı sayılar (devirli = devirsiz, karar metinlerindeki örnekler), arşiv başvurusu (arşivdeki belgeye bağ sessizce kopmaz — B1), Hesabı Atanmamış banka hareketi, şüpheli alacağın devri, devir evrakının tahsili, dönem sonucu (590 / 591 → 570 / 580) — sayılarla; devirli dosyada her yazım yolunun kapısı; (4) DEVİR NEDEN DURDU: devri durduran ve devirli dosyada bir işlemi reddeden HER ileti — dört alan, açık Türkçe, ekranın adlarıyla, iç kod / ISO tarih yok, 'nereye' gerçekten açılabilen bir ekran mı, 'ne yapmalı' gerçekten yapılabilir mi (çıkmaz yok); (5) KOMŞULAR (ders 10): değişen ortak yardımcıları (kilit / kapı / açılış / arşiv başvurusu / takas) kullanan HER çağıran `git grep` ile; Şirket Verisini Sıfırla, iki şirket, yedek / geri yükleme, mobil özet; (6) TESTLER: yeni testler eski kodda (t252-d4a2345-oncesi) beklenen nedenle kırmızı mı, mutasyonda rastlantıyla geçen test, yaşayan mutant; Windows'ta dosya taşıyan / kilitleyen test (takas) — ders 48; (7) prensip §3 genel listesi: iki kişi aynı anda, yarıda kesilme, eski sürümden gelen veri.
YÖNTEM: prensip §3 — her bulgu GERÇEK programda betikle zorla üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; gerçek dış servis YOK), çıktıda sayı; eski kod AYRI SEYREK kopyada (/dev/shm bellektir: `git worktree add --detach --no-checkout /dev/shm/{AD}-eski t252-d4a2345-oncesi` → `git -C <yer> sparse-checkout set server client test tools package.json package-lock.json` → `git -C <yer> checkout`; 2.5.1 için aynı düzenle `/dev/shm/{AD}-v251` etiket v2.5.1; ders 23, 54; işin bitince `git worktree remove` zorlamasız); not defterin BENZERSİZ: `{SP}/{AD}/` (ders 25). Koşular `bash {SP}/yuk-kilit.sh timeout -k 5 <sn> <komut>` (kibar paylaşılan ölçüm kilidi), ölçüm `flock -x -w 2400 {SP}/olcum.lock` aynı kilit; önce `cat /proc/loadavg`, 4'ün üstündeyse tek seferlik bekle; 30 dakikayı aşacak koşu ≤ 30 dk'lık parçalara bölünür (kullanıcı 02.12, AYNEN: "kapsayıcı kopmasına önlem olarak sen ve ajanlar 30 dakikayı geçecek testleri bölerek yapın"). `node_modules` için `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK); tarayıcı `PLAYWRIGHT_BROWSERS_PATH={SP}/pw-1194`; ekran denemesinde tarayıcının saati sunucunun sahte saatiyle aynı güne alınır (istemci 'bugün'ü tarayıcıdan okur — ders 14). Tam `npm test` YOK. 100 bin satırlık temiz veri: `{SP}/ana-kabul/temiz-100k` (OKUNUR, YAZILMAZ; kopyası kendi klasöründe, bellekte). `pkill` / `killall` / joker `rm` YOK; yalnız kendi tam yolun silinir (ders 36). GIT_DIR / GIT_WORK_TREE VERME (ders 54). Disk 5 GB'ın altına düşmez (şu an sınırda — büyük veri yalnız /dev/shm'de, bellek boş 2 GB'ın altına inmez). Kapsayıcı yenilenirse arka plan işleri ve /dev/shm silinir — ara sonuçlarını not defterindeki klasörüne yaz; rapor taslağının her bölümü biter bitmez not defterine yazılır.
RAPOR (son iletin): her bulgu için sınıf (YÜKSEK / ORTA / DÜŞÜK), dosya:satır, betik yolu + çıktı (sayılarla), kök neden, eski kodda durum (gerileme mi, önceden var mı), en küçük düzeltme önerisi ve hangi tura girmesi gerektiği (D4a TUR 6 + 7 AKIŞ'ı / D4a TUR 9 / D4c TUR 2 / D5 / ayrı küçük tur); para / kapama / defter kuralı gerekiyorsa 'KULLANICIYA SORULMALI' (iki seçenek + öneri + sayılar; uç durumsa 'Uç durum böyle kalsın (BİLİNEN SINIR)'); sonra DOĞRULANMADI ve DENENMEYEN; 'SONRAKİ SÜRÜME' (programı / kullanıcıyı etkilemeyenler — 20.11 kuralı). Bulgu yoksa açıkça 'YÜKSEK / ORTA YOK'. Okuduğun dosyaların listesi (bağımsızlık denetimi için). Betiklerini ve ham çıktılarını not defterinde bırak (ana oturum yeniden üretir). Kendi arka plan işin sürerken rapor vermeden BİTİRME.
"""

if __name__ == '__main__':
    yol = ANA + '/' + DEVAM + '/dk-d4a2345-istem.txt'
    open(yol, 'w', encoding='utf-8').write(DK)
    print('yazıldı', yol, len(DK))
