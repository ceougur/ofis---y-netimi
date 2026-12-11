#!/usr/bin/env python3
# 2.5.2 KİLİT PAKETİ (tur 1 + 2 + 3) + SÜRÜCÜ BAKIMI 7 BİRLEŞİMİ için TEK dar kontrol görev metni: dk-kl-istem.txt — fark t252-dv-birlesim..t252-kl-birlesim.
# Kararlar 2.5.0 / 2.5.1 / 2.5.2 iş listelerinden AYNEN (kilit3-uret.py'nin çekim bölümü AYNEN + 2.5.2'nin bu farka özgü satırları). Düzeltme ajanlarının
# görev metni / girdisi / raporu / tasarım notu / kanıtı VERİLMEZ (prensip §3). Ana oturum, 03.12.2026.
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/dk-kl-uret.py   (ÖNCE: etiket t252-kl-birlesim = çalışma dalındaki birleşim commit'i)
import subprocess
ANA = '/home/user/ofis---y-netimi'
_k3 = open(ANA + '/docs/devir/2.5.2-DEVAM/kilit3-uret.py', encoding='utf-8').read()
_son = "TABAN = 't252-kilit3-taban'"
assert _k3.count(_son) == 1, 'kilit3 çekim bölümü bulunamadı'
exec(_k3[:_k3.index(_son)])  # ortak.py + IS / IS250 / IS2 + satir / parca + ZINCIR, K28, K_1816, K_1616, Q_SUR1, QK, QKI, QSK65, QKSEML, QS255, QKD31, BM1, BM2, BM34, NEDEN, K8_252, YA2
BM_KILIT3 = satir('BM-KILIT3 (kilit paketi tur 3 raporu', IS2)
Q_K31 = satir('S-K3-1 (SORULACAK', IS2)
Q_K32 = satir('S-K3-2 (SORULACAK', IS2)
BM_SUR7 = satir('BM-SUR7 (kullanıcıya gösterilir', IS2)
BM_SUR72 = satir('BM-SUR7-2 (sürücü bakımı 7 raporu', IS2)
Q_SUR7 = satir('S-SUR7-1 (SORULACAK', IS2)
for _e in ('t252-dv-birlesim', 't252-kl-birlesim'):
    assert subprocess.run(['git', '-C', ANA, 'rev-parse', '--verify', '-q', _e], capture_output=True).returncode == 0, 'etiket yok: ' + _e

AD = 'dk-kl'
ARALIK = 't252-dv-birlesim..t252-kl-birlesim'
YASAK = ("düzeltme ajanlarının görev metinleri, girdileri, raporları ve tasarım notları (`docs/devir/2.5.1-DEVAM/kilit-*`, `kilit2-*`, `sur-*`; `docs/devir/2.5.2-DEVAM/kilit3-*`, "
         "`sur7-*`, `sur7d-*`, `d4*`), kanıtları (`docs/kanit/2026-11-27/kilit*`, `docs/kanit/2026-11-28/kilit*`, `docs/kanit/2026-12-02/kilit3*`, `docs/kanit/2026-12-0*/sur7*`), "
         "ana oturumun yeniden koşu kanıtı (`docs/kanit/2026-12-03/ana-kl/`) ve not defteri (`" + SP + "/k252-kl/`, `" + SP + "/k252-kl3/`); iş listesinin KAYIT dosyası; "
         "kâhinlerin MODEL kodu (`test/bagimsiz/cari/model.py`, `test/bagimsiz/cari/uretici.py`, `test/bagimsiz/defter/kahin.py`, `test/bagimsiz/muhasebe/**/*.py`) — "
         "koşucuları (`npm run test:kahin-cari`, `npm run test:kahin-defter`, `test/bagimsiz/muhasebe-surucu/**`) okuyabilir ve koşabilirsin; senaryo / beklenen dosyaları ve "
         "`test/bagimsiz/cari/YAPIM-ASAMASI.json` okunur")
DK = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin — 2.5.2 KİLİT PAKETİ (tur 1 + 2 + 3) + SÜRÜCÜ BAKIMI 7 BİRLEŞİMİ (eforun high); yalnız HATA ararsın, düzeltme / commit / push YAPMAZSIN, çalışma ağacının izlenen dosyalarına dokunmazsın. Yanıtın Türkçe.

ÖNCE oku: `CLAUDE.md` (anayasa, test kuralı, dersler 1–57, DEVİR NEDEN DURDU), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (TAMAMI — §3 senin kuralların). OKUMA (bağımsızlık — prensip §3; yalnız farkı, kararları ve programın kendisini kullan): {YASAK}.
KAPSAM (DURMA KURALI — yalnız bu fark): depo {ANA}; kendi ağacında `git reset --hard t252-kl-birlesim` ve `git log --oneline -1` ile doğrula; `git diff {ARALIK} -- . ':!docs'`. Fark dört işin birleşimi: (1) KİLİT PAKETİ TUR 1 + 2 (2.5.1): Dönem Kilidi ile tahsilat / ödeme bağlarının kilit sınırı (28 = A, S-T4-1 = A, S-T4-1-K = A, S-T4-1-K-İ = A), etkin Kural Farkı Düzeltme Fişi varken kilidin açılmaması ve iletilerin adımları, POS iadesi (S-SUR-1), S-KD3-1 sınıfı; (2) KİLİT PAKETİ TUR 3 (2.5.2): KİLİT ZİNCİRİ (SK-65 = A), takvim / Anlık Durum önbelleğinin kilit değişince yenilenmesi, S255 yolu + Dönem Kilidi; (3) SÜRÜCÜ BAKIMI 7: test aracı `test/bagimsiz/muhasebe-surucu/**` (muhasebe kâhininin yeni devir senaryolarının eşlemesi; s140'ın kök nedeni sürücüdeydi) — ürün kodu DEĞİŞMEZ; (4) ana oturum: üç ekran senaryosunun (`senaryo-kilit-kural-farki-251`, `senaryo-kilit2-bag-izi-251`, `senaryo-kilit3-takvim-252`) CI / yayın / npm listelerine eklenmesi ve cari kâhininin yapım aşaması listesinin yeniden üretilmesi (507 → 385 kayıt; üretici elle verilen paket etiketlerini korumadığı için 8 etiket geri yüklendi, 6 YENİ kayıt 'Kilit paketi' etiketiyle — açık soru S-K3-1'in fark satırları olarak).
KULLANICI KARARLARI VE BAŞ MİMAR KARARLARI (AYNEN):
- TEK BORÇ SIRASI ZİNCİRİ: {ZINCIR}
- DEVİR NEDEN DURDU: {NEDEN}
- 2.5.0 KARAR 28: {K28}
- {K_1616}
- {K_1816}
- {Q_SUR1}
- {QK}
- {QKI}
- {QSK65}
- {QKSEML}
- {QS255}
- {QKD31}
- KİLİT PAKETİ TUR 1: {BM1}
- KİLİT PAKETİ TUR 2: {BM2}
- CARİ KÂHİNİ BAKIMI 34: {BM34}
- YAPIM AŞAMASI LİSTESİ (kilit için ön bulgu): {YA2}
BU FARKA ÖZGÜ (2.5.2, AYNEN):
{BM_KILIT3}
{BM_SUR7}
{BM_SUR72}
AÇIK SORULAR (yanıtlanmadı — bugünkü davranış KODDA kalır; bunları bulgu sayma, yalnız soruyla tutarlı mı ve farkın sorunun DIŞINA taşan bir etkisi var mı bak):
{Q_K31}
{Q_K32}
{Q_SUR7}
İŞ LİSTESİNDEKİ SATIR: {K8_252}
{KURALLAR_KULLANICI}
BAŞ MİMAR YORUMLARI (DEĞERLENDİR — karar metnine uyuyor mu; uymuyorsa ya da iki okuma çıkıyorsa raporda 'KULLANICIYA SORULMALI'):
(a) BM-K2-2 ana oturumca DOĞRULANDI (03.12): Dönem Kilidi ucu ile kilit izi ('ledger.period.locked' / 'unlocked') aynı sürümde (2.0.13, aynı commit) geldi; 2.5.0 kapanış akışı kilidi izle AYNI işlemde koyuyor; Şirket Verisini Sıfırla 'unlocked' izi yazıyor; izi silen kod yok → yayımlanmış sürümlerin verisinde 'kilit var, iz yok' oluşmaz, 2.5.1'deki 'ölç' maddesi kapandı. Yanlışsa (iz yazmadan kilidi değiştiren YAYIMLANMIŞ bir yol bulursan) bulgu.
(b) DOĞRULANMADI (ana oturumun kuşkusu — zorla üretilemezse bulgu sayma; üretilirse sınıfını ve hangi tura girmesi gerektiğini yaz): devir uygulayıcısı (`server/lib/devir/apply.mjs`; 2.5.2 D4b, henüz kullanıcıya açık değil, takas birleşmedi) kilidi K'ye alırken / geri koyarken kilit İZİ yazmıyor; kilit zinciri izden okunuyor → devirli dosyada devirden SONRA kilit İLERİ alınınca K adımı zincirden düşüyor mu ve K'den sonra tarihli, devir satırına bağlanan tahsilatın kilit sınırı devirsiz eşinden ayrışıyor mu.
(c) Yapım aşaması listesinin 'Kilit paketi' etiketli 12 kaydı (6'sı bu birleşimde ana oturumun verdiği): gerçekten S-K3-1'in (kapama kuralı — kodlanmadı) fark satırları mı, yoksa farkın getirdiği bir gerileme mi etiketle susturulmuş — kâhin ↔ program karşılaştırmasını yeniden koşup kayıt kayıt incele.
(d) s73 g2b (BM-SUR7-2 (3)): kök neden — 28 = A'nın kilitten sonraki bağı bağsız ödeme gibi dağıtması mı; S-K3-1 ile AYNI sınıfsa bulgu sayma (soru açık), farklı bir yoldan geliyorsa bulgu.
NE ARA: (1) KİLİT SINIRI her okuma yolunda AYNI mı — cari kartı, Cari Listesi, Açık Faturalar, takvim (zil), Anlık Durum, Vade Takip, Alacak Yaşlandırma, tahsilat raporları, ekstre, mobil özet, WhatsApp ekstre içeriği; değişen yardımcıyı (kilit zinciri, bağ kilidi, kilit izi okuması, obligation-input / obligation-queue) kullanan HER çağıran (`git grep` — ders 10); (2) G3'ün kilit + kart + iade sınıfı (BM-KILIT3 (4) — DOĞRULANMADI'ydı): zorla üret; (3) ÖNBELLEK: takvim / Anlık Durum / cari kuyruğu kilit HER değişince (koy, ileri al, geri al, kaldır, aynı gün, kapanış fişiyle kilit, Şirket Verisini Sıfırla, yedekten geri yükleme, iki şirket) yenileniyor mu, gereksiz yere her istekte yeniden hesaplanıyor mu; (4) iletiler: Dönem Kilidi adımları ekranın adlarıyla, DEVİR NEDEN DURDU düzeninde (iç kod / İngilizce yok); (5) ESKİ VERİ: v2.4.9 / v2.5.0 GERÇEK koduyla üretilmiş kilitli veride önce / sonra sayılar (eski sürüm kopyası `git worktree add --detach <etiket>`); (6) SÜRÜCÜ BAKIMI 7: elle sınıflama kayıtları (`siniflama.json`) gerçek bir farkı susturuyor mu; öz denetim bozmaları gerçekten kırmızı mı (dişi — ders 7); s140 düzeltmesi (Excel yükleme anının İstanbul duvar saatine çevrilmesi) başka senaryoda karşılaştırmayı gevşetti mi; (7) CI / yayın / npm listeleri: üç ekran senaryosu üç listede de var mı, `test/ci-kapi-listesi.test.mjs` bunu tutuyor mu (listeden birini sil → kırmızı mı); (8) prensip §3 genel listesi: TZ=UTC ve TZ=Europe/Istanbul (ders 13, 22), ayın 1'i / yıl sonu / kilit günü = bağ günü, iki şirket, yedek geri yükleme, mutasyonda rastlantıyla geçen test, hız (ölçüm yalnız yük ≤ 2 iken, `flock -x {SP}/olcum.lock`).
YÖNTEM: prensip §3 — her bulgu GERÇEK programda betikle zorla üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; gerçek dış servis YOK), çıktıda sayı; eski kod AYRI SEYREK kopyada (/dev/shm bellektir: `git worktree add --detach --no-checkout /dev/shm/{AD}-eski t252-dv-birlesim` → `git -C <yer> sparse-checkout set server client test tools package.json package-lock.json` → `git -C <yer> checkout`; ders 23, 54; işin bitince `git worktree remove` zorlamasız); not defterin BENZERSİZ: `{SP}/{AD}/` (ders 25). Koşular `flock -s -w 3600 {SP}/olcum.lock timeout -k 5 <sn> <komut>`; önce `cat /proc/loadavg`, 4'ün üstündeyse tek seferlik bekle; 30 dakikayı aşacak koşu ≤ 30 dk'lık parçalara bölünür (kullanıcı 02.12, AYNEN: "kapsayıcı kopmasına önlem olarak sen ve ajanlar 30 dakikayı geçecek testleri bölerek yapın"). `node_modules` için `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK); tarayıcı `PLAYWRIGHT_BROWSERS_PATH={SP}/pw-1194`. Tam `npm test` YOK. 100 bin satırlık temiz veri: `{SP}/ana-kabul/temiz-100k` (OKUNUR, YAZILMAZ; kopyası kendi klasöründe). `pkill` / `killall` / joker `rm` YOK; yalnız kendi tam yolun silinir (ders 36). GIT_DIR / GIT_WORK_TREE VERME (ders 54). Disk 5 GB'ın altına düşmez. Kapsayıcı yenilenirse arka plan işleri ve /dev/shm silinir — ara sonuçlarını not defterindeki klasörüne yaz.
RAPOR (son iletin): her bulgu için sınıf (YÜKSEK / ORTA / DÜŞÜK), dosya:satır, betik yolu + çıktı (sayılarla), kök neden, eski kodda durum (gerileme mi, önceden var mı), en küçük düzeltme önerisi ve hangi tura girmesi gerektiği (kilit sonraki küçük tur / D4a TUR 2 / D4b / sürücü bakımı / ayrı küçük tur); para / kapama / defter kuralı gerekiyorsa 'KULLANICIYA SORULMALI' (iki seçenek + öneri + sayılar; uç durumsa 'Uç durum böyle kalsın (BİLİNEN SINIR)'); sonra DOĞRULANMADI ve DENENMEYEN; 'SONRAKİ SÜRÜME' (programı / kullanıcıyı etkilemeyenler — 20.11 kuralı). Bulgu yoksa açıkça 'YÜKSEK / ORTA YOK'. Okuduğun dosyaların listesi (bağımsızlık denetimi için). Betiklerini ve ham çıktılarını not defterinde bırak (ana oturum yeniden üretir). Kendi arka plan işin sürerken rapor vermeden BİTİRME.
"""

if __name__ == '__main__':
    yol = ANA + '/' + DEVAM + '/dk-kl-istem.txt'
    open(yol, 'w', encoding='utf-8').write(DK)
    print('yazıldı', yol, len(DK))
