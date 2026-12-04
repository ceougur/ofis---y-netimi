#!/usr/bin/env python3
# 2.5.2 KİLİT TUR 4b-1 BİRLEŞİMİ için TEK dar kontrol görev metni: dk-k4b1-istem.txt — fark t252-k4b1-oncesi..t252-k4b1-birlesim (belge dışı).
# Kararlar 2.5.2 iş listesinden AYNEN (kilit4b1-uret.py'nin çekim bölümü AYNEN + bu farka özgü D satırları). Düzeltme ajanının görev metni /
# girdisi / raporu / tasarım notu / kanıtı ve ana oturumun yeniden koşu kanıtı VERİLMEZ (prensip §3, §9). Ana oturum, 03.12.2026.
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/dk-k4b1-uret.py   (ÖNCE: yerel etiketler t252-k4b1-oncesi = birleşimden önceki çalışma dalı ucu,
#           t252-k4b1-birlesim = birleşim + CI / yayın / npm listeleri commit'i)
import subprocess
ANA = '/home/user/ofis---y-netimi'
_k4 = open(ANA + '/docs/devir/2.5.2-DEVAM/kilit4b1-uret.py', encoding='utf-8').read()
_son = "TABAN = 't252-k4b1-taban'"
assert _k4.count(_son) == 1, 'kilit4b1 çekim bölümü bulunamadı'
exec(_k4[:_k4.index(_son)])  # ortak.py + IS2 + satir + Q_KLDK1, BMSORU, BMKLDK, BMK4A1, BMK4A2, BMDKK4A, Q_DKK4A, K_DKK4A, BMK4B0
BMK4B11 = satir('BM-K4B1-1 (KİLİT TUR 4b-1 RAPORU')
BMK4B12 = satir('BM-K4B1-2 (KİLİT 4b-1 AKIŞ')
Q_KLDK2 = satir('- S-KLDK-2 (SORULACAK')
Q_K31 = satir('- S-K3-1 (SORULACAK')
Q_KS352 = satir('- S-KS35-2 (SORULACAK')
Q_KS356 = satir('- S-KS35-6 (SORULACAK')
K8_252 = satir('8. Kilit paketi birleşimi — bekler')
for _e in ('t252-k4b1-oncesi', 't252-k4b1-birlesim', 't252-k4a-oncesi', 'v2.5.1'):
    assert subprocess.run(['git', '-C', ANA, 'rev-parse', '--verify', '-q', _e], capture_output=True).returncode == 0, 'etiket yok: ' + _e

AD = 'dk-k4b1'
ARALIK = 't252-k4b1-oncesi..t252-k4b1-birlesim'
YASAK = ("düzeltme ajanının görev metni, üreticisi, raporu ve tasarım notu (`docs/devir/2.5.2-DEVAM/kilit4b1-*`; önceki kilit turlarınınkiler de: "
         "`docs/devir/2.5.2-DEVAM/kilit4a-*`, `kilit3-*`, `docs/devir/2.5.1-DEVAM/kilit-*`, `kilit2-*`, `dk-kl-*`, `dk-k4a-*`), kanıtları (`docs/kanit/2026-12-03/kilit4b1-*` — "
         "farkta da görünürler, AÇMA; `docs/kanit/2026-12-03/kilit4a-*`, `docs/kanit/2026-11-2*/kilit*`, `docs/kanit/2026-12-02/kilit3*`), ana oturumun yeniden koşu "
         "kanıtları (`docs/kanit/2026-12-03/ana-k4b1/`, `ana-k4a/`, `ana-kl/`) ve not defteri (`" + SP + "/k252-k4b1/`, `" + SP + "/k252-k4a/`, `" + SP + "/k252-kl/`, "
         "`" + SP + "/k4b1-rapor.md`); iş listesinin KAYIT dosyası; kâhinlerin MODEL kodu (`test/bagimsiz/cari/model.py`, `test/bagimsiz/cari/uretici.py`, "
         "`test/bagimsiz/defter/kahin.py`, `test/bagimsiz/muhasebe/**/*.py`) — koşucuları (`npm run test:kahin-cari`, `npm run test:kahin-defter`, "
         "`test/bagimsiz/muhasebe-surucu/**`) okuyabilir ve koşabilirsin")
DK = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin — 2.5.2 KİLİT TUR 4b-1 BİRLEŞİMİ (DÖNEM KİLİDİ / DEFTER — para çekirdeği; eforun high); yalnız HATA ararsın, düzeltme / commit / push YAPMAZSIN, çalışma ağacının izlenen dosyalarına dokunmazsın. Yanıtın Türkçe.

ÖNCE oku: `CLAUDE.md` (anayasa, test kuralı, dersler 1–57, DEVİR NEDEN DURDU), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (TAMAMI — §3 senin kuralların). OKUMA (bağımsızlık — prensip §3; yalnız farkı, kararları ve programın kendisini kullan): {YASAK}.
KAPSAM (DURMA KURALI — yalnız bu fark): depo {ANA}; kendi ağacında `git reset --hard t252-k4b1-birlesim` ve `git log --oneline -1` ile doğrula; `git diff {ARALIK} -- . ':!docs'`. Fark iki işin birleşimi: (1) KİLİT TUR 4b-1: S-DKK4A-1 = A (aşağıda AYNEN) — Dönem Kilidi'nin ret iletisi, kilit kartı yazısı ve Kural Farkı Düzeltme ekranının ters kayıt ipucu TEK YERDE, sunucuda, kilidin ŞİMDİKİ yerine göre hesaplanır (istemci hesabı kalkar); yanıtta yapısal adımlar; 'en erken' gün yalnız geri yönde (ileri adım yok); KİLİT 4a dar kontrolünün iki küçük ileti / ipucu bulgusu (DÜŞÜK-1 / DÜŞÜK-2 — BM-DKK4A-1'de); TEK TABLO TESTİ (bütün kilit yerleri × bir ve iki fiş × iki saat dilimi × 2.5.1'in gerçek koduyla üretilmiş veri) + yeni ekran senaryosu `senaryo-kilit4b1-252` + kilit mutasyon testine yeni mutantlar; (2) ana oturum: bu ekran senaryosunun CI / yayın / npm listelerine eklenmesi. TEK BORÇ SIRASI (S-KLDK-2 / S-K3-1 / S-KS35-2 / S-KS35-6) bu farkta YOK — KİLİT TUR 4b-2'de (BM-K4B-0).
KULLANICI KARARLARI VE BAŞ MİMAR KARARLARI (AYNEN):
{K_DKK4A}
{Q_DKK4A}
{BMDKK4A}
{BMK4B0}
{Q_KLDK1}
{BMSORU}
{BMKLDK}
{BMK4A1}
{BMK4A2}
BU FARKA ÖZGÜ (2.5.2, AYNEN):
{BMK4B11}
{BMK4B12}
BU TURUN İŞİ OLMAYAN YANITLI SORULAR (KİLİT TUR 4b-2'de — bugünkü davranış KODDA kalır; bunları bulgu sayma, yalnız farkın bunların DIŞINA taşan bir etkisi var mı bak):
{Q_KLDK2}
{Q_K31}
{Q_KS352}
{Q_KS356}
İŞ LİSTESİNDEKİ SATIR: {K8_252}
{KURALLAR_KULLANICI}
KULLANICI (03.12.2026 ~09:40 UTC, AYNEN): "BİZ ŞUAN 2.5.1 SÜRÜMÜNÜ KULLANIYORUZ" — eski veri denemesi 2.5.1'in GERÇEK koduyla (etiket v2.5.1, ayrı seyrek kopya, programı çalıştırıp API'sinden girerek) üretilmiş veride yapılır; elle yazılmış veri yalnız ek denetimdir.
BAŞ MİMAR YORUMLARI (DEĞERLENDİR — karar metnine uyuyor mu; uymuyorsa ya da iki okuma çıkıyorsa raporda 'KULLANICIYA SORULMALI'):
(a) 'Kilidin ŞİMDİKİ yerine göre' hesap: 2.5.1'den gelen 'kilit fişin düzelttiği günden ÖNCE' verisinde ileti fişlerin düzelttiği dönemi şimdiki kilit günüyle anlatıyor (ör. 'kilitli dönemin (15.10.2025 ve öncesi)') — fiş daha geç bir günü düzeltmiş olsa da. Bu anlatım kullanıcıyı yanıltıyor mu, sayılar (fiş tutarı, Mutabakat 'Bilgi' satırı, Kural Değişikliği Farkı) bu veride doğru mu; aynı hesap başka bir yere (Mutabakat, devir ön denetimi, mobil özet) farklı sonuç veriyorsa YENİ bulgudur.
(b) BM-K4B1-1 (2)'deki ortak yardımcı (Dönem Kilidi yolu + devir ön denetimi) D4c TUR 2'ye verildi — bu farkta devir ön denetiminin kilit anlatımı ESKİ hesabıyla kalıyor; iki yerin aynı veride FARKLI şey söylediği bir durum (yeni kilit iletisi ↔ devir ön denetimi) kullanıcıyı yanlış adıma götürüyorsa sınıfını ve sayılarını yaz (bilinen, yeniden bulgu sayılmaz; yalnız ETKİSİ D4c TUR 2'nin kapsamını aşıyorsa yeni bulgu).
(c) Hız: değişen kod (kilit kartı GET, Kural Farkı ön izleme GET, ret yanıtı) etkin fiş sayısıyla büyüyor; büyük veride (100 bin satır) etkin fiş yokken ve fişli küçük veride eski ↔ yeni ölçüldü (yük ≤ 2). Büyük veride KİLİT VARKEN + etkin fiş varken bir yol kötüleşiyor mu (ölçüm yalnız yük ≤ 2 iken, `flock -x`).
(d) Kilit mutasyon testi ve tablo testi: yeni mutantlar gerçekten değişen davranışı mı yakalıyor, rastlantıyla mı geçiyor (ders 7, 34); önceki testlerin beklentisi GEVŞEDİ mi — eski hâlleriyle yan yana koş.
NE ARA: (1) SINIR: hedef = fişin düzelttiği gün (eşit), bir gün önce, bir gün sonra; şimdiki kilit = fişin düzelttiği gün / bir gün önce / bir gün sonra; iki etkin fişin her sırası ve AYNI günü düzelten iki fiş; ters kaydedilmiş fiş (etkin sayılmamalı); kilidi kaldırma (boş hedef); kilit ileri alma ve ilk kilit koyma DEĞİŞMEMELİ; ayın 1'i / yıl sonu / fiş günü = kilit günü; TZ=UTC ve TZ=Europe/Istanbul (ders 13, 22); (2) yanıttaki yapısal adımlar ile ileti metni AYNI şeyi mi söylüyor (sıra, gün, fiş numarası) — her kilit yerinde; adımlar ekrandan sırayla yürütülünce sonunda hedefe ulaşılıyor mu (çıkmaz yok); (3) değişen sunucu işlevini ve aynı kilit kuralını kullanan HER çağıran (`git grep` — ders 10): Dönem Kilidi ekranı, kapanış akışının kilidi, devir uygulayıcısının kilidi K'ye alıp geri koyması, Şirket Verisini Sıfırla, yedekten geri yükleme, iki şirket, kilit zinciri / kilit izi; (4) ekran: istemci hesabı kalktı — ekranda gösterilen ipucu / pasif neden sunucunun alanından mı, eski sunucuya / yanıtta alan yokken ekran ne gösteriyor; Ters Kaydet'in pasif nedeni görünür yazı mı, klavye / Tab ile erişim, iletiler ekranın adlarıyla ve DEVİR NEDEN DURDU düzeninde (iç kod / İngilizce yok), DERS 57 görünüm uyumu; (5) ESKİ VERİ: v2.5.1 GERÇEK koduyla üretilmiş, bir ve iki etkin Kural Farkı fişli ve kilitli veride (kilit fişin düzelttiği günde, sonrasında, ÖNCESİNDE) önce (t252-k4b1-oncesi) / sonra (t252-k4b1-birlesim) sayılar ve iletiler; (6) CI / yayın / npm listeleri: yeni ekran senaryosu üç listede de var mı, `test/ci-kapi-listesi.test.mjs` bunu tutuyor mu (listeden sil → kırmızı mı); tablo testi v2.5.1 etiketi olmayan ortamda (CI'nin Windows işi dahil) atlanıyor mu, atlanırsa kapının 'atlanan yok' kuralı ne yapıyor; (7) prensip §3 genel listesi: yedek geri yükleme, mutasyonda rastlantıyla geçen test, iki kişi aynı anda kilidi değiştirirken.
YÖNTEM: prensip §3 — her bulgu GERÇEK programda betikle zorla üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; gerçek dış servis YOK), çıktıda sayı; eski kod AYRI SEYREK kopyada (/dev/shm bellektir: `git worktree add --detach --no-checkout /dev/shm/{AD}-eski t252-k4b1-oncesi` → `git -C <yer> sparse-checkout set server client test tools package.json package-lock.json` → `git -C <yer> checkout`; 2.5.1 için aynı düzenle `/dev/shm/{AD}-v251` etiket v2.5.1; ders 23, 54; işin bitince `git worktree remove` zorlamasız); not defterin BENZERSİZ: `{SP}/{AD}/` (ders 25). Koşular `flock -s -w 3600 {SP}/olcum.lock timeout -k 5 <sn> <komut>`, ölçüm `flock -x` aynı kilit; önce `cat /proc/loadavg`, 4'ün üstündeyse tek seferlik bekle; 30 dakikayı aşacak koşu ≤ 30 dk'lık parçalara bölünür (kullanıcı 02.12, AYNEN: "kapsayıcı kopmasına önlem olarak sen ve ajanlar 30 dakikayı geçecek testleri bölerek yapın"). `node_modules` için `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK); tarayıcı `PLAYWRIGHT_BROWSERS_PATH={SP}/pw-1194`. Tam `npm test` YOK. 100 bin satırlık temiz veri: `{SP}/ana-kabul/temiz-100k` (OKUNUR, YAZILMAZ; kopyası kendi klasöründe). `pkill` / `killall` / joker `rm` YOK; yalnız kendi tam yolun silinir (ders 36). GIT_DIR / GIT_WORK_TREE VERME (ders 54). Disk 5 GB'ın altına düşmez. Kapsayıcı yenilenirse arka plan işleri ve /dev/shm silinir — ara sonuçlarını not defterindeki klasörüne yaz.
RAPOR (son iletin): her bulgu için sınıf (YÜKSEK / ORTA / DÜŞÜK), dosya:satır, betik yolu + çıktı (sayılarla), kök neden, eski kodda durum (gerileme mi, önceden var mı), en küçük düzeltme önerisi ve hangi tura girmesi gerektiği (KİLİT TUR 4b-2 / D4c TUR 2 / ayrı küçük tur); para / kapama / defter kuralı gerekiyorsa 'KULLANICIYA SORULMALI' (iki seçenek + öneri + sayılar; uç durumsa 'Uç durum böyle kalsın (BİLİNEN SINIR)'); sonra DOĞRULANMADI ve DENENMEYEN; 'SONRAKİ SÜRÜME' (programı / kullanıcıyı etkilemeyenler — 20.11 kuralı). Bulgu yoksa açıkça 'YÜKSEK / ORTA YOK'. Okuduğun dosyaların listesi (bağımsızlık denetimi için). Betiklerini ve ham çıktılarını not defterinde bırak (ana oturum yeniden üretir). Kendi arka plan işin sürerken rapor vermeden BİTİRME.
"""

if __name__ == '__main__':
    yol = ANA + '/' + DEVAM + '/dk-k4b1-istem.txt'
    open(yol, 'w', encoding='utf-8').write(DK)
    print('yazıldı', yol, len(DK))
