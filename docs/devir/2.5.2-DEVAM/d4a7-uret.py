#!/usr/bin/env python3
# 2.5.2 D4a TUR 7 görev metni — DEVİR YERİ'nin onuncu işi: D4a TUR 6'nın raporu geldi (03.12 ~21:50 UTC) → D4a TUR 7
# (D4a TUR 3 İş 6'nın altı alt maddesi; 'bekleyen' sınıfının kaldırılması; evrak künyesinin verisi; v2.5.1 zinciri iki şirket + 12+ ay).
# Kararlar iş listesinden AYNEN (d4a6-uret.py'nin çekim bölümü AYNEN + BM-D4A6-1 + S-SUR7-2 / S-D4A6-2 (yalnız bilgi — yanıta kadar KOD YOK))
# + D4a TUR 6 raporunun §1 / §8 / §11 / §13 / §18 / §20 / §21'i + D4a TUR 3 raporunun 'bekleyen' paragrafı + D4a TUR 4'ün 2c satırları.
# Ana oturum, 03.12.2026. Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/d4a7-uret.py   (ÖNCE: etiket t252-d4a7-taban = t252-d4a6-uc; iş listesi D'de BM-D4A6-1)
import subprocess
ANA = '/home/user/ofis---y-netimi'
_d4a6 = open(ANA + '/docs/devir/2.5.2-DEVAM/d4a6-uret.py', encoding='utf-8').read()
_son = "TABAN = 't252-d4a6-taban'"
assert _d4a6.count(_son) == 1, 'd4a6 çekim bölümü bulunamadı'
exec(_d4a6[:_d4a6.index(_son)])  # d4a5 / d4a4 / … çekimleri + BM_D4A5_1, S_D4A4_K, BM_K4A_2, IS6_D4A3, IS9_D4A3, SUR7_DIKKAT, R5_*

BM_D4A6_1 = satir('BM-D4A6-1 (D4a TUR 6 raporu', IS2)
S_SUR7_2 = satir('S-SUR7-2 (SORULACAK', IS2)
S_D4A6_2 = satir('S-D4A6-2 (SORULACAK', IS2)
assert 'D4a TUR 7' in BM_D4A6_1, 'BM-D4A6-1 beklenmedik'

def _git_show(yol):
    r = subprocess.run(['git', '-C', ANA, 'show', yol], capture_output=True, text=True)
    assert r.returncode == 0, 'okunamadı: ' + yol
    return r.stdout

_rap6 = _git_show('t252-d4a6-uc:docs/devir/2.5.2-DEVAM/d4a6-rapor.md')
def _bolum6(bas, son):
    a = _rap6.index(bas); assert _rap6.count(bas) == 1, 'tekil değil: ' + bas
    b = _rap6.index(son, a)
    return _rap6[a:b].strip()
R6_1 = _bolum6('## §1 DEĞİŞEN GÖZLENEBİLİR DAVRANIŞ', '## §2 ')
R6_8 = _bolum6('## §8 BAŞ MİMAR KARARI GEREKİYOR', '## §9 ')
R6_11 = _bolum6('## §11 DEVİR NEDEN DURDU', '## §12 ')
R6_13 = _bolum6('## §13 GÖÇ TABLOSU', '## §14 ')
R6_18 = _bolum6('## §18 SONRAKİ DEVİR TURUNA', '## §19 ')
R6_20 = _bolum6('## §20 DENENEN', '## §21 ')
R6_21 = _bolum6("## §21 D4c TUR 2'NİN GÖREV METNİNE", '## §22 ')

_rap3 = _git_show('t252-d4a6-uc:docs/devir/2.5.2-DEVAM/d4a3-rapor.md')
_a = _rap3.index("1. 'BEKLEYEN' SINIFI KALDIRILAMAZ")
R3_BEK = _rap3[_a:_rap3.index('\n2. ', _a)].strip()
_t4 = _git_show('t252-d4a6-uc:docs/devir/2.5.2-DEVAM/d4a4-tasarim.md')
_r4 = _git_show('t252-d4a6-uc:docs/devir/2.5.2-DEVAM/d4a4-rapor.md')
def _satir_ile(metin, bas):
    satirlar = [x for x in metin.splitlines() if x.lstrip().startswith(bas)]
    assert len(satirlar) == 1, 'tekil satır değil: ' + bas
    return satirlar[0].strip()
T4_2C = _satir_ile(_t4, "- 2c 'Bekleyen' sınıfı")
R4_2C = _satir_ile(_r4, '- 2c (küçük senaryo')

TABAN = 't252-d4a7-taban'
_uc = subprocess.run(['git', '-C', ANA, 'rev-parse', '--short=9', TABAN], capture_output=True, text=True)
assert _uc.returncode == 0, 'etiket yok: ' + TABAN
UC = _uc.stdout.strip()
_e = subprocess.run(['git', '-C', ANA, 'rev-parse', '--short=9', 't252-d4a6-uc'], capture_output=True, text=True)
assert _e.returncode == 0 and _e.stdout.strip() == UC, 't252-d4a7-taban ≠ t252-d4a6-uc'

D4A7 = f"""Sen DestekOfis projesinde 2.5.2'nin D4a TUR 7 kod ajanısın (DEVİR YERİ — kullanıcı 02.12.2026: "devir işine hep bir ajan çalışacak şekilde yapalım"; PLAN OKUYUCU / ÖN İZLEME / ÖN DENETİM turu + 'bekleyen' sınıfının kaldırılması; PARA / DEFTER ÇEKİRDEĞİ; eforun high). Senin TABANIN = D4a TUR 6'nın ucu (TUR 6'nın tabanı = TUR 5'in ucu = çalışma dalı (KİLİT TUR 4a DAHİL) + D4a TUR 2 / 3 / 4 / 5). Ana oturum aynı anda D4a TUR 2 + 3 + 4 + 5'in ve ardından TUR 6'nın AKIŞ'ını (yeniden koşu, hız, tam test, ekran yürüyüşü, dar kontrol) ayrı ağaçta yapıyor; bulgusu sonraki tura girer (sana GÖNDERİLMEZ — ders 46). SENİN TURUN AYRI birleşir (TUR 6'dan sonra).

{hazirlik(taban=TABAN, taban_ne=f"t252-d4a6-uc = {UC} (D4a TUR 6'nın yedek dalı ucu; KİLİT TUR 4b-1 ve BKT-2 tabanda YOK — ikisi ana oturumda birleşmeyi bekliyor)")}
3. Sonra oku: `{DEVAM}/d4a6-rapor.md` (TAMAMI) ve `{DEVAM}/d4a6-tasarim.md`; `{DEVAM}/d4a5-rapor.md` (§2, §5, §6, §16, §20–§21) ve `{DEVAM}/d4a5-tasarim.md`; `{DEVAM}/d4a4-rapor.md` ve `{DEVAM}/d4a4-tasarim.md` (2c — 'bekleyen' sınıfı); `{DEVAM}/d4a3-rapor.md` (§7 / §7a, §11, §15) ve `{DEVAM}/d4a3-tasarim.md` (§15.5 — plan okuyucu maddeleri); `{DEVAM}/d4c1-rapor.md` (§13 — Devri Yenile'nin iki dosyalı plan okuyucusu); TUR 6'nın betikleri `docs/kanit/2026-12-03/d4a6*/betik-*.txt` (100 bin veride sınıf tablosu, devirsiz eşdeğerlik, hız, kâhin, mutasyon, tam test, v2.5.1 zinciri — OKU, kendi kopyanla çalıştır). KOD: `server/lib/devir/*.mjs` (plan, plan okuyucu / bağ listesi, tablo sınıflaması, ön izleme, ön denetim, uygulayıcı, takas, kuru koşu değişmezleri ve sınıfları, iletiler), `server/routes/devir.mjs`, `server/lib/integrity.mjs` (`invoice:offset` bloğu), Ödeme Sözü (`git grep -n "promise" server/lib server/routes | head` ile bul), POS / bankaya geçmemiş POS ve 108 alt hesapları (`git grep -n "108\\." server/lib` ile bul), ters kayıt (`git grep -n "tersKayit" server`), evrak arşiv başvurusu (`git grep -n "archive_refs" server`), devir test yardımcısı `test/fixtures/devir-d4a-yeni-yil.mjs` (TUR 6'dan beri programın KENDİ devrini çağırır — ölçüm şartı kancası YOK).

## DOSYA SINIRI
YAZAR: `server/lib/devir/*.mjs` (plan okuyucu / bağ listesi, ön izleme, ön denetim, uygulayıcı, kuru koşu değişmezleri ve sınıfları, iletiler — İş 1–3'ün gerektirdiği; Devri Geri Al / Devri Yenile'nin MANTIĞI değişmez, D4c TUR 2'nin; Yenile için YALNIZ İş 1 (f)'nin okuyucu arayüzü); `server/routes/devir.mjs` (YALNIZ ön izleme / ön denetim / kuru koşu yanıtı ve iletiler — Geri Al / Yenile uçlarının mantığı HARİÇ); `server/lib/integrity.mjs` (YALNIZ İş 2'nin gerektirdiği blok — devirsiz dosyada sonuç aynen); `server/lib/migrations.mjs` (YALNIZ göç 64, gerekirse; dosyanın sonuna); testler (`test/**`, `test/bagimsiz/**` HARİÇ).
GÖÇ NUMARASI: YALNIZ 64 (BM-D4A6-1 (9); 65 ve sonrası Gider Ödemesi'nin). Kullanmazsan raporda yaz; birden fazla göç gerekirse KODLAMA — 'BAŞ MİMAR KARARI GEREKİYOR'. Göç yazarsan: boş veride, TUR 6'nın ucunun ürettiği veride ve v2.5.1'in gerçek kodunun ürettiği veride koşar; yarıda kesilince yeniden koşulabilir; yedekten geri yüklemede uygulanır — şema kapısı (`sema-kapisi-bs7`) ve geri yükleme testleri KOMŞUDUR (ders 10); şema sürümünü sabitleyen testlerin beklentisi birlikte (TUR 6 §15'teki kırmızı gibi).
İSTEMCİ (`client/**`) YAZILMAZ: ön izleme / ön denetim yanıtına eklediğin bilgi D5 ekran turunda gösterilir; bugünkü ekranlarda bozulma olmadığını ekran görüntüsüyle göster (ders 57 — görünüm değişmediyse 'değişmedi' yaz).
BU TURDA DEĞİŞTİRİLMEZ (yalnız OKU): S-SUR7-1 = A'nın kodu (S-SUR7-2 kullanıcıya soruldu, yanıt bekleniyor — `server/lib/obligation-input.mjs`, `server/lib/accounts.mjs`, Excel / Sheets taksit yükleme yolu ve Tahsilat raporları YAZILMAZ; bugünkü davranışı testle KİLİTLEME); faturasız girişli ürünün K değeri (S-D4A6-2 kullanıcıya soruldu — `server/lib/stock-valuation.mjs` ve fiyat geçmişi YAZILMAZ); Dönem Kilidi'nin kilit uçları ve kilit kartı yanıtı (`server/routes/ledger.mjs`'in Dönem Kilidi / Kural Farkı ön izlemesi blokları — KİLİT TUR 4b-1 birleşmeyi bekliyor: `git diff t252-k4b1-taban t252-k4b1-uc -- server client` ile gör, o satırlara DOKUNMA); `server/routes/accounts.mjs` ve `server/routes/report-center.mjs`'in BKT-2'nin değiştirdiği satırları (`git diff t252-bkt2-taban t252-bkt2-uc -- server`); Devri Geri Al / Devri Yenile'nin mantığı, S-D4A2-1 ve TUR 6 §21'in yedi maddesi (D4c TUR 2); KS35-6'nın devirli hâli (KİLİT TUR 4b-2 ile — BM-K4B-0); kâhin ve sürücü (`test/bagimsiz/**`); `.github/**`, `package.json`, `tools/**`.
BİTİŞTE KURU BİRLEŞİM (ZORUNLU, rapora): `git merge-tree --write-tree HEAD t252-k4b1-uc` ve `git merge-tree --write-tree HEAD t252-bkt2-uc` ÇAKIŞMASIZ; çakışma varsa senin tarafını daralt (onların satırlarına dokunmadan).
TEK BORÇ SIRASI ZİNCİRİ (KULLANICI KARARIYLA KURULDU, AYNEN): {ZINCIR}
ZİNCİRİN SONRAKİ HALKASI: Ödeme Hatırlatma kod turu, KİLİT TUR 4b-2 ve Gider Ödemesi kod turu D4a'nın ANA DALA girmiş hâlinden başlar — değişikliklerin DAR ve gerekçeli olsun; devirsiz dosyada hiçbir sayı değişmez (eşdeğerlik testiyle gösterilir — Mutabakat dahil, çünkü İş 2 `integrity.mjs`'e dokunur).
ÇALIŞAN ÖBÜR İŞLER (dokunma): ana oturumun sınama ağaçları ve kopyaları (`/dev/shm/sa-*`, `/dev/shm/d4a2345-*`, `/dev/shm/d4a5-ana*`, `/dev/shm/k4b1-*`, `/dev/shm/bkt2-*`, `/dev/shm/kc35-*`, `/dev/shm/se2-*`), Ç6-ÖN ajanı (`test/bagimsiz/**`, `/dev/shm/c6on-*`); kendi kopyaların `/dev/shm/d4a7-*` ve not defterinde `{SP}/d4a7/`. Ölçüm kilidi ortak: `{SP}/olcum.lock`. DİSK: `df -h /` boş alan 5 GB'ın altına düşürülmez — 100 bin veri kopyasını açmadan önce oku; bitmiş kopyayı TAM yolla sil. BELLEK: `free -g` boş < 2 GB iken yeni 100 bin kopyası açma (/dev/shm bellektir); not defterinde (diskte) çalış.

## Kararlar (AYNEN)
D4a TUR 6 RAPORUNUN BAŞ MİMAR KARARLARI VE TUR 7'NİN KAPSAMI (2.5.2 iş listesi D, AYNEN — bu turun kapsamı (4)'te, tur sırası ve göç numarası (9)'da): {BM_D4A6_1}
KULLANICIYA SORULAN İKİ SORU (2.5.2 iş listesi C, AYNEN — YALNIZ BİLGİ: yanıta kadar KOD YOK, bugünkü davranış korunur; yanıt sana GÖNDERİLMEZ, sonraki devir turuna girer):
{S_SUR7_2}
{S_D4A6_2}
D4a TUR 5 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2 iş listesi D, AYNEN — bilgi; TUR 6 bunların (7)'sini yaptı): {BM_D4A5_1}
STOK DEĞERİ — KULLANICI KARARI (2.5.2 iş listesi D, AYNEN — TUR 6'da kodlandı; bilgi): {S_D4A4_K}
D4a TUR 4 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2 iş listesi D, AYNEN): {BM_D4A4_1}
D4a TUR 3 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2 iş listesi D, AYNEN): {BM_D4A3_1}
YANITLANAN DÖRT SORU — KULLANICI KARARI (2.5.2 BM-SORU-1, AYNEN): {BM_SORU1}
S-SUR7-1 — D4a TUR 3 GÖREV METNİNDEKİ DİKKAT (AYNEN; bilgi — bu turda kod YOK): {SUR7_DIKKAT}
2.5.1'DEN GELEN VERİ (2.5.2 iş listesi D, AYNEN): {BM_K4A_2}
D4a TUR 2'NİN KARAR BLOĞU (D4a TUR 2–6'nın görev metinlerinde de AYNEN; tek borç sırası / defter rotası / 519 / şüpheli kuralları buradan):
{KARARLAR_D4A2}
D4a TUR 2 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2, AYNEN): {BM_D4A2_1}
D4a TUR 2'NİN ANA OTURUM TAM TESTİ (2.5.2 iş listesi D, AYNEN — bilgi ve gerileme koruması için): {BM_D4A2_AK2}
S-D4A2-1 (KDV mahsubu yapılmamış ay devri durdurur — kullanıcı kararı A): D4c TUR 2'de kodlanır; bu turda ön denetimin o kısmına DOKUNMA.
KİLİT: kilit kuralı sorularının hiçbiri senin işin DEĞİL (KİLİT TUR 4b-1 birleşmeyi bekliyor, 4b-2 zincirde).
DEVİR NEDEN DURDU: yukarıdaki karar bloğundaki kullanıcı kararı bu turda eklediğin / değiştirdiğin / kaldırdığın HER durma nedeni için geçerli (açık Türkçe cümle: ne oldu — kayıt / cari / hesap / tutar / tarih, neden duruyor, ne yapmalı, nereye gidilecek; iç kod / iç iş adı / İngilizce yok; birden çok neden birlikte listelenir; Devir Raporu'nda da yer alır). İş 2 bir durma nedenini KALDIRIYORSA kaldırılan cümle ve artık durmayan senaryo rapora AYNEN.

D4a TUR 6 RAPORU — DEĞİŞEN GÖZLENEBİLİR DAVRANIŞ (AYNEN; bilgi — senin tabanın bu):
{R6_1}

{R6_8}

{R6_11}

{R6_13}

{R6_18}

{R6_20}

{R6_21}

D4a TUR 3 GÖREV METNİNİN İŞ 6'SI (AYNEN — bu turun 1. işi):
{IS6_D4A3}

D4a TUR 3 RAPORU — 'BEKLEYEN' SINIFI (AYNEN — bu turun 2. işi):
{R3_BEK}

D4a TUR 4 TASARIMI VE RAPORU — 2c (AYNEN — bu turun 2. işi; TUR 4 'bekleyen' için `invoice:offset`'i değiştirdi):
{T4_2C}
{R4_2C}

D4a TUR 3 GÖREV METNİNİN İŞ 9'U (AYNEN — bu turun 4. işi; TUR 6 zinciri kurdu, hacmi eksik):
{IS9_D4A3}

## İşler (SIRA ÖNEMLİ: 0 → 1 → 2 → 3 → 4, sonra kanıt 5 → 8; zaman yetmezse 4 sonraki devir turuna yazılır, ama 0–3 ve kanıtı (5–8) MUTLAKA biter)
0. İLK İŞ — YENİDEN ÜRET + NASIL BOZULUR + KISA TASARIM (koddan ÖNCE, commit; `{DEVAM}/d4a7-tasarim.md`): (a) 100 bin veride sınıf tablosunu TABANINDA yeniden çıkar (TUR 6 §12 yöntemi ve betiği; ana oturumun temiz verisi `{SP}/ana-kabul/temiz-100k` — OKUNUR, YAZILMAZ; kopyası kendi benzersiz klasöründe) — taban satırları TUR 6 §12'nin 'Bu tur' sütunlarıyla aynı olmalı (takas done, Mutabakat 91 / 91, DURDURUR boş), değilse nedeni yazılır; (b) 'BEKLEYEN' SINIFI: bugün hangi kuru koşu değişmezleri / denetimler bu sınıfta, sınıfın davranışı (takası durdurur mu, uyarır mı, ön izlemede nasıl görünür), sınıfı kullanan her yer (`git grep` ile, satırıyla); TUR 6 §18-2 "Ocak'ta eski yıl faturasına Kapatılacak Fatura / Mahsup Et olan dosyada takas hâlâ DURUR" diyor, D4a TUR 4'ün 2c satırı ise küçük senaryoda "takas done … yeni yıl invoice:offset yeşil" diyor — ÇELİŞİYOR GÖRÜNÜYOR: iki senaryoyu tabanında koş, hangisinin neden durduğunu (veri / yol / denetim) yaz; (c) İş 1'in altı alt maddesinin her biri için küçük senaryoda yeniden üretim + kök neden (dosya / işlev / sorgu) — 'zaten doğru' çıkan madde varsa kanıtıyla yaz, kod yazma; (d) İş 3 için: devrin yazdığı evrak arşiv başvurusunda numara alanının bugün nereden boş geldiği; (e) nasıl bozulur listesi (sıra değiştir, ad / kod değiştir, sil + aynı adla yeniden aç, eski sürümden gelen veri (v2.5.1), yarıda kesilen devir, yedekten geri yükleme, Devri Geri Al → yeniden devir, devirli ↔ devirsiz, iki şirket, gece yarısı İstanbul ↔ UTC, K günü / K+1 günü kayıt).
1. D4a TUR 3 İŞ 6'NIN ALTI ALT MADDESİ (yukarıda AYNEN; BM-D4A6-1 (4) (a)–(f)): (a) Ödeme Sözü'nün plan satırı / beklenen tarihi; (b) POS bekleyen açılışı 108.NN; (c) BM-K2-1 'önce Ters Kaydet' adımı (tek satır + kalıcı test); (d) K'den sonraki ters kayıt bilgisi ön izlemede; (e) bankaya geçmemiş POS'un devri (kararların söylemediği durum kalırsa KODLAMA — 'KULLANICIYA SORULMALI', iki seçenek + öneri + örnek sayılar); (f) Devri Yenile'nin iki dosyalı plan okuyucusu için GEREKEN arayüz (yalnız okuyucu; Yenile D4c TUR 2). HER biri ayrı kırmızı testle; devirli = devirsiz (Vade Takip, Cari Listesi, banka / POS bakiyeleri, Ana Defter) iki TZ.
2. 'BEKLEYEN' SINIFININ KALDIRILMASI (BM-D4A6-1 (4) (g); TUR 6 §18-2; D4a TUR 3 raporu yukarıda; D4a TUR 4 2c): Mutabakat'ın fatura mahsup denetimi devir kalemi hedefini tanır (TUR 4'ün yaptığı ile 0 (b)'nin bulduğu kalan yol birlikte); Ocak'ta eski yıl faturasına Kapatılacak Fatura / Mahsup Et olan dosyada takas DURMAZ, devirli = devirsiz; sınıf kalktıktan sonra o değişmezler her koşuda TAM denetimdir (kırmızıysa takas durur — 'bekleyen' diye geçilmez). Devirsiz dosyada Mutabakat'ın sonucu ve yanıtı 100 bin veride eski = yeni (bayt bayt, zaman alanları hariç).
3. EVRAK KÜNYESİNİN VERİSİ (BM-D4A6-1 (1) — yalnız veri; görünümü D5'te): devrin K'de bankada tahsildeki evrak için yazdığı arşiv başvurusunun numara alanı devirsiz dosyadaki tahsil fişinin numarasıyla dolar (TUR 6 §8-1: devirsiz `BNK-2026-000002`); sayılar ve kartın bugünkü görünümü DEĞİŞMEZ; Devri Yenile'de aynı numara (okuyucu tarafı); kalıcı test.
4. v2.5.1 ZİNCİRİNİN HACMİ (BM-D4A6-1 (4) (i); TUR 6 §18-5 / §20): TUR 6'nın v2.5.1 zincir fikstürü (ayrı `git worktree add --detach` kopyası, etiket v2.5.1; ders 17, 23, 54 — `GIT_DIR` / `GIT_WORK_TREE` VERİLMEZ) İKİ ŞİRKET ve 12+ ay hacimle (her şirkette cari, taksit kartı, Excel'den yüklenmiş kart, fatura, evrak, banka / POS, şüpheli, stok, kayıt tahsilatı; binlerce satır) → bu turun koduyla göç → devir (kuru ve takaslı) her şirkette → devirli = devirsiz; bir şirketin devri öbürünün sayısını değiştirmez. Veri diskte (not defteri), kanıt hemen commit (BM-YEDEK-1). ZAMAN YETMEZSE sonraki devir turuna.
Her iş için ÖNCE küçük senaryoda kırmızı test (tabanda BEKLENEN NEDENLE kırmızı — iletisi okunur), sonra düzeltme, sonra 100 bin veride ölçüm.
5. KÂHİN KARŞILAŞTIRMASI (kâhin DEĞİŞMEZ): `npm run test:kahin-cari`, `npm run test:kahin-defter` ve muhasebe sürücüsü (`test/bagimsiz/muhasebe-surucu/kos.mjs`, devirli senaryolar, iki TZ — TEST BÖLME) tabanda ve sende; fark satırları birebir mi (TUR 6 §14'ün yöntemi), değişen her satırın nedeni karar numarasıyla (kâhinin sonraki bakımına girdi listesi ayrı).
6. HIZ (ders 47, 52, 53 (a)): değişen HER yol 100 bin veride eski ↔ yeni (`flock -x {SP}/olcum.lock` — kilit doluysa süreli işte BEKLEME, ölçümü 'DOĞRULANMADI' yaz + betik yolu, ana oturum ölçer; ölçümden hemen önce `cat /proc/loadavg` — 1 dk yük 2'nin üstündeyse o ölçüm GEÇERSİZ; iki sıra — UTC'de eski önce, İstanbul'da yeni önce): ön izleme / kuru koşu / takaslı devir, Mutabakat (devirsiz ve yeni yıl), değiştirdiğin her okuma / yazma yolu; "olay döngüsü en çok" ayrıca. Kötüleşen yol birleşmez — nedeni ve önerisi rapora.
7. MUTASYON: her düzeltilen kural için en az bir mutant (iki TZ; ayrı kopyada); 'bekleyen' sınıfı geri gelirse ya da devir kalemi hedefi tanınmazsa testler yakalamalı; yaşayan mutant = eksik test → test eklenir, yeniden koşulur.
8. TAM `npm test` (ders 41; bu turda ortak kurallardaki 'Tam `npm test` YOK' cümlesinin YERİNE bu madde geçer — `integrity.mjs` Mutabakat'ın ortak katmanıdır): bitişte BİR KEZ, DÖRT PARÇA (TUR 6 §15'in yöntemi: package.json "test" ile AYNI küme, sıralı dosya listesinin dörtte biri her parça, `--test-concurrency=1`, her parça ≤ ~30 dk, UTC); her kırmızının tabanda da olup olmadığı ve nedeni tabloda.

## Kabul
Her iş: eski kodda (taban; ayrı SEYREK kopya — `git worktree add --detach --no-checkout <yer> {TABAN}` → `git -C <yer> sparse-checkout set server client test tools package.json package-lock.json` → `git -C <yer> checkout` → `ln -s {ANA}/node_modules <yer>/node_modules`; yer `/dev/shm/d4a7-<kısa>/…`; iş bitince `git worktree remove --force <yer>`) BEKLENEN NEDENLE kırmızı, sende yeşil, iki TZ. Devirsiz dosyada hiçbir gözlenebilir sayı değişmez: değişen her okuma yolunun yanıtı (Mutabakat DAHİL) 100 bin veride eski ↔ yeni bayt bayt (zaman alanları hariç) — TUR 6 §9'un yöntemi. 100 bin veride takaslı devir KANCASIZ 'done', yeni yılın Mutabakat'ı yeşil, devirli-devirsiz satırları 0 (iki TZ) — TUR 6'daki gibi kalır; 'bekleyen' sınıfı kalktıktan sonra da.
KESİNTİYE DAYANIKLILIK: her koşu parçası ≤ ~10–15 dk; her bitmiş parçanın ham çıktısı ve her kod adımı HEMEN commit edilip yedek dalına gönderilir; rapor taslağı adım adım (03.12 15:03'te kapsayıcı yenilendi — TUR 5'in ilk ajanı kesildi; kayıp yalnız commit'siz olanlardı).
BEKLEME (ders 50): arka plan koşusunu `sleep` / `while` döngüsüyle YOKLAMA; koşuyu arka planda başlat, bitiş bildirimini bekle ya da ön planda süre sınırıyla koş.

{KURALLAR_KULLANICI}
{kurallar('d4a7', taban=TABAN)}
{rapor()}
Rapora AYRICA: İŞ 1 TABLOSU (alt madde · tabanda durum · kök neden · düzeltme · kırmızı / yeşil testi); 'BEKLEYEN' SINIFI (0 (b)'nin çelişki çözümü; kaldırılan sınıf ve onu kullanan her yer; artık durmayan senaryo; kaldırılan / değişen durma cümleleri AYNEN); 100 BİN SINIF TABLOSU (değişmez / sınıf · taban · bu tur UTC · bu tur İstanbul · kök neden); devirsiz eşdeğerlik tablosu (okuma yolu · eski = yeni; Mutabakat dahil); GÖÇ (64 kullanıldıysa: tablo / sütun · eski veriyi doldurma · devrin tablo sınıflamasındaki yeri · okuyucular · v2.5.1 zincirinde sonucu; kullanılmadıysa 'kullanılmadı'); v2.5.1 ZİNCİRİ (şirket · ay · satır sayıları · devirli = devirsiz); TAM TEST parça tablosu; DEVİR NEDEN DURDU (eklenen / değişen / kaldırılan her neden — programın cümlesiyle AYNEN); KURU BİRLEŞİM sonucu (KİLİT TUR 4b-1, BKT-2); 'SONRAKİ DEVİR TURUNA' listesi (yetişmeyen maddeler dahil); D4c TUR 2'nin görev metnine girmesi gerekenler (TUR 6 §21'e EK olanlar); D5'in görev metnine girmesi gerekenler (ön izleme / ön denetim yanıtına eklediğin ve ekranda gösterilecek her bilgi, evrak künyesi).
"""

if __name__ == '__main__':
    yol = ANA + '/' + DEVAM + '/d4a7-istem.txt'
    open(yol, 'w', encoding='utf-8').write(D4A7)
    print('yazıldı', yol, len(D4A7))
