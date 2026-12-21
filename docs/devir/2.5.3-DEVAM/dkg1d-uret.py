# -*- coding: utf-8 -*-
# 2.5.3 G1d — TEST KAPSAMI DÜZELTMESİNİN DAR KONTROLÜ (dk-g1d). Fren sorusu S-G1-TAM-FREN = A (kullanıcı 21.12.2026 ~18:05 UTC, AYNEN: "Önerini uygula, testi düzelt, taşımayı
# 2.5.4'e yaz"); farkı ANA OTURUM yazdı (kullanıcı 21.12.2026 ~15:34 UTC, AYNEN: "çıkan bulgu ve düzeltmeleri ana oturumda kendin yap gerçekten bir hataysa"); taban t253-g1c-aday =
# 27233ba09, uç t253-g1d-aday = 23516bbaf. YALNIZ bu farka dar kontrol, YENİ ajan, high (bağımsız doğrulama prensibi; DÖNGÜ FRENİ (3): ana oturumun koşuları bu ajanı BEKLETMEZ).
# Görev metni dk-g1d-istem.txt, girdi dk-g1d-girdi.md (ajan 'dk-g1d', yedek dalı claude/ajan-253-dk-g1d). Prensip §3 / §9 iskeleti: YALNIZ fark + karar metinleri AYNEN + bulgunun
# bağlamı (baş mimar) + baş mimar yorumları ('değerlendir') + ana oturumun ZATEN BİLDİĞİ noktalar.
# VERİLMEZ (prensip §3): düzeltmeyi yapanın (ana oturum) D kaydı / KAYIT'ı / kanıtı / yedek dalları ve dar test betiği; önceki dar kontrollerin (dk-g1c dahil) raporu ve görev metni.
# Ana oturum, 21.12.2026. Kullanım (depo kökünden): python3 -I docs/devir/2.5.3-DEVAM/dkg1d-uret.py
import os, re, subprocess
ANA = '/home/user/ofis---y-netimi'
DEVAM = 'docs/devir/2.5.3-DEVAM'
SP = '/root/destek-ortam'
KANIT_GUN = '2026-12-21'
AD = 'g1d'
TABAN = 't253-g1c-aday'
HEDEF = 't253-g1d-aday'
def git(*a):
    r = subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True)
    assert r.returncode == 0, ' '.join(a) + ': ' + r.stderr
    return r.stdout.strip()
TABAN_SHA = git('rev-parse', f'{TABAN}^{{commit}}')
HEDEF_SHA = git('rev-parse', f'{HEDEF}^{{commit}}')
assert TABAN_SHA.startswith('27233ba09'), 'taban beklenen değil'
assert HEDEF_SHA.startswith('23516bbaf'), 'hedef beklenen değil'
assert git('merge-base', TABAN, HEDEF) == TABAN_SHA, 'taban hedefin atası değil'
FARK = sorted(y for y in git('diff', '--name-only', TABAN, HEDEF).split('\n') if y)
assert FARK == ['test/tyk-tur2b1-250.test.mjs'], FARK

def satirlar(yol):
    return open(os.path.join(ANA, yol), encoding='utf-8').read().split('\n')
L253 = satirlar('docs/devir/2.5.3-IS-LISTESI.md')
L250 = satirlar('docs/2.5.0-IS-LISTESI.md')
def temizle(s):
    s = re.sub(r"\s*[;,]?\s*—?\s*D BM-253-[A-Z0-9-]+(\s*\([^)]*\))?", "", s)
    s = re.sub(r"\bBM-253-[A-Z0-9-]+", "(kayıt)", s)
    return s
def tek(bas, *icerir):
    s = [x for x in L253 if x.startswith(bas)]
    assert len(s) == 1, (bas, len(s))
    for k in icerir:
        assert k in s[0], (bas, k)
    return temizle(s[0])
def alinti(bas, ilk, son):
    s = [x for x in L253 if x.startswith(bas)]
    assert len(s) == 1, (bas, len(s))
    i = s[0].find(ilk); j = s[0].find(son, i)
    assert i >= 0 and j > i, (bas, ilk, son)
    return temizle(s[0][i:j + len(son)])
def satir(L, n, bas, *icerir):
    s = L[n - 1]
    assert s.startswith(bas), (n, s[:80])
    for k in icerir:
        assert k in s, (n, k)
    return s
def parca(L, n, ilk, son):
    s = L[n - 1]
    i = s.find(ilk); j = s.find(son, i)
    assert i >= 0 and j > i, (n, ilk, son)
    return s[i:j + len(son)]

# A. Testin doğduğu karar (2.5.0; AYNEN alıntı) — satır numarası 21.12.2026'da doğrulandı
G1_250 = satir(L250, 857, '- BAŞ MİMAR KARARI 11.11 04:16 UTC (DK-C5BT2A', '(1) G-1 (GERİLEME')
assert G1_250.find(', ajan ') > 0
G1_250 = G1_250[:G1_250.find(', ajan ')] + ' …): … ' + parca(L250, 857, '(1) G-1 (GERİLEME', "kökten çözüm (kirli küme) HIZ TURU'nda.")
# B. Tahsilat formunun sınırı (2.5.0 S118 ve 2.5.3 KS41 / KS42; AYNEN)
S118 = satir(L250, 473, '  S118 (', 'YANITLANDI')
KS = [tek('- KS41-1…5 (', 'KS41-2', 'KS41-4'), tek('- KS42-1…4 (', 'KS42-1', '"1A 2A 3A 4A"')]
# C. Bu turun kapsamı: düzeltmeler ana oturumda, G1 ailesinin fren sorusu ve bu farkın fren sorusu (soru + yanıt AYNEN)
G1ANA = alinti('- BM-253-SORU-G1ANA ', 'YANITLANDI', "aynı süzgeçle G1b'ye eklenir.")
assert 'çıkan bulgu ve düzeltmeleri ana oturumda kendin yap gerçekten bir hataysa' in G1ANA
FREN = tek('- BM-253-SORU-G1FREN ', 'S-G1-FREN: A (ÖNERİ)', 'Önerini yap')
TAM = tek('- S-G1-TAM-FREN (', 'YANITLANDI', "Önerini uygula, testi düzelt, taşımayı 2.5.4'e yaz", 'A ve b seçenekleri arasında kaldım')

BAGLAM = ("Bağlam (baş mimar): G1 ailesinin ikinci turunun (G1b) ağacında tam `npm test` (TZ=UTC) 8.150 testten 8.148'i geçti. Kırmızılardan biri 2.5.0'dan kalan "
          "`test/tyk-tur2b1-250.test.mjs` ('2.5.0 Ç5-B tur 2b-1 — G-1'), alt testi '15 yazım yolu (yönetici + personel): yanıt = okuma = liste satırı', ilk adım 'kart aç (Mevcut Borç): "
          "okuma (tek cari) = Taksitler satırı (bütün cariler)': kartın okumasının toplamlarında `collectLeft: 850` VAR, Taksitler listesi satırında YOK; öbür bütün alanlar (state, "
          "total 850, paid 0, remaining 850, ownRemaining 850, overdue 212,5, queueRemaining 850, next …) birebir aynı. Alanı G1b eklemişti (tahsilat formunun sınırı; kartın okumasına, "
          "yazım yanıtına ve kaydın Taksit Planı'na giriyor, Taksitler listesine girmiyor). Test ilk yazım yolunda durduğu için kalan 14 yazım yolu G1b'den beri hiç koşmadı. "
          "Aşağıdaki satırlar bu farkın kapsamını koyan kullanıcı kararlarıdır:")

YORUM = f"""BAŞ MİMAR YORUMLARI (değerlendir — karar metnine uyuyor mu; ders 40: test beklentisi programa uydurulmaz). Farkın iddiası: YALNIZ `test/tyk-tur2b1-250.test.mjs` değişti — liste satırı eşdeğerliği (`head`) toplamlardaki `collectLeft`'i karşılaştırmıyor (her iki yanda `collectLeft: undefined`, JSON'da düşer); yanıt = okuma karşılaştırması (`view`) alanı içermeye devam ediyor; programın hiçbir dosyası değişmedi ({TABAN} = {HEDEF}). Farkı yazan ana oturumdur (düzeltme ajanı yok).
- (1) ETKİ İDDİASI (seçenek A'nın dayanağı — girdi C'deki soru metni): `collectLeft` yalnız tahsilat formunun sınırıdır; Taksitler listesi bu alanı ne gösterir ne kullanır; her tahsilat formu açılmadan önce kartın TAM okuması sunucudan çekilir (`client/assets/hof-plans.js` `pay()`: GET `/api/workspace/plans/:id` → `editEntry`; kart penceresinin '+ Tahsilat'ı; kayıt sayfasının Taksit Planı; cari kartındaki açık kart süzgeci `client/assets/hof-accounts.js`). DEĞERLENDİR: gerçekten öyle mi — liste ucunun yanıtındaki satır nesnesinden form açan ya da sınır / öneri / 'açık kart' hesaplayan başka bir yol var mı (Taksitler tablosundaki ₺ düğmesi, zil / bildirim / Vade Takip'ten tahsilat, toplu işlem, mobil özet, WhatsApp önizleme / eleme, PDF / Excel)? Sınırın kartın kendi kalanından AYRILDIĞI bir veriyle (ör. kapsayan Mevcut Borç kartı + Dönem Kilidi + kilitten sonra asıl faturaya iade: sınır 600, kartın kendi kalanı 900) her yoldan formun sınırını ve önerdiği tutarı EKRANDAN oku (ekran görüntüsüne BAK); bir yol 900'ü kullanıyorsa bu, A'nın dayanağını çürüten PROGRAM bulgusudur (G1b'den beri var) — sınıfla ve 'KULLANICIYA SORULMALI' yaz.
- (2) TESTİN AMACI (girdi A — 2.5.0 G-1): kartın yanıtı / okuması tek carinin kuyruğundan, liste satırı bütün carilerin kuyruğundan hesaplanıyor; test ikisinin eşit olduğunu sınar. `collectLeft` kuyruk hesabının değil formun sınırının ürünü. DEĞERLENDİR: dışarıda bırakmak testin amacını daraltıyor mu; liste ile okuma kuyruktan gelen BAŞKA bir alanda ayrışırsa test yine yakalıyor mu (kendi dar mutantınla, AYRI kopyada — programa commit YOK); 'hangi yanlış kod bu testi şimdi geçerdi' (ders 59) — yalnız `collectLeft`'te ayrışan kod mu, başka bir şey de mi?
- (3) İLK KEZ KOŞAN 14 YAZIM YOLU: G1b'den beri test ilk yolda durduğu için kalan yollar (kart düzenle, taksit ekle / düzelt / sil, Otomatik Dağıt, kart tahsilatı, personel yolları …) {HEDEF}'te ilk kez koşuyor — ana oturum koşuyor. Sen yalnız bu yollarda `collectLeft`'ten başka bir alanın yanıt / okuma / liste arasında ayrışabileceği bir SINIF görüyorsan (ör. tahsilattan sonra sınırın yanıtta ve okumada farklı hesaplanması; personelin göremediği alanlar) dar betikle sına.
- (4) KOMŞU EŞDEĞERLİKLER (ders 10): görünümler arası karşılaştırma yapan öbür testler (liste ↔ okuma, cari kartının taksit özeti ↔ kartın ayrıntısı, WhatsApp eleme çekirdeği ↔ tam cari kartı, mobil özet …) `collectLeft`'i taşıyan ve taşımayan görünümleri karşılaştırıyor mu — biri yalnız verisi tesadüfen sınır = kendi kalanı olduğu için mi geçiyor? `git grep` ile bul, yalnız raporla (bu farkta test eklenmez).
ZATEN BİLİNEN (ana oturum biliyor ve sınıyor ya da SONRAKİ SÜRÜME'ye yazdı — YENİDEN ÜRETME; yalnız başka bir okuyucu / sınıf bulursan yaz):
- (Z1) Farktaki testin iki saat dilimi koşusu, eski kod ({TABAN}) koşusu (beklenen kırmızı nedeni `collectLeft`), okumada başka bir toplam alanını değiştiren mutant, tam `npm test` (aday kapısında) ve kâhin karşılaştırması (bu fark kâhinin okuduğu hesaba dokunmuyor) ana oturumda.
- (Z2) Alanın kartın toplamlarından ayrı kendi alanına taşınması kullanıcı kararıyla 2.5.4'e yazıldı (girdi C) — bulgu olarak YAZMA; taşımanın gerekçesini güçlendiren ya da zayıflatan bir olgu bulursan 'SONRAKİ SÜRÜME'ye yaz.
- (Z3) G1 ailesinde SONRAKİ SÜRÜME'ye yazılmış öbür konular (kart penceresinde 'Ödeme / İade' çipi, kapsayan kartta iade satırının Hareketler'de görünmemesi, 'Tahsilatı Düzelt' formunun Kalan'ı, kendi taksitli fatura kartında iade / değersizle kapalı taksitte kapsama notu) bu farkın konusu DEĞİL."""

GIRDI = '\n'.join([
    f'# DAR KONTROL — 2.5.3 G1d (TEST KAPSAMI DÜZELTMESİ) — KARAR METİNLERİ (AYNEN; üretici {DEVAM}/dkg1d-uret.py)', '',
    'Karar metinleri kullanıcıya gösterildi; dayanağın bunlar ve programın kendisi. Satırlardaki "(kayıt)" iç kayıt etiketinin silindiği yerdir; satırların geri kalanı AYNEN ("…" yalnız işaretli alıntılarda atlanan yer).', '',
    '## A. Testin doğduğu karar — 2.5.0 Ç5-B tur 2a dar kontrolünün G-1 bulgusu ve kararı (AYNEN alıntı; "…" atlanan yer)', '',
    '### 2.5.0 iş listesi satır 857\n' + G1_250 + '\n',
    '## B. Tahsilat formunun sınırı — 2.5.0 S118 ve 2.5.3 KS41 / KS42 (soru ve yanıt AYNEN)', '',
    '### 2.5.0 iş listesi satır 473\n' + S118 + '\n', *[x + '\n' for x in KS],
    "## C. Bu farkın kapsamı — kullanıcı kararları (kullanıcıya gösterildi; AYNEN, iç kayıt etiketleri silindi)", '',
    BAGLAM, '', G1ANA, '', FREN, '', TAM, '',
    '## D. Daha eski kararlar', '', 'Devir ve arşiv kararları: `docs/GECMIS-KARARLAR.md`\'de AYNEN (grep ile bul; kodun yorumundaki özet dayanak değildir).', ''])
for yasak in ('BM-253-', 'dk-g1c-rapor', 'dk-g1c-istem', 'dk-g1c-girdi', 'g1d-dar', 'yedek-ana/', 'ana-yk/', 'docs/kanit/2026-12-2', 'ANA YANIT', 'Ana yanıt', 'ajan-253-ana', 'ajan-253-dk-g1c'):
    assert yasak not in GIRDI, yasak
K = f'{SP}/dk-{AD}'
METIN = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin — 2.5.3'ün G1d farkının (G1 KART GÖRÜNÜMÜ ailesinde kullanıcının fren sorusuna verdiği A yanıtıyla yapılan TEST KAPSAMI düzeltmesi: 2.5.0'dan kalan eşdeğerlik testi, Taksitler listesi satırı ile kartın okumasını karşılaştırırken tahsilat formunun sınırı alanını artık karşılaştırmıyor) dar kontrolü. Farkı ana oturum yazdı; iddiası programın HİÇ değişmediği ve kullanıcının gördüğü hiçbir şeyin etkilenmediğidir. İşin: (1) bu iddianın ve A seçeneğinin dayanağının ('ekrana etkisi yok — her tahsilat formu kartın tam okumasını çeker') GERÇEK programda doğru olup olmadığını sınamak; (2) daraltılmış testin, korumakla görevli olduğu kararı (girdi A) hâlâ koruyup korumadığını sınamak. Sorun bulmak işin; onay vermek değil.

ÖNCE oku: `CLAUDE.md` (anayasa, test kuralı, dersler 1–61 — özellikle 3, 5, 6, 7, 9, 10, 13, 14, 40, 43, 59; Açık iş'teki 'BULGU DÜZELTMELERİ ANA OTURUMDA', 'DÖNGÜ FRENİ' ve 'HIZ İLKESİ'; Verimlilik 'ÖZ ELEŞTİRİ'), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (TAMAMI — §3 senin kuralların), karar metinleri dosyası `{ANA}/{DEVAM}/dk-{AD}-girdi.md` (TAMAMI; ağacını {HEDEF}'e geçirmeden ÖNCE, ana deponun bu mutlak yolundan). OKUMA (bağımsızlık — prensip §3): `docs/devir/2.5.3-DEVAM/` altında bu görev metni, karar metinleri dosyan ve kendi rapor dosyan DIŞINDAKİ her dosya (önceki dar kontrollerin görev metni / girdisi / raporu dahil — hedef ağaçta da durabilir, AÇMA); `docs/devir/2.5.2-DEVAM/**`; 2.5.3 iş listesi ve KAYIT (`docs/devir/2.5.3-IS-LISTESI*.md`); `test/bagimsiz/**`; `docs/kanit/` (kendi klasörün HARİÇ); ajanların ve ana oturumun yedek dalları (`claude/ajan-253-*` — kendi dalın HARİÇ); `{SP}/` altında kendi klasörünün dışı (`pw-1194`, `yuk-kilit.sh` ve kilitler kullanılır); `{ANA}/.claude/worktrees/**` (kendi ağacın HARİÇ); commit iletilerinin gövdesi (`git log` yalnız tek satır başlıkla). Farktaki test dosyasını OKURSUN — incelemenin konusu; yorumundaki gerekçeyi kanıt sayma, davranışı programda kendin üret.

KAPSAM (DURMA KURALI): depo {ANA}; kendi ağacında `git checkout -q --detach {HEDEF}`, `git log --oneline -1` ile doğrula ({HEDEF_SHA[:9]}); `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK). FARK: `git diff {TABAN}..{HEDEF}` — yalnız `test/tyk-tur2b1-250.test.mjs` (4 satır yorum + 1 satır); program, iş akışı, betik listesi değişmedi. KARŞILAŞTIRMA KODU: {TABAN} ({TABAN_SHA[:9]}; bu farktan önceki kod — programı {HEDEF} ile AYNI).

ÖLÇÜT VE SINIFLAMA: her bulguyu şu üç sınıftan birine koy: (i) KARARA AYKIRI: programın sayısı / davranışı ya da testin kapsamı girdideki bir kullanıcı kararının metnine uymuyor → YÜKSEK (para / kart / fatura / defter sayısı, kullanıcının yanlış tutarla tahsilat yapabilmesi ya da yapamaması, veri) / ORTA (kullanıcının gördüğü yanlış sınır / öneri / cümle; kararın koruduğu bir eşdeğerliği artık yakalamayan test); (ii) GERİLEME: {TABAN}'da yakalanan bir hata sınıfı {HEDEF}'te yakalanmıyor ve bunu kullanıcının A kararı açıklamıyor → YÜKSEK / ORTA; (iii) KARARLA AÇIKLANAN: fark A kararının doğrudan sonucu → yalnız sonucun karar metniyle uyduğunu doğrula. Karar susuyorsa ya da iki karar çelişiyorsa 'KULLANICIYA SORULMALI' (ders 43; kuralı sen koyma; uç durumsa seçeneklere 'Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır)' eklenir). Bu farktan ÖNCE de var olan ve bu farkın dokunmadığı davranış bu kontrolün konusu DEĞİL — 'SONRAKİ SÜRÜME'ye yaz; TEK İSTİSNA yorum (1): A'nın dayanağını çürüten bir program yolu (G1b'den beri var olsa da) bulgudur. G1 ailesinin tur sınırı aşıldı (DÖNGÜ FRENİ (2)): yeni bir düzeltme ancak kullanıcı kararıyla açılır — bu yüzden her bulguda 'gerçekten hata mı' sorusunu (karar metni + yeniden üretim) açıkça yanıtla.

KARAR METİNLERİ: `{ANA}/{DEVAM}/dk-{AD}-girdi.md` (AYNEN).

{YORUM}

NE ARA (her biri için raporda bir satır: denendi / denenmedi + betik):
(a) Farkın iddiası: `git diff --stat {TABAN} {HEDEF}` yalnız test dosyası; `server`, `client`, `bulut`, `.github`, `package.json` {TABAN} = {HEDEF}.
(b) Yorum (1): `git grep -n collectLeft` (server / client / bulut / tools) + liste ucunun (Taksitler) yanıtını okuyan istemci / sunucu kodu; sınırın kartın kendi kalanından ayrıldığı veride formun sınırı ve önerisi her yoldan EKRANDAN ({HEDEF}; ekran görüntüsüne BAK) ve aynı verinin API yanıtı (okuma ↔ liste satırı yan yana).
(c) Yorum (2): kendi dar mutantınla testin dişi (liste ile okuma kuyruktan gelen başka bir alanda ayrışınca kırmızı mı); ders 59 sorusu.
(d) Yorum (3): yalnız bir sınıf görüyorsan dar betik.
(e) Yorum (4): komşu eşdeğerlik testlerinin listesi (`git grep` komutuyla) ve her birinin `collectLeft`'e göre durumu — yalnız rapor.
YÖNTEM: prensip §3 — her bulgu GERÇEK programda betikle zorla üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; programın API'si; sahte saat `config.now` AKAN — ders 13 / 14), çıktıda sayı VE veri tabanındaki kayıt (ders 3). Gerekirse eski kod AYRI kopyada DİSKTE: `git worktree add --detach {K}/t {TABAN}`; kopyada `ln -s {ANA}/node_modules <kopya>/node_modules`; mutant yalnız AYRI kopyada (`git worktree add --detach {K}/m {HEDEF}`), commit'siz; `git archive` KULLANMA; `TMPDIR={K}/tmp`; not defterin `{K}/` (ders 23, 25, 54). Ekran için Playwright (`PLAYWRIGHT_BROWSERS_PATH={SP}/pw-1194`; `playwright install` KOŞMA). İKİ SAAT DİLİMİ: bulgu iddia ediyorsan `TZ=UTC` ve `TZ=Europe/Istanbul` (ders 22). /dev/shm KULLANILMAZ; ağır koşudan önce `free -g` ve `cat /proc/loadavg` — 2 GB'ın altı / yük 4'ün üstü ise bekle; öldürülen koşu BELİRSİZ (ders 2). Koşular `bash {SP}/yuk-kilit.sh timeout -k 5 <sn> <komut>` (ölçüm kilidini paylaşılan alır; bir ölçüm sürüyorsa BEKLER — bu normaldir). Tam `npm test`, kâhin koşucuları, mutabakat / güvenilirlik koşucuları, uçtan uca yığını, farktaki testin iki TZ / eski kod / mutant koşusu ve hız ölçümü ANA OTURUMDA koşuluyor — YENİDEN KOŞMA (ÖZ ELEŞTİRİ (3)); yalnız kuşkuyu sınayan DAR betik. HEDEF SÜRE ~45 dk; 1 saati aşma; yetişmeyeni DENENMEYEN'e nedeniyle yaz. İLK YÜKSEK / ORTA bulguyu üretir üretmez rapor taslağına yaz + commit + yedek dalı. `pkill` / `killall` / joker `rm` YOK (ders 36). GIT_DIR / GIT_WORK_TREE VERME (ders 54). Disk 5 GB'ın altına düşmez. İşin bitince kendi kopyalarını `git worktree remove --force <tam yol>` ile kaldır.
KESİNTİYE KARŞI (kullanıcı 02.12.2026, AYNEN: "ortam kopmasına karşı çalışacak ajanlar iş bitince hep yüklesin"; 03.12.2026, AYNEN: "oertam kopması tam bir baş belası, bu yüzden ajanların biten işleri hemen kaydetmesi çok önemli değil mi"): rapor taslağın `{DEVAM}/dk-{AD}-rapor.md`, betiklerin ve ham çıktıların `docs/kanit/{KANIT_GUN}/dk-{AD}/` altında; HER bölüm / bulgu biter bitmez yalnız bu yolları commit et (`git add <yol>`; `-A` / `-u` / `commit -a` YOK — ders 44) ve kendi yedek dalına gönder: `git push origin HEAD:refs/heads/claude/ajan-253-dk-{AD}` (ağ hatasında 2 / 4 / 8 / 16 sn bekleyip en çok 4 kez; zorlama YOK). Programın ve testlerin dosyalarına commit YOK; çalışma dalına, master'a ve etiketlere PUSH YOK. Taslakta 'SÜREN KOŞU' satırı. Kendi arka plan işin sürerken rapor vermeden BİTİRME (`timeout 580 tail --pid=<pid> -f /dev/null` ile ön planda bekle; `sleep`li döngü yok). Commit iletisi sonunda TAM olarak şu iki satır (model adı HİÇBİR yerde yazılmaz):
  Co-Authored-By: Claude <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og
RAPOR (son iletin; aynı zamanda `{DEVAM}/dk-{AD}-rapor.md`): EN BAŞTA üç cümlelik sonuç ve AÇIK HÜKÜM: 'KARARA AYKIRI ya da GERİLEME bulgusu VAR / YOK'; her bulgu için yorum no, sınıf (KARARA AYKIRI / GERİLEME / KARARLA AÇIKLANAN) ve önem (YÜKSEK / ORTA / DÜŞÜK — tanımlar yukarıda), dosya:satır, betik yolu + çıktı (sayılarla; okuma ↔ liste satırı yan yana; ilgili karar metni AYNEN), kök neden, en küçük düzeltme önerisi; 'KULLANICIYA SORULMALI' (iki seçenek + öneri + her seçeneğin bu veride verdiği sonuç; uç durumsa 'Uç durum böyle kalsın (BİLİNEN SINIR)'); NE ARA maddelerinin her biri için bir satır; BAŞ MİMAR YORUMLARI (1)–(4) için değerlendirme; DOĞRULANMADI; DENENMEYEN; 'SONRAKİ SÜRÜME' (20.11 kuralı, AYNEN: "yapılan işlerde döngüye girmeyelim detaylara boğulup, programı yada kullanıcıyı etkileyemem hususları 2.5.1 sürümüne bırakalım" — 2.5.3'te de aynen). Okuduğun dosyaların listesi. Yedek dalının son commit'i (`git ls-remote origin claude/ajan-253-dk-{AD}`).
"""
YASAK_SOZ = ('opus', 'sonnet', 'haiku', 'fable', 'claude-')
for metin in (METIN, GIRDI):
    kucuk = metin.lower()
    for s in YASAK_SOZ:
        assert s not in kucuk.replace('claude/ajan', '').replace('claude.md', '').replace('claude <noreply', '').replace('claude.ai/code', '').replace('.claude/worktrees', '').replace('claude-session:', ''), f'yasak söz {s}'
_D = METIN.replace(f'dk-{AD}-', 'dk-?-')
for r in ('dk-g1c-rapor', 'dk-g1c-istem', 'dk-g1c-girdi', 'g1d-dar', 'BM-253-', 'yedek-ana/', 'ana-yk/', 'ANA YANIT', 'docs/kanit/2026-12-21/g1', 'ajan-253-ana', 'ajan-253-dk-g1c'):
    assert r not in _D, f'ana oturumun / düzeltmeyi yapanın işareti ({r})'
for ad, m in ((f'dk-{AD}-girdi.md', GIRDI), (f'dk-{AD}-istem.txt', METIN)):
    yol = f'{ANA}/{DEVAM}/{ad}'
    open(yol, 'w', encoding='utf-8').write(m)
    print(yol, len(m), 'karakter', m.count('\n') + 1, 'satır')
print('FARK:', FARK, 'KS:', len(KS), 'TABAN:', TABAN_SHA[:9], 'HEDEF:', HEDEF_SHA[:9])
