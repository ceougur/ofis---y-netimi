#!/usr/bin/env python3
# 2.5.2 D4a TUR 6 görev metni — DEVİR YERİ'nin dokuzuncu işi: D4a TUR 5'in (devamıyla) raporu geldi (03.12 ~18:00 UTC) → D4a TUR 6
# (GÖÇ TURU: 336.90 kayıt tahsilatı açılışı, stok değeri S-D4A4-1 = A + S-D4B1-1 = A, BM-6 işaret sütunu, KDV Özeti detayı, v2.5.1'den zincirleme göç;
# TUR 5'te yetişmeyen D4a TUR 3 İş 6, S-SUR7-1, devir test yardımcısı; TUR 5 §16'nın iki iletisi; evrak durum etiketi).
# Kararlar iş listesinden AYNEN (d4a5-uret.py'nin çekim bölümü AYNEN + BM-D4A5-1 + S-D4A4-1 kararı + BM-K4A-2) + D4a TUR 5 raporunun §2 / §5 / §6 / §16 / §20–§21'i
# + D4a TUR 3 görev metninin İş 6 / İş 9 ve S-SUR7-1 DİKKAT cümlesi.
# Ana oturum, 03.12.2026. Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/d4a6-uret.py   (ÖNCE: etiket t252-d4a6-taban = t252-d4a5-uc; iş listesi D'de BM-D4A5-1)
import subprocess
ANA = '/home/user/ofis---y-netimi'
_d4a5 = open(ANA + '/docs/devir/2.5.2-DEVAM/d4a5-uret.py', encoding='utf-8').read()
_son = "TABAN = 't252-d4a5-taban'"
assert _d4a5.count(_son) == 1, 'd4a5 çekim bölümü bulunamadı'
exec(_d4a5[:_d4a5.index(_son)])  # d4a4 / d4a3 / d4a2 çekimleri (ortak.py, ZINCIR, KARARLAR_D4A2, BM_SORU1, BM_D4A2_1, BM_D4A2_AK2, BM_D4A3_1, BM_D4A4_1, satir, IS2, R3_9_11 …)

BM_D4A5_1 = satir('BM-D4A5-1 (D4a TUR 5 raporu', IS2)
S_D4A4_K = satir('KULLANICI KARARI 03.12.2026 13:55 UTC — S-D4A4-1', IS2)
assert 'S-D4A4-1 = A' in S_D4A4_K, 'S-D4A4-1 kararı beklenmedik'
BM_K4A_2 = satir('BM-K4A-2 (KİLİT 4a AKIŞ', IS2)

_d4a3i = open(ANA + '/docs/devir/2.5.2-DEVAM/d4a3-istem.txt', encoding='utf-8').read()
def _arasi(metin, bas, son):
    a = metin.index(bas); assert metin.count(bas) == 1, 'tekil değil: ' + bas
    b = metin.index(son, a)
    return metin[a:b].strip()
IS6_D4A3 = _arasi(_d4a3i, '6. PLAN OKUYUCU / ÖN İZLEME / ÖN DENETİM', '\n7. ')
IS9_D4A3 = _arasi(_d4a3i, "9. DOĞRULANMADI'LAR (BM-D4A2-1 (7)", '\n10. ')
SUR7_DIKKAT = _arasi(_d4a3i, 'S-SUR7-1 = A (cari defterde ödenmiş kısım', '; S-DKDV-1 = B')

_r = subprocess.run(['git', '-C', ANA, 'show', 't252-d4a5-uc:docs/devir/2.5.2-DEVAM/d4a5-rapor.md'], capture_output=True, text=True)
assert _r.returncode == 0, 'd4a5 raporu okunamadı'
_rap5 = _r.stdout
def _bolum5(bas, son):
    a = _rap5.index(bas); b = _rap5.index(son, a)
    return _rap5[a:b].strip()
R5_2 = _bolum5('## §2 100 BİN SINIF TABLOSU', '## §3 ')
R5_5 = _bolum5('## §5 İş 5', '## §6 ')
R5_6 = _bolum5("## §6 'D4a TUR 6'YA'", '## §7 ')
R5_16 = _bolum5('## §16 DEVİR NEDEN DURDU', '## §17 ')
R5_20_21 = _bolum5('## §20 DOĞRULANMADI', '## §22 ')

TABAN = 't252-d4a6-taban'
_uc = subprocess.run(['git', '-C', ANA, 'rev-parse', '--short=9', TABAN], capture_output=True, text=True)
assert _uc.returncode == 0, 'etiket yok: ' + TABAN
UC = _uc.stdout.strip()
_e = subprocess.run(['git', '-C', ANA, 'rev-parse', '--short=9', 't252-d4a5-uc'], capture_output=True, text=True)
assert _e.returncode == 0 and _e.stdout.strip() == UC, 't252-d4a6-taban ≠ t252-d4a5-uc'

D4A6 = f"""Sen DestekOfis projesinde 2.5.2'nin D4a TUR 6 kod ajanısın (DEVİR YERİ — kullanıcı 02.12.2026: "devir işine hep bir ajan çalışacak şekilde yapalım"; GÖÇ TURU: gerçekçi büyük veride takaslı devrin önündeki SON engellerin kaldırılması; PARA / DEFTER ÇEKİRDEĞİ; eforun high). Senin TABANIN = D4a TUR 5'in ucu (TUR 5'in tabanı = çalışma dalı (KİLİT TUR 4a DAHİL) + D4a TUR 2 / 3 / 4'ün birleşimi). Ana oturum aynı anda D4a TUR 2 + 3 + 4 + 5'in AKIŞ'ını (yeniden koşu, hız, tam test, ekran yürüyüşü, dar kontrol) ayrı ağaçta yapıyor ve onları KİLİT TUR 4b-1'den sonra BİRLİKTE birleştirecek (BM-D4A5-1 (6)); bulgusu sonraki tura girer (sana GÖNDERİLMEZ — ders 46). SENİN TURUN AYRI birleşir.

{hazirlik(taban=TABAN, taban_ne=f"t252-d4a5-uc = {UC} (D4a TUR 5'in yedek dalı ucu; KİLİT TUR 4b-1 ve BKT-2 tabanda YOK — ikisi ana oturumda birleşmeyi bekliyor)")}
3. Sonra oku: `{DEVAM}/d4a5-rapor.md` (TAMAMI) ve `{DEVAM}/d4a5-tasarim.md`; `{DEVAM}/d4a4-rapor.md` (§7, §11–§19) ve `{DEVAM}/d4a4-tasarim.md`; `{DEVAM}/d4a3-rapor.md` (§7 / §7a, §9–§17) ve `{DEVAM}/d4a3-tasarim.md` (§15.x — BM-6, KDV Özeti detayı, 336.90, plan okuyucu maddeleri); TUR 5'in betikleri `docs/kanit/2026-12-03/d4a5*/betik-*.txt` (100 bin veride sınıf tablosu, hız, kâhin, mutasyon, tam test — OKU, kendi kopyanla çalıştır). KOD: `server/lib/migrations.mjs` (göç düzeni, şema sürüm kapısı ve sıra uyarısı — dosyanın başı ve v55–v59), `server/lib/devir/*.mjs` (plan, plan okuyucu / bağ listesi, tablo sınıflaması, ön denetim, uygulayıcı, takas, iletiler), `server/lib/ledger-opening.mjs`, `server/lib/integrity.mjs`, stok açılışı ve stok denetimi (`git grep -n "stock:opening\\|opening:519" server` ile bul), kayıt tahsilatı alt defteri ve 336.90 (`git grep -n "336.90" server` ile bul), KDV Özeti detayı (`server/routes/report-center.mjs` + `server/routes/tax.mjs`), `server/lib/obligation-input.mjs` + `server/lib/obligation-queue.mjs` (yalnız oku — S-SUR7-1'in etki listesi için), `server/lib/accounts.mjs`.

## DOSYA SINIRI
YAZAR: `server/lib/migrations.mjs` (YALNIZ göç 60–64, dosyanın sonuna sırayla; numara dışına çıkma — ana oturum dağıttı); `server/lib/devir/*.mjs` (plan, plan okuyucu / bağ listesi, ön denetim, uygulayıcı, takas, iletiler; yeni tabloların / sütunların devrin TABLO SINIFLAMASINA (budanır / taşınır / arşivde kalır / geri yazılır) eklenmesi DAHİL — ama Devri Geri Al / Devri Yenile'nin MANTIĞI değişmez, D4c TUR 2'nin); `server/lib/ledger-opening.mjs` (stok açılış kısmı DAHİL); `server/lib/integrity.mjs` (stok bloğu DAHİL); stok açılışı ve stok denetimi; kayıt tahsilatı alt defteri ve onu okuyan raporların YALNIZ devir açılış satırını dışlaması; BM-6 işaretini okuyan rapor / kasa / banka okuyucuları (YALNIZ işaretli satırı dışlama); `server/routes/report-center.mjs`'in YALNIZ KDV Özeti detay satırı + `server/routes/tax.mjs`; evrak kartının durum etiketi (sunucu yanıtı ve istemcide YALNIZ o etiket); S-SUR7-1 için `server/lib/obligation-input.mjs` (YALNIZ kart girdisinin ödenmiş kısım tarihi), `server/lib/accounts.mjs` (accountLedger), Excel / Sheets taksit yükleme yolu (YALNIZ ödenmiş kısım tarihi); testler (`test/**`, `test/bagimsiz/**` HARİÇ).
GÖÇ NUMARALARI: 60, 61, 62, 63, 64 (BM-D4A5-1 (7)); hepsini kullanmak zorunda değilsin; kullanmadığın numarayı raporda yaz. Her göç: boş veride, TUR 5'in ucunun ürettiği veride ve v2.5.1'in gerçek kodunun ürettiği veride (aşağıda İş 5) koşar; yarıda kesilince yeniden koşulabilir (idempotent); yedekten geri yüklemede uygulanır — şema kapısı (`sema-kapisi-bs7`) ve geri yükleme testleri KOMŞUDUR (ders 10).
BU TURDA DEĞİŞTİRİLMEZ (yalnız OKU): Dönem Kilidi'nin kilit uçları ve kilit kartı yanıtı (`server/routes/ledger.mjs`'in Dönem Kilidi / Kural Farkı ön izlemesi blokları — KİLİT TUR 4b-1 birleşmeyi bekliyor: `git diff t252-k4b1-taban t252-k4b1-uc -- server client` ile gör, o satırlara DOKUNMA); `server/routes/accounts.mjs` (BKT-2 birleşmeyi bekliyor; B1 düzeltmesi D4c TUR 2'de); `server/routes/report-center.mjs`'in BKT-2'nin değiştirdiği satırları (`git diff t252-bkt2-taban t252-bkt2-uc -- server/routes/report-center.mjs`); Devri Geri Al / Devri Yenile'nin mantığı ve S-D4A2-1 (D4c TUR 2); KS35-6'nın devirli hâli (KİLİT TUR 4b-2 ile — BM-K4B-0); kâhin ve sürücü (`test/bagimsiz/**`); `.github/**`, `package.json`, `tools/**`.
BİTİŞTE KURU BİRLEŞİM (ZORUNLU, rapora): `git merge-tree --write-tree HEAD t252-k4b1-uc` ve `git merge-tree --write-tree HEAD t252-bkt2-uc` ÇAKIŞMASIZ; çakışma varsa senin tarafını daralt (onların satırlarına dokunmadan).
TEK BORÇ SIRASI ZİNCİRİ (KULLANICI KARARIYLA KURULDU, AYNEN): {ZINCIR}
ZİNCİRİN SONRAKİ HALKASI: Ödeme Hatırlatma kod turu, KİLİT TUR 4b-2 ve Gider Ödemesi kod turu D4a'nın ANA DALA girmiş hâlinden başlar — değişikliklerin DAR ve gerekçeli olsun; devirsiz dosyada hiçbir sayı değişmez (eşdeğerlik testiyle gösterilir) — TEK İSTİSNA S-SUR7-1 = A (kullanıcı kararı; aşağıdaki DİKKAT ile).
ÇALIŞAN ÖBÜR İŞLER (dokunma): ana oturumun sınama ağaçları ve kopyaları (`/dev/shm/sa-*`, `/dev/shm/d4a234-*`, `/dev/shm/d4a5-ana*`, `/dev/shm/k4b1-*`, `/dev/shm/bkt2-*`, `/dev/shm/kc35-*`), SÜRÜCÜ EŞLEMESİ 2 ajanı (`test/bagimsiz/**`, `/dev/shm/se2-*`); kendi kopyaların `/dev/shm/d4a6-*` ve not defterinde `{SP}/d4a6/`. Ölçüm kilidi ortak: `{SP}/olcum.lock`. DİSK: `df -h /` boş alan 5 GB'ın altına düşürülmez — 100 bin veri kopyasını açmadan önce oku; bitmiş kopyayı TAM yolla sil.

## Kararlar (AYNEN)
D4a TUR 5 RAPORUNUN BAŞ MİMAR KARARLARI VE TUR 6'NIN KAPSAMI (2.5.2 iş listesi D, AYNEN — bu turun kapsamı (7)'de): {BM_D4A5_1}
STOK DEĞERİ — KULLANICI KARARI (2.5.2 iş listesi D, AYNEN — BU TURDA KODLA): {S_D4A4_K}
D4a TUR 4 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2 iş listesi D, AYNEN — (3) 336.90 göçü bu turda; (4) B1 D4c TUR 2'de): {BM_D4A4_1}
D4a TUR 3 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2 iş listesi D, AYNEN — (2) BM-6 ve (3) KDV Özeti detayı göçleri ve (4) devir test yardımcısı bu turda): {BM_D4A3_1}
YANITLANAN DÖRT SORU — KULLANICI KARARI (2.5.2 BM-SORU-1, AYNEN; S-SUR7-1 ve S-D4B1-1 bu turda; S-DKDV-1 ve S-D4B2-1 TUR 5'te kodlandı): {BM_SORU1}
S-SUR7-1 — D4a TUR 3 GÖREV METNİNDEKİ DİKKAT (AYNEN): {SUR7_DIKKAT}
2.5.1'DEN GELEN VERİ (2.5.2 iş listesi D, AYNEN): {BM_K4A_2}
D4a TUR 2'NİN KARAR BLOĞU (D4a TUR 2–5'in görev metinlerinde de AYNEN; tek borç sırası / defter rotası / 519 / şüpheli kuralları buradan):
{KARARLAR_D4A2}
D4a TUR 2 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2, AYNEN): {BM_D4A2_1}
D4a TUR 2'NİN ANA OTURUM TAM TESTİ (2.5.2 iş listesi D, AYNEN — bilgi ve gerileme koruması için): {BM_D4A2_AK2}
S-D4A2-1 (KDV mahsubu yapılmamış ay devri durdurur — kullanıcı kararı A): D4c TUR 2'de kodlanır; bu turda ön denetimin o kısmına DOKUNMA.
KİLİT: kilit kuralı sorularının hiçbiri senin işin DEĞİL (KİLİT TUR 4b-1 birleşmeyi bekliyor, 4b-2 zincirde).
DEVİR NEDEN DURDU: yukarıdaki karar bloğundaki kullanıcı kararı bu turda eklediğin / değiştirdiğin / kaldırdığın HER durma nedeni için geçerli (açık Türkçe cümle: ne oldu — kayıt / cari / hesap / tutar / tarih, neden duruyor, ne yapmalı, nereye gidilecek; iç kod / iç iş adı / İngilizce yok; birden çok neden birlikte listelenir; Devir Raporu'nda da yer alır).

D4a TUR 5 RAPORU — 100 BİN SINIF TABLOSU (AYNEN):
{R5_2}

{R5_5}

{R5_6}

{R5_16}

{R5_20_21}

D4a TUR 3 GÖREV METNİNİN İŞ 6'SI (AYNEN — bu turun 8. işi):
{IS6_D4A3}

D4a TUR 3 GÖREV METNİNİN İŞ 9'U (AYNEN — bu turun 5. işi; göç 58 / 59'a ek olarak bu turun 60–64'ü):
{IS9_D4A3}

D4a TUR 3 RAPORU — YAPILMAYANLAR (AYNEN; bilgi):
{R3_9_11}

## İşler (SIRA ÖNEMLİ: 0 → 1 → … → 9, sonra kanıt 10 → 13; zaman yetmezse 8 ve 9'un kalanı sonraki devir turuna yazılır, ama 1–6 ve kanıtı (10–13) MUTLAKA biter)
0. İLK İŞ — YENİDEN ÜRET + NASIL BOZULUR + KISA TASARIM (koddan ÖNCE, commit; `{DEVAM}/d4a6-tasarim.md`): (a) 100 bin veride sınıf tablosunu TABANINDA yeniden çıkar (TUR 5 §2 yöntemi; ana oturumun temiz verisi `{SP}/ana-kabul/temiz-100k` — OKUNUR, YAZILMAZ; kopyası kendi benzersiz klasöründe; ileti tam okunur) — taban satırları TUR 5 §2'nin 'Bu tur' sütunuyla aynı olmalı, değilse nedeni yazılır; (b) GÖÇ TASARIMI: her göç için tablo / sütun, varsayılan, eski veriyi nasıl doldurduğu (TUR 5'in ucunun ve v2.5.1'in ürettiği veride), devrin tablo sınıflamasındaki yeri (budanır / taşınır / arşivde kalır / Geri Al'da geri yazılır), okuyucu listesi (`git grep` ile — her okuyucu satırıyla; unutulan okuyucu = devir sayısı bozulur); (c) her iş için küçük senaryoda yeniden üretim + kök neden (dosya / işlev / sorgu); (d) S-SUR7-1 ETKİ LİSTESİ (hangi ekran / rapor / dışa aktarma hangi sayıyı değiştirir — devirsiz dosyada, örnek sayılarla); (e) nasıl bozulur listesi (sıra değiştir, ad / kod değiştir, sil + aynı adla yeniden aç, eski sürümden gelen veri (v2.5.1), yarıda kesilen göç, yedekten geri yükleme, Devri Geri Al → yeniden devir, devirli ↔ devirsiz, iki şirket, gece yarısı İstanbul ↔ UTC).
1. 336.90 KAYIT TAHSİLATI AÇILIŞI (GÖÇ — BM-D4A4-1 (3)): kayıt tahsilatı alt defterine devir açılışı; yeni yılda Sınıflandırılmamış Tahsilatlar bakiyesi devirli = devirsiz; açılış satırı kayıt tahsilatı raporlarında Ocak hareketi sayılmaz; 100 bin veride devirli-devirsiz-bekleyen 336.90 +38.675.590,36 ve 519 −38.675.590,36 → 0.
2. STOK DEĞERİ (S-D4A4-1 = A + S-D4B1-1 = A — aynı tek açılış satırında): ürün başına TEK açılış satırı, değer arşivin kapanış değeriyle kuruşu kuruşuna aynı (birim fiyat yalnız gösterim); faturasız girişli ürünün K değeri K'deki kart fiyatıyla; stok açılış denetimi DEĞER üzerinden; stok raporları ve 519 devirsizle aynı; 100 bin veride stock:opening 903 / opening:519 −7,97 → 0. Göç gerekirse 60–64'ten.
3. BM-6 AYRI İŞARET SÜTUNU (GÖÇ — BM-D4A3-1 (2)) + KDV ÖZETİ DETAYI (GÖÇ — BM-D4A3-1 (3)): okuyucu listesinin HER satırı işaretli devir satırını doğru sayar (Tahsilat / Ödeme raporları, kasa / banka okuyucuları …); devirsiz dosyada hiçbir sayı değişmez (eşdeğerlik — 100 bin, yanıt sha'sı, eski ↔ yeni).
4. İKİ İLETİ (BM-D4A5-1 (3) — TUR 5 §16 AÇIK KALAN (a) ve (b)): (a) 'Hesabı Atanmamış Banka Bakiyesi Var' yalnız kalan alt hesapların gerçeğini söyler; (b) 'Devir Denetimi Tutmadı' NE OLDU kısmında hesap + beklenen + bulunan (en çok ilk 3 fark); 'Mutabakat Testi'ni çalıştırın' adımı yalnız canlı dosyada da kırmızı varsa. İleti testleri (`git grep -l "devir-d3-ileti" test` ile bul) birlikte; cümleler rapora AYNEN.
5. v2.5.1'İN GERÇEK KODUNDAN ZİNCİRLEME GÖÇ + TABLODAN AKTAR ≤K KALICI TESTİ (D4a TUR 3 İş 9; BM-K4A-2): ayrı `git worktree add --detach` kopyası (etiket v2.5.1; ders 17, 23, 54 — `GIT_DIR` / `GIT_WORK_TREE` VERİLMEZ), o kodun API'siyle gerçekçi veri (cari, taksit kartı, Excel'den yüklenmiş kart, fatura, evrak, banka / POS, şüpheli, stok, kayıt tahsilatı) → bu turun koduyla göç 55–64 → devir (kuru ve takaslı) → devirli = devirsiz; Tablodan Aktar'da ≤K Kayıt Tarihli satırın atlanması kalıcı testle. Veri diskte (not defteri), kanıt hemen commit (BM-YEDEK-1).
6. DEVİR TEST YARDIMCISI + ÖLÇÜM ŞARTI KANCASININ KALDIRILMASI (BM-D4A3-1 (4); 1–3'ten SONRA): yardımcı programın kimlik kalıbını ya da programın kendi devrini kullanır; ölçüm şartı atlama kancası ürün kodundan ve testlerden kalkar. KABUL: 100 bin veride takaslı devir KANCASIZ biter ('done'), yeni yılın Mutabakat'ı yeşil, devirli-devirsiz-bekleyen bütün satırlar 0 (iki TZ) — kalırsa programın cümlesi AYNEN rapora ve kök nedeni.
7. EVRAK DURUM ETİKETİ (BM-D4A5-1 (5)): K'de bankada tahsildeki evrağın kartında etiket asıl verilme gününü gösterir (devirsizle aynı); sayılar değişmez; ekran görüntüsü + ders 57.
8. D4a TUR 3 İŞ 6'NIN ALTI ALT MADDESİ (yukarıda AYNEN; her biri ayrı kırmızı test; kararların söylemediği durum kalırsa 'KULLANICIYA SORULMALI'; Devri Yenile'nin yalnız okuyucu arayüzü).
9. S-SUR7-1 = A: ÖNCE etki listesi (0 (d)); devirsiz dosyada bir Tahsilat raporunun dönem toplamı değişiyorsa O RAPOR İÇİN KODLAMA — 'KULLANICIYA SORULMALI' (iki seçenek + öneri + örnek sayılar); öbür yerler (Cari Mizanı, ekstre, tarihli bakiye) kullanıcı kararıyla kodlanır; değişen her gözlenebilir sayı raporun EN BAŞINA.
Her iş için ÖNCE küçük senaryoda kırmızı test (tabanda BEKLENEN NEDENLE kırmızı — iletisi okunur), sonra düzeltme, sonra 100 bin veride ölçüm.
10. KÂHİN KARŞILAŞTIRMASI (kâhin DEĞİŞMEZ): `npm run test:kahin-cari`, `npm run test:kahin-defter` ve devir sürücüsü (`test/bagimsiz/muhasebe-surucu/kos.mjs`, devirli senaryolar, iki TZ — TEST BÖLME) tabanda ve sende; fark satırları birebir mi, değişen her satırın nedeni (karar numarasıyla; S-D4A4-1 / S-D4B1-1 / S-SUR7-1 / BM-6 / 336.90'a bağlı olanlar ayrı listede — kâhinin sonraki bakımına girdi).
11. HIZ (ders 47, 52, 53 (a)): değişen HER yol 100 bin veride eski ↔ yeni (`flock -x {SP}/olcum.lock`; ölçümden hemen önce `cat /proc/loadavg` — 1 dk yük 2'nin üstündeyse o ölçüm GEÇERSİZ, rapora 'DOĞRULANMADI' + betik yolu, ana oturum ölçer; iki sıra — UTC'de eski önce, İstanbul'da yeni önce): göçlerin süresi (100 bin veride), ön izleme / kuru koşu / takaslı devir, yeni yılın Ana Defter / Mizan / Mutabakat'ı, stok raporları, KDV Özeti, değiştirdiğin her okuma / yazma yolu; "olay döngüsü en çok" ayrıca. Kötüleşen yol birleşmez — nedeni ve önerisi rapora.
12. MUTASYON: her düzeltilen kural ve her göç için en az bir mutant (iki TZ; ayrı kopyada — göç atlanırsa / yanlış doldurursa testler yakalamalı); yaşayan mutant = eksik test → test eklenir, yeniden koşulur.
13. TAM `npm test` (ders 41; bu turda ortak kurallardaki 'Tam `npm test` YOK' cümlesinin YERİNE bu madde geçer — göç ortak katmandır): bitişte BİR KEZ, DÖRT PARÇA (sıralı dosya listesinin dörtte biri her parça, `--test-concurrency=1`, her parça ≤ ~30 dk, UTC); her kırmızının tabanda da olup olmadığı ve nedeni tabloda. Göçe dokunan değişiklik ortak katmandır: şema kapısı + geri yükleme testleri parçalarda yer alır, adlarıyla tabloda.

## Kabul
Her iş: eski kodda (taban; ayrı SEYREK kopya — /dev/shm bellektir: `git worktree add --detach --no-checkout <yer> {TABAN}` → `git -C <yer> sparse-checkout set server client test tools package.json package-lock.json` → `git -C <yer> checkout` → `ln -s {ANA}/node_modules <yer>/node_modules`; yer `/dev/shm/d4a6-<kısa>/…`; iş bitince `git worktree remove --force <yer>`) BEKLENEN NEDENLE kırmızı, sende yeşil, iki TZ. Devirsiz dosyada hiçbir gözlenebilir sayı değişmez (S-SUR7-1 = A'nın etki listesi HARİÇ — o da listede yazılan kadar): değişen her okuma yolunun yanıtı 100 bin veride eski ↔ yeni bayt bayt (zaman alanları hariç) — D4a TUR 5 §9'un yöntemi.
KESİNTİYE DAYANIKLILIK: her koşu parçası ≤ ~10–15 dk; her bitmiş parçanın ham çıktısı ve her kod adımı HEMEN commit edilip yedek dalına gönderilir; rapor taslağı adım adım (bugün 15:03'te kapsayıcı yenilendi — TUR 5'in ilk ajanı kesildi; kayıp yalnız commit'siz olanlardı).
BEKLEME (ders 50): arka plan koşusunu `sleep` / `while` döngüsüyle YOKLAMA; koşuyu arka planda başlat, bitiş bildirimini bekle ya da ön planda süre sınırıyla koş.

{KURALLAR_KULLANICI}
{kurallar('d4a6', taban=TABAN)}
{rapor()}
Rapora AYRICA: GÖÇ TABLOSU (numara · tablo / sütun · eski veriyi doldurma · devrin tablo sınıflamasındaki yeri · okuyucular · v2.5.1 zincirinde sonucu); 100 BİN SINIF TABLOSU (değişmez / sınıf · taban · bu tur UTC · bu tur İstanbul · kök neden); devirsiz eşdeğerlik tablosu (okuma yolu · eski = yeni); S-SUR7-1 ETKİ TABLOSU (ekran / rapor · önce · sonra); TAM TEST parça tablosu (parça · geçti / toplam · kırmızılar · tabanda da mı); DEVİR NEDEN DURDU (eklenen / değişen / kaldırılan her neden — programın cümlesiyle AYNEN); KURU BİRLEŞİM sonucu (KİLİT TUR 4b-1, BKT-2); 'SONRAKİ DEVİR TURUNA' listesi (yetişmeyen maddeler dahil); D4c TUR 2'nin görev metnine girmesi gerekenler (yeni tabloların Geri Al / Devri Yenile'deki davranışı dahil).
"""

if __name__ == '__main__':
    yol = ANA + '/' + DEVAM + '/d4a6-istem.txt'
    open(yol, 'w', encoding='utf-8').write(D4A6)
    print('yazıldı', yol, len(D4A6))
