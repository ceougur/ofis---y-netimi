#!/usr/bin/env python3
# 2.5.2 BKT-3 (+ 818d875db: BKT-2 canlı senaryosunun yardımcı adı — lisans yalıtım taraması) için TEK dar kontrol görev metni: dk-bkt3-istem.txt.
# Fark: çalışma dalındaki BKT-3 birleşim commit'inin birinci ebeveyninden kendisine (BIRLESIM etiketi, birleşimden sonra konur) + 818d875db.
# Kararlar 2.5.2 / 2.5.1 iş listelerinden AYNEN (bkt3-uret.py'nin çekim satırları AYNEN + BM-BKT3-1 + BM-BKT2-CI). Düzeltme ajanının raporu / görev metni /
# kanıtı ve ana oturumun yeniden koşu kanıtı VERİLMEZ (prensip §3). Ana oturum, 04.12.2026. Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/dk-bkt3-uret.py
import os, subprocess
ANA = '/home/user/ofis---y-netimi'
exec(open(ANA + '/docs/devir/2.5.2-DEVAM/ortak.py', encoding='utf-8').read())
_k = open(ANA + '/docs/devir/2.5.2-DEVAM/bkt3-uret.py', encoding='utf-8').read()
_son = "TABAN = 't252-bkt3-taban'"
assert _k.count(_son) == 1
exec(_k[_k.index("IS2 = open("):_k.index(_son)])  # IS2, IS1, satir, DKBKT2, Q_BKT2, K_BKT2, Q_GRT1, SORU2, UZ1, A26
BM3 = satir('BAŞ MİMAR KARARI 04.12.2026 05:36 UTC — BM-BKT3-1 (BKT-3 raporu')
BMCI = satir('BAŞ MİMAR KARARI 04.12.2026 03:03 UTC — BM-BKT2-CI (BKT-2 kanıt commit')

AD = 'dk-bkt3'
BIRLESIM = 't252-bkt3-birlesim'   # çalışma dalındaki BKT-3 birleşim commit'i (ana oturum birleşimden sonra koyar)
_b = subprocess.run(['git', '-C', ANA, 'rev-parse', '--short=9', BIRLESIM + '^{commit}'], capture_output=True, text=True)
assert _b.returncode == 0, 'birleşim etiketi yok: ' + BIRLESIM + ' — görev metni birleşimden SONRA üretilir'
B_SHA = _b.stdout.strip()
# HIZ: ana oturumun BKT-3 hız kabul ölçümünün özeti (ölçüm bitince elle yazılır; boşsa üretim durur)
HIZ = os.environ.get('DK_BKT3_HIZ', '').strip()
assert HIZ, 'DK_BKT3_HIZ boş — ana oturumun hız kabul ölçümü özeti verilmeden üretilmez'

YASAK = ("düzeltme ajanının görev metni ve raporu (`docs/devir/2.5.2-DEVAM/bkt3*` — istem, uret, rapor, tasarım), kanıtları (`docs/kanit/2026-12-04/bkt3-*`) ve ana oturumun "
         "yeniden koşu kanıtı (`docs/kanit/2026-12-04/ana-bkt3/`), ana oturumun not defteri (`" + SP + "/k252-bkt3/`); iş listesinin KAYIT dosyası; kâhin klasörleri `test/bagimsiz/**`")
DK = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL BKT-3 incelemecisisin (2.5.2; eforun high); yalnız HATA ararsın, düzeltme / commit / push YAPMAZSIN, çalışma ağacının izlenen dosyalarına dokunmazsın. Yanıtın Türkçe. Kendi arka plan işin sürerken rapor vermeden BİTİRME — uzun koşuyu arka planda başlattıysan bitişini ön planda bekle (`timeout 580 tail --pid=<pid> -f /dev/null`).

ÖNCE oku: `CLAUDE.md` (anayasa, test kuralı, dersler 1–58), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (TAMAMI — §3 senin kuralların). OKUMA (bağımsızlık — prensip §3): {YASAK}.
KAPSAM (DURMA KURALI — yalnız bu iki fark): depo {ANA}; kendi ağacında `git reset --hard {BIRLESIM}` ve `git log --oneline -1` ile {B_SHA}'u doğrula (bu, çalışma dalına giren hâldir). İnceleyeceğin farklar:
  (1) BKT-3: `git diff {BIRLESIM}^1 {BIRLESIM} -- . ':!docs'` (birleşimin birinci ebeveyni = BKT-3'süz çalışma dalı; fark = BKT-3'ün kendi değişikliği + birleşimde eklenen CI satırları / package.json betiği). Değişen ürün kodu: Cari Listesi'nin Tahsilat hesabı (`server/routes/accounts.mjs`, `server/lib/account-collections.mjs`), istemcinin merkezi okuma yolu ve canlı bağlantı (`client/assets/hof-core.js`, `client/assets/hof-live.js`), Cari Listesi ve Rapor Merkezi istemcisi (`client/assets/hof-accounts.js`, `client/assets/hof-report-center.js`), kılavuz PDF'i; testler ve bir ekran senaryosu.
  (2) `git show 818d875db` — BKT-2 canlı senaryosunun yardımcı adının lisans yalıtım taramasının tanıdığı adla değişmesi (yalnız test; davranış aynı olmalı).
  Ana oturum birleşimi iki TZ yeniden koştu; bu farkların sonucu çalışma dalındadır.
KULLANICI KARARLARI VE KAYNAKLAR (AYNEN):
{Q_BKT2}
{K_BKT2}
{Q_GRT1}
- {SORU2}
- 2.5.1 kararı (devir açılışı dönem tahsilatına girmez): {UZ1}
- BKT-2 TEK dar kontrolünün bulguları (BKT-3'ün düzelttiği ORTA-1 / ORTA-2 burada; AYNEN): {DKBKT2}
- İş listesi maddesi: {A26}
- 818d875db'nin kaynağı (AYNEN): {BMCI}
BAŞ MİMAR YORUMLARI (DEĞERLENDİR — karar metnine uyuyor mu; uymuyorsa ya da iki okuma çıkıyorsa raporda 'KULLANICIYA SORULMALI'):
- {BM3}
- Ana oturumun hız kabul ölçümü: {HIZ} DEĞERLENDİR: ölçülmeyen bir yol (Cari Listesi'nin başka süzgeci / dönemi, merkezi okuma işaretinin tetiklediği ek istek) var mı — koddan bak; varsa küçük veride çağrı sayısıyla göster (yük ölçümü YAPMA; ölçüm kilidi ana oturumda).
{KURALLAR_KULLANICI}
NE ARA: (DERS 59 — yukarıdaki satır; kullanıcı kararı BM-SORU-6: BKT-3'ün ve 818d875db'nin yeni / değişen kabul testlerinin verisi yanlış yolu ayırt ediyor mu — örn. açılışı içermeyen / işaretli TOPLAM'ı işaretsizden ayıran veri) S-BKT2-1 = A — Cari Listesi'nin Tahsilat sütunu / kartı / TOPLAM'ı / 'Tahsilat · N cari' sayacı / 'Bu Dönemde Ödeme Yapanlar' kuralı ve çıktıları (PDF / Excel / Yazdır — ekran = PDF = Excel = veri tabanı, ders 11): Excel'den yüklenmiş açılışı (önceden ödenen) olan cari, açılışı silinmiş / düzeltilmiş / geri yüklenmiş cari, Silinenler'den geri getirilen cari, alt grup, grupsuz cari, pasif cari, aynı adlı iki cari, iki şirket (ders 17); Bugün / Bu Hafta / Bu Ay / Bu Yıl / Geçen Ay / elle aralık, ayın 1'i / ay sonu / yıl sonu (ders 13); kabul zinciri Liste = Grup Özeti (işaretli ve işaretsiz) = grup raporu = Cari Bazında Tahsilat (aynı süzgeç); Taksit Tahsilatları'nın açılışı içermemesi bugünkü kuralla tutarlı mı; devirli dosyada devir açılışının tahsilata GİRMEMESİ (S-UZ-1 = A — devirli bir dosya üretmen gerekirse programın kendi devir ucuyla); Kasa raporları DEĞİŞMEZ (03.10 kararı); WhatsApp toplu gönderim aday listesinin aynı tanımla büyümesi (kime kaç kez kuralı DEĞİŞMEMELİ — bir kez gönderilmiş kişiye ikinci gönderim çıkıyor mu). ORTA-1 — bağlantı kopukken düşen yüklemenin (Anlık Durum kartı, Kayıtlar tablosu, Rapor Merkezi) bağlantı gelince BİR KEZ yenilenmesi: merkezi işaretin başka ekranlarda (Banka, Çek / Senet, Fatura, Taksitler, Stok, Takvim, Kasa) istenmeyen ek yükleme, sonsuz döngü ya da çift istek üretip üretmediği (iki sekme, iki oturum; sunucu yeniden başlarken; uzun süren istek sırasında bağlantı gidip gelince); sessiz ofiste istek 0; e2e'deki ağ kesme yarışının zorla üretilmesi (ders 20 — betikle ön koşulu kur, yeniden deneme / süre uzatma yok). Görünüm (ders 57): değişen her kutu / sayaç / not komşusuyla aynı yazı ailesi / punto / yükseklik / çerçeve (ekran görüntüsü + hesaplanmış stil). 818d875db: taramanın yeni adı gerçekten tanıdığı (adı geri alınca tarama kırmızı mı — kendi kopyanda) ve senaryonun davranışının aynı kaldığı. Komşular (ders 10 — `git grep` ile, tahminle değil): Cari Listesi Tahsilat hesabını, merkezi okuma yolunu ve canlı bağlantıyı kullanan HER yol + prensip §3 genel listesi (TZ=UTC ve TZ=Europe/Istanbul — ders 13, 22; eski veri — 2.5.1'in gerçek koduyla üretilmiş veri gerekirse `git worktree add --detach <yer> v2.5.1`; yedek geri yükleme — ders 17; mutasyonda rastlantıyla geçen test).
YÖNTEM: prensip §3 — her bulgu GERÇEK programda betikle zorla üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; gerçek dış servis YOK), çıktıda sayı; ekran bulgusunda ekran görüntüsü. Eski kod (çalışma dalının BKT-3'süz hâli) AYRI SEYREK kopyada (/dev/shm bellektir: `git worktree add --detach --no-checkout /dev/shm/{AD}-eski {BIRLESIM}^1` → `git -C <yer> sparse-checkout set server client test tools package.json package-lock.json` → `git -C <yer> checkout` → `ln -s {ANA}/node_modules <yer>/node_modules`; ders 23, 54; işin bitince `git worktree remove` zorlamasız); test geçici dosyaları `TMPDIR=/dev/shm/{AD}-tmp`; not defterin BENZERSİZ: `{SP}/{AD}/` (ders 25). BÜTÜN test koşuların `bash {SP}/yuk-kilit.sh timeout -k 5 <sn> <komut...>` sarıcısıyla (düz `flock -s` KULLANMA — bekleyen ölçüme yol verir; çıkış 75 = kilit alınamadı, BELİRSİZ — yeniden koş); önce `cat /proc/loadavg`, 4'ün üstündeyse tek seferlik bekle; 30 dakikayı aşacak koşu ≤ 30 dk'lık parçalara bölünür (kullanıcı 02.12). Kendi ağacında `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK); tarayıcı `PLAYWRIGHT_BROWSERS_PATH={SP}/pw-1194`. Tam `npm test` YOK. `pkill` / `killall` / joker `rm` YOK; yalnız kendi tam yolun silinir (ders 36). GIT_DIR / GIT_WORK_TREE VERME (ders 54). Disk `df -h /` 5 GB'ın altına düşmez (büyük kopyayı diske AÇMA, /dev/shm kullan); `free -g` boş < 2 GB iken 100 bin kopyası açma — gerekirse ana oturumun temiz 100 bin verisinin (`{SP}/ana-kabul`) KOPYASINI /dev/shm'de kullan, aslına YAZMA. ÇALIŞAN ÖBÜR İŞLER (dokunma): devir yeri ajanı (`/dev/shm/d4a10-*`), doğrulama yardımcısı (`/dev/shm/dy1-*`), D4a TUR 9 (`/dev/shm/d4a9-*`), ana oturumun kopyaları (`/dev/shm/bkt3-*`, `/dev/shm/k252-*`, `/dev/shm/se2-*`, `/dev/shm/kcse-*`).
RAPOR (son iletin): her bulgu için sınıf (YÜKSEK / ORTA / DÜŞÜK), dosya:satır, betik yolu + çıktı (sayılarla), kök neden, eski kodda durum (GERİLEME mi, önceden var mı), en küçük düzeltme önerisi; para / kapama / rapor toplamı kuralı gerekiyorsa 'KULLANICIYA SORULMALI' (iki seçenek + öneri + sayılar; uç durumsa üçüncü seçenek 'Uç durum böyle kalsın (BİLİNEN SINIR)'); sonra DOĞRULANMADI ve DENENMEYEN; 'SONRAKİ SÜRÜME' (programı / kullanıcıyı etkilemeyenler — 20.11 kuralı). Bulgu yoksa açıkça 'YÜKSEK / ORTA YOK'. Okuduğun dosyaların listesi (bağımsızlık denetimi için). Betiklerini ve ham çıktılarını not defterinde bırak (ana oturum yeniden üretir).
"""

if __name__ == '__main__':
    yol = ANA + '/' + DEVAM + '/dk-bkt3-istem.txt'
    open(yol, 'w', encoding='utf-8').write(DK)
    print('yazıldı', yol, len(DK))
