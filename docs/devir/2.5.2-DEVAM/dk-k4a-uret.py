#!/usr/bin/env python3
# 2.5.2 KİLİT TUR 4a BİRLEŞİMİ için TEK dar kontrol görev metni: dk-k4a-istem.txt — fark t252-k4a-oncesi..t252-k4a-birlesim (belge dışı).
# Kararlar 2.5.1 / 2.5.2 iş listelerinden AYNEN (kilit4a-uret.py'nin çekim bölümü AYNEN + bu farka özgü D satırları). Düzeltme ajanının görev metni /
# girdisi / raporu / tasarım notu / kanıtı ve ana oturumun yeniden koşu kanıtı VERİLMEZ (prensip §3, §9). Ana oturum, 03.12.2026.
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/dk-k4a-uret.py   (ÖNCE: yerel etiketler t252-k4a-oncesi = a0f4ce26d, t252-k4a-birlesim = 6acc83373)
import subprocess
ANA = '/home/user/ofis---y-netimi'
_k4 = open(ANA + '/docs/devir/2.5.2-DEVAM/kilit4a-uret.py', encoding='utf-8').read()
_son = "TABAN = 't252-f-sinama1'"
assert _k4.count(_son) == 1, 'kilit4a çekim bölümü bulunamadı'
exec(_k4[:_k4.index(_son)])  # ortak.py + IS / IS2 + satir / parca + Q_KD23, K_1816, KD34, Q_KLDK1, BMSORU, BMKLDK, K8_252
BMK4A1 = satir('BM-K4A-1 (KİLİT TUR 4a RAPORU', IS2)
BMK4A2 = satir('BM-K4A-2 (KİLİT 4a AKIŞ', IS2)
B12 = satir('KİLİT TUR 4a raporu §12', IS2)
Q_KLDK2 = satir('S-KLDK-2 (SORULACAK', IS2)
Q_K31 = satir('S-K3-1 (SORULACAK', IS2)
for _e in ('t252-k4a-oncesi', 't252-k4a-birlesim', 'v2.5.1'):
    assert subprocess.run(['git', '-C', ANA, 'rev-parse', '--verify', '-q', _e], capture_output=True).returncode == 0, 'etiket yok: ' + _e

AD = 'dk-k4a'
ARALIK = 't252-k4a-oncesi..t252-k4a-birlesim'
YASAK = ("düzeltme ajanının görev metni, üreticisi, raporu ve tasarım notu (`docs/devir/2.5.2-DEVAM/kilit4a-*`; önceki kilit turlarınınkiler de: "
         "`docs/devir/2.5.1-DEVAM/kilit-*`, `kilit2-*`, `docs/devir/2.5.2-DEVAM/kilit3-*`, `dk-kl-*`), kanıtları (`docs/kanit/2026-12-03/kilit4a-*` — farkta da görünürler, "
         "AÇMA; `docs/kanit/2026-11-2*/kilit*`, `docs/kanit/2026-12-02/kilit3*`), ana oturumun yeniden koşu kanıtları (`docs/kanit/2026-12-03/ana-k4a/`, `ana-kl/`) "
         "ve not defteri (`" + SP + "/k252-k4a/`, `" + SP + "/k252-kl/`); iş listesinin KAYIT dosyası; kâhinlerin MODEL kodu (`test/bagimsiz/cari/model.py`, "
         "`test/bagimsiz/cari/uretici.py`, `test/bagimsiz/defter/kahin.py`, `test/bagimsiz/muhasebe/**/*.py`) — koşucuları (`npm run test:kahin-cari`, "
         "`npm run test:kahin-defter`, `test/bagimsiz/muhasebe-surucu/**`) okuyabilir ve koşabilirsin")
DK = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin — 2.5.2 KİLİT TUR 4a BİRLEŞİMİ (DÖNEM KİLİDİ / DEFTER — para çekirdeği; eforun high); yalnız HATA ararsın, düzeltme / commit / push YAPMAZSIN, çalışma ağacının izlenen dosyalarına dokunmazsın. Yanıtın Türkçe.

ÖNCE oku: `CLAUDE.md` (anayasa, test kuralı, dersler 1–57, DEVİR NEDEN DURDU), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (TAMAMI — §3 senin kuralların). OKUMA (bağımsızlık — prensip §3; yalnız farkı, kararları ve programın kendisini kullan): {YASAK}.
KAPSAM (DURMA KURALI — yalnız bu fark): depo {ANA}; kendi ağacında `git reset --hard t252-k4a-birlesim` ve `git log --oneline -1` ile doğrula; `git diff {ARALIK} -- . ':!docs'`. Fark iki işin birleşimi: (1) KİLİT TUR 4a: S-KLDK-1 = A (aşağıda AYNEN) — etkin Kural Farkı Düzeltme Fişi varken Dönem Kilidi'ni geri alma, fişin DÜZELTTİĞİ güne kadar kabul, öncesine ret; ret iletisi (fişin düzelttiği dönem, en erken gün, üç adım); iki etkin fişte kural fiş başına; Kural Farkı Düzeltme ekranında Ters Kaydet kilitli dönemde pasif + görünür nedeni; Ters Kaydet onay metni; kilit mutasyon testine yeni mutantlar ve eski kilit yolu fikstürünün değişimi; yeni ekran senaryosu `senaryo-kilit4a-252`; (2) ana oturum: bu ekran senaryosunun CI / yayın / npm listelerine eklenmesi.
KULLANICI KARARLARI VE BAŞ MİMAR KARARLARI (AYNEN):
{Q_KLDK1}
{BMSORU}
{BMKLDK}
{K_1816}
- MUHASEBE KÂHİNİ DEVİR BAKIMI 3 (etkin fiş): {KD34}
{Q_KD23}
BU FARKA ÖZGÜ (2.5.2, AYNEN):
{BMK4A1}
{BMK4A2}
{B12}
BU TURUN İŞİ OLMAYAN YANITLI SORULAR (KİLİT TUR 4b'de — bugünkü davranış KODDA kalır; bunları bulgu sayma, yalnız farkın bunların DIŞINA taşan bir etkisi var mı bak):
{Q_KLDK2}
{Q_K31}
İŞ LİSTESİNDEKİ SATIR: {K8_252}
{KURALLAR_KULLANICI}
KULLANICI (03.12.2026 ~09:40 UTC, AYNEN): "BİZ ŞUAN 2.5.1 SÜRÜMÜNÜ KULLANIYORUZ" — eski veri denemesi 2.5.1'in GERÇEK koduyla (etiket v2.5.1, ayrı seyrek kopya, programı çalıştırıp API'sinden girerek) üretilmiş veride yapılır; elle yazılmış veri yalnız ek denetimdir.
BAŞ MİMAR YORUMLARI (DEĞERLENDİR — karar metnine uyuyor mu; uymuyorsa ya da iki okuma çıkıyorsa raporda 'KULLANICIYA SORULMALI'):
(a) BM-K4A-2 (2)'nin kart yazısı gerilemesi (2.5.1'den gelen 'kilit fişin düzelttiği günden önce' verisi) BİLİNİYOR ve KİLİT TUR 4b'ye verildi — yeniden bulgu yazma; AMA aynı yanlış hesap (dönem / en erken gün) başka bir yere de taşıyorsa (ret iletisi, Mutabakat 'Bilgi' satırı, Kural Farkı ekranı, Ters Kaydet pasif nedeni, devir ön denetimi, mobil özet) o yer YENİ bulgudur; 2.5.1 verisinde KURAL (409 / 200) ve defter sayıları doğru mu, bunu da bağımsız doğrula.
(b) BM-K4A-1 EK'teki hız değerlendirmesi ('ölçülen veride etkin fiş yok → değişen kod çalışmaz; fişli yolda yalnız etkin fiş sayısı kadar bellek içi gruplama, veri tabanı okuması eskisinden fazla değil'): fişli yolu (bir ve iki etkin fiş, 100 bin satır) eski ↔ yeni ölç; kötüleşme varsa bulgu (ölçüm yalnız yük ≤ 2 iken).
(c) Ters Kaydet onay metninin yeni hâli ('ters kayıt fişin kendi tarihiyle'): programın Ters Kaydet'te gerçekten yazdığı tarih bu mu — fiş kilitli dönemdeyken, kilit fişin tarihindeyken, kilit yokken.
(d) Kilit mutasyon testi ve eski kilit yolu fikstürü değişti: değişiklik önceki mutantların yakalanmasını ya da önceki testlerin beklentisini GEVŞETTİ mi (ders 7, 34) — eski hâlleriyle yan yana koş.
NE ARA: (1) SINIR: hedef = fişin düzelttiği gün (eşit), bir gün önce, bir gün sonra; iki etkin fişin her sırası; ters kaydedilmiş fiş (etkin sayılmamalı); kilidi kaldırma (boş hedef); kilit ileri alma ve ilk kilit koyma DEĞİŞMEMELİ; ayın 1'i / yıl sonu / fiş günü = kilit günü; TZ=UTC ve TZ=Europe/Istanbul (ders 13, 22); (2) değişen sunucu işlevini ve aynı kilit kuralını kullanan HER çağıran (`git grep` — ders 10): Dönem Kilidi ekranı, kapanış akışının kilidi, devir uygulayıcısının kilidi K'ye alıp geri koyması, Şirket Verisini Sıfırla, yedekten geri yükleme, iki şirket, kilit zinciri / kilit izi — 4a'nın reddi bunlardan birini istemeden durduruyor mu; (3) ekran: Ters Kaydet'in pasif nedeni görünür yazı mı, klavye / Tab ile erişim, iletiler ekranın adlarıyla ve DEVİR NEDEN DURDU düzeninde (iç kod / İngilizce yok), DERS 57 görünüm uyumu (yeni yazı / düğme komşusuyla aynı yazı ailesi, punto, yükseklik); (4) ESKİ VERİ: v2.5.1 ve v2.4.9 GERÇEK koduyla üretilmiş, etkin Kural Farkı fişli ve kilitli veride önce (t252-k4a-oncesi) / sonra (t252-k4a-birlesim) sayılar ve iletiler; (5) CI / yayın / npm listeleri: yeni ekran senaryosu üç listede de var mı, `test/ci-kapi-listesi.test.mjs` bunu tutuyor mu (listeden sil → kırmızı mı); (6) prensip §3 genel listesi: yedek geri yükleme, mutasyonda rastlantıyla geçen test, iki kişi aynı anda kilidi değiştirirken.
YÖNTEM: prensip §3 — her bulgu GERÇEK programda betikle zorla üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; gerçek dış servis YOK), çıktıda sayı; eski kod AYRI SEYREK kopyada (/dev/shm bellektir: `git worktree add --detach --no-checkout /dev/shm/{AD}-eski t252-k4a-oncesi` → `git -C <yer> sparse-checkout set server client test tools package.json package-lock.json` → `git -C <yer> checkout`; 2.5.1 için aynı düzenle `/dev/shm/{AD}-v251` etiket v2.5.1; ders 23, 54; işin bitince `git worktree remove` zorlamasız); not defterin BENZERSİZ: `{SP}/{AD}/` (ders 25). Koşular `flock -s -w 3600 {SP}/olcum.lock timeout -k 5 <sn> <komut>`, ölçüm `flock -x` aynı kilit; önce `cat /proc/loadavg`, 4'ün üstündeyse tek seferlik bekle; 30 dakikayı aşacak koşu ≤ 30 dk'lık parçalara bölünür (kullanıcı 02.12, AYNEN: "kapsayıcı kopmasına önlem olarak sen ve ajanlar 30 dakikayı geçecek testleri bölerek yapın"). `node_modules` için `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK); tarayıcı `PLAYWRIGHT_BROWSERS_PATH={SP}/pw-1194`. Tam `npm test` YOK. 100 bin satırlık temiz veri: `{SP}/ana-kabul/temiz-100k` (OKUNUR, YAZILMAZ; kopyası kendi klasöründe). `pkill` / `killall` / joker `rm` YOK; yalnız kendi tam yolun silinir (ders 36). GIT_DIR / GIT_WORK_TREE VERME (ders 54). Disk 5 GB'ın altına düşmez. Kapsayıcı yenilenirse arka plan işleri ve /dev/shm silinir — ara sonuçlarını not defterindeki klasörüne yaz.
RAPOR (son iletin): her bulgu için sınıf (YÜKSEK / ORTA / DÜŞÜK), dosya:satır, betik yolu + çıktı (sayılarla), kök neden, eski kodda durum (gerileme mi, önceden var mı), en küçük düzeltme önerisi ve hangi tura girmesi gerektiği (KİLİT TUR 4b / D4c TUR 2 / ayrı küçük tur); para / kapama / defter kuralı gerekiyorsa 'KULLANICIYA SORULMALI' (iki seçenek + öneri + sayılar; uç durumsa 'Uç durum böyle kalsın (BİLİNEN SINIR)'); sonra DOĞRULANMADI ve DENENMEYEN; 'SONRAKİ SÜRÜME' (programı / kullanıcıyı etkilemeyenler — 20.11 kuralı). Bulgu yoksa açıkça 'YÜKSEK / ORTA YOK'. Okuduğun dosyaların listesi (bağımsızlık denetimi için). Betiklerini ve ham çıktılarını not defterinde bırak (ana oturum yeniden üretir). Kendi arka plan işin sürerken rapor vermeden BİTİRME.
"""

if __name__ == '__main__':
    yol = ANA + '/' + DEVAM + '/dk-k4a-istem.txt'
    open(yol, 'w', encoding='utf-8').write(DK)
    print('yazıldı', yol, len(DK))
