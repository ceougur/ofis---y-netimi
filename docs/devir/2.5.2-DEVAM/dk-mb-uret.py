#!/usr/bin/env python3
# 2.5.2 birleşim (f)'nin RAPOR / EKRAN kısmı — Mİ-2 (d) + BKT-1 + dört yeni ekran senaryosunun CI listesi için TEK dar kontrol görev metni
# (fark t252-d4a2-taban..t252-f-sinama1, docs dışı): dk-mb-istem.txt. Kararlar mi2d-uret.py ve bkt1-uret.py'nin çekim satırlarıyla AYNEN
# (aktarım belgesi, 2.5.1 plan taslağı, 2.5.1 / 2.5.2 iş listeleri). Düzeltme ajanlarının görev metni / raporu / kanıtı ve ana oturumun (f) kanıtı /
# not defteri VERİLMEZ (prensip §3). Devir kısmı (D4b tur 2 + D4c tur 1) ayrı dar kontrolde (dk-f). Ana oturum, 03.12.2026.
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/dk-mb-uret.py
import subprocess
ANA = '/home/user/ofis---y-netimi'
exec(open(ANA + '/docs/devir/2.5.2-DEVAM/ortak.py', encoding='utf-8').read())

def _cek(dosya, bas, son):
    k = open(ANA + '/docs/devir/2.5.2-DEVAM/' + dosya, encoding='utf-8').read()
    assert k.count(bas) == 1 and k.count(son) == 1, dosya
    return k[k.index(bas):k.index(son)]

exec(_cek('mi2d-uret.py', "IS = open(", "TABAN = 't252-mi2d-taban'"))  # IS, IS2, PLAN, satir, parca, MI2_PLAN, K_TAHSILAT, BM_MI, K_MI1, K_252
exec(_cek('bkt1-uret.py', "AK = open(", "TABAN = 't252-bkt1-taban'"))  # AK, TARIH, STIL, DKA, DKA_K, WA, UIUX
F0_MI2 = parca('BM-F-0 (BİRLEŞİM (f)', 'Mİ-2 (2d80fe4b;', ' + BKT-1 (b72d0165', IS2)
F0_MUT = parca('BM-F-0 (BİRLEŞİM (f)', '(5) BKT-1 mutasyonu', ' D4b2 (17', IS2)

for _e in ('t252-d4a2-taban', 't252-f-sinama1'):
    subprocess.run(['git', '-C', ANA, 'rev-parse', '--verify', '-q', _e + '^{commit}'], check=True, capture_output=True)

AD = 'dk-mb'
ESKI = 't252-d4a2-taban'
UC = 't252-f-sinama1'
ARALIK = ESKI + '..' + UC
YASAK = ("düzeltme ajanlarının görev metinleri, üreteçleri, raporları ve tasarım notları (`docs/devir/2.5.2-DEVAM/mi2d*`, `docs/devir/2.5.2-DEVAM/bkt1*`), kanıtları "
         "(`docs/kanit/2026-12-02/mi2d-*`, `docs/kanit/2026-12-02/bkt1-*`, `docs/kanit/2026-12-02/bkt1-ekran/`), ana oturumun (f) yeniden koşu kanıtı (`docs/kanit/2026-12-03/ana-f/`) "
         "ve not defterleri (`" + SP + "/k252-f/`, `" + SP + "/mi2d/`, `" + SP + "/bkt1/`), aynı anda çalışan devir dar kontrolünün not defteri (`" + SP + "/dk-f/`) ve görev metni "
         "(`docs/devir/2.5.2-DEVAM/dk-f-*`); iş listesinin KAYIT dosyası; kâhin klasörleri `test/bagimsiz/**` (yalnız `npm run test:kahin-cari` / `npm run test:kahin-defter` "
         "komutuyla KOŞABİLİRSİN, kodunu okuma)")
DK = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin — 2.5.2 BİRLEŞİM (f)'nin RAPOR / EKRAN kısmı: Mİ-2 (d) (Rapor Merkezi'nde cari grubuna göre rapor) + BKT-1 (kullanıcının iki ekran hata bildirimi + aynı istemci dosyalarındaki küçükler) + dört yeni ekran senaryosunun CI / yayın / npm listelerine eklenmesi (eforun high); yalnız HATA ararsın, düzeltme / commit / push YAPMAZSIN, çalışma ağacının izlenen dosyalarına dokunmazsın. Yanıtın Türkçe. Kendi arka plan işin sürerken rapor vermeden BİTİRME — uzun koşuyu arka planda başlattıysan bitişini ön planda bekle (`timeout 580 tail --pid=<pid> -f /dev/null`).

ÖNCE oku: `CLAUDE.md` (anayasa, kalite çıtası, rapor ekranları kuralı, test kuralı, dersler 1–57, yazım düzeni, kalıcı ürün kararları — 'Raporlar' maddesi), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (TAMAMI — §3 senin kuralların). OKUMA (bağımsızlık — prensip §3): {YASAK}.
KAPSAM (DURMA KURALI — yalnız bu fark): depo {ANA}; kendi ağacında `git reset --hard {UC}` ve `git log --oneline -1` ile doğrula; `git diff {ARALIK} -- . ':!docs'`. Fark üç commit'tir: (1) Mİ-2 (d) — yeni rapor 'Grup Bazında Tahsilat ve Gecikme' + üç mevcut rapora (Cari Bazında Tahsilat, Geciken Taksitler, Taksit Tahsilatları) Grup / Alt Grup süzgeci; ürün kodu `server/routes/report-center.mjs`, `server/lib/account-groups.mjs`, `server/lib/finance-report.mjs`, `server/routes/accounts.mjs`, `server/lib/mobile.mjs` (mobil rapor kataloğu), `client/assets/hof-report-center.js`, `client/assets/hof-ui.css`; (2) BKT-1 — yalnız istemci: `client/assets/hof-core.js` (ortak tarih kutusu davranışı), `hof-accounts.js` (Cari → Tahsilat Dönemi, Grup Özeti, Tümüne WhatsApp), `hof-acilis-eslestirme.js`, `hof-bank-pos.js`, `hof-cheques.js`, `hof-invoices.js`, `hof-tax.js`, `hof-workspace.js`, `hof-ui.css`; (3) dört yeni ekran senaryosu (`senaryo-grup-raporu-252`, `senaryo-bkt1-cari-252`, `senaryo-bkt1-bildirim-252`, `tarih-elle-tarama-252`; `stil-uyum.mjs` yardımcıdır) `ci.yml` (Doğrulama Kapısı beklenen listesi dahil), `release.yml`, `package.json` listelerinde. Eski kod = `{ESKI}` (çalışma dalının kilit birleşimi + D4b tur 2 + D4c tur 1; Mİ-2 (d) / BKT-1 yok). Aynı sınama ağacındaki DEVİR farkı (D4b tur 2 + D4c tur 1 — `t252-kl-birlesim..{ESKI}`) bu farkın DIŞINDA (ayrı dar kontrol).
KULLANICI İSTEĞİ, KARARLARI VE BAŞ MİMAR KARARLARI (AYNEN):
- Mİ-2'nin isteği ve tasarımı (2.5.1 plan taslağı §3, AYNEN; bu farkta yalnız (d) maddesi yapıldı — (a)–(c) 2.5.1'de yapıldı ve eski kodda var): {MI2_PLAN}
- {K_TAHSILAT}
- {BM_MI}
- S-Mİ1-1 (2.5.1 iş listesi, AYNEN): {K_MI1}
- {K_252}
- BKT-1 — kullanıcı hata bildirimi 1 (AYNEN): {TARIH}
- BKT-1 — kullanıcı hata bildirimi 2 (AYNEN): {STIL}
- ADAY DAR KONTROLÜ (2.5.1; {DKA_K}) — AYNEN: {DKA}
- WHATSAPP (BAŞ MİMAR KARARI 28.11 03:35 UTC, AYNEN): {WA}
- UI/UX 2.5.1 DÜŞÜK (AYNEN; yalnız bu madde): {UIUX}
{KURALLAR_KULLANICI}
BAŞ MİMAR YORUMLARI (DEĞERLENDİR — karar metnine uyuyor mu; uymuyorsa ya da iki okuma çıkıyorsa raporda 'KULLANICIYA SORULMALI'): (a) BİRLEŞİMDEKİ TEK ÇAKIŞMA (ana oturum, 03.12 BM-F-0'dan AYNEN): {F0_MI2} — Taksit Tahsilatları'nda iki kuralın birlikte doğru çalıştığını (devir açılışı süzgeçli de süzgeçsiz de rapora girmez; grup süzgeci devirli dosyada da doğru) GERÇEK programda dene. (b) TESTİN DİŞİ (aynı karardan AYNEN): {F0_MUT} — sen istemci senaryolarının dişini bağımsız dene (bilerek bozulan bir istemci satırını yeni senaryolar yakalıyor mu); yakalanmayan bozma = eksik test. (c) MOBİL: masaüstünün Grup / Alt Grup parametresi mobil rapor kataloğundan süzülüyor (`server/lib/mobile.mjs`); telefondaki Raporlar ekranının davranışı (süzgeçsiz raporların kendiliğinden açılması, parametre listesi) eski kodla AYNI mı.
NE ARA: (1) YENİ RAPOR 'Grup Bazında Tahsilat ve Gecikme': toplam = satırlar, ekran = PDF = Excel (alt TOPLAM satırı dahil — kalıcı karar); HER süzgeç seçeneği (dönem ön ayarları, elle aralık, grup / alt grup / grupsuz cariler; ders 11); boş dönem, tek kayıt, geçmiş / gelecek tarih, ileri tarihli hareket, yetkisiz kullanıcı (anayasa rapor kuralı); HER tahsilat yolu (kasa, havale, POS, çek / senet tahsili, mahsup — yukarıdaki 27.11 kararı) ve Excel'den gelen açılış (önceden ödenen); iade, Ters Kaydet, silinen tahsilat; gecikme sayısının Geciken Taksitler raporu ve Cari ekranındaki Grup Özeti ile AYNI dönemde aynı olması; iki şirket. (2) ÜÇ MEVCUT RAPORDA SÜZGEÇ: süzgeç boşken sayılar ve satırlar ESKİ KODLA birebir (gerileme); süzgeçli toplam = o gruptaki carilerin toplamı; grubu değiştirilen / silinen cari, grup adı değiştirilen grup, AYNI ADLI iki grup ya da başka grupta aynı adlı alt grup, grubu olmayan cari (anayasa 'aynı adlı iki kişi'; 'sil + aynı adla yeniden aç'). (3) DEĞİŞEN YARDIMCILARIN BÜTÜN ÇAĞIRANLARI (`git grep` — ders 10): `account-groups` / `finance-report` / `accounts.mjs` değişikliklerini kullanan Cari Listesi, Grup Özeti, Finans Raporları, mobil yollar — sayılar eski kodla aynı mı. (4) TARİH ELLE YAZIMI (BKT-1): değişen HER tarih kutusu ve `hof-core.js`'teki ortak davranışı kullanan DEĞİŞMEYEN tarih kutuları — insan hızında yazım, Tab, yapıştırma, silme, geçersiz tarih (31.02), iki haneli / sıfır yıl, en küçük / en büyük tarih, ok tuşları; yazım sırasında sunucuya yarım / sıfır yıllı istek GİTMEMELİ, kayıt yanlış tarihle DÜŞMEMELİ (veri tabanı okunarak — ders 3, 12). (5) GÖRÜNÜM (ders 57): Tahsilat Dönemi seçicisi, tarih kutuları ve yeni / değişen düğmeler aynı satırdaki komşusuyla yazı ailesi, punto, yükseklik, çerçeve (hesaplanmış stil) bakımından; dar ekran (320 / 360 / 390) dahil; KDV Özeti bildiriminin kartları ekranda, tablo yana kaymıyor; yazım düzeni (her sözcüğün ilk harfi büyük — `test/yazim-duzeni.test.mjs`). (6) YARIŞ: 'Tümüne WhatsApp' / 'süzgeçteki hepsini seç' yanıt gelene kadar pasif — çift tıklama, hızlı süzgeç değişimi, geciken yanıt; gönderim eski / yanlış listeye GİTMEMELİ (WhatsApp 'kime kaç kez' genel ilkesi — CLAUDE.md WHATSAPP SÜRENLER); Space / Enter ile grup açma ve odak. (7) CI LİSTELERİ: dört senaryo üç listede de var mı, Doğrulama Kapısı beklenen listesi tutarlı mı, iş akışları ayrıştırılıyor mu (ders 49 — `python3 -I -c "import yaml,sys; yaml.safe_load(open(sys.argv[1]))" <dosya>`); yeni senaryolar ve birim testleri TZ=UTC ve TZ=Europe/Istanbul'da geçiyor mu (ders 13, 22); eski kodda beklenen NEDENLE kırmızı mı (ders 7, 38). (8) prensip §3 genel listesi (eski veri; iki şirket / yedek geri yükleme — ders 17; mutasyonda rastlantıyla geçen test).
YÖNTEM: prensip §3 — her bulgu GERÇEK programda betikle zorla üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; gerçek dış servis YOK), çıktıda sayı; ekran bulgusu ekran görüntüsüyle (Read ile BAK) ve hesaplanmış stille; eski kod AYRI SEYREK kopyada (/dev/shm bellektir: `git worktree add --detach --no-checkout /dev/shm/{AD}-eski {ESKI}` → `git -C <yer> sparse-checkout set server client test tools package.json package-lock.json` → `git -C <yer> checkout`; ders 23, 54; işin bitince `git worktree remove` zorlamasız); not defterin BENZERSİZ: `{SP}/{AD}/` (ders 25). Koşular `flock -s -w 3600 {SP}/olcum.lock timeout -k 5 <sn> <komut>`; önce `cat /proc/loadavg`, 4'ün üstündeyse tek seferlik bekle; 30 dakikayı aşacak koşu ≤ 30 dk'lık parçalara bölünür (kullanıcı 02.12). `node_modules` için `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK); tarayıcı `PLAYWRIGHT_BROWSERS_PATH={SP}/pw-1194`. Tam `npm test` YOK; hız ölçümü YOK (ana oturum ölçer). `pkill` / `killall` / joker `rm` YOK; yalnız kendi tam yolun silinir (ders 36). GIT_DIR / GIT_WORK_TREE VERME (ders 54). Disk 5 GB'ın altına düşmez.
RAPOR (son iletin): her bulgu için sınıf (YÜKSEK / ORTA / DÜŞÜK), dosya:satır, betik yolu + çıktı (sayılarla; ekran bulgusunda ekran görüntüsü yolu), kök neden, eski kodda durum (gerileme mi, önceden var mı), en küçük düzeltme önerisi ve hangi tura girmesi gerektiği (Mİ-2 düzeltmesi / BKT-2 / ayrı küçük tur); para / kapama / defter kuralı gerekiyorsa 'KULLANICIYA SORULMALI' (iki seçenek + öneri + sayılar; uç durumsa 'Uç durum böyle kalsın (BİLİNEN SINIR)'); sonra DOĞRULANMADI ve DENENMEYEN; 'SONRAKİ SÜRÜME' (programı / kullanıcıyı etkilemeyenler — 20.11 kuralı). Bulgu yoksa açıkça 'YÜKSEK / ORTA YOK'. Okuduğun dosyaların listesi (bağımsızlık denetimi için). Betiklerini ve ham çıktılarını not defterinde bırak (ana oturum yeniden üretir).
"""

if __name__ == '__main__':
    yol = ANA + '/' + DEVAM + '/dk-mb-istem.txt'
    open(yol, 'w', encoding='utf-8').write(DK)
    print('yazıldı', yol, len(DK))
