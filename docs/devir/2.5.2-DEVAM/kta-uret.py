#!/usr/bin/env python3
# 2.5.2 DEVİR KOD TURU A'nın ilk iki ajanı (BM-KTA-1, 09.12.2026): KTA-X (X) ve KTA-HAZIR (İş 9 + KS36-2).
# Kullanıcı 09.12.2026 AYNEN: "ayrıca 1. maddedeki en büyük iş için ajanı başlat. düzeltme hazır olanlar için de ajanları başlat".
# Kararlar iş listesinden / KAYIT'tan AYNEN, rapor bölümleri etiketlerden AYNEN çekilir (elle yazılmaz).
# Ana oturum. Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/kta-uret.py
import subprocess
ANA = '/home/user/ofis---y-netimi'
exec(open(ANA + '/docs/devir/2.5.2-DEVAM/ortak.py', encoding='utf-8').read())  # SP, DEVAM, hazirlik, kurallar, rapor, KURALLAR_KULLANICI


def _git(*a):
    r = subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True)
    assert r.returncode == 0, ('git', a, r.stderr)
    return r.stdout


IS = open(ANA + '/docs/2.5.2-IS-LISTESI.md', encoding='utf-8').read()
KAYIT = open(ANA + '/docs/2.5.2-IS-LISTESI-KAYIT.md', encoding='utf-8').read()


def tek(anahtar, metin=IS):
    satirlar = [l for l in metin.split('\n') if anahtar in l]
    assert len(satirlar) == 1, f'{anahtar!r}: {len(satirlar)} satır'
    return satirlar[0]


def _bolum(etiket, dosya, baslik, duzey='## '):
    """Etiketteki dosyadan '<duzey><baslik>' bölümünü, aynı ya da üst düzeyden bir sonraki başlığa kadar AYNEN döndürür."""
    satirlar = _git('show', f'{etiket}:{DEVAM}/{dosya}').split('\n')
    bas = [i for i, l in enumerate(satirlar) if l.startswith(duzey + baslik)]
    assert len(bas) == 1, f'{dosya}: {baslik} tekil değil ({len(bas)})'
    ustler = ('## ',) if duzey == '## ' else ('## ', '### ')
    son = next((j for j in range(bas[0] + 1, len(satirlar)) if satirlar[j].startswith(ustler)), len(satirlar))
    return '\n'.join(satirlar[bas[0]:son]).strip()


TABAN = 't252-d2b'
UC = _git('rev-parse', '--short=9', TABAN).strip()
SINAMA = _git('rev-parse', '--short=9', 'dalga2-sinama').strip()
assert SINAMA == '09aa28eca', SINAMA

ISTEK = '"ayrıca 1. maddedeki en büyük iş için ajanı başlat. düzeltme hazır olanlar için de ajanları başlat"'
S_D4A11_2 = tek('- S-D4A11-2 (SORULACAK')
KS36_2 = tek('- KS36-2 (SORULACAK')
BM_KTA_1 = tek('— BM-KTA-1 (')
ADIM5 = tek('5. DEVİR KOD TURU A')
S_LIMIT_3 = tek('o an açık tek soru S-LIMIT-3', KAYIT)
BM_D4C4_9_K = tek('BM-D4C4-9 (devirli dosyada Mahsup Et', KAYIT)
NEDEN = tek('- DEVİR NEDEN DURDU — 2.5.1 ve 2.5.2', open(ANA + '/CLAUDE.md', encoding='utf-8').read())

_i14 = open(ANA + '/' + DEVAM + '/d4a14-istem.txt', encoding='utf-8').read()
_a = _i14.index("\n1. X — K'DE")
_b = _i14.index('\n2. ', _a + 5)
X_METNI = _i14[_a:_b].strip()
assert 'S-D4A11-2 = A' in X_METNI and 'X GENİŞLETMESİ' in X_METNI, 'X metni beklenmedik'
ZINCIR = [l for l in _i14.split('\n') if l.startswith('TEK BORÇ SIRASI ZİNCİRİ (KULLANICI KARARIYLA KURULDU, AYNEN):')]
assert len(ZINCIR) == 1
ZINCIR = ZINCIR[0]
YAZAR14 = [l for l in _i14.split('\n') if l.startswith('YAZAR (BM-D4A13-1')]
assert len(YAZAR14) == 1
YAZAR14 = YAZAR14[0]

R14_X = _bolum('t252-d4a14-uc', 'd4a14-rapor.md', '4. X')
R14_KS = _bolum('t252-d4a14-uc', 'd4a14-rapor.md', '5. KS36-2')
R4C_IS9 = _bolum('t252-d4c4-uc', 'd4c4-rapor.md', '16. İŞ 9')
R4C_BM9 = _bolum('t252-d4c4-uc', 'd4c4-rapor.md', 'BM-D4C4-9', '### ')
assert 'ASGARİ YAMA ÖNERİSİ' in R14_X and 'ks36-2-oneri.patch' in R14_KS and 'DEVIR_INVOICE_ITEM' in R4C_BM9, 'rapor bölümleri beklenmedik'

TABAN_NE = (f"ana oturumun DALGA 2 birleşim adayı (yerel dal d2-birlesim) = çalışma dalı `claude/epic-thompson-w0lc2l` 37be36491 + DALGA 2 sınaması "
            f"dalga2-sinama {SINAMA} (t252-snm8 + D4a TUR 14 ucu t252-d4a14-uc + D4c TUR 4 ucu t252-d4c4-uc); çakışmasız (git merge-tree). Ana oturum bu sınamayı "
            "yeniden koştu: yeni / değişen testler iki TZ yeşil, eski kodda beklenen nedenle kırmızı, kâhin cari 29.806 / 29.806 ve defter 187 / 0 fark iki TZ, komşu "
            "dört parça × iki TZ 1.443 / 1.443; kalan iki adımı (hızda iki yolun yeniden ölçümü, ekran yürüyüşü) seninle AYNI ANDA yapıyor — birleşim çalışma dalına "
            "bu commit'le girecek, senin dalın onun üstünde kalır")
ORTAM = ("ORTAM (ana oturum, başlatma anı 09.12 ~14:3x UTC): yük ~0,1 / 4 çekirdek, bellek boş ~15 GB, disk boş ~55 GB. AYNI ANDA: ana oturumun hız ölçümü (ölçüm kilidini "
         "ÖZEL alır — sarıcın yol verir) ve ekran yürüyüşü; paralel ajan (aşağıda). Her büyük kopyadan önce `df -h /` ve `free -g` — disk 5 GB'ın altına inecekse kopyayı "
         f"AÇMA; aynı anda en çok BİR 100 bin kopyası (kaynak `{SP}/temiz-100k` — salt OKU, kopyasını kendi /dev/shm klasörüne al); bellek kullanılabilir 2 GB'ın, yük 4'ün "
         "üstündeyken yeni ağır koşu başlatma, bekle; işin bitince kendi kopyalarını TAM yoluyla sil.")
KARAR_ORTAK = f"""## KULLANICI KARARLARI VE BAŞ MİMAR KARARI (AYNEN — iş listesi / KAYIT; değiştirme, yorumla genişletme)
- KULLANICI İSTEĞİ 09.12.2026 14:16 UTC (AYNEN): {ISTEK}
{BM_KTA_1}
SÜRDÜRME PLANI adım 5 (AYNEN): {ADIM5}
S-LIMIT-3 (KAYIT, AYNEN): {S_LIMIT_3}
DEVİR NEDEN DURDU (CLAUDE.md, AYNEN): {NEDEN}
{ZINCIR}"""

KTA_X = f"""Sen DestekOfis projesinde 2.5.2'nin DEVİR KOD TURU A — KTA-X kod ajanısın (DEVİR YERİ — kullanıcı 02.12.2026: "devir işine hep bir ajan çalışacak şekilde yapalım"; eforun high). İŞİN TEK: X — devir tarihinde (K) bankaya henüz geçmemiş POS satışı devri DURDURMAZ; yeni yıl dosyasına KULLANICI KARARI S-D4A11-2 = A ile açılır (brüt + ≤K'de yazılmış komisyon için ters satır); 'pos-bekleyen' durdurması ve iletisi kalkar. Kullanıcı bu işi 09.12.2026'da 'en büyük iş' diye başlattı: Aralık sonunda kartla satış yapan ve tahsilatı Ocak'ta bankaya geçecek her şirketin devri bugün DURUYOR. AYNI ANDA KTA-HAZIR ajanı (İş 9 + KS36-2) çalışıyor — dosya sınırı aşağıda; ona dokunma.

{hazirlik(taban=TABAN, taban_ne=f"{UC} — {TABAN_NE}")}
3. Sonra oku (kendi ağacında): D4a TUR 14 raporu `{DEVAM}/d4a14-rapor.md` (§4 aşağıda AYNEN; §12 'X TABLOSU' ve 'S1 OKUYUCU TABLOSU', §7 HIZ ve KOMŞU, §13, §14 komutlar); D4a TUR 14 görev metni `{DEVAM}/d4a14-istem.txt` (X bölümü aşağıda AYNEN; NASIL BOZULUR listeleri, DOSYA SINIRI ve Rapor bölümü); D4a TUR 13 raporu `{DEVAM}/d4a13-rapor.md` ('X — İŞ 2' ve 'O1 — MUTABAKAT DEĞERLENDİRMESİ'); TUR 9 tasarımı `{DEVAM}/d4a9-tasarim.md` §X (X.1–X.6); TUR 11 raporu `{DEVAM}/d4a11-rapor.md` (§6 X TABLOSU ve §10 / §11); TUR 8'in öneri yaması `docs/kanit/2026-12-04/d4a8-is1-oneri/pos-acilis.patch` (SALE_SCOPE / SETTLED_EXPECTED_SCOPE); D4a TUR 14'ün deney kanıtı `docs/kanit/2026-12-05/d4a14-x/x-durdurmasiz-pos-temel-UTC.txt`.

{KARAR_ORTAK}
KULLANICI KARARI S-D4A11-2 (iş listesi C, AYNEN): {S_D4A11_2}

## İŞ — X (D4a TUR 14 görev metninin X bölümü, AYNEN; 'BM-D4A13-1 (1)' ve X.3 / X.4 / X.6 TUR 9 tasarımındadır)
{X_METNI}

## D4a TUR 14'ün X okuması ve ASGARİ YAMA ÖNERİSİ (rapor §4, AYNEN — öneri DENENMEDİ; yol haritasıdır, her maddesi kodla doğrulanır)
{R14_X}

## BAŞ MİMAR NETLEŞTİRMELERİ (bu tur; BM-KTA-1 ve BM-D4A14-X; kullanıcıya gösterildi)
(a) Seçenek A uygulanıyor: sınıra `server/routes/ledger.mjs` (YALNIZ rows()'un devir POS maddesi bloğu) ve `server/lib/general-ledger.mjs` (YALNIZ grup kuralı: devir POS satırı 'Devir Açılışı (Net)'a KATILMAZ) eklendi. Eski kural ayrımı (`server/lib/ledger-rule-249/**`, `server/lib/ledger-opening.mjs`) DEĞİŞMEZ.
(b) BEKÇİ: `server/lib/bank/repair.mjs` DEĞİŞMEZ; `server/lib/bank/pos.mjs` ve `server/lib/integrity.mjs` yalnız X GENİŞLETMESİ'nin saydığı devir izi okuması kadar değişir (her farkı rapora satır satır; bekçi testi buna göre — 'değişmedi' yerine 'yalnız şu bloklar').
(c) DEVİRSİZ DOSYA: hiçbir gözlenebilir sayı değişmez (eşdeğerlik testi — Cari Listesi, cari kartı, taksit kartı, Alacak Yaşlandırma, Vade Takip, Açık Faturalar, Mutabakat, Ana Defter, Hesap Planı Mizanı, Alt Hesap Mizanı, Cari Mizanı, Cari Ekstre, Genel Bakış, Banka › POS bekleyen, Nakit Akışı; zaman alanları hariç).
(d) D4a TUR 14'ün deneyindeki kuru koşu 'Devir Denetimi Tutmadı … 108.01 … beklenen borç 780,00 / bulunan alacak 20,00 …' X'in bütün parçaları girince KAPANMALI (devir 'done'); kapanmıyorsa nedeni yazılır, durdurma KALDIRILMAZ (yarım X birleşmez).
(e) Kâhin DEĞİŞMEZ: `npm run test:kahin-cari` ve `npm run test:kahin-defter` taban ↔ sen (iki TZ). Fark yalnız X'in beklenen satırlarıysa (yeni yılın 108.T / 519 / 653 satırları) tablo + gerekçe → 'KÂHİN BAKIMINA GİRDİ'; başka her fark = hata (ders 6).
(f) GÖÇ: tabanda en büyük 63; 64 SENİN (gerekirse — göçsüz yol önce denenir); 65 KTA-HAZIR'ın; birden fazla gerekirse KODLAMA, 'BAŞ MİMAR KARARI GEREKİYOR'. Göç yazarsan: boş veride, devirli veride ve v2.5.1'in gerçek kodunun ürettiği veride koşar; yarıda kesilince yeniden koşulabilir; geri yüklemede uygulanır — şema kapısı (`sema-kapisi-bs7`) ve geri yükleme testleri KOMŞU.
(g) 2.5.1'DEN GELEN VERİ (kullanıcı 03.12 ve 04.12: "BİZ ŞUAN 2.5.1 SÜRÜMÜNÜ KULLANIYORUZ", "2.5.1 son sürüm"): X.4'ün 2.5.1 satırı v2.5.1'in GERÇEK kodunu ayrı kopyada çalıştırıp API'sinden girilerek üretilmiş veride denenir (`git worktree add --detach /dev/shm/kta-x-v251 v2.5.1`; elle yazılmış kayıt kanıt sayılmaz).

## DOSYA SINIRI
YAZAR — D4a TUR 14'ün listesi (AYNEN, aşağıda) bu turda YALNIZ X'e ait kısımlarıyla (o listedeki 'KS36-2'nin tür değiştirme yolu', 'İş 7'nin kilit anı denetimi', 'iade alacağı kalemi, iade ↔ kart bağı ve İş S' blokları bu turda SENİN DEĞİL): {YAZAR14}
YAZAR — BM-D4A14-X ve asgari yamanın ekleri: `server/routes/ledger.mjs` (YALNIZ rows()'un devir POS maddesi bloğu), `server/lib/general-ledger.mjs` (YALNIZ grup kuralı), `server/lib/devir/plan.mjs` (YALNIZ POS satırlarının newYear.pos'a geçişi), `server/lib/bank/pos-commission.mjs` (YALNIZ devir tabanı), `server/lib/insight/case-collections.mjs` (YALNIZ devir POS izi), `server/routes/devir.mjs` (YALNIZ POS reddi — plan değişince kendiliğinden düşmüyorsa), `server/lib/devir/apply.mjs` (pruneNewYear'ın POS bloğu ve X'in gerektirdiği işaret — CARİ DÖNGÜSÜNÜN TÜR İŞARETİ BLOĞU HARİÇ), `server/lib/migrations.mjs` (YALNIZ göç 64); testler ve fikstürler (`test/**`, `test/bagimsiz/**` HARİÇ); yeni ekran senaryosu (`test/e2e/**`; ci.yml'ye EKLEME).
YAZILMAZ (yalnız OKU): KTA-HAZIR'ın yerleri — `server/lib/obligation-queue.mjs` (bütünüyle), `server/routes/accounts.mjs`'in cari türü değiştirme reddi (movedThrough / assertTypeDevirBase ve çağrıldığı tür yolu), `server/lib/devir/apply.mjs`'in cari döngüsündeki tür işareti bloğu; `server/routes/invoices.mjs`; `server/lib/ledger-rule-249/**`, `server/lib/ledger-opening.mjs`; `server/lib/bank/repair.mjs`; `server/lib/financial-statements.mjs` (Bilanço — sonraki sürüm); `client/**` (ekran gerekirse raporun 'D5'E' başlığına); `test/bagimsiz/**`; `.github/**`, `package.json`, `tools/**`.
DOSYA SINIRI DIŞINDA KALIRSA KODLAMA: DUR — 'BAŞ MİMAR KARARI GEREKİYOR' (neden, hangi satır, en küçük değişiklik + öneri yaması ve öneri testi kanıta). X'in ana yolu sınır yüzünden yapılamıyorsa raporla bitir — yarım X birleşmez, 'pos-bekleyen' durdurması o zaman AYNEN kalır.
BİTİŞTE KURU BİRLEŞİM (ZORUNLU, rapora): `git merge-tree --write-tree HEAD <hedef>` — `claude/epic-thompson-w0lc2l` (bitişte `git fetch origin claude/epic-thompson-w0lc2l`; arada DALGA 2 birleşimi gelmiş olabilir) ve `origin/claude/ajan-252-kta-hazir` (`git fetch origin claude/ajan-252-kta-hazir`; yoksa 'gönderim yok' yaz) — çakışma varsa SENİN tarafını daralt.
ÇALIŞAN PARALEL AJAN (dokunma): KTA-HAZIR (aynı taban; yedek dalı claude/ajan-252-kta-hazir; kopyaları /dev/shm/kta-hazir-*).
{ORTAM}

## NASIL BOZULUR (testten ÖNCE rapor taslağına yaz; testler bu listeden çıkar — en az şunlar)
K günü (30.12 / 31.12) ve K'den önceki ay satışı; banka POS'u (komisyon satışta) + ödeme kuruluşu (komisyon aktarımda) AYNI dosyada; KDV'li komisyon; kısmi aktarım (bir kısmı K'den önce bankaya geçmiş); aynı gün iki terminal; iade edilen POS satışı (iade ters satır); taksitli kart satışı (varsa); Devri Geri Al → eski yıl AYNEN → yeniden devir; Devri Yenile (takas) — POS satırı iki kez taşınmaz; yarıda kesilen devir; iki devir seçeneği (hareketler / hepsi — kodda adı ne ise); aynı adlı iki cari; v2.5.1'den gelen veri; yeni yılda bankaya geçiş işlenince 102 / 108.T / 653; Mutabakat 'Asıl POS İşlemi' listesi.

## TEST, KOMŞU, MUTASYON, HIZ, EKRAN
- Kabul testleri iki TZ'de; tabanda BEKLENEN NEDENLE kırmızı (tabanda devir DURUR — 'pos-bekleyen' cümlesi AYNEN okunur), sende yeşil. DERS 59: kararın öbür seçeneğini (S-D4A11-2 = B: tek satır NET) uygulayan kod testi GEÇEMEMELİ — ayırt edici veri: komisyonlu banka POS'u + ödeme kuruluşu birlikte; testin başında 'hangi yanlış kod bu testi geçerdi?' yorumu.
- KOMŞU (ders 10, 58, 60 — `git grep` taramasıyla): bütün `test/mutabakat-*` ve `test/guvenilirlik-221-*` (PARA ÇEKİRDEĞİ — zorunlu), `test/devir*`, `test/kilit*`, POS / banka / Mutabakat testleri, `test/*kdv*`, değişen okuyucuların testleri, beş kaynak tarayıcı; ≤ ~30 dk'lık parçalar, iki TZ.
- MUTASYON (para çekirdeği, ders 7): en az şu mutantlar iki TZ'de öldürülür — brüt yerine net (B seçeneği), komisyon ters satırı yok, komisyon iki kez (yeni yıl 653 ≠ devirsiz Ocak 653), devir POS satırı grup kuralında 'Devir Açılışı (Net)'a katılır, iz satırı tutar sayılır (cari çift sayım), K yerine K+1 / vade tarihi; ayrı kopyada.
- HIZ (ders 47 / 53): değişen her okuma yolu (Cari Listesi, cari kartı, Alacak Yaşlandırma, Mutabakat, Ana Defter, Alt Hesap Mizanı, devir ön izleme / devir) temiz 100 bin veride — devirsiz VE kopyada takaslı devirden sonra devirli — taban ↔ sen ABBA, her koşu taze kopya, `flock -x -w 3600 {SP}/olcum.lock`, /proc/loadavg rapora; ana oturum kabul ölçümünü ayrıca kendisi yapar.
- EKRAN: yeni ekran senaryosu — K'de bekleyen POS satışı olan dosyada devir sihirbazı (ön izleme → devir 'done'; durdurma cümlesi YOK) → yeni yılda Banka › POS bekleyen → bankaya geçiş ekranı brüt / komisyonu AYNEN gösterir (iki TZ; ekran görüntüsü alınıp BAKILIR). Yeni düğme / kutu eklemiyorsan ders 57 için yalnız görüntü.

{kurallar('kta-x', taban=TABAN)}

{KURALLAR_KULLANICI}

{rapor()}
ZORUNLU EK TABLOLAR: X.3 TABLOSU (her alt durum · devirsiz · devirli · iki TZ; banka POS'u ve ödeme kuruluşu); X.4 satırları (her satırın testi); S1 OKUYUCU TABLOSU (okuyucu · satır · iz nasıl sayılıyor · test); DEVİRSİZ EŞDEĞERLİK; DERS 59 TABLOSU; MUTANT TABLOSU; HIZ TABLOSU; KÂHİN / SÜRÜCÜ (taban ↔ sen, iki TZ; muhasebe sürücüsü red / ölçülemedi sayıları); KOMŞU tablosu (parça listeleriyle; ders 60 satırları ayrıca); BEKÇİ (pos.mjs / integrity.mjs fark satırları, repair.mjs değişmedi); DEVİR NEDEN DURDU (kaldırılan 'pos-bekleyen' iletisi AYNEN; eklenen / değişen başka neden varsa AYNEN); GÖÇ; KURU BİRLEŞİM sonucu; CI LİSTESİ (yeni e2e); 'SONRAKİ DEVİR TURUNA'; D5'E; KÂHİN BAKIMINA GİRDİ (X'in yeni yıl satırları — karar metinleriyle, kodu görmeyen kâhin için); KILAVUZ önerisi.
"""

KTA_HAZIR = f"""Sen DestekOfis projesinde 2.5.2'nin DEVİR KOD TURU A — KTA-HAZIR kod ajanısın (DEVİR YERİ; eforun high). İŞİN İKİ: (1) İş 9 — devirli dosyada Mahsup Et devir kalemiyle alış faturasını KAPATSIN (BM-D4C4-9 = A: kuyruğun anahtar araması yaması + kalıcı test + ders 60 komşuları); (2) KS36-2 — devirden önce hareketi olan ama bakiyesi 0 olduğu için açılış satırı olmayan carinin türü yeni yılda DEĞİŞTİRİLEMESİN (KULLANICI KARARI KS36-2 = A; D4a TUR 14 öneri yaması). İkisinin de düzeltmesi önceki turlarda AYRI KOPYADA denenmiş hazır yamadır; senin işin onları ürüne almak, kalıcı testlerini yazmak ve bütün kanıt kapılarından geçirmek. Sıra: İş 9 → KS36-2. AYNI ANDA KTA-X ajanı (X: bankaya geçmemiş POS satışı) çalışıyor — dosya sınırı aşağıda; ona dokunma.

{hazirlik(taban=TABAN, taban_ne=f"{UC} — {TABAN_NE}")}
3. Sonra oku (kendi ağacında): D4c TUR 4 raporu `{DEVAM}/d4c4-rapor.md` (§16 ve §27 aşağıda AYNEN; §18 DERS 59, §21–§23, §37 komutlar); sonda betikleri `docs/kanit/2026-12-05/d4c4-betik/mahsup-sonda*.test.mjs.txt` ve ham çıktıları `docs/kanit/2026-12-05/d4c4-mahsup-sonda*-UTC.log`, `d4c4-mut-yama-is9-*.log`; D4a TUR 14 raporu `{DEVAM}/d4a14-rapor.md` (§5 aşağıda AYNEN; §7 KOMŞU); KS36-2 öneri yaması `docs/kanit/2026-12-05/d4a14-ks362/ks36-2-oneri.patch` ve sondası `sonda.mjs.txt` + ham çıktıları (aynı klasör); KC-36 raporu `{DEVAM}/kc36-rapor.md` (yalnız KS36-2'nin 'KULLANICIYA SORULMALI' maddesi); KİLİT 4b-3 raporu `{DEVAM}/kilit4b3-rapor.md` (Mahsup Et'in devir dalı — devirB).

{KARAR_ORTAK}
BM-D4C4-9 (KAYIT, AYNEN): {BM_D4C4_9_K}
KULLANICI KARARI KS36-2 (iş listesi C, AYNEN): {KS36_2}

## İŞ 9 — D4c TUR 4 raporunun fark tablosu ve kararı (AYNEN)
{R4C_IS9}

{R4C_BM9}

## KS36-2 — D4a TUR 14 raporunun okuması (AYNEN)
{R14_KS}

## BAŞ MİMAR NETLEŞTİRMELERİ (bu tur; BM-KTA-1; kullanıcıya gösterildi)
(a) İş 9 = SEÇENEK A (kuyruğun karşı belge araması; tek satırlık yama). B (Mahsup penceresinin fatura adayı sunması / `counter_type = 'invoice'`) YAPILMAZ. Yama ürüne girmeden önce kendi kopyanda yeniden denenir (iki TZ, §16'nın son sütunu = devirsiz).
(b) İş 9 kalıcı testi (iki TZ; devirsiz ↔ devirli eşdeğerlik): Mahsup Et alış faturası tarafından VE karşı belgenin sayfasından; tam kapama (600 / 600), kısmi (kalem kısmen tükenir), kalem tamamen tükenince yeni Mahsup Et adayının kaybolması; K'de / K+1'de kilitli dönem ile (KİLİT 4b-3'ün devir dalı — devirB — da çalışmalı); bütünlük denetimi (integrity `invoice:offset`) temiz; Açık Faturalar ve Ödeme Durumu; carinin bakiyesi ve 120 değişmez (600). Mahsup Et satırı silinince fatura yeniden açık (geri alma).
(c) KS36-2: devirli dosyada ≤K hareketi olan ama satır yazılmamış (bakiye 0) cari → tür değiştirme 409 `devir-account-type` (MEVCUT cümle AYNEN — yeni cümle yazılmaz); devirsiz dosyada (Dönem Kilidi) 409 `period-locked` DEĞİŞMEZ; hiç hareketsiz cari ikisinde 200; K'den SONRA ilk hareketi olan cari 200; Devri Geri Al → eski yıl dosyası AYNEN (işaret eski yılda yok); Devri Yenile (takas) → işaret yeniden doğru yazılır (çift değil); v2.5.1'in GERÇEK koduyla üretilmiş veride devir (`git worktree add --detach /dev/shm/kta-hazir-v251 v2.5.1`; elle yazılmış kayıt kanıt sayılmaz — kullanıcı 03.12 / 04.12: "2.5.1 son sürüm").
(d) KS36-2 işareti ortak katmana (`archive_refs`) yazıyor: `git grep -n archive_refs` ile bütün okuyucuları / yazıcıları bul — her okuyucunun yeni işaretle davranışı rapora (KOMŞU, ders 10); şema kapısı (`sema-kapisi-bs7`) ve yedekten geri yükleme testleri KOMŞU; göç gerekmiyorsa yazma (65 senin, yalnız gerekirse).
(e) Kâhin DEĞİŞMEZ: `npm run test:kahin-cari` ve `npm run test:kahin-defter` taban ↔ sen iki TZ BİREBİR beklenir (İş 9 bakiye / defteri değiştirmez, KS36-2 sayı değiştirmez); fark çıkarsa hata (ders 6).
(f) DEVİR NEDEN DURDU: bu tur durdurma nedeni eklemez / kaldırmaz; KS36-2'nin ret iletisi mevcut cümledir — ekran yürüyüşü için iletiyi AYNEN rapora yaz.

## DOSYA SINIRI
YAZAR: `server/lib/obligation-queue.mjs` (YALNIZ '0: Mahsup Et' döngüsünün karşı belge araması — İş 9), `server/lib/devir/apply.mjs` (YALNIZ cari döngüsündeki tür işareti bloğu — KS36-2; pruneNewYear ve POS blokları KTA-X'in), `server/routes/accounts.mjs` (YALNIZ cari türü değiştirme reddi: movedThrough / assertTypeDevirBase ve çağrıldığı tür yolu — liste toplamı ve kart `planCredit` KTA-X'in), `server/lib/migrations.mjs` (YALNIZ göç 65, gerekirse); testler ve fikstürler (`test/**`, `test/bagimsiz/**` HARİÇ); yeni ekran senaryosu gerekirse (`test/e2e/**`; ci.yml'ye EKLEME).
YAZILMAZ (yalnız OKU): KTA-X'in yerleri — `server/routes/ledger.mjs`, `server/lib/general-ledger.mjs`, `server/lib/devir/plan.mjs`, `server/lib/devir/preflight.mjs`, `server/lib/devir/iletiler.mjs`, `server/lib/bank/**`, `server/lib/insight/**`, `server/lib/accounts.mjs`, `server/routes/plans.mjs`, `server/lib/account-lines.mjs`, `server/lib/account-collections.mjs`, `server/lib/obligation-input.mjs`, `server/lib/receivable-aging.mjs`, `server/lib/integrity.mjs`, `server/lib/devir/open-items.mjs`, `server/lib/devir/plan-reader.mjs`; ayrıca `server/routes/invoices.mjs` (B seçeneği yapılmaz), `client/**`, `test/bagimsiz/**`, `.github/**`, `package.json`, `tools/**`.
DOSYA SINIRI DIŞINDA KALIRSA KODLAMA: DUR — 'BAŞ MİMAR KARARI GEREKİYOR' (neden, hangi satır, en küçük değişiklik + öneri yaması ve öneri testi kanıta); öbür işe geç.
BİTİŞTE KURU BİRLEŞİM (ZORUNLU, rapora): `git merge-tree --write-tree HEAD <hedef>` — `claude/epic-thompson-w0lc2l` (bitişte `git fetch origin claude/epic-thompson-w0lc2l`) ve `origin/claude/ajan-252-kta-x` (`git fetch origin claude/ajan-252-kta-x`; yoksa 'gönderim yok' yaz) — çakışma varsa SENİN tarafını daralt.
ÇALIŞAN PARALEL AJAN (dokunma): KTA-X (aynı taban; yedek dalı claude/ajan-252-kta-x; kopyaları /dev/shm/kta-x-*).
{ORTAM}

## NASIL BOZULUR (testten ÖNCE rapor taslağına yaz; testler bu listeden çıkar — en az şunlar)
İş 9: sıra (Mahsup önce / alış önce), kısmi + ikinci Mahsup, iki ayrı devir kalemi aynı cari, aynı adlı iki cari, Mahsup satırını sil / düzenle, kilitli dönem (K ve K+1), Devri Geri Al → eski yıl AYNEN, Devri Yenile → kalem anahtarı değişir mi, satış tarafından (alacak kalemiyle) ters yön, yarıda kesilen kayıt. KS36-2: hareket → sıfır bakiye → devir → tür değiştir; devirden sonra ilk hareket; Devri Geri Al; Devri Yenile; iki şirket (yalnız okuma — O2 sınaması Tur B'de); v2.5.1'den gelen veri; aynı adlı iki cari (biri hareketli biri hareketsiz).

## TEST, KOMŞU, MUTASYON, HIZ
- Her kabul testi iki TZ; tabanda BEKLENEN NEDENLE kırmızı (İş 9: fatura açık 600 / kapatan boş; KS36-2: devirli 200 tür DEĞİŞTİ), sende yeşil. DERS 59: verinin her yanlış yolu ayırt ettiğini testin başında yaz (ör. İş 9'da 'line:' araması ile 'inv:' araması; KS36-2'de bakiyesi 0 ↔ ≠0, hareket ≤K ↔ >K).
- KOMŞU (ders 10, 58, 60): bütün `test/mutabakat-*` ve `test/guvenilirlik-221-*` (PARA ÇEKİRDEĞİ — İş 9 kuyruğa dokunuyor, zorunlu), `test/fatura-217*` ve Mahsup Et / offset testleri, `test/kilit*` (4b-3 devir dalı), `test/devir*`, cari türü / hesap testleri, `archive_refs` okuyucularının testleri, şema kapısı + geri yükleme, beş kaynak tarayıcı; ≤ ~30 dk'lık parçalar, iki TZ.
- MUTASYON (ders 7): İş 9 — yamanın geri alınması, 'inv:' yerine 'line:' önceliğinin ters çevrilmesi, düzenli ifadenin gevşetilmesi (devir olmayan kimlik eşleşir); KS36-2 — işaretin hiç yazılmaması, işaretin bakiyeli cariye de yazılması (zararsız mı — ölç), movedThrough'un işareti okumaması; ayrı kopyada, iki TZ, beklenen nedenle KIRMIZI.
- HIZ (ders 53): İş 9 kuyruğun her yeniden kurulumunda çalışır → temiz 100 bin veride (devirsiz VE kopyada takaslı devirden sonra devirli) kuyruğu kuran istekler (Cari Listesi, cari kartı, Açık Faturalar, Alacak Yaşlandırma) taban ↔ sen ABBA, `flock -x -w 3600 {SP}/olcum.lock`, /proc/loadavg rapora; KS36-2 devrin cari döngüsüne ek iş → 100 bin takaslı devir süresi taban ↔ sen.
- EKRAN: ekran kodu değişmez; ana oturum yürüyüşte Mahsup Et ve cari türü reddini ekranda okur — senin raporun iki akışın adımlarını ve beklenen sayıları/iletileri yazar.

{kurallar('kta-hazir', taban=TABAN)}

{KURALLAR_KULLANICI}

{rapor()}
ZORUNLU EK TABLOLAR: İŞ 9 FARK TABLOSU (§16'nın biçimiyle; taban ↔ sen ↔ devirsiz, iki TZ); KS36-2 TABLOSU (durum · devirsiz · devirli taban · devirli sen · iki TZ); ARCHIVE_REFS OKUYUCU TABLOSU (okuyucu · yeni işaretle davranış · test); DERS 59 TABLOSU; MUTANT TABLOSU; HIZ TABLOSU; KÂHİN / SÜRÜCÜ (taban ↔ sen, iki TZ); KOMŞU tablosu (parça listeleriyle; ders 60 satırları ayrıca); GÖÇ; KURU BİRLEŞİM sonucu; CI LİSTESİ; 'SONRAKİ DEVİR TURUNA'; D5'E; KÂHİN BAKIMINA GİRDİ (karar metinleriyle); EKRAN YÜRÜYÜŞÜ İÇİN (iki akışın adımları + beklenen sayı / ileti); KILAVUZ önerisi.
"""

if __name__ == '__main__':
    for ad, metin in (('kta-x', KTA_X), ('kta-hazir', KTA_HAZIR)):
        assert '[doldurulacak]' not in metin and '{' + 'ISTEK' not in metin
        yol = ANA + '/' + DEVAM + f'/{ad}-istem.txt'
        open(yol, 'w', encoding='utf-8').write(metin)
        print('yazıldı', yol, len(metin), 'taban', UC)
