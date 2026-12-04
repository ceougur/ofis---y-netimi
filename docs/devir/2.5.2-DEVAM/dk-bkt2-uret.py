#!/usr/bin/env python3
# 2.5.2 BKT-2 + Mİ-2 küçük tur için TEK dar kontrol görev metni (fark 2fb556708..t252-bkt2-sinama1; birleşim t252-bkt2-birlesim = aa7d9ac8c): dk-bkt2-istem.txt.
# Kararlar 2.5.2 iş listesinden AYNEN (bkt2-uret.py'nin çekim satırları AYNEN). Düzeltme ajanının raporu / görev metni / kanıtı ve ana oturumun yeniden koşu kanıtı VERİLMEZ (prensip §3).
# Ana oturum, 04.12.2026. Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/dk-bkt2-uret.py
ANA = '/home/user/ofis---y-netimi'
exec(open(ANA + '/docs/devir/2.5.2-DEVAM/ortak.py', encoding='utf-8').read())
_k = open(ANA + '/docs/devir/2.5.2-DEVAM/bkt2-uret.py', encoding='utf-8').read()
_son = "TABAN = 't252-bkt2-taban'"
assert _k.count(_son) == 1
exec(_k[_k.index("IS2 = open("):_k.index(_son)])  # IS2, satir, parca, TARIH1, DKMB_2, Q_GRT1, SORU2, BMF1_4, A26
Q_BKT2 = satir('- S-BKT2-1 (SORULACAK 03.12.2026 11:05 UTC')
K_BKT2 = satir('KULLANICI KARARI 03.12.2026 11:15 UTC — S-BKT2-1 = A')
BM1 = parca('BAŞ MİMAR KARARI 03.12.2026 11:05 UTC — BM-BKT2-1', 'BM-BKT2-1', ' AKIŞ (sıra):')

AD = 'dk-bkt2'
FARK = "2fb556708 t252-bkt2-sinama1"
YASAK = ("düzeltme ajanının görev metni ve raporu (`docs/devir/2.5.2-DEVAM/bkt2*` — istem, uret, rapor, tasarım), kanıtları (`docs/kanit/2026-12-03/bkt2-*`) ve ana oturumun "
         "yeniden koşu kanıtı (`docs/kanit/2026-12-04/ana-bkt2/`), ana oturumun not defteri (`" + SP + "/k252-bkt2/`, `" + SP + "/k252-f/`); iş listesinin KAYIT dosyası; kâhin klasörleri `test/bagimsiz/**`")
DK = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL BKT-2 incelemecisisin (2.5.2; eforun high); yalnız HATA ararsın, düzeltme / commit / push YAPMAZSIN, çalışma ağacının izlenen dosyalarına dokunmazsın. Yanıtın Türkçe. Kendi arka plan işin sürerken rapor vermeden BİTİRME — uzun koşuyu arka planda başlattıysan bitişini ön planda bekle (`timeout 580 tail --pid=<pid> -f /dev/null`).

ÖNCE oku: `CLAUDE.md` (anayasa, test kuralı, dersler 1–57), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (TAMAMI — §3 senin kuralların). OKUMA (bağımsızlık — prensip §3): {YASAK}.
KAPSAM (DURMA KURALI — yalnız bu fark): depo {ANA}; kendi ağacında `git reset --hard t252-bkt2-birlesim` ve `git log --oneline -1` ile aa7d9ac8c'yi doğrula (bu, çalışma dalına giren hâldir: çalışma dalı t252-bkt2-oncesi = 4caab465d — KİLİT 4a / 4b-1 dahil — + BKT-2). İnceleyeceğin fark: `git diff {FARK} -- . ':!docs'` (BKT-2'nin kendi değişikliği; 2fb556708 BKT-2'nin sınamaya alındığı andaki çalışma dalıdır). Değişen ürün kodu: Rapor Merkezi istemcisi (süzgeç / tarih akışı — F1), canlı bağlantının istemcisi ve sunucu imleci (`client/assets/hof-live.js`, `server/lib/events.mjs` — F2), Grup Özeti / grup raporunun Tahsilat hesabı (`server/routes/accounts.mjs`, `server/routes/report-center.mjs` — S-GRT-1 = A), Alt Grup seçicisi (M33), stil; testler ve dört ekran senaryosu. Ana oturum birleşimi iki TZ yeniden koştu; bu farkın sonucu çalışma dalındadır.
KULLANICI KARARLARI VE KAYNAKLAR (AYNEN):
Kaynak (kullanıcının 03.12 tarih süzgeci denetimi): {TARIH1}
{Q_GRT1}
- {SORU2}
- Mİ-2 + BKT-1 dar kontrolünün test açıkları (AYNEN): {DKMB_2}
{Q_BKT2}
{K_BKT2}
  NOT: S-BKT2-1 = A'nın kodu (Cari Listesi'nin Tahsilat'ı da Excel açılışını içerir) BU FARKTA YOK — sonraki küçük tura ayrıldı. Grup Özeti / grup raporu açılışı içerirken Cari Listesi satırlarının henüz içermemesi BİLİNEN ARA DURUMDUR; bunu bulgu diye yazma, ama aradaki farkın KULLANICIYA YANLIŞ TOPLAM gösterdiği bir ekran / rapor bulursan (aynı ekranda iki kural yan yana) yaz.
BAŞ MİMAR YORUMLARI (DEĞERLENDİR — karar metnine uyuyor mu; uymuyorsa ya da iki okuma çıkıyorsa raporda 'KULLANICIYA SORULMALI'):
- {BM1}
- Ana oturumun hız kabul ölçümü (temiz 100 bin veri, 1.484 cari, ABBA taban / yeni / yeni / taban, her ölçüm 5 tekrar, özel kilit altında, yük ≤ 2): birleşik ortanca taban → yeni — Grup Özeti (Bu Yıl) 732,1 → 730,5 ms (−0,2 %), Grup Özeti (Bugün) 703,3 → 741,8 ms (+5,5 %; ABBA ortalama farkı +8,3 %), Grup Bazında Tahsilat ve Gecikme −2,5 %, Cari Bazında Tahsilat −3,8 %; toplamlar aynı. Ana oturumun okuması: eklenen iş (açılışın grup özetine katılması) iki dönemde aynıdır, Bu Yıl'da fark yok → kötüleşme sayılmadı. DEĞERLENDİR: Bugün dönemine özgü ek bir yol (dönem süzgecinin açılışı her istekte yeniden okuması, cari başına sorgu, dizin kullanmayan süzgeç) var mı — koddan bak; varsa küçük veride çağrı sayısıyla göster (yük ölçümü YAPMA; ölçüm kilidi ana oturumda).
{KURALLAR_KULLANICI}
NE ARA: F1 — Rapor Merkezi'nin 26 raporunun HER süzgecinde (Cari Türü, Grup, Alt Grup, Hesap, POS, Yol, Durum, onay kutusu, cari seçici, Sütunlar, Kategori) yazılan tarih + başka süzgeç; yarım tarih, başlangıç > bitiş, ayın 1'i / ay sonu / yıl sonu, 29.02, hafta sonu (ders 13); 'Bu Yıl' gibi hızlı düğmeyle yazılan aralığın etkileşimi; hatırlanan dönemin sayfa yenilenince doğru gelmesi; TOPLAM = satırlar = veri tabanı (ders 11); ekran = PDF = Excel. F2 — imleç (cursor) çerçevesinin bağlantı kopup gelince kaçırılan olayı GERÇEKTEN getirmesi (iki oturum; biri kayıt yazarken öbürünün bağlantısı kesilir), sunucu yeniden başlayınca / olay geçmişi taşınca imlecin geçersiz kalması, iki şirket arasında imleç karışması (ders 17), sessiz ofiste istek 0. S-GRT-1 = A — Excel'den yüklenmiş açılışı (önceden ödenen) olan cari, açılışı silinmiş / düzeltilmiş cari, alt grup, grupsuz cari, pasif cari, aynı adlı iki cari, iki şirket; Grup Özeti TOPLAM = grup raporu TOPLAM = Cari Bazında Tahsilat'ın aynı süzgeçteki toplamı (03.10 kararı: Tahsilat raporları açılışı içerir; Kasa raporları DEĞİŞMEZ); Bu Yıl / Bugün / Geçen Ay / elle aralık. M33 — Alt Grup seçicisinin pasif / etkin geçişi grup değişince ve istek sürerken. Görünüm (ders 57): değişen her kutu / not / seçici komşusuyla aynı yazı ailesi / punto / yükseklik / çerçeve (ekran görüntüsü + hesaplanmış stil). Komşular (ders 10 — `git grep` ile, tahminle değil): ortak tarih yardımcısını, canlı bağlantıyı ve Grup Özeti hesabını kullanan HER yol + prensip §3 genel listesi (TZ=UTC ve TZ=Europe/Istanbul — ders 13, 22; eski veri; yedek geri yükleme — ders 17; mutasyonda rastlantıyla geçen test).
YÖNTEM: prensip §3 — her bulgu GERÇEK programda betikle zorla üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; gerçek dış servis YOK), çıktıda sayı; ekran bulgusunda ekran görüntüsü. Eski kod (çalışma dalının BKT-2'siz hâli) AYRI SEYREK kopyada (/dev/shm bellektir: `git worktree add --detach --no-checkout /dev/shm/{AD}-eski t252-bkt2-oncesi` → `git -C <yer> sparse-checkout set server client test tools package.json package-lock.json` → `git -C <yer> checkout` → `ln -s {ANA}/node_modules <yer>/node_modules`; ders 23, 54; işin bitince `git worktree remove` zorlamasız); not defterin BENZERSİZ: `{SP}/{AD}/` (ders 25). BÜTÜN test koşuların `bash {SP}/yuk-kilit.sh timeout -k 5 <sn> <komut...>` sarıcısıyla (düz `flock -s` KULLANMA — bekleyen ölçüme yol verir); önce `cat /proc/loadavg`, 4'ün üstündeyse tek seferlik bekle; 30 dakikayı aşacak koşu ≤ 30 dk'lık parçalara bölünür (kullanıcı 02.12). Kendi ağacında `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK); tarayıcı `PLAYWRIGHT_BROWSERS_PATH={SP}/pw-1194`. Tam `npm test` YOK. `pkill` / `killall` / joker `rm` YOK; yalnız kendi tam yolun silinir (ders 36). GIT_DIR / GIT_WORK_TREE VERME (ders 54). Disk `df -h /` 5 GB'ın altına düşmez (şu an ~5,3 GB — büyük kopyayı diske AÇMA, /dev/shm kullan); `free -g` boş < 2 GB iken 100 bin kopyası açma. ÇALIŞAN ÖBÜR İŞLER (dokunma): devir yeri ajanı (`/dev/shm/d4a7d-*`), ana oturumun kopyaları (`/dev/shm/sa-*`, `/dev/shm/d4a2345-*`, `/dev/shm/d4a5-ana*`, `/dev/shm/k252-*`, `/dev/shm/bkt2-*`).
RAPOR (son iletin): her bulgu için sınıf (YÜKSEK / ORTA / DÜŞÜK), dosya:satır, betik yolu + çıktı (sayılarla), kök neden, eski kodda durum (GERİLEME mi, önceden var mı), en küçük düzeltme önerisi; para / kapama / rapor toplamı kuralı gerekiyorsa 'KULLANICIYA SORULMALI' (iki seçenek + öneri + sayılar; uç durumsa üçüncü seçenek 'Uç durum böyle kalsın (BİLİNEN SINIR)'); sonra DOĞRULANMADI ve DENENMEYEN; 'SONRAKİ SÜRÜME' (programı / kullanıcıyı etkilemeyenler — 20.11 kuralı). Bulgu yoksa açıkça 'YÜKSEK / ORTA YOK'. Okuduğun dosyaların listesi (bağımsızlık denetimi için). Betiklerini ve ham çıktılarını not defterinde bırak (ana oturum yeniden üretir).
"""

if __name__ == '__main__':
    yol = ANA + '/' + DEVAM + '/dk-bkt2-istem.txt'
    open(yol, 'w', encoding='utf-8').write(DK)
    print('yazıldı', yol, len(DK))
