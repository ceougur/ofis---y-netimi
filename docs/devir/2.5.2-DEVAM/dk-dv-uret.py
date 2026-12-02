#!/usr/bin/env python3
# 2.5.2 (c) DEVİR BİRLEŞİMİ için TEK dar kontrol görev metni: dk-dv-istem.txt — fark t252-dv-oncesi..t252-dv-birlesim (devir sürücüsü t251-sur + D4a TUR 1 + D4b TUR 1 +
# ana oturumun birleşim düzeltmesi: maliyet bağsızlık taraması). Kararlar 2.5.1 / 2.5.2 iş listelerinden AYNEN (d4b1-uret.py'nin çekim bölümü AYNEN). Düzeltme ajanlarının
# görev metni / raporu / tasarım notu / kanıtı VERİLMEZ (prensip §3). Ana oturum, 02.12.2026.
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/dk-dv-uret.py   (ÖNCE: etiketler t252-dv-oncesi = 94aef13c, t252-dv-birlesim = çalışma dalındaki birleşim commit'i)
import subprocess
ANA = '/home/user/ofis---y-netimi'
_d4b1 = open(ANA + '/docs/devir/2.5.2-DEVAM/d4b1-uret.py', encoding='utf-8').read()
_son = "TABAN = 't252-d4b1-taban'"
assert _d4b1.count(_son) == 1, 'd4b1 çekim bölümü bulunamadı'
exec(_d4b1[:_d4b1.index(_son)])  # ortak.py + 2.5.1 çekimleri (ZINCIR, NEDEN, K_0707, K_KD, PD, K_UZ1, UZ_UYG, UZMAN, UZ_EKSIK, KD_OKUMA, KD28, SUR5, BM_10, T5_DOG, K_T51) + IS2, P15, BM_D4B, YER_252, WA_252
BM_D4A1 = satir('BAŞ MİMAR KARARI 02.12.2026 14:20 UTC (kullanıcıya gösterilir, değiştirebilir) — (1) BM-D4A1-1', IS2)
K_D4A1 = satir('KULLANICI KARARI 02.12.2026 14:23 UTC (AYNEN: "önerilerini uygula") — S-D4A1-1 = A', IS2)
BM_D4B1 = satir('BM-D4B1 (D4b TUR 1 raporu', IS2)
Q_D4B1 = satir('S-D4B1-1 (SORULACAK', IS2)
BM_SUR7 = satir('BM-SUR7 (kullanıcıya gösterilir', IS2)
for _e in ('t252-dv-oncesi', 't252-dv-birlesim'):
    assert subprocess.run(['git', '-C', ANA, 'rev-parse', '--verify', '-q', _e], capture_output=True).returncode == 0, 'etiket yok: ' + _e

AD = 'dk-dv'
ARALIK = 't252-dv-oncesi..t252-dv-birlesim'
YASAK = ("düzeltme ajanlarının görev metinleri, raporları ve tasarım notları (`docs/devir/2.5.2-DEVAM/d4a1-*`, `d4b1-*`, `d4b2-*`, `d4c1-*`, `sur7-*`; `docs/devir/2.5.1-DEVAM/sur-*`, `d4a1-*`), kanıtları "
         "(`docs/kanit/2026-12-02/d4a1-*`, `d4b1-*`, `docs/kanit/2026-11-27/sur-*`), ana oturumun yeniden koşu kanıtı (`docs/kanit/2026-12-02/ana-dv/`) ve not defteri (`" + SP + "/k252-dv/`); "
         "iş listesinin KAYIT dosyası; muhasebe kâhininin MODEL kodu `test/bagimsiz/muhasebe/**` (sürücüyü — `test/bagimsiz/muhasebe-surucu/**` — okuyabilir ve koşabilirsin; kâhinin senaryo / beklenen dosyaları sürücünün girdisidir, okunur)")
DK = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin — 2.5.2 (c) DEVİR BİRLEŞİMİ (eforun high); yalnız HATA ararsın, düzeltme / commit / push YAPMAZSIN, çalışma ağacının izlenen dosyalarına dokunmazsın. Yanıtın Türkçe. Kendi arka plan işin sürerken rapor vermeden BİTİRME — uzun koşuyu arka planda başlattıysan bitişini ön planda bekle (`timeout 580 tail --pid=<pid> -f /dev/null`).

ÖNCE oku: `CLAUDE.md` (anayasa, test kuralı, dersler 1–57, DEVİR NEDEN DURDU), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (TAMAMI — §3 senin kuralların); tasarım ve plan (kararların dayanağı — okunur): `docs/devir/DEVIR-PLANI.md`, `docs/devir/D3-D4-TASARIM.md` (§2, §3.7, §4.1–§4.5, §4.8–§4.13), `docs/devir/D2-ALTYAPI-TASARIM.md` (§12). OKUMA (bağımsızlık — prensip §3): {YASAK}.
KAPSAM (DURMA KURALI — yalnız bu fark): depo {ANA}; kendi ağacında `git reset --hard t252-dv-birlesim` ve `git log --oneline -1` ile doğrula; `git diff {ARALIK} -- . ':!docs'`. Fark üç işin birleşimi + ana oturumun bir düzeltmesi: (1) DEVİR SÜRÜCÜSÜ (test aracı — `test/bagimsiz/muhasebe-surucu/**`: kâhinin devir senaryolarını programın devir planıyla karşılaştırır); (2) D4a TUR 1 — devirli dosyanın kuralları (göçler 55–59; dönem / devir tabanı; K öncesi kayıt reddi; devir satırı koruması; çek 'devir' olayı; banka açılış tarihi; KDV / vergi rotası; tek borç sırası, defter rotası ve şüpheli defter türetmesi BU TURUN DIŞINDA — D4a TUR 2); (3) D4b TUR 1 — devir uygulayıcısı: kopyada üret → doğrula (`server/lib/devir/apply.mjs`, `devir-worker.mjs`, yönetici ucu `POST /api/admin/devir/uygula-dene`; canlı şirket dosyası HİÇBİR yolda değişmemeli; takas, Geri Al, Devri Yenile YOK — sonraki turlar); (4) ana oturumun birleşim düzeltmesi: maliyet bağsızlık taraması devir uygulama kuralı listesini tanır (`test/maliyet-bagsizlik.test.mjs`). Bu fark çalışma dalına birleşti (ana oturum iki TZ'de yeniden koştu).
KULLANICI KARARLARI VE BAŞ MİMAR KARARLARI (AYNEN):
- TEK BORÇ SIRASI ZİNCİRİ: {ZINCIR}
- DEVİR NEDEN DURDU: {NEDEN}
- {K_0707}
- {K_KD}
- P-D BAŞ MİMAR KARARLARI: {PD}
- D4 ÖN KOŞULLARINDAN D4b'YE KALAN: {P15}
- {K_UZ1} UYGULAMASI: {UZ_UYG}
- UZMAN GÖRÜŞÜ (kullanıcının sorusu): {UZMAN} ONDAN ÇIKAN BAŞ MİMAR KARARLARI: {UZ_EKSIK}
- MUHASEBE KÂHİNİNİN OKUMALARI: {KD_OKUMA} {KD28}
- KARŞILAŞTIRMA AJANININ BOŞLUKLARI: {SUR5}
- D3 TUR 1: {BM_10} D3 TUR 5: {T5_DOG}
- {K_T51}
- {YER_252}
- DEVİR YERİ SIRASI: {BM_D4B}
- WHATSAPP DEVİRDE: {WA_252}
BU FARKA ÖZGÜ (2.5.2, AYNEN):
{BM_D4A1}
{K_D4A1}
{BM_D4B1}
AÇIK SORU (yanıtlanmadı — bugünkü davranış KODDA kalır; bunu bulgu sayma, yalnız soruyla tutarlı mı bak): {Q_D4B1}
SÜRÜCÜNÜN YENİ SENARYOLARI (bağlam — bu farklar ayrı bir sürücü bakımında sınıflanıyor; YİNELEME, yalnız birleşimin getirdiği gerileme / program hatası ara): {BM_SUR7}
{KURALLAR_KULLANICI}
BAŞ MİMAR YORUMLARI (DEĞERLENDİR — karar metnine uyuyor mu; uymuyorsa ya da iki okuma çıkıyorsa raporda 'KULLANICIYA SORULMALI'): (a) D4a tur 1 BM-D4A1-1 gereği KDV açılışının dönem boyutu (G-3) ve arşiv başvurusu (G-4) tabloları bu farkta YOK — fark bunları kısmen yazıp şemayı tutarsız bırakmış mı (ön denetimin 'şemadaki her tablo sınıflandırılmış' kuralı); (b) S-D4A1-1 = A'nın KODU D4a tur 2'de — bu farkta carinin türü devirli dosyada hâlâ değişebiliyorsa bu BEKLENEN (bulgu değil), ama farkın başka bir yolu kararla ÇELİŞEN yeni davranış getirdiyse bulgu; (c) birleşim düzeltmesi: maliyet tablolarına yalnız {{ arsiv: "aynen", yeniYil: "aynen" }} izni — başka bir kuralla ya da listenin dışında anılan maliyet tablosu gerçekten kırmızı veriyor mu (mutant dene).
NE ARA: (1) GÖÇLER 55–59: boş dosya, eski sürüm verisi (v2.0.12 / v2.4.9 / v2.5.0 GERÇEK koduyla üretilmiş — eski sürüm kopyası `git worktree add --detach` ile), zincirleme göç, yedekten geri yükleme ve şema sürüm kapısı (ders 10, 17), yarıda kesilen göç; (2) DEVİRLİ DOSYANIN KURALLARI: K öncesi tarihli kaydın HER yazma yolunda reddi (ekran yolları, Excel / Sheets yüklemesi, toplu işlem, geri yükleme, mobil yazma — ders 9), devir satırının HER yazma yolunda korunması, reddin iletisi DEVİR NEDEN DURDU düzeninde mi (iç kod / İngilizce yok), Dönem Kilidi ile birlikte (kilit K öncesi / K / K sonrası; kilidi kaldırınca K'nin açılmaması), çek 'devir' olayı, banka açılış tarihi, KDV / vergi rotası; devirSİZ dosyada davranış AYNI mı (gerileme — ders 10); (3) D4b TUR 1: canlı dosyanın sha256'sı her yolda (başarı, ret, kesinti, disk dolu, eşzamanlı istek, bakımdaki şirket) AYNI mı; kopyanın değişmezleri (kapanış = açılış, alt defterler, stok, çek, taksit) gerçek veride; APPLY_RULES'un şemadaki HER tabloyu sınıflaması (yeni tablo eklenince test kırmızı mı); geçici dosya / iş parçacığı sızıntısı; iki şirkette yalnız seçilen; 001 ile 002 farkı; K'den sonra Ters Kaydet ile geri alınmış ≤K fiş (BM-D4B1 (1) — ölç); (4) DEVİR SÜRÜCÜSÜ: elle sınıflama kayıtları (`siniflama.json`) gerçek bir farkı susturuyor mu, öz denetim bozmaları gerçekten kırmızı mı (dişi — ders 7), devir dışı senaryolarda sürücü değişikliği karşılaştırmayı gevşetti mi; (5) prensip §3 genel listesi: değişen yardımcıyı kullanan HER çağıran (`git grep` — ders 10), TZ=UTC ve TZ=Europe/Istanbul (ders 13, 22), ayın 1'i / yıl sonu / 29 Şubat, Windows'ta dosya işlemi (ders 48), mutasyonda rastlantıyla geçen test, hız (devir ön izlemesi ve uygula-dene 100 bin satırda — bütçe ve 'olay döngüsü en çok'; ölçüm yalnız yük ≤ 2 iken, `flock -x {SP}/olcum.lock`).
YÖNTEM: prensip §3 — her bulgu GERÇEK programda betikle zorla üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; gerçek dış servis YOK), çıktıda sayı; eski kod AYRI SEYREK kopyada (/dev/shm bellektir: `git worktree add --detach --no-checkout /dev/shm/{AD}-eski t252-dv-oncesi` → `git -C <yer> sparse-checkout set server client test tools package.json package-lock.json` → `git -C <yer> checkout`; ders 23, 54; işin bitince `git worktree remove` zorlamasız); not defterin BENZERSİZ: `{SP}/{AD}/` (ders 25). Koşular `flock -s -w 3600 {SP}/olcum.lock timeout -k 5 <sn> <komut>`; önce `cat /proc/loadavg`, 4'ün üstündeyse tek seferlik bekle; 30 dakikayı aşacak koşu ≤ 30 dk'lık parçalara bölünür (kullanıcı 02.12, AYNEN: "kapsayıcı kopmasına önlem olarak sen ve ajanlar 30 dakikayı geçecek testleri bölerek yapın"). `node_modules` için `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK); tarayıcı `PLAYWRIGHT_BROWSERS_PATH={SP}/pw-1194`. Tam `npm test` YOK. 100 bin satırlık temiz veri: `{SP}/ana-kabul/temiz-100k` (OKUNUR, YAZILMAZ; kopyası kendi klasöründe). `pkill` / `killall` / joker `rm` YOK; yalnız kendi tam yolun silinir (ders 36). GIT_DIR / GIT_WORK_TREE VERME (ders 54). Disk 5 GB'ın altına düşmez.
RAPOR (son iletin): her bulgu için sınıf (YÜKSEK / ORTA / DÜŞÜK), dosya:satır, betik yolu + çıktı (sayılarla), kök neden, eski kodda durum (gerileme mi, önceden var mı), en küçük düzeltme önerisi ve hangi devir turuna girmesi gerektiği (D4a TUR 2 / D4b TUR 2 / D4c / ayrı küçük tur); para / kapama / defter kuralı gerekiyorsa 'KULLANICIYA SORULMALI' (iki seçenek + öneri + sayılar; uç durumsa 'Uç durum böyle kalsın (BİLİNEN SINIR)'); sonra DOĞRULANMADI ve DENENMEYEN; 'SONRAKİ SÜRÜME' (programı / kullanıcıyı etkilemeyenler — 20.11 kuralı). Bulgu yoksa açıkça 'YÜKSEK / ORTA YOK'. Okuduğun dosyaların listesi (bağımsızlık denetimi için). Betiklerini ve ham çıktılarını not defterinde bırak (ana oturum yeniden üretir).
"""

if __name__ == '__main__':
    yol = ANA + '/' + DEVAM + '/dk-dv-istem.txt'
    open(yol, 'w', encoding='utf-8').write(DK)
    print('yazıldı', yol, len(DK))
