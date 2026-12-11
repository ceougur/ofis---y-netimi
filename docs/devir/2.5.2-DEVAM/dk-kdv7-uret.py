#!/usr/bin/env python3
# 2.5.2 KDV Özeti — KDV-7 + KDV-7 TUR 2 için TEK dar kontrol görev metni (fark t252-kdv7-taban..t252-kdv7t2-uc): dk-kdv7-istem.txt.
# Kararlar 2.5.1 / 2.5.2 iş listelerinden AYNEN (kdv7-uret.py'nin çekim satırları AYNEN). Düzeltme ajanlarının raporu / görev metni / kanıtı VERİLMEZ (prensip §3). Ana oturum, 02.12.2026.
ANA = '/home/user/ofis---y-netimi'
exec(open(ANA + '/docs/devir/2.5.2-DEVAM/ortak.py', encoding='utf-8').read())
_k = open(ANA + '/docs/devir/2.5.2-DEVAM/kdv7-uret.py', encoding='utf-8').read()
_son = "TABAN = 't252-kdv7-taban'"
assert _k.count(_son) == 1
exec(_k[_k.index("IS = open("):_k.index(_son)])  # IS (2.5.1), satir, parca, KARAR, ORTA1, DUSUK, SONRAKI
IS2 = open(ANA + '/docs/2.5.2-IS-LISTESI.md', encoding='utf-8').read()
Q_KDV7 = satir('- S-KDV7-1 (SORULACAK', IS2)
K_KDV7 = satir('KULLANICI KARARI 02.12.2026 14:00 UTC (AYNEN: "önerini uygula") — S-KDV7-1 = B', IS2)
BM1 = satir('KDV-7 RAPORU §10 (kullanıcıya gösterilir', IS2)
BM2 = satir('KDV-7 TUR 2 RAPORU §10', IS2)
GUNCEL = satir("(02.12.2026, KDV-7 raporu §11 — SONRAKİ SÜRÜME", IS2)

AD = 'dk-kdv7'
ARALIK = 't252-kdv7-taban..t252-kdv7t2-uc'
YASAK = ("düzeltme ajanlarının görev metinleri ve raporları (`docs/devir/2.5.2-DEVAM/kdv7*` — istem, uret, rapor, tasarım), kanıtları (`docs/kanit/2026-12-02/kdv7-*`, `kdv7t2-*`) ve ana oturumun "
         "yeniden koşu kanıtı (`docs/kanit/2026-12-02/ana-kdv/`), ana oturumun not defteri (`" + SP + "/k252-kdv/`); iş listesinin KAYIT dosyası; kâhin klasörleri `test/bagimsiz/**` "
         "(yalnız `npm run test:kahin-defter` komutuyla KOŞABİLİRSİN, kodunu okuma)")
DK = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL KDV-7 incelemecisisin (2.5.2; eforun high); yalnız HATA ararsın, düzeltme / commit / push YAPMAZSIN, çalışma ağacının izlenen dosyalarına dokunmazsın. Yanıtın Türkçe. Kendi arka plan işin sürerken rapor vermeden BİTİRME — uzun koşuyu arka planda başlattıysan bitişini ön planda bekle (`timeout 580 tail --pid=<pid> -f /dev/null`).

ÖNCE oku: `CLAUDE.md` (anayasa, test kuralı, dersler 1–57), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (TAMAMI — §3 senin kuralların). OKUMA (bağımsızlık — prensip §3): {YASAK}.
KAPSAM (DURMA KURALI — yalnız bu fark): depo {ANA}; kendi ağacında `git reset --hard t252-kdv7t2-uc` ve `git log --oneline -1` ile doğrula; `git diff {ARALIK} -- . ':!docs'` (iki tur: KDV-7 = S-DKA-1 öneri A + rastgele testte 'kayıtsız ay atlanarak sonraki ayın mahsubu' sınıfı + DÜŞÜK (1)(2); KDV-7 TUR 2 = S-KDV7-1 = B). Bu fark çalışma dalına birleşti (ana oturum iki TZ yeniden koştu); ürün kodu `server/routes/tax.mjs` (KDV Özeti zinciri — vatView) ve `server/routes/report-center.mjs` (KDV Özeti bölümü), testler ve yeni ekran senaryosu `senaryo-kdv-kayitsiz-atlama-252`.
KULLANICI KARARLARI (AYNEN):
- S-DKA-1'in kaynağı ve kullanıcı kararı (2.5.1 iş listesi B, AYNEN): {KARAR} {ORTA1}
- DÜŞÜK (1)(2) (aynı kaynak, AYNEN): {DUSUK}
{Q_KDV7}
{K_KDV7}
BAŞ MİMAR YORUMLARI (DEĞERLENDİR — karar metnine uyuyor mu; uymuyorsa ya da iki okuma çıkıyorsa raporda 'KULLANICIYA SORULMALI'):
{BM1}
{BM2}
- AYRICA (iş listesi B, AYNEN — kullanıcıya görünen bir uyarı olduğu için SONRAKİ SÜRÜME yazılmadan önce sana verildi): {GUNCEL}
{KURALLAR_KULLANICI}
NE ARA: atlanan (kayıtsız) ayın HER dönem seçeneğinde (Bu Ay, Geçen Ay, Son 30 Gün, Bu Yıl, Tüm Zamanlar, tek ay, elle aralık — ders 11) adım almadığı ve fişin ayının sayısının FİŞLE aynı olduğu; fişten sonra / kısmen önce kısmen sonra girilen azalışın (V3 / V6) düştüğü ayın notu ve sayısı; iki ardışık kayıtsız ay; sonrasında hiç fiş olmayan atlanan ay; yıl dönümü (Aralık kayıtsız, Ocak mahsup); ayın son günü (31.08) ve ertesi gün; Dönem Kilidi (atlanan ay ve fiş ayı kilitliyken sayılar aynı mı); KDV Mahsup Fişi ön izlemesinin (`vat-offset`) raporla aynılığı; Ters Kaydet sonrası; notların ekran = PDF = Excel aynılığı; 'Güncel Olmayan Önceki Fiş' notunun bazı tohumlarda kalkması (yukarıdaki B maddesi — ürün hatası mı); `vatView`'i çağıran HER yol (`git grep` — ders 10); rastgele testin yeni sınıfının dişi (eski kodda beklenen nedenle kırmızı mı — ders 7, 38) + prensip §3 genel listesi (değişen yardımcıyı kullanan her çağıran; TZ=UTC ve TZ=Europe/Istanbul — ders 13, 22; eski veri; iki şirket / yedek geri yükleme — ders 17; mutasyonda rastlantıyla geçen test).
YÖNTEM: prensip §3 — her bulgu GERÇEK programda betikle zorla üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; gerçek dış servis YOK), çıktıda sayı; eski kod AYRI SEYREK kopyada (/dev/shm bellektir: `git worktree add --detach --no-checkout /dev/shm/{AD}-eski t252-kdv7-taban` → `git -C <yer> sparse-checkout set server client test tools package.json package-lock.json` → `git -C <yer> checkout`; ders 23, 54; işin bitince `git worktree remove` zorlamasız); not defterin BENZERSİZ: `{SP}/{AD}/` (ders 25). Koşular `flock -s -w 3600 {SP}/olcum.lock timeout -k 5 <sn> <komut>`; önce `cat /proc/loadavg`, 4'ün üstündeyse tek seferlik bekle; 30 dakikayı aşacak koşu ≤ 30 dk'lık parçalara bölünür (kullanıcı 02.12). `node_modules` için `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK); tarayıcı `PLAYWRIGHT_BROWSERS_PATH={SP}/pw-1194`. Tam `npm test` YOK. `pkill` / `killall` / joker `rm` YOK; yalnız kendi tam yolun silinir (ders 36). GIT_DIR / GIT_WORK_TREE VERME (ders 54). Disk 5 GB'ın altına düşmez.
RAPOR (son iletin): her bulgu için sınıf (YÜKSEK / ORTA / DÜŞÜK), dosya:satır, betik yolu + çıktı (sayılarla), kök neden, eski kodda durum (gerileme mi, önceden var mı), en küçük düzeltme önerisi; para / kapama / defter kuralı gerekiyorsa 'KULLANICIYA SORULMALI' (iki seçenek + öneri + sayılar; uç durumsa 'Uç durum böyle kalsın (BİLİNEN SINIR)'); sonra DOĞRULANMADI ve DENENMEYEN; 'SONRAKİ SÜRÜME' (programı / kullanıcıyı etkilemeyenler — 20.11 kuralı). Bulgu yoksa açıkça 'YÜKSEK / ORTA YOK'. Okuduğun dosyaların listesi (bağımsızlık denetimi için). Betiklerini ve ham çıktılarını not defterinde bırak (ana oturum yeniden üretir).
"""

if __name__ == '__main__':
    yol = ANA + '/' + DEVAM + '/dk-kdv7-istem.txt'
    open(yol, 'w', encoding='utf-8').write(DK)
    print('yazıldı', yol, len(DK))
