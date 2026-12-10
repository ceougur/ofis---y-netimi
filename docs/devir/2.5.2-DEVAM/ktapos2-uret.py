#!/usr/bin/env python3
# 2.5.2 DEVİR TURU KTA-POS2 — kayıt (dosya) tahsilatı ve stok satışından alınmış, K'de bankaya geçmemiş POS'un yeni yıla taşınması
# (S-KTAPOS-2 = A), kısmi taşınmış POS kaydına yeni yılda iadenin üst sınırı (S-KTAPOS-1 = B) ve kendi ≤K iadesi olan kısmi kayıt ((2b)).
# Kullanıcı 10.12.2026 11:10 UTC AYNEN: "ÖNERİLERİNİ YAP" (iş listesi D BM-SORU-24); teknik yol BAŞ MİMAR KARARI (D BM-KTAPOS-R (2)).
# Maddeler ve kararlar iş listesinden / KTA-POS raporundan AYNEN çekilir (elle yazılmaz).
# Ana oturum. Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/ktapos2-uret.py
import subprocess
ANA = '/home/user/ofis---y-netimi'
exec(open(ANA + '/docs/devir/2.5.2-DEVAM/ortak.py', encoding='utf-8').read())  # SP, DEVAM, hazirlik, kurallar, rapor, KURALLAR_KULLANICI


def _git(*a):
    r = subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True)
    assert r.returncode == 0, ('git', a, r.stderr)
    return r.stdout


def oku(yol):
    return open(ANA + '/' + yol, encoding='utf-8').read()


TABAN = 't252-ktapos2-taban'
TABAN_NE = ("çalışma dalı 7d8bf76d5 + KTB ucu 171c5ccf7 + KTA-2 ucu bfa7d0816 + KTA-POS ucu 8b792e41c'nin yerel birleşimi "
            "(üç birleşim çakışmasız; iş listesi D BM-SORU-24 'TABAN')")
UC = _git('rev-parse', '--short=9', TABAN + '^{commit}').strip()
assert UC == 'a2564b477', UC


def tabandan(yol):
    return _git('show', TABAN + ':' + yol)


def var_mi(yol):
    return subprocess.run(['git', '-C', ANA, 'cat-file', '-e', TABAN + ':' + yol]).returncode == 0


IS = oku('docs/2.5.2-IS-LISTESI.md')          # ana ağaç (BM-KTAPOS-YK tabanda YOK)
CLAUDE = oku('CLAUDE.md')
RP = tabandan(DEVAM + '/ktapos-rapor.md')


def tek(bas, metin, basta=True):
    s = [l for l in metin.split('\n') if (l.startswith(bas) if basta else bas in l)]
    assert len(s) == 1, f'{bas!r}: {len(s)} satır'
    return s[0]


def bolum(baslik, metin, bitis='## '):
    """'baslik' satırından 'bitis' ile başlayan ilk satıra kadar (bitiş dahil değil) AYNEN."""
    t = metin.split('\n')
    b = [i for i, l in enumerate(t) if l.startswith(baslik)]
    assert len(b) == 1, baslik
    son = next(j for j in range(b[0] + 1, len(t)) if t[j].startswith(bitis))
    return '\n'.join(t[b[0]:son]).strip()


# --- iş listesi (AYNEN) ---
ADIM5 = tek('5. DEVİR KOD TURU A', IS)
SORU24 = tek('- KULLANICI KARARI 10.12.2026 11:10 UTC — BM-SORU-24', IS)
KTAPOS_R = tek('- BAŞ MİMAR KARARI 10.12.2026 11:08 UTC — BM-KTAPOS-R', IS)
KTAPOS_YK = tek('- BAŞ MİMAR KARARI 10.12.2026 11:14 UTC — BM-KTAPOS-YK', IS)
KTAX_R = tek('- BAŞ MİMAR KARARI 10.12.2026 03:18 UTC — BM-KTAX-R', IS)
S_KTAPOS_1 = tek('- S-KTAPOS-1 (SORULACAK', IS)
S_KTAPOS_2 = tek('- S-KTAPOS-2 (SORULACAK', IS)
S_KTAX_1 = tek('- S-KTAX-1 (SORULACAK', IS)
S_D4A11_2 = tek('- S-D4A11-2 (SORULACAK', IS)
S_KC37_1 = tek('- S-KC37-1 (SORULACAK', IS)
NEDEN = tek('- DEVİR NEDEN DURDU — 2.5.1 ve 2.5.2', CLAUDE)

# --- KTA-POS raporu (AYNEN) ---
P3 = bolum('## 3. ALT DURUM TABLOSU', RP)
P6 = bolum('## 6. DURDURMA TABLOSU', RP)
P9 = bolum('## 9. POS İADESİ TABLOSU', RP)
P13 = bolum('## 13. KODLANMAYAN', RP)
P19 = bolum('## 19. KULLANICIYA SORULMALI', RP)
P20 = bolum('## 20. BAŞ MİMAR KARARI GEREKİYOR', RP)
P21 = bolum('## 21. SONRAKİ DEVİR TURUNA', RP)
P22 = bolum('## 22. BİRLEŞİK SINAMADA KOŞULACAK', RP)
P23 = bolum('## 23. KÂHİN BAKIMINA GİRDİ', RP)

# Görev metninde adı geçen ürün dosyaları tabanda VAR mı (yanlış yol yazılmasın)
YOLLAR = """server/lib/migrations.mjs server/lib/devir/plan-reader.mjs server/lib/devir/plan.mjs server/lib/devir/preflight.mjs
server/lib/devir/iletiler.mjs server/lib/devir/apply.mjs server/lib/devir/report.mjs server/lib/devir/renew.mjs server/lib/devir/swap.mjs
server/lib/devir/undo.mjs server/routes/devir.mjs server/lib/bank/pos.mjs server/lib/bank/repair.mjs server/lib/bank/pos-commission.mjs
server/lib/bank/accounts.mjs server/lib/integrity.mjs server/lib/integrity-scope.mjs server/routes/ledger.mjs server/lib/general-ledger.mjs
server/lib/accounts.mjs server/lib/account-lines.mjs server/lib/insight/case-collections.mjs server/lib/receivable-aging.mjs
client/assets/hof-devir.js server/routes/invoices.mjs client/assets/hof-invoices.js client/assets/hof-ui.css server/lib/devir/open-items.mjs
server/lib/obligation-queue.mjs server/lib/ledger-opening.mjs server/lib/financial-statements.mjs
test/devir-ktapos.test.mjs test/e2e/senaryo-ktapos-devir-252.mjs""".split()
for y in YOLLAR:
    assert var_mi(y), ('tabanda yok', y)
# server/lib/devir/archive-invoices.mjs KTA-IADE'nin YENİ dosyası (tabanda yok; metinde YAZILMAZ listesinde)
assert 'version: 63,' in tabandan('server/lib/migrations.mjs')
assert 'version: 64,' not in tabandan('server/lib/migrations.mjs')


def ortam(ad):
    return f"""ORTAM: aynı makinede KTA-IADE ajanı (son koşularında), KC-38 kâhin bakımı ajanı ve ana oturum (yeniden koşular, ölçümler) — dört ajan yerinden üçü dolu. Her büyük kopyadan önce `df -h /` ve bellek grubu boşluğu (aşağıda BELLEK GRUBU komutu) — disk 5 GB'ın altına inecekse kopyayı AÇMA; aynı anda en çok BİR 100 bin kopyası, DİSKTE kendi klasöründe (`{SP}/{ad}/`; /dev/shm KULLANILMAZ); grup boşluğu 2048 MB'ın, 1 dk yük 4'ün altındayken ağır koşu; kendi kopyalarını iş bitince TAM yoluyla sil (`git worktree remove --force <tam yol>`). 100 bin veri `{SP}/temiz-100k`'nın TAZE kopyası (yoksa `bash {DEVAM}/ortam/veri-100k.sh` — yük kuralıyla). Ölçüm kilidi başka ajanın uzun ölçümünde olabilir: özel kilidi GÖRÜNÜR biçimde bekleyerek iste (`flock -x -w 3600 {SP}/olcum.lock <komut>`), beklediğin süreyi kanıta yaz; alamazsan o ölçüm 'DOĞRULANMADI' + betik yolu (ana oturum ölçer) — bekleme yüzünden öbür işleri durdurma. Bu tur bir ön koşulu olan YEREL etiketten başlıyor: İLK commit'ini (tasarım notu) HEMEN yedek dalına gönder — taban ancak o zaman kopmaya karşı korunur."""


def kuru(ad, kardes):
    k = ', '.join(f'`origin/claude/ajan-252-{x}`' for x in kardes)
    return f"""BİTİŞTE KURU BİRLEŞİM (ZORUNLU, rapora): `git merge-tree --write-tree HEAD <hedef>` — `claude/epic-thompson-w0lc2l` (bitişte `git fetch origin claude/epic-thompson-w0lc2l`), {k} (her biri için önce `git fetch origin <dal>`; dal yoksa ya da tabanla aynıysa 'gönderim yok' yaz) — çakışma varsa SENİN tarafını daralt (aynı dosyada yalnız kendi işlevin / dalın; komşu satırlara dokunma). Çakışmasızsa etkileşen dosyaların testlerini birleşik ağaçta (ayrı kopya, DİSKTE) iki TZ koş, sayıları rapora."""


KTAPOS2 = f"""Sen DestekOfis projesinde 2.5.2'nin DEVİR TURU KTA-POS2 kod ajanısın (DEVİR YERİ; eforun high; para çekirdeği). İŞİN üç parça, hepsi kullanıcı kararı: (A) S-KTAPOS-2 = A — kayıt (dosya) tahsilatından ve stok satışından alınmış, K'de bankaya geçmemiş POS da yeni yıla taşınır (S-D4A11-2 = A kuralıyla; KTA-X / KTA-POS'un cari tahsilatı, fatura peşini ve kısmi aktarım için kurduğu düzenin aynısı); teknik yol BAŞ MİMAR KARARI: devrin mevcut 'devir koşusu' işaret düzeniyle aynı biçimde İZ ROLÜ sütunu (göç 67), okuyucu tablosu ÖNCE, her okuyucuya sınama, Devri Yenile rolü bilen silme. (B) S-KTAPOS-1 = B — devirden sonra yeni yılda, taksitlerinin bir kısmı eski yılda bankaya geçmiş POS kaydına iadenin üst sınırı devirsizdeki gibi KAYDIN BÜTÜNÜ; ret iletisi kaydın bütününü yazar. (C) (2b) — kendi ≤ K iadesi olan kısmi kaydın taşınması (bugün durduruyor). Veri onarımı isteyen uç durumlar durdurmaya devam eder, iletileri DÜRÜST kalır. AYNI ANDA KTA-IADE (devirden sonra geçen yılın faturasına iade; son koşularında) ve KC-38 (kâhin bakımı) çalışıyor — dosya sınırı aşağıda; onların yerlerine dokunma.

{hazirlik(taban=TABAN, taban_ne=TABAN_NE)} A tablosunda satırın 5. adım (aşağıda AYNEN); D'deki kararlar aşağıda AYNEN.
3. Sonra oku (kendi ağacında): KTA-POS raporu `{DEVAM}/ktapos-rapor.md` BAŞTAN SONA (bu işin doğrudan tabanı; §2 değişen dosyalar, §4 S1 okuyucu tablosu, §5 kısmi aktarım taksit tablosu, §8 Devir Raporu, §10 ders 59, §15 hız; aşağıda AYNEN olanlar: §3, §6, §9, §13, §19–§23); KTA-POS'un tasarım notu `{DEVAM}/ktapos-tasarim.md`; KTA-X raporu `{DEVAM}/kta-x-rapor.md` (§4 X.3 tablosu, §6 S1 okuyucu tablosu); KTA-POS'un kalıcı testi `test/devir-ktapos.test.mjs` ve e2e'si `test/e2e/senaryo-ktapos-devir-252.mjs` (senin kabul testlerinin düzeni bunlar); KTA-2'nin Devri Yenile değişikliği (`server/lib/devir/renew.mjs` — tabanında birleşik; `git log --oneline 7d8bf76d5..{TABAN} -- server/lib/devir/renew.mjs`).

## SATIRIN (iş listesi A, AYNEN)
{ADIM5}

## KULLANICI KARARLARI (iş listesi C / D, AYNEN)
{SORU24}
{S_KTAPOS_1}
{S_KTAPOS_2}
{S_KTAX_1}
{S_D4A11_2}
{S_KC37_1}

## BAŞ MİMAR KARARLARI (iş listesi D, AYNEN)
{KTAPOS_R}
{KTAPOS_YK}
{KTAX_R}

{KURALLAR_KULLANICI}
{NEDEN}

## KTA-POS RAPORUNDAN (AYNEN)
{P3}

{P6}

{P9}

{P13}

{P19}

{P20}

{P21}

{P22}

{P23}

## BAŞ MİMAR NETLEŞTİRMESİ (bu tur; kullanıcıya gösterilir)
(1) KURAL AYNEN (S-D4A11-2 = A; KTA-X / KTA-POS ile aynı): her yeni alt durumda ≤ K iz satırı devir izi + POS rolü taşır, yeni yıl okuyucuları onu İZ sayar (tutar 0, MİKTAR 0 — stok satışında izin stok miktarına, stok değerine, ortalama / FIFO maliyetine, stok raporlarına etkisi SIFIR); yeni yıl açılışında POS alt hesabı BRÜT borç / 519 alacak + ≤ K'de yazılmış komisyonun ters satırı (ödeme kuruluşunda 0); çift sayım YOK; DEVİRLİ = DEVİRSİZ (Ocak bankaya geçişi, 102 / 108 / 653, Banka › POS bekleyen net, cari bakiye, kart, Cari Ekstre, Alacak Yaşlandırma, Kasa tahsilat raporu, kayıt tahsilatı raporu, Stok Listesi / stok kartı / Stok Değerleme / Rapor Merkezi stok raporları, Mutabakat). (2) GÖÇ 67 (BAŞ MİMAR KARARI, BM-KTAPOS-R (2) — seçenek A): `stock_moves` ve `payments`'a devrin var olan 'devir koşusu' işaret sütunuyla aynı biçimde iz rolü sütunu; varsayılan boş = devirsiz satır (eski her satır göçte boş kalır, hiçbir sayı değişmez). S-KTAPOS-1 = B için yeni yıl kopyasına 'asıl brüt' bilgisi gerekiyorsa AYNI göçte (67) ek sütun olarak; göç TEK numara (67), birden fazla numara gerekirse KODLAMA — 'BAŞ MİMAR KARARI GEREKİYOR'. Göç düzeni: numaraya göre süzülür (çalıştırıcı 'version > user_version'); 64–66 ve 68 kullanılmadı, KTA-IADE 69'u ayırdı — boşluk sorun değil (v34 / v35 örneği), dizide SIRALI dur. Göç sonrası şema kapısı (sema-kapisi-bs7), geri yükleme ve zincirleme göç testleri ZORUNLU komşu (ders 10). (3) OKUYUCU TABLOSU ÖNCE (ders 10; tahminle değil `git grep` ile): `stock_moves` ve `payments` tablolarından okuyan HER ürün satırı (server/**; sorgu dizeleri, görünümler, tetikleyiciler, Mutabakat kuralları dahil) — okuyucu · dosya:satır · iz nasıl sayılacak (görünmez / tutar 0 / miktar 0 / kaynak olarak okunur) · sınama adı; tabloyu tasarım notuna yaz, kodlamadan ÖNCE commit; KTA-POS'un ~10 stok + ~11 kayıt tahsilatı tahmini SAYI DEĞİL — tablo kesindir. Rolü süzmesi gereken her okuyucuya en az bir kalıcı sınama (devirli = devirsiz). (4) DEVRİ YENİLE ve GERİ AL: Devri Yenile'nin 'devir koşusu' işaretiyle sildiği iz satırlarını rol bilerek siler (stok miktarı bozulmaz; iz bir kez yazılır — iki kez taşıma YOK); Geri Al → yeniden devir doğru kümeyi alır; yeni yılda bankaya geçiş işlendikten sonra Devri Yenile. Renew'in KTA-2'nin yazdığı denetimleri (Devri Yenile'nin iki denetim açığı — S-DKD2-1) DEĞİŞMEZ; yalnız silme adımının rol farkındalığı. (5) S-KTAPOS-1 = B: POS iade denetiminin üst sınırı yeni yıl kopyasında KAYDIN BÜTÜNÜ (devirsizdeki sayı); ret iletisi kaydın bütününü, önceki iadeleri (eski + yeni yıl) ve bu iadeyi yazar; devirsiz dosyada iade denetimi BAYT BAYT aynı (iletiler dahil). KTA-POS raporu §9'un örneği (1.200 / 3 taksit / 400 taşındı / 300 iade / 500 ikinci iade) kabul testine girer — devirli = devirsiz; DERS 59: 'taşınan kısım' ile 'kaydın bütünü' ve 'yalnız yeni yıl iadeleri' ile 'bütün iadeler' okumalarının her biri farklı sayı versin. (6) (2b) KENDİ ≤ K İADESİ OLAN KISMİ KAYIT: devirsizdeki taksit / iade dağılımı neyse devirli aynı (iade kalemleri asıl satışın taksit sırasına bağlı); iki okumaya izin veren bir dağılım (hangi taksitten düşülür) görürsen KODLAMA — 'KULLANICIYA SORULMALI' (para kuralı — ders 43; iki seçenek + öneri + her okumada sayılar; uç durumsa üçüncü seçenek). (7) KAYIT TAHSİLATI VERİSİ (anayasa TEST VERİSİ kuralı): kayıt tahsilatı 2.4.5'ten beri yeni girişe kapalı — veri, girişin hâlâ açık olduğu son sürümün GERÇEK koduyla (tabanda `git tag -l 'v2.4.*'`; 2.4.5'ten önceki etiket — ayrı kopya, DİSKTE: `git worktree add --detach {SP}/ktapos2/v244 <etiket>`) o sürümün API'sinden üretilir, sonra zincirleme göçle (o sürüm → v2.5.1'in gerçek kodu → sen); öyle bir sürümde kartlı / taksitli kayıt tahsilatı girilemiyorsa kanıta yaz, test verisini v2.5.1'in gerçek kodunun açabildiği en yakın yoldan üret ve 'BAŞ MİMAR KARARI GEREKİYOR' satırına yaz. Stok satışı verisi v2.5.1'in gerçek koduyla (`git worktree add --detach {SP}/ktapos2/v251 v2.5.1`). Örnek gerçekçi olsun — S-KTAPOS-2'nin iki örneği: 'Eylül 2026'da 6 taksitle alınmış dosya ücreti, kalan taksitlerin valörü 2027'de' ve 'Aralık sonundaki kartlı stok satışı, valörü Ocak'. (8) DURDURMAYA DEVAM EDEN uç durumlar (Banka Fişi'nden yazılmış POS satırı, Onarım Bekliyor, asıl işlemi bulunamayan, POS bakiyesi tutmazlığı): yeni türlerde de iletileri dört alanlı ve DÜRÜST ('devri bekletin' yalnız beklemenin devri gerçekten açtığı yerde); onarım `server/lib/bank/repair.mjs` gerektiriyorsa DUR. (9) DEVİR RAPORU: yeni türler KTA-POS'un 'Bekleyen POS' bölümünde aynı üç satırla (tür kırılımı YOK — BM-KTAPOS-R (3)); ekran = PDF = Excel = kalıcı rapor; alt TOPLAM. (10) Kapsam S-KTAX-1 = A'nın dört türü + (2b) + S-KTAPOS-1 ile sınırlı; yeni tür / yeni para kuralı bulursan KODLAMA — 'KULLANICIYA SORULMALI'.

## İşler (SIRA: 0 → 1 göç → 2 kayıt tahsilatı → 3 stok satışı → 4 Devri Yenile / Geri Al → 5 S-KTAPOS-1 → 6 (2b) → 7 uç durum iletileri ve Devir Raporu, sonra kanıt; her madde ayrı commit'lerde; biri soruya / DUR'a takılırsa öbürüne geç; yetişmeyen madde raporda 'SONRAKİ DEVİR TURUNA')
0. İLK İŞ (koddan ÖNCE, commit + yedek dalına gönder; `{DEVAM}/ktapos2-tasarim.md`): TABANINDA yeniden üretim (iki TZ; banka POS'u ve ödeme kuruluşu; valör ≤ K ve > K): kayıt tahsilatı POS'u ve stok satışı POS'u devri durdurur (409 + ileti AYNEN), kısmi + kendi ≤ K iadesi durdurur, S-KTAPOS-1 örneğinde ikinci iade reddedilir ('satış 400,00 TL …' iletisi AYNEN); OKUYUCU TABLOSU ((3)); Devri Yenile / Geri Al / takas / geri yükleme / şema kapısının rol sütunundan etkisi; NASIL BOZULUR listesi (sıra değiştir, K'den önce / sonra / tam K günü valör, gece yarısı İstanbul ↔ UTC, iki devir seçeneği, Geri Al → yeniden devir, Devri Yenile, v2.5.1'den ve 2.4.5 öncesinden gelen veri, aynı kayıtta iki POS tahsilatı, aynı stok kartında iz + gerçek hareket, eksi stoklu kart, iz satırının stok değerlemesine girmesi, kısmi iade, komisyon KDV'li, yedekten geri yükleme sonra devir); DERS 59: her kalıcı kabul testi için 'hangi yanlış kod bu testi geçerdi?'.
1. GÖÇ 67 ((2)): yeni test eski kodda (tabanda) beklenen nedenle kırmızı (sütun yok), sende yeşil; devirsiz 100 bin dosyada göçten önce / sonra BÜTÜN gözlenebilir sayılar bayt bayt aynı; göç süresi 100 bin veride ölçülür; v2.5.1'in gerçek koduyla üretilmiş dosya göçten geçer.
2–3. Kayıt tahsilatı / stok satışı: ÖNCE tabanda BEKLENEN NEDENLE kırmızı (409, iletisi okunur), sonra kod, sonra devirli = devirsiz kabulü (KTA-POS §3 ALT DURUM TABLOSU biçimi; iki TZ; banka POS'u ve ödeme kuruluşu; iki devir seçeneği); (7)'deki gerçek eski sürüm verisinde aynı kabul. Stok satışında stok tarafı (miktar, değer, maliyet, stok raporları, Mutabakat stok kuralı) ayrıca devirli = devirsiz.
4–6. Yukarıdaki (4), (5), (6).
7. Yukarıdaki (8), (9); ekran görüntüsü + ders 57 stil denetimi (değişen ekran varsa).
8. KÂHİN KARŞILAŞTIRMASI (kâhin DEĞİŞMEZ): `npm run test:kahin-cari`, `npm run test:kahin-defter` ve muhasebe sürücüsü (iki TZ; TEST BÖLME) tabanda ve sende; değişen her satırın nedeni karar numarasıyla; KTA-POS §23'ün kural cümlelerinin yeni türlere uzantısı 'kâhinin sonraki bakımına girdi' listesine.
9. HIZ (ders 47, 52, 53 (a) — DEĞİŞEN HER YOL): 100 bin veride eski ↔ yeni — DEVİRSİZ dosyada rolü süzen her okuyucunun isteği (Stok Listesi, stok kartı, Stok Değerleme, Rapor Merkezi stok raporları, kayıt tahsilatı raporu, Kasa tahsilat raporu, Banka › POS, Mutabakat tam tarama) ve DEVİRLİ dosyada (K'de her türden bekleyen POS varken) devir ön izlemesi, kuru koşu, takaslı devir, Devri Yenile, devirli Mutabakat, devirli Ana Defter, Devir Raporu; "olay döngüsü en çok" ayrıca; ölçümden hemen önce `cat /proc/loadavg` — 1 dk yük 2'nin üstündeyse o ölçüm GEÇERSİZ; iki sıra (eski → yeni, yeni → eski). BM-HIZ-D2 (kullanıcı: 'bu civarlardaysa düzeltme yapmayalım') — KTA-X / KTA-POS'un kabul edilen artışları civarında kalırsa raporlanır; devirsiz dosyada belirgin kötüleşme (rol süzgecinin dizinsiz taraması gibi) birleşmez — dizin gerekiyorsa göç 67'ye.
10. MUTASYON: iz satırı stok miktarına / değerine girerse; iz iki kez sayılırsa; rol süzgeci bir okuyucuda unutulursa (okuyucu tablosundan en az üç ayrı okuyucu); Devri Yenile izi rolsüz silerse / hiç silmezse; komisyon ters satırı unutulursa / iki kez yazılırsa; S-KTAPOS-1'de üst sınır taşınan kısma dönerse; ret iletisi taşınan kısmı yazarsa; (2b)'de iade yanlış taksitten düşülürse; uç durum durdurması kalkarsa — testler yakalamalı (iki TZ; ayrı kopyada, DİSKTE); yaşayan mutant = eksik test. Programın kendi kuru koşu denetiminin yakaladığı mutant ayrıca doğrudan iddiayla da yakalanmalı (BM-KTAPOS-R (5)'in açığı bu turda tekrarlanmasın).
11. KOMŞULAR (ders 10, 58, 60): `git grep` taramasıyla — `stock_moves` / `payments` okuyan / yazan her yolun testleri, POS, devir planı / uygulaması, ön denetim, Devri Yenile, Geri Al, takas, Devir Raporu, stok ve kayıt tahsilatı raporları; defter yazdığından BÜTÜN mutabakat ve güvenilirlik testleri ZORUNLU komşu (ders 60); şema kapısı, geri yükleme ve zincirleme göç testleri (göç yazdığın için); KTA-X / KTA-POS'un kalıcı testleri ve e2e'leri aynen yeşil; beş kaynak tarayıcı (ders 58). Parça listeleri kanıta.

## Kabul
Her yeni / değişen sınama: tabanda (AYRI kopya, DİSKTE — `git worktree add --detach {SP}/ktapos2/eski {TABAN}` → `ln -s {ANA}/node_modules {SP}/ktapos2/eski/node_modules`; iş bitince önce bağlantıyı sil, sonra `git worktree remove --force {SP}/ktapos2/eski`) BEKLENEN NEDENLE kırmızı (iletisi okunur), sende yeşil, iki TZ. DEVİRSİZ DOSYA: hiçbir gözlenebilir sayı / ileti değişmez (100 bin veride eski ↔ yeni bayt bayt — Banka › POS, Hesap Mizanı, Alt Hesap Mizanı, Kasa tahsilat raporu, kayıt tahsilatı raporu, Cari Listesi, Stok Listesi, Stok Değerleme, Mutabakat, POS iade denetimi iletileri; zaman alanları hariç). KTA-X ve KTA-POS sınamaları aynen yeşil. Devri Geri Al'dan sonra eski yıl dosyası AYNEN. DERS 59 TABLOSU raporda.
KESİNTİYE DAYANIKLILIK: her koşu parçası ≤ ~10–15 dk; her bitmiş parçanın ham çıktısı ve her kod adımı HEMEN commit edilip yedek dalına gönderilir; rapor taslağı adım adım; 'SÜREN KOŞU' satırı her uzun koşudan önce.

## DOSYA SINIRI
YAZAR: `server/lib/migrations.mjs` (YALNIZ göç 67 — dizinin sonuna, sıralı); devir dosyaları — `server/lib/devir/plan-reader.mjs` (YALNIZ POS kısmı), `server/lib/devir/plan.mjs` (YALNIZ yeni yılın POS kısmı — iade kalemi KTA-IADE'nin), `server/lib/devir/preflight.mjs` ve `server/lib/devir/iletiler.mjs` (YALNIZ POS durdurmaları ve iletileri — KTA-2'nin KDV durdurması ve 'Devir Denetimi Tutmadı' iletisi HARİÇ), `server/routes/devir.mjs` (YALNIZ POS reddi), `server/lib/devir/apply.mjs` (YALNIZ POS izi / açılış satırları / rol yazımı), `server/lib/devir/report.mjs` (YALNIZ bekleyen POS bölümü), `server/lib/devir/renew.mjs` (YALNIZ silme adımının rol farkındalığı — KTA-2'nin denetimleri HARİÇ), `server/lib/devir/swap.mjs` / `server/lib/devir/undo.mjs` (YALNIZ rol sütunu taşınması GEREKİYORSA; gerekçe tasarım notunda); `server/lib/bank/pos.mjs` (YALNIZ S-KTAPOS-1'in iade üst sınırı / iletisi ve (2b) için gereken iade okuması — KTA-POS'ta bekçiydi, bu turda bu iki iş için AÇIK; bekçi testinin beklentisini yalnız bu iki işin satırları için güncelle, nedeni rapora), `server/lib/bank/pos-commission.mjs`, `server/lib/bank/accounts.mjs` (YALNIZ Alt Hesap Mizanı / rol süzgeci), `server/lib/integrity.mjs` ve `server/lib/integrity-scope.mjs` (YALNIZ iz rolü süzgeci — stok kuralı ve devir POS izi; KTB'nin kilit anı denetimi HARİÇ), `server/routes/ledger.mjs` (YALNIZ devir POS bloğu), `server/lib/general-ledger.mjs` (YALNIZ grup kuralı), `server/lib/accounts.mjs` ve `server/lib/account-lines.mjs` (YALNIZ POS / iz kolları — G1'in eski kural dalı birleşik düzeltme turunun), `server/lib/insight/case-collections.mjs`, `server/lib/receivable-aging.mjs` (YALNIZ iz okuması); OKUYUCU TABLOSU'nda adıyla listelenen stok / kayıt tahsilatı okuyucuları (YALNIZ rol süzgeci); `client/assets/hof-devir.js` (YALNIZ Devir Raporu'nun bekleyen POS bölümü); testler ve fikstürler (`test/**`; `test/bagimsiz/**` HARİÇ); yeni uçtan uca senaryo (`test/e2e/**`; ci.yml'ye EKLEME).
YAZILMAZ (yalnız OKU): KTA-IADE'nin yerleri — `server/routes/invoices.mjs`, `client/assets/hof-invoices.js`, `client/assets/hof-ui.css`, `server/lib/devir/open-items.mjs`, `server/lib/devir/archive-invoices.mjs`, `server/lib/devir/plan.mjs`'in iade kalemi, `server/lib/obligation-queue.mjs`; `server/lib/bank/repair.mjs` (onarım gerekiyorsa DUR); `server/lib/ledger-opening.mjs`, `server/lib/ledger-rule-249/**`; `server/lib/financial-statements.mjs`; `server/routes/tax.mjs`, `client/assets/hof-tax.js`, `server/lib/permissions.mjs`, `server/app.mjs`; `client/**` (hof-devir.js'in Devir Raporu POS bölümü HARİÇ); `test/bagimsiz/**`; `.github/**`, `package.json`, `tools/**`. BİRLEŞİK DÜZELTME TURU (senden SONRA) `server/lib/devir/plan-reader.mjs`'in KDV olgusu satırlarına ve `server/lib/accounts.mjs` / `server/lib/account-lines.mjs`'in G1 dalına yazacak — o satırlara dokunma.
DOSYA SINIRI DIŞINDA KALIRSA KODLAMA: bir madde YAZILMAZ dosyalarından birine dokunmadan yapılamıyorsa DUR — 'BAŞ MİMAR KARARI GEREKİYOR' (neden, hangi satır, en küçük değişiklik önerisi + öneri yaması kanıta); öbür maddelere geç.
{kuru('ktapos2', ['ktaiade', 'kc38'])}
{ortam('ktapos2')}

{kurallar('ktapos2', taban=TABAN)}

{rapor()}
ZORUNLU EK TABLOLAR: OKUYUCU TABLOSU (uygulanan; okuyucu · dosya:satır · rol nasıl süzülür · sınama); ALT DURUM TABLOSU (KTA-POS §3 biçimi: alt durum · devirsiz · devirli · iki TZ; banka POS'u ve ödeme kuruluşu; iki devir seçeneği; v2.5.1 ve 2.4.5 öncesi verisi satırları); STOK TARAFI TABLOSU (miktar / değer / maliyet / stok raporları / Mutabakat stok kuralı, devirli = devirsiz); POS İADESİ TABLOSU (S-KTAPOS-1 örneği + (2b); önce → sonra; iletiler AYNEN); DURDURMA TABLOSU (kalan neden · ileti AYNEN · beklemek devri açar mı · test); DEVİR NEDEN DURDU (değişen / kalkan iletiler önce / sonra, AYNEN); GÖÇ (67'nin içeriği, süresi, şema kapısı / geri yükleme / zincirleme göç sonuçları); DEVİRSİZ BAYT BAYT tablosu; DERS 59 TABLOSU; MUTANT TABLOSU; HIZ TABLOSU; KÂHİN / SÜRÜCÜ (taban ↔ sen, iki TZ); KOMŞU tablosu (parça listeleriyle; ders 60 satırları ayrıca); KURU BİRLEŞİM sonucu; CI LİSTESİ; EKRAN GÖRÜNTÜLERİ (yolları + stil denetimi sonucu); EKRAN YÜRÜYÜŞÜ İÇİN (ana oturumun yürüyeceği adımlar + beklenen sayı / ileti); KILAVUZ önerisi (KTA-POS §24'ün yeni hâli); KULLANICIYA SORULMALI (numaralı); 'SONRAKİ DEVİR TURUNA'; 'BİRLEŞİK SINAMADA KOŞULACAK'; KÂHİN BAKIMINA GİRDİ.
"""

if __name__ == '__main__':
    assert '[doldurulacak]' not in KTAPOS2
    yol = ANA + '/' + DEVAM + '/ktapos2-istem.txt'
    open(yol, 'w', encoding='utf-8').write(KTAPOS2)
    print('yazıldı', yol, len(KTAPOS2), 'satır', KTAPOS2.count('\n') + 1, 'taban', UC)
