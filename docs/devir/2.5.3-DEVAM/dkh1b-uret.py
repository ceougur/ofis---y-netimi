# -*- coding: utf-8 -*-
# 2.5.3 H1b DAR KONTROLÜ (dk-h1b) — görev metni dk-h1b-istem.txt (ajan 'dk-h1b', yedek dalı claude/ajan-253-dk-h1b).
# Prensip §3 / §9 iskeleti: fark (t253-d3e → t253-h1b = H1b paketi: banka form önbelleklerinin ayar değişikliğinde boşalması + Gerçekleştir'de planın hesabı + 210-temel
# süzgeci) + karar metinleri AYNEN (H1b girdisinin §2'si = önceki dar kontrolün bulguları H1-DK-1…3; §4'ün maddeleri = H1'in korunacak kuralları; C S-H1DK2-1, D BM-253-SORU-2,
# C S-MMI-H1 ('EK BİLGİ' HARİÇ — bir düzeltme ajanının raporundan), D BM-253-DKH1-R'nin (7) maddesi, D BM-253-H1B-0) + baş mimar yorumları ('değerlendir').
# VERİLMEZ (prensip §3): düzeltme ajanının görev metni, girdisi (yukarıdaki AYNEN kısımlar dışında), raporu, kanıtı, yedek dalı; D BM-253-H1B-R (düzeltme ajanının raporunun
# okunması); ana oturumun yeniden koşu kanıtı; 2.5.3 iş listesi ve KAYIT (gerekli kararlar aşağıda AYNEN).
# Ana oturum, 12.12.2026. Önizleme: DENEME=1 python3 -I docs/devir/2.5.3-DEVAM/dkh1b-uret.py (not defterine); gerçek: python3 -I ... (DEVAM klasörüne).
import os, subprocess

ANA = '/home/user/ofis---y-netimi'
DEVAM = 'docs/devir/2.5.3-DEVAM'
SP = '/root/destek-ortam'
DENEME = os.environ.get('DENEME') == '1'
CIKTI = '/tmp/claude-0/s/464153500745/scratchpad' if DENEME else ANA + '/' + DEVAM
KANIT_GUN = '2026-12-12'
AD = 'h1b'


def git(*a):
    r = subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True)
    assert r.returncode == 0, ' '.join(a) + ': ' + r.stderr
    return r.stdout.strip()


UC = {'taban': '2b3282a3a', 'd3e': '5ec8fb376', 'h1b': 'cd71d84aa'}
for ad, sha in UC.items():
    assert git('rev-parse', f't253-{ad}^{{commit}}').startswith(sha), f't253-{ad} beklenen {sha} değil'
assert subprocess.run(['git', '-C', ANA, 'merge-base', '--is-ancestor', 't253-d3e', 't253-h1b'], capture_output=True).returncode == 0
assert git('rev-parse', 'origin/claude/ajan-253-h1b').startswith(UC['h1b']), 'h1b yedek dalı ucu değişmiş'

YOLLAR = {'client/assets/hof-bank.js', 'test/e2e/senaryo-banka-210-temel.mjs', 'test/e2e/senaryo-banka-h1-253.mjs'}
gercek = set(y for y in git('diff', '--name-only', 't253-d3e', 't253-h1b', '--', '.', ':!docs').split('\n') if y)
assert gercek == YOLLAR, 'H1b farkının yolları değişmiş: ' + ', '.join(sorted(gercek ^ YOLLAR))

# ---- karar metinleri: H1b girdisinden AYNEN (§2 bütün; §4'ün maddeleri)
G = open(f'{ANA}/{DEVAM}/h1b-girdi.md', encoding='utf-8').read()
i2, i3, i4, i5 = (G.index(f'\n## {n}. ') for n in (2, 3, 4, 5))
assert i2 < i3 < i4 < i5
BUL = G[i2:i3].strip()
BUL = BUL[BUL.index('\n### H1-DK-1 '):].strip()  # §2 başlığı (düzeltme turunun girdisine işaret eder) atılır; bulgular AYNEN
for k in ('### H1-DK-1 — ORTA', '### H1-DK-2 — ORTA', '### H1-DK-3 — DÜŞÜK'):
    assert k in BUL, k
H1K = G[i4:i5]
H1K = H1K[H1K.index('\n1. TÜR DEĞİŞİNCE HESAP'):].strip()
for k in ('1. TÜR DEĞİŞİNCE HESAP', '2. DÜZELT VE KAYITLI DEĞER', '3. GÖRÜNÜRLÜK', '4. KOMŞU — KASA'):
    assert k in H1K, k
for parca in (BUL, H1K):
    assert 'yedek-ana/' not in parca and 'claude/ajan-253-ana' not in parca and 'h1b-' not in parca, 'karar metninde ana oturum / düzeltme turu işareti'

IS3 = open(f'{ANA}/docs/devir/2.5.3-IS-LISTESI.md', encoding='utf-8').read()


def satir(bas):
    s = [l for l in IS3.split('\n') if l.startswith(bas)]
    assert len(s) == 1, f'{bas}: {len(s)} satır'
    return s[0]


S_H1DK2 = satir('- S-H1DK2-1 (')
D_SORU2 = satir('- BM-253-SORU-2 (')
D_H1B_0 = satir('- BM-253-H1B-0 (')
S_MMI_H1 = satir('- S-MMI-H1 (')
assert S_MMI_H1.count(' EK BİLGİ (') == 1
S_MMI_H1 = S_MMI_H1[:S_MMI_H1.index(' EK BİLGİ (')]  # 'EK BİLGİ' bir düzeltme ajanının raporundan — verilmez (prensip §3)
DKH1R = satir('- BM-253-DKH1-R (')
assert DKH1R.count(' (7) H1b (') == 1
DKH1R_7 = DKH1R[DKH1R.index(' (7) H1b (') + 1:]
assert 'yedek-ana/' not in DKH1R_7

ONCE = ("ÖNCE oku: `CLAUDE.md` (anayasa, test kuralı, dersler 1–60 — özellikle 10, 12, 20, 39, 53, 57, 59; yazım düzeni; Verimlilik 'ÖZ ELEŞTİRİ'), "
        "`docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (TAMAMI — §3 senin kuralların), `docs/BANKA-MODULU-PLAN.md` (Banka Ayarları'nın varsayılan hesapları, Banka Fişi / Diğer İşlem, "
        "Planlı İşlemler, canlı yenileme — gereken bölümler), `docs/erp/MUHASEBELESTIRME-KURAL-KITABI.md` (K-12, KG-22). OKUMA (bağımsızlık — prensip §3; yalnız farkı, kararları, "
        f"planı ve programın kendisini kullan): düzeltme ajanlarının ve öbür ajanların görev metinleri, girdileri, raporları ve üreticileri (`{DEVAM}/` altında HER dosya — bu görev "
        "metni ve kendi rapor dosyan HARİÇ; önceki dar kontrolün raporu `dk-h1-rapor.md` OKUNABİLİR — bulguları aşağıda AYNEN; `docs/devir/2.5.2-DEVAM/**`, "
        "`docs/devir/2.5.1-DEVAM/**`), 2.5.3 iş listesi ve KAYIT dosyası (`docs/devir/2.5.3-IS-LISTESI*.md` — gereken kararlar aşağıda AYNEN), kanıtlar (`docs/kanit/` altında "
        f"bütün günler — farkı `':!docs'` ile al; düzeltme turunun kanıt klasörü de farkta görünür, AÇMA; İSTİSNA: önceki dar kontrolün betikleri `docs/kanit/{KANIT_GUN}/dk-h1/` "
        "OKUNUR ve kullanılabilir; kendi klasörün HARİÇ), ajanların yedek dalları (`claude/ajan-253-*` — kendi dalın HARİÇ), ana oturumun yeniden koşu ve ölçüm kanıtı (yedek dalı "
        "`claude/ajan-253-ana`, `/root/destek-ortam/ana-*`), öbür ajanların klasörleri (`/root/destek-ortam/` altında kendi klasörünün DIŞINDAKİ her şey — `pw-1194`, "
        "`yuk-kilit.sh` ve kilitler kullanılır), çalışma ağaçları (`/home/user/ofis---y-netimi/.claude/worktrees/**` — kendi ağacın HARİÇ). 2.5.2 iş listesinin "
        "(`docs/2.5.2-IS-LISTESI.md`) B / C / D satırlarına bir kararı aramak için bakabilirsin. Farktaki TEST dosyalarını (yeni ve değişen uçtan uca senaryolar) OKURSUN — onlar "
        "incelemenin konusu; yorumlarındaki gerekçeyi kanıt sayma, davranışı programda kendin üret.")

AGAC = (f"kendi ağacında (worktree) `git checkout -q --detach t253-h1b` ve `git log --oneline -1` ile doğrula ({UC['h1b']} — H1b paketinin ucu; tabanı t253-d3e ({UC['d3e']} — "
        f"2.5.3 sınama ağacı: v2.5.2'nin kodu t253-taban ({UC['taban']}) + Dalga 0 paketleri + DZ1 + H1 (Diğer İşlem hesap kutusu) + muhasebe kâhini bakımı; banka formunun dosyasına "
        f"t253-taban'dan bu yana yalnız H1 dokundu)); `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK).")

K = f'{SP}/dk-{AD}'
YONTEM = (f"YÖNTEM: prensip §3 — her bulgu GERÇEK programda betikle zorla üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; gerçek dış servis YOK), çıktıda sayı; ekran bulgusunda "
          f"ekran görüntüsü (yolu raporda) VE veri tabanındaki kayıt (hesap kodu — ders 3, 12). Eski kod AYRI kopyada DİSKTE: H1b'den önceki kod `git worktree add --detach "
          f"{K}/eski t253-d3e`; yayındaki 2.5.2'nin kodu gerekirse `git worktree add --detach {K}/v252 t253-taban` (eski sürüm verisi o sürümün GERÇEK koduyla API'den ya da "
          f"ekrandan üretilir — test kuralı; sonra yeni kod AYNI veri klasörünün KOPYASIYLA açılır); her kopyada `ln -s {ANA}/node_modules <kopya>/node_modules`; en çok İKİ eski "
          "kopyayı aynı anda tut, biri bitince `git worktree remove` zorlamasız (ders 23, 54; `git archive` KULLANMA — etiketler görünmez); test geçici dosyaları "
          f"`TMPDIR={K}/tmp`; not defterin BENZERSİZ: `{K}/` (ders 25). BELLEK GRUBU: ana oturumun ve bütün ajanların süreçleri TEK bellek grubunu paylaşır (~13,7 GB) ve "
          "`/dev/shm` bu sınıra sayılır — `/dev/shm` KULLANILMAZ; ağır koşudan önce `free -g` ve `cat /proc/loadavg` okunur, kullanılabilir bellek 2 GB'ın altında ya da yük "
          "4'ün üstündeyse ağır koşu BAŞLATILMAZ (tek seferlik bekle); öldürülen koşu ('Killed', sinyal 9) BELİRSİZ sayılır, yeniden koşulur (ders 2). Koşular `bash "
          "/root/destek-ortam/yuk-kilit.sh timeout -k 5 <sn> <komut>` (ölçüm kilidini paylaşılan alır; çıkış 75 = bir ölçüm sürdü, sonra yeniden koş); 30 dakikayı aşacak koşu "
          "≤ 30 dk'lık parçalara bölünür (kullanıcı 02.12, AYNEN: \"kapsayıcı kopmasına önlem olarak sen ve ajanlar 30 dakikayı geçecek testleri bölerek yapın\"). Tarayıcı "
          "`PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194` (`playwright install` KOŞMA); ekran denemesinde tarayıcının saati sunucunun sahte saatiyle aynı güne alınır "
          "(ders 14); formu gerçek tıklama, Tab ve insan hızında da dene (ders 12); iki sekme / iki tarayıcı bağlamı ve canlı bağlantının kopup yeniden kurulması gerçek tarayıcıda "
          "(sekmeyi gizleme / ağ kesme Playwright ile). Tam `npm test` YOK. ANA OTURUMUN / CI'NİN KOŞULARI (CLAUDE.md ÖZ ELEŞTİRİ (3)): farkın yeni ve değişen testleri (iki TZ, "
          "eski kod kırmızısı), tam `npm test`, komşu uçtan uca senaryolar, ci.yml'nin uçtan uca senaryoları, kâhin koşucuları ve gerçek veri ana oturumda ve CI'de koşuldu ya da "
          "koşulacak — bunları toptan YENİDEN KOŞMA; yalnız bir kuşkuyu sınayan ya da bir bulguyu zorla üreten DAR betik / tek senaryo koş (bulgunun eski kodda durumu için de yalnız "
          "o betik). Zamanını farkı okumaya, `git grep` komşu taramasına ve bulguyu üretmeye ayır. HEDEF SÜRE ~1,5 saat (fark küçük: tek istemci dosyası + iki uçtan uca senaryo): "
          "2,5 saati aşma; yetişmeyen maddeleri DENENMEYEN'e nedeniyle yaz. İLK YÜKSEK / ORTA bulguyu üretir üretmez rapor taslağına yaz + commit + yedek dalı (ana oturum düzeltme "
          "turunu hazırlamaya başlar). `pkill` / `killall` / joker `rm` YOK; yalnız kendi tam yolun silinir (ders 36). GIT_DIR / GIT_WORK_TREE VERME (ders 54). Disk 5 GB'ın "
          "altına düşmez.")

KESINTI = (f"KESİNTİYE KARŞI (kullanıcı 02.12.2026, AYNEN: \"ortam kopmasına karşı çalışacak ajanlar iş bitince hep yüklesin\"; 03.12.2026, AYNEN: \"oertam kopması tam bir baş "
           f"belası, bu yüzden ajanların biten işleri hemen kaydetmesi çok önemli değil mi\"): kapsayıcı DİSKİYLE birlikte yenilenebilir. Rapor taslağın `{DEVAM}/dk-{AD}-rapor.md`, "
           f"betiklerin, ekran görüntülerin ve ham çıktıların `docs/kanit/{KANIT_GUN}/dk-{AD}/` altında; HER bölüm / bulgu biter bitmez yalnız bu yolları commit et (`git add <yol>`; "
           f"`-A` / `-u` / `commit -a` YOK — ders 44) ve kendi yedek dalına gönder: `git push origin HEAD:refs/heads/claude/ajan-253-dk-{AD}` (ağ hatasında 2 / 4 / 8 / 16 sn "
           "bekleyip en çok 4 kez; zorlama YOK). Programın ve testlerin dosyalarına commit YOK; çalışma dalına, master'a ve etiketlere PUSH YOK. Taslakta 'SÜREN KOŞU' satırı (koşu "
           "adı, başlangıç saati, çıktı yolu) koşu başlarken yazılır, bitince sonuçla değiştirilir. Kendi arka plan işin sürerken rapor vermeden BİTİRME — uzun koşuyu arka planda "
           "başlattıysan bitişini ÖN PLANDA bekle (`timeout 580 tail --pid=<pid> -f /dev/null`, gerekirse art arda), `sleep`li boş döngü kurma. Commit iletisi sonunda TAM olarak "
           "şu iki satır (model adı HİÇBİR yerde yazılmaz):\n  Co-Authored-By: Claude <noreply@anthropic.com>\n  Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og")

RAPOR = (f"RAPOR (son iletin; aynı zamanda `{DEVAM}/dk-{AD}-rapor.md`): EN BAŞTA üç cümlelik sonuç; her bulgu için sınıf (YÜKSEK / ORTA / DÜŞÜK — ölçü: deftere / Gelir Tablosu'na "
         "giden hesap ya da kullanıcının gördüğü para sayısı yanlış olabiliyorsa, kayıt kullanıcı fark etmeden değişebiliyorsa YÜKSEK; yanlış ama dar / kendiliğinden düzelen ya da "
         "görünümse ORTA / DÜŞÜK — CLAUDE.md ÖZ ELEŞTİRİ (1)), madde (NE ARA harfi / komşu), dosya:satır, betik yolu + çıktı (sayılarla; ekran görüntüsü yolu), kök neden, eski "
         "kodda durum (GERİLEME mi, önceden var mı — t253-d3e; gerekirse t253-taban), en küçük düzeltme önerisi; para / defter kuralı gerekiyorsa 'KULLANICIYA SORULMALI' (iki "
         "seçenek + öneri + sayılar; uç durumsa 'Uç durum böyle kalsın (BİLİNEN SINIR)'); NE ARA maddelerinin her biri için bir satır (denendi / denenmedi + betik); BAŞ MİMAR "
         "YORUMLARI için değerlendirme (uyuyor / uymuyor + neden); sonra DOĞRULANMADI ve DENENMEYEN; 'SONRAKİ SÜRÜME' (programı / kullanıcıyı etkilemeyenler — 20.11 kuralı, "
         "AYNEN: \"yapılan işlerde döngüye girmeyelim detaylara boğulup, programı yada kullanıcıyı etkileyemem hususları 2.5.1 sürümüne bırakalım\" — 2.5.3'te de aynen; önerdiğin "
         "YENİ denetim / uyarı / özellik de buraya — ÖZ ELEŞTİRİ (4)). Bulgu yoksa açıkça 'YÜKSEK / ORTA YOK'. Okuduğun dosyaların listesi (bağımsızlık denetimi için). Yedek "
         f"dalının son commit'i (`git ls-remote origin claude/ajan-253-dk-{AD}`).")

METIN = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL H1b incelemecisisin — 2.5.3'ün küçük H1b paketi: önceki dar kontrolün (H1) iki bulgusunun düzeltmesi ve bir kullanıcı kararının program kısmı. (1) Banka Ayarları → Hesap Eşlemeleri'nde Diğer Gider / Diğer Gelir (ve Masraf / Faiz) varsayılanı değiştirilince aynı sekmede ya da aynı kullanıcının öbür sekmesinde açılan Banka formları ESKİ varsayılanı kuruyor, kayıt deftere o hesapla gidiyordu (istemcinin form önbelleği). (2) 2.5.2'den kalan planlı 'Diğer Gider' işlemi hesabını planın içinde taşıyor; kullanıcı kararıyla plan DEĞİŞMEZ, Planlı İşlemi Gerçekleştir penceresinde planın hesabı YAZIYLA görünür. (3) Bir uçtan uca senaryonun gevşek denetimi daraltıldı. Görevin YALNIZ bu farkı ve onun komşularını hata arayan gözle denetlemek: kararlara uyuyor mu, deftere giden hesap her yolda doğru mu, eski kayıtlar ve planlar değişmeden mi kaldı, H1'in kuralları bozuldu mu, testlerin dişi var mı. Kod DÜZELTMEZSİN; bulguyu üretir, raporlarsın.

{ONCE}

KAPSAM (DURMA KURALI — yalnız bu fark ve onun komşuları): depo {ANA}; {AGAC} FARK: `git diff t253-d3e..t253-h1b -- . ':!docs'` (`client/assets/hof-bank.js` — banka form önbelleklerinin boşaltılması (ayar kaydı / sıfırlaması ve canlı olaylar) ve Planlı İşlemi Gerçekleştir penceresi; `test/e2e/senaryo-banka-h1-253.mjs` — yeni adımlar; `test/e2e/senaryo-banka-210-temel.mjs` — bir denetim daraltıldı). Sunucu, hesap listeleri, Banka Ayarları'nın sunucu tarafı, plan yükü ve göç farkta YOK.

KARAR METİNLERİ (AYNEN; kullanıcıya gösterildi):

#### Önceki dar kontrolün (H1) bulguları — bu paketin konusu (H1-DK-1 ve H1-DK-3 düzeltilir; H1-DK-2'nin yanıtı aşağıdaki kullanıcı kararıdır)

{BUL}

#### Kullanıcıya sorulan soru (C, AYNEN)
{S_H1DK2}

#### Kullanıcının kararı (D, AYNEN)
{D_SORU2}

#### Eski kayıtlar kararı (C, AYNEN — eski kayıtlar ve plan yükleri bu pakette DEĞİŞMEZ; bunu bulgu sayma)
{S_MMI_H1}

#### Paketin kapsamı (D, AYNEN — önceki dar kontrolün okunmasının (7) maddesi ve paketin başlangıç kaydı)
- BM-253-DKH1-R {DKH1R_7}
{D_H1B_0}

#### H1 paketinin kuralları — bu farkla BOZULMAMALI (AYNEN)
{H1K}

BAŞ MİMAR YORUMLARI (değerlendir — karar metnine uyuyor mu; kullanıcıya gösterilir, değiştirebilir):
- (H1b-a) Ana oturumun kod okuması: form önbellekleri (fiş formunun varsayılanları ve seçicilerin seçenekleri) ayar kaydı / sıfırlaması BAŞARIYLA dönünce ve canlı 'anlık durum değişti' olayında (banka türüyle ya da türsüz) ve yeniden bağlanmadaki eşitleme olayında boşalıyor. Canlı bağlantı KAPALIYKEN (sekme uzun süre gizli, ağ kesik) başka sekmede ayar değişirse, dönüşte bağlantı yeniden kurulana kadar açılan formda hangi hesap kuruluyor; o pencerede kaydedilen kayıt deftere hangi hesapla gidiyor? Pencere ne kadar, kapatmanın bedeli (her form açılışında bir istek) değer mi — yoksa BİLİNEN SINIR mı?
- (H1b-b) Hız (ders 53 (a)): sunucu ve hiçbir isteğin yanıtı değişmedi; değişen yalnız istemci önbelleğinin boşalma anı ve Gerçekleştir penceresinin açılışta (önbellek boşsa) fiş formu seçeneklerini beklemesi; bu uç veri hacminden bağımsız (ayar + sabit listeler + iki küçük sorgu) → hız ölçümü yapılmadı. Banka dışı modüllerin değişikliğinde de önbellekler gereksiz yere boşalıyor mu; ofiste çok kullanıcı varken formların açılışında fazladan istek / gecikme ya da açık bir seçicinin bayat kalması var mı?
- (H1b-c) Gerçekleştir'deki hesap satırı yalnız hesabı planın içinde taşıyan türlerde (Diğer Gelir / Diğer Gider). Planın yükünde hesap YOKSA (ör. yalnız API ile hesapsız kurulmuş plan) satır görünmüyor — o plan Gerçekleştir'de deftere hangi hesapla gidiyor; ekrandan böyle bir plan kurulabiliyor mu? Masraf / Faiz / Kredi / Kart / Transfer planlarında satırın OLMAMASI karara uygun mu?
- (H1b-d) Ders 60 komşuluğu: fark yalnız istemcide; sunucudaki para çekirdeğine ve deftere yazan koda dokunmuyor → mutabakat / güvenilirlik testleri bu farkın zorunlu komşusu sayılmadı (birleşim adayının tam testinde koşar). Aynı girişle sunucuya giden istek gövdesi (hesap alanı dahil) ve yazılan kayıt, ayar değişikliği OLMAYAN yolda eski kodla (t253-d3e) aynı mı?
- (H1b-e) 210-temel adım 4: seçilmemiş seçenekleri silme artık yalnız hesap kutusunda. İşlem Türü listesine Standart'ta ertelenmiş bir tür girerse adım bunu görüyor mu (dişi); hesap kutusunda seçili değer hâlâ denetleniyor mu?

NE ARA (her biri için raporda bir satır: denendi / denenmedi + betik):
(a) H1-DK-1'İN BÜTÜN YOLLARI: Banka Ayarları'nda Diğer Gider, Diğer Gelir, Masraf (banka masrafları / komisyon) ve Faiz hesap eşlemelerini değiştir → Ayarları Kaydet / Bölümü Varsayılana Dön / Tümünü Varsayılanlara Dön → aynı sekmede YENİLEMEDEN + Diğer İşlem, + Planlı İşlem, Masraf ve Faiz formlarının Gelişmiş notu, Planlı İşlem Gerçekleştir, İşlemi Düzelt; her birinde kutunun / notun değeri ve kaydedilen hesabı VERİ TABANINDAN oku (ders 3, 12). Ayar kaydı REDDEDİLİRSE (yetkisiz, geçersiz değer) önbellek ve form ne yapıyor?
(b) İKİ SEKME / İKİ KULLANICI / BAĞLANTI: aynı kullanıcının iki sekmesi; iki ayrı kullanıcı (yönetici ayarı değiştirir, Muhasebe rolü formu açar); canlı bağlantı kopukken ayar değişir → bağlantı yeniden kurulur (H1b-a); ayar değişikliğinin hemen ardından (yüzlerce ms içinde) açılan form (ders 20 — yarışı zorla üret; zamanlamaya bağlı yeşil sayılmaz).
(c) KULLANICI KARARI (S-H1DK2-1 = A): v2.5.2'nin GERÇEK koduyla ekrandan kurulmuş aylık Diğer Gider planı (yükte 653) yeni kodla Gerçekleştir → pencerede 'Hesap: 653 · …' yazıyor mu; defter B 653 mi (plan DEĞİŞMEZ); sonraki dönemin planı yine 653 mü; Diğer Gelir planında da aynı mı; hesap adı hesap planındaki adla aynı mı; satır düzenlenemez mi; satır metni kaçışlı mı (açıklama / hesap adında özel karakter — HTML enjeksiyonu yok); dar ekran (390 px) ve koyu tema.
(d) GERÇEKLEŞTİR PENCERESİNİN AÇILIŞI: pencere artık açılmadan önce bir istek bekleyebiliyor — istek düşerse / yavaşsa / yetkisiz kullanıcıda (403) pencere açılıyor mu, ne gösteriyor; düğmeye hızla iki kez basınca iki pencere ya da iki kayıt oluşuyor mu (veri tabanından say); pencere açılırken Planlı İşlemler listesi yenilenirse.
(e) H1'İN KURALLARI (yukarıda, AYNEN): tür değişince hesap yeni türün AYARDAKİ varsayılanı (ayar değiştikten sonra da), Düzelt kaydın kendi hesabı, ipucu yalnız Diğer Gider'de, kutu Gelişmiş Seçenekler'in dışında — fark bunların herhangi birini bozdu mu?
(f) GÖRÜNÜM (ders 57): Gerçekleştir penceresindeki hesap satırı komşu metinle (pencerenin giriş metni) aynı yazı ailesi, punto, renk; iki paragraf arası boşluk; yazım düzeni (cümle düzeni mi, etiket mi); ekran görüntüsü + hesaplanmış stil.
(g) TESTLER: yeni / değişen uçtan uca adımlar eski kodda (t253-d3e) BEKLENEN NEDENLE kırmızı mı (ders 7, 38; eski kopyaya YALNIZ yeni senaryo dosyası — ders 51; 210-temel'in değişikliği testin kendisinde → eski kopyaya ESKİ test); denetimler zamanlamadan bağımsız mı, rastlantıyla geçen adım var mı (ders 20, 39); ders 59 — testin beklediği hesaplar olası yanlış yollarda (önbellekteki eski varsayılan, ayarın varsayılanı yerine planın hesabı ya da tersi) FARKLI mı; 210-temel daraltması (H1b-e).
(h) KOMŞULAR (ders 10): boşaltılan iki önbelleği ve canlı olayları kullanan HER çağıran `git grep` ile (banka formu, seçiciler — fatura / cari / kasa formlarındaki banka hesabı ve POS seçicileri dahil, Planlı İşlemler, Hareketler, Banka Ayarları); her biri yeni kodla doğru varsayılanı ve doğru seçenekleri gösteriyor mu, açık bir seçici bayat kalıyor mu (tek tek, dar betikle).
(i) YETKİ VE ROL: banka görüntüleme yetkisi olmayan ya da Muhasebe rolündeki kullanıcı Gerçekleştir / Diğer İşlem formunu açınca davranış eski kodla aynı mı.
NE ARA (genel): prensip §3 listesi — iki kişi aynı anda, yarıda kesilme, eski sürümden gelen veri, sıra değiştir, gün / ay / yıl dönümü ve saat dilimi (ders 13, 22).
{YONTEM}
{KESINTI}
{RAPOR}
"""

YASAK_SOZ = ('opus', 'sonnet', 'haiku', 'fable', 'claude-')
kucuk = METIN.lower()
for s in YASAK_SOZ:
    assert s not in kucuk.replace('claude/ajan', '').replace('claude.md', '').replace('claude <noreply', '').replace('claude.ai/code', '').replace('.claude/worktrees', '').replace('claude-session:', ''), f'yasak söz {s}'
# düzeltme ajanının dosyaları anılmaz (AYNEN alıntılanan D satırı BM-253-H1B-0 düzeltme turunun görev metni adını anar — OKUMA listesi onları yasaklar; denetim o satır dışında)
assert METIN.count(D_H1B_0) == 1
_DENETLE = METIN.replace(D_H1B_0, '').replace(f'dk-{AD}-', 'dk-?-').replace('dk-h1-rapor', 'dk-?-rapor')
for r in ('h1b-rapor', 'h1b-istem', 'h1b-girdi', 'h1b-uret', '2.5.3-DEVAM/h1b', f'{KANIT_GUN}/h1b', 'yedek-ana/', 'ANA YANIT', 'BM-253-H1B-R', ' EK BİLGİ (', 'kos-h1b'):  # '(EK BİLGİ ile)' S-MMI-H1'in kendi başlığında kalır; kesilen ' EK BİLGİ (…' kısmı girmez
    assert r not in _DENETLE, f'düzeltme ajanının / ana oturumun dosya adı ({r})'
yol = f'{CIKTI}/dk-{AD}-istem.txt'
open(yol, 'w', encoding='utf-8').write(METIN)
print(yol, len(METIN), 'karakter', METIN.count('\n') + 1, 'satır')
