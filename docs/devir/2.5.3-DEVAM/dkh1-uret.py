# -*- coding: utf-8 -*-
# 2.5.3 H1 DAR KONTROLÜ (dk-h1) — görev metni dk-h1-istem.txt (ajan 'dk-h1', yedek dalı claude/ajan-253-dk-h1).
# Prensip §3 / §9 iskeleti: fark (t253-d3c → t253-h1 = H1 paketi: Banka 'Diğer İşlem' hesap kutusu + F-7 ipucu) + karar metinleri AYNEN (H1 girdisinin §2 F-7 sorusu ve
# B 174, §3 kullanıcı kararı, §4 mali müşavir incelemesinin ilgili bölümü, §5 kural kitabı — §1 ortak kurallar, §6'nın ana oturum kayıtları (yeniden üretim kanıtına işaret
# eder) ve §7 çakışma tablosu VERİLMEZ) + ilgili D satırı (BM-253-H1-0, AYNEN) + ilgili C sorusu (S-MMI-H1, düzeltme ajanının raporundan gelen 'EK BİLGİ' kısmı HARİÇ)
# + baş mimar yorumları ('değerlendir').
# VERİLMEZ (prensip §3): düzeltme ajanının görev metni, girdisi, raporu, kanıtı, yedek dalı; ana oturumun yeniden koşu kanıtı; 2.5.3 iş listesi ve KAYIT (gerekli kararlar aşağıda).
# Ana oturum, 12.12.2026. Önizleme: DENEME=1 python3 -I docs/devir/2.5.3-DEVAM/dkh1-uret.py (not defterine); gerçek: python3 -I ... (DEVAM klasörüne).
import os, subprocess

ANA = '/home/user/ofis---y-netimi'
DEVAM = 'docs/devir/2.5.3-DEVAM'
SP = '/root/destek-ortam'
DENEME = os.environ.get('DENEME') == '1'
CIKTI = '/tmp/claude-0/s/464153500745/scratchpad' if DENEME else ANA + '/' + DEVAM
KANIT_GUN = '2026-12-12'
AD = 'h1'


def git(*a):
    r = subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True)
    assert r.returncode == 0, ' '.join(a) + ': ' + r.stderr
    return r.stdout.strip()


UC = {'taban': '2b3282a3a', 'd3c': '1a078e9a9', 'h1': 'd715b3cf2'}
for ad, sha in UC.items():
    assert git('rev-parse', f't253-{ad}^{{commit}}').startswith(sha), f't253-{ad} beklenen {sha} değil'
assert subprocess.run(['git', '-C', ANA, 'merge-base', '--is-ancestor', 't253-d3c', 't253-h1'], capture_output=True).returncode == 0
assert git('rev-parse', 'origin/claude/ajan-253-h1').startswith(UC['h1']), 'h1 yedek dalı ucu değişmiş'
for etiket in ('v2.5.1', 'v2.5.2'):
    assert git('rev-parse', f'{etiket}^{{commit}}'), etiket

YOLLAR = {'client/assets/hof-bank.js', 'test/e2e/senaryo-banka-210-temel.mjs', 'test/e2e/senaryo-banka-210.mjs', 'test/e2e/senaryo-banka-h1-253.mjs'}
gercek = set(y for y in git('diff', '--name-only', 't253-d3c', 't253-h1', '--', '.', ':!docs').split('\n') if y)
assert gercek == YOLLAR, 'H1 farkının yolları değişmiş: ' + ', '.join(sorted(gercek ^ YOLLAR))

# ---- karar metinleri: H1 girdisinden AYNEN (§2–§5)
G = open(f'{ANA}/{DEVAM}/h1-girdi.md', encoding='utf-8').read()
i2, i3, i4, i5, i6 = (G.index(f'\n## {n}. ') for n in (2, 3, 4, 5, 6))
assert i2 < i3 < i4 < i5 < i6
KARAR = G[i2:i6].strip()
for k in ('**F-7 (ders 43; isteğe bağlı)', '| 174 |', '- BM-SORU-46 (', '## Konu 6 — ', 'K-12'):
    assert k in KARAR, k
assert 'yedek-ana/' not in KARAR and 'claude/ajan-253-ana' not in KARAR and 'BM-253-H1-YU' not in KARAR, 'karar metninde ana oturum kanıtına işaret kaldı'
KARAR = KARAR.replace('\n## ', '\n#### ').replace('\n### ', '\n##### ')
if KARAR.startswith('## '):
    KARAR = '#### ' + KARAR[3:]

IS3 = open(f'{ANA}/docs/devir/2.5.3-IS-LISTESI.md', encoding='utf-8').read()


def satir(bas):
    s = [l for l in IS3.split('\n') if l.startswith(bas)]
    assert len(s) == 1, f'{bas}: {len(s)} satır'
    return s[0]


D_H1_0 = satir('- BM-253-H1-0 (')
S_MMI_H1 = satir('- S-MMI-H1 (')
assert S_MMI_H1.count(' EK BİLGİ (') == 1
S_MMI_H1 = S_MMI_H1[:S_MMI_H1.index(' EK BİLGİ (')]  # 'EK BİLGİ' düzeltme ajanının raporundan — verilmez (prensip §3)

ONCE = ("ÖNCE oku: `CLAUDE.md` (anayasa, test kuralı, dersler 1–60 — özellikle 12, 57, 59; yazım düzeni; Verimlilik 'ÖZ ELEŞTİRİ'), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (TAMAMI — §3 "
        "senin kuralların), `docs/BANKA-MODULU-PLAN.md` (Banka Fişi / Diğer İşlem, Banka Ayarları'nın varsayılan hesapları, §3.11 hesap beyaz listesi — gereken bölümler), "
        "`docs/erp/MUHASEBELESTIRME-KURAL-KITABI.md` (K-12, KG-22). OKUMA (bağımsızlık — prensip §3; yalnız farkı, kararları, planı ve programın kendisini kullan): düzeltme "
        f"ajanının ve öbür ajanların görev metinleri, girdileri, raporları ve üreticileri (`{DEVAM}/` altında HER dosya — bu görev metni ve kendi rapor dosyan HARİÇ; "
        "`docs/devir/2.5.2-DEVAM/**`, `docs/devir/2.5.1-DEVAM/**`), 2.5.3 iş listesi ve KAYIT dosyası (`docs/devir/2.5.3-IS-LISTESI*.md` — gereken kararlar aşağıda AYNEN), "
        f"kanıtlar (`docs/kanit/{KANIT_GUN}/` ve öbür günler — farkı `':!docs'` ile al; düzeltme turunun kanıt klasörü de farkta görünür, AÇMA; kendi klasörün HARİÇ), ajanların "
        "yedek dalları (`claude/ajan-253-*` — kendi dalın HARİÇ), ana oturumun yeniden koşu ve ölçüm kanıtı (yedek dalı `claude/ajan-253-ana`, `/root/destek-ortam/ana-*`), öbür "
        "ajanların klasörleri (`/root/destek-ortam/` altında kendi klasörünün DIŞINDAKİ her şey — `pw-1194`, `yuk-kilit.sh` ve kilitler kullanılır), çalışma ağaçları "
        "(`/home/user/ofis---y-netimi/.claude/worktrees/**` — kendi ağacın HARİÇ). 2.5.2 iş listesinin (`docs/2.5.2-IS-LISTESI.md`) B / C / D satırlarına bir kararı aramak "
        "için bakabilirsin. Farktaki TEST dosyalarını (yeni ve değişen uçtan uca senaryolar) OKURSUN — onlar incelemenin konusu; yorumlarındaki gerekçeyi kanıt sayma, davranışı "
        "programda kendin üret.")

AGAC = (f"kendi ağacında (worktree) `git checkout -q --detach t253-h1` ve `git log --oneline -1` ile doğrula ({UC['h1']} — H1 paketinin ucu; tabanı t253-d3c ({UC['d3c']} — "
        f"2.5.3 sınama ağacı: v2.5.2'nin kodu t253-taban ({UC['taban']}) + Dalga 0 paketleri P0, P3a, P4b, P00 + tek düzeltme turu DZ1; H1 banka formunun dosyasına bu "
        f"paketlerin hiçbiri dokunmadı)); `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK).")

K = f'{SP}/dk-{AD}'
YONTEM = (f"YÖNTEM: prensip §3 — her bulgu GERÇEK programda betikle zorla üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; gerçek dış servis YOK), çıktıda sayı; ekran bulgusunda "
          f"ekran görüntüsü (yolu raporda) VE veri tabanındaki kayıt (hesap kodu — ders 3, 12). Eski kod AYRI kopyada DİSKTE: H1'den önceki kod `git worktree add --detach "
          f"{K}/eski t253-d3c`; yayındaki 2.5.2'nin kodu gerekirse `git worktree add --detach {K}/v252 t253-taban` (eski sürüm verisi o sürümün GERÇEK koduyla API'den ya da "
          f"ekrandan üretilir — test kuralı; sonra yeni kod AYNI veri klasörünün KOPYASIYLA açılır); her kopyada `ln -s {ANA}/node_modules <kopya>/node_modules`; en çok İKİ eski "
          "kopyayı aynı anda tut, biri bitince `git worktree remove` zorlamasız (ders 23, 54; `git archive` KULLANMA — etiketler görünmez); test geçici dosyaları "
          f"`TMPDIR={K}/tmp`; not defterin BENZERSİZ: `{K}/` (ders 25). BELLEK GRUBU: ana oturumun ve bütün ajanların süreçleri TEK bellek grubunu paylaşır (~13,7 GB) ve "
          "`/dev/shm` bu sınıra sayılır — `/dev/shm` KULLANILMAZ; ağır koşudan önce `free -g` ve `cat /proc/loadavg` okunur, kullanılabilir bellek 2 GB'ın altında ya da yük "
          "4'ün üstündeyse ağır koşu BAŞLATILMAZ (tek seferlik bekle); öldürülen koşu ('Killed', sinyal 9) BELİRSİZ sayılır, yeniden koşulur (ders 2). Koşular `bash "
          "/root/destek-ortam/yuk-kilit.sh timeout -k 5 <sn> <komut>` (ölçüm kilidini paylaşılan alır; çıkış 75 = bir ölçüm sürdü, sonra yeniden koş); 30 dakikayı aşacak koşu "
          "≤ 30 dk'lık parçalara bölünür (kullanıcı 02.12, AYNEN: \"kapsayıcı kopmasına önlem olarak sen ve ajanlar 30 dakikayı geçecek testleri bölerek yapın\"). Tarayıcı "
          "`PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194` (`playwright install` KOŞMA); ekran denemesinde tarayıcının saati sunucunun sahte saatiyle aynı güne alınır "
          "(ders 14); formu gerçek tıklama, Tab ve insan hızında da dene (ders 12). Tam `npm test` YOK. ANA OTURUMUN / CI'NİN KOŞULARI (CLAUDE.md ÖZ ELEŞTİRİ (3)): farkın yeni "
          "ve değişen testleri (iki TZ, eski kod kırmızısı), tam `npm test`, komşu uçtan uca senaryolar, ci.yml'nin uçtan uca senaryoları, kâhin koşucuları ve gerçek veri ana "
          "oturumda ve CI'de koşuldu ya da koşulacak — bunları toptan YENİDEN KOŞMA; yalnız bir kuşkuyu sınayan ya da bir bulguyu zorla üreten DAR betik / tek senaryo koş (bulgunun "
          "eski kodda durumu için de yalnız o betik). Zamanını farkı okumaya, `git grep` komşu taramasına ve bulguyu üretmeye ayır. HEDEF SÜRE ~1,5 saat (fark küçük: tek istemci "
          "dosyası + üç uçtan uca senaryo): 2,5 saati aşma; yetişmeyen maddeleri DENENMEYEN'e nedeniyle yaz. İLK YÜKSEK / ORTA bulguyu üretir üretmez rapor taslağına yaz + "
          "commit + yedek dalı (ana oturum düzeltme turunu hazırlamaya başlar). `pkill` / `killall` / joker `rm` YOK; yalnız kendi tam yolun silinir (ders 36). GIT_DIR / "
          "GIT_WORK_TREE VERME (ders 54). Disk 5 GB'ın altına düşmez.")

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
         "görünümse ORTA / DÜŞÜK — CLAUDE.md ÖZ ELEŞTİRİ (1)), madde (KAPSAM (1)–(5) / komşu), dosya:satır, betik yolu + çıktı (sayılarla; ekran görüntüsü yolu), kök neden, eski "
         "kodda durum (GERİLEME mi, önceden var mı — t253-d3c; gerekirse t253-taban), en küçük düzeltme önerisi; para / defter kuralı gerekiyorsa 'KULLANICIYA SORULMALI' (iki "
         "seçenek + öneri + sayılar; uç durumsa 'Uç durum böyle kalsın (BİLİNEN SINIR)'); NE ARA maddelerinin her biri için bir satır (denendi / denenmedi + betik); BAŞ MİMAR "
         "YORUMLARI için değerlendirme (uyuyor / uymuyor + neden); sonra DOĞRULANMADI ve DENENMEYEN; 'SONRAKİ SÜRÜME' (programı / kullanıcıyı etkilemeyenler — 20.11 kuralı, "
         "AYNEN: \"yapılan işlerde döngüye girmeyelim detaylara boğulup, programı yada kullanıcıyı etkileyemem hususları 2.5.1 sürümüne bırakalım\" — 2.5.3'te de aynen; önerdiğin "
         "YENİ denetim / uyarı / özellik de buraya — ÖZ ELEŞTİRİ (4)). Bulgu yoksa açıkça 'YÜKSEK / ORTA YOK'. Okuduğun dosyaların listesi (bağımsızlık denetimi için). Yedek "
         f"dalının son commit'i (`git ls-remote origin claude/ajan-253-dk-{AD}`).")

METIN = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL H1 incelemecisisin — 2.5.3'ün küçük H1 paketi: Banka → Diğer İşlem formunda (Diğer Gelir / Diğer Gider ve aynı gruptaki öbür türler; Planlı İşlem dahil) hesap kutusunun tür değişince yeni türün varsayılanına dönmesi, İşlemi Düzelt'in kaydın KENDİ hesabıyla açılması, hesap kutusu ile F-7 ipucunun 'Gelişmiş Seçenekler'in dışında görünmesi. Mali müşavir incelemesinde bulunan hata (H-1): kullanıcı formda önce başka bir tür seçip sonra Diğer Gider'e geçince kutuda önceki türün hesabı kalıyor ve gider deftere o hesapla (ör. Komisyon Giderleri 653) yazılıyordu. Görevin YALNIZ bu farkı ve onun komşularını hata arayan gözle denetlemek: kararlara uyuyor mu, deftere giden hesap her yolda doğru mu, eski kayıtlar ve sunucu değişmeden mi kaldı, testlerin dişi var mı. Kod DÜZELTMEZSİN; bulguyu üretir, raporlarsın.

{ONCE}

KAPSAM (DURMA KURALI — yalnız bu fark ve onun komşuları): depo {ANA}; {AGAC} FARK: `git diff t253-d3c..t253-h1 -- . ':!docs'` (`client/assets/hof-bank.js` — Banka Fişi / Diğer İşlem formunun hesap kutusunun kurulumu, tür değişimi, İşlemi Düzelt açılışı, ipucu ve kutunun yeri; `test/e2e/senaryo-banka-h1-253.mjs` — YENİ uçtan uca senaryo; `test/e2e/senaryo-banka-210.mjs` — bir adım eklendi; `test/e2e/senaryo-banka-210-temel.mjs` — bir denetim değişti). Sunucu, hesap listeleri, Banka Ayarları ve göç farkta YOK.

KARAR METİNLERİ (AYNEN — H1 paketinin girdisinden: planın F-7 sorusu ve B 174 satırı, kullanıcının F soruları kararı, mali müşavir incelemesinin ilgili bölümü, kural kitabı; kullanıcıya gösterildi):

{KARAR}

İLGİLİ D SATIRI (AYNEN — 2.5.3 iş listesi D; paketin kapsamı):
{D_H1_0}

İLGİLİ C SORUSU (AYNEN — 2.5.3 iş listesi C; YANITI KULLANICIDA — eski kayıtlar bu pakette DEĞİŞMEZ, bunu bulgu sayma):
{S_MMI_H1}

BAŞ MİMAR YORUMLARI (değerlendir — karar metnine uyuyor mu; kullanıcıya gösterilir, değiştirebilir):
- (H1-a) Ana oturumun kod okuması: tür değişince hesap YENİ türün Banka Ayarları'ndaki varsayılanına kurulur; yalnız formun İLK kurulumunda kaydın kendi hesabı (İşlemi Düzelt) korunur — o hesap açılır listede VARSA; aynı tür içinde kullanıcının elle seçtiği hesap korunur (liste yalnız tür değişince yeniden kurulur); ipucu yalnız Diğer Gider'de. Kaydın hesabı listede YOKSA (pasif / silinmiş hesap, Banka Ayarları'ndan çıkarılmış ya da kural kitabı listesinin dışında kalan eski hesap) Düzelt ne gösteriyor, kullanıcı hiçbir şeye dokunmadan kaydederse deftere hangi hesap gidiyor — kayıt sessizce varsayılana dönüyor mu?
- (H1-b) `senaryo-banka-210-temel` adım 4'teki değişiklik: Standart sürümde açılır listede duran 646 Kambiyo Kârları / 656 Kambiyo Zararları SEÇİLMEMİŞ seçenek olarak sayılmıyor (aynı testin Ayarlar adımındaki yazılı kuralın aynısı — Banka Fişi'nin karşı hesabı, döviz modülü değil; plan §3.11 beyaz listesi). Bu gevşetme bir hatayı gizliyor mu (SEÇİLİ değer hâlâ denetleniyor mu; Standart'ta 646 / 656 kendiliğinden seçili gelebiliyor mu)?
- (H1-c) Ders 60 komşuluğu: H1 sunucudaki para çekirdeğine dokunmuyor → mutabakat / güvenilirlik testleri bu farkın zorunlu komşusu sayılmadı (aday kapısının tam testinde koşar). Farkla sunucuya giden istek gövdesi (hesap alanı dışında) değişiyor mu; aynı girişle sunucunun yazdığı kayıt (tutar, tarih, karşı hesap, KDV) eski kodla aynı mı?
- (H1-d) Hız (ders 53 (a)): değişen yol yalnız formun istemcide kurulumu, istek ve sunucu hesabı aynı → hız ölçümü yapılmadı. Formun açılışında / tür değişiminde fazladan istek ya da gecikme var mı?
- (H1-e) KAPSAM (4) Kasa'daki benzer form farkta yok — Kasa'nın formunda aynı hata (tür değişince kutuda önceki türün hesabı kalması) var mı, yoksa 'yok' doğru mu?

NE ARA (her biri için raporda bir satır: denendi / denenmedi + betik):
(a) KAPSAM (1) TÜR DEĞİŞİMİ: grubun HER türü arasında her yönde (giriş ↔ çıkış, Gelir ↔ Gider, aynı yönde tür ↔ tür) geçişte hesap kutusu yeni türün varsayılanına dönüyor mu; Banka Ayarları'nda varsayılan değiştirilmişse ayardaki geliyor mu; ayardaki hesap pasif / listede yoksa ne oluyor; Planlı İşlem (yeni plan ve planı düzenleme) aynı mı; kaydedilen hesabı VERİ TABANINDAN oku.
(b) KAPSAM (2) İŞLEMİ DÜZELT: 653 / 659 / 646 / 649 / 770 ile kaydedilmiş Diğer Gider / Diğer Gelir kaydı kendi hesabıyla açılıyor mu; hiçbir şeye dokunmadan kaydedince hesap aynı mı (veri tabanı); Düzelt'te tür değiştirip geri dönünce ne oluyor; kaydın hesabı listede yoksa (H1-a).
(c) KAPSAM (3) GÖRÜNÜM: hesap kutusu ve ipucu 'Gelişmiş Seçenekler'in DIŞINDA mı; ipucu metni karar metnindekiyle AYNEN mi ve yalnız Diğer Gider'de mi; yazım düzeni (etiketlerde her sözcüğün ilk harfi büyük; ipucu cümle düzeninde); ders 57 — kutu komşusuyla aynı yazı ailesi, punto, yükseklik, çerçeve (ekran görüntüsü + hesaplanmış stil); dar ekran (390 px) ve koyu tema; ekran okuyucu etiketi.
(d) KAPSAM (4) KASA: Kasa'daki benzer formda aynı akış (H1-e).
(e) KAPSAM (5) SUNUCU VE ESKİ KAYIT: sunucu ve göç değişmedi mi (farkta yok — yalnız istemci); v2.5.2 ile girilmiş eski kayıtlar (653 dahil) yeni kodla açılınca / listelenince / raporlanınca değişiyor mu (değişmemeli — S-MMI-H1 yanıtı kullanıcıda).
(f) DEFTER: yeni kodla ekrandan girilen Diğer Gider (kira 9.000 TL örneği) ve Diğer Gelir kaydının yevmiye / büyük defter / mizan / Gelir Tablosu satırı doğru hesapta mı (ekrandan gir, raporlardan oku; eski kodla aynı adımların farkını yaz).
(g) KLAVYE VE YARIŞ (ders 12): Tab ile gezinme, türü klavyeyle değiştirme; hızlı art arda tür değişimi; iki sekmede / iki pencerede aynı form (form izolasyonu); form açıkken Banka Ayarları'nda varsayılan değişirse.
(h) TESTLER: yeni / değişen uçtan uca senaryolar eski kodda (t253-d3c) BEKLENEN NEDENLE kırmızı mı (ders 7, 38; eski kopyaya YALNIZ yeni senaryo dosyası — ders 51); denetimler zamanlamadan bağımsız mı (ders 20, 39); ders 59 — testin beklediği hesaplar olası yanlış yollarda (eski tür, varsayılan yerine kaydın hesabı ya da tersi) FARKLI mı; 210-temel gevşetmesi (H1-b).
(i) KOMŞULAR (ders 10): değişen işlevleri ve form öğelerini kullanan HER çağıran `git grep` ile (Banka Fişi formu, Diğer İşlem türleri, Planlı İşlem formu, İşlemi Düzelt, Gelişmiş Seçenekler bölümü); her biri yeni kodla açılıyor ve doğru hesabı kaydediyor mu (tek tek, dar betikle).
(j) YETKİ VE ROL: Muhasebe rolü ve yetkisiz kullanıcı formu açınca / Düzelt'e basınca davranış eski kodla aynı mı.
NE ARA (genel): prensip §3 listesi — iki kişi aynı anda, yarıda kesilme, eski sürümden gelen veri, sıra değiştir, gün / ay / yıl dönümü ve saat dilimi (ders 13, 22).
{YONTEM}
{KESINTI}
{RAPOR}
"""

YASAK_SOZ = ('opus', 'sonnet', 'haiku', 'fable', 'claude-')
kucuk = METIN.lower()
for s in YASAK_SOZ:
    assert s not in kucuk.replace('claude/ajan', '').replace('claude.md', '').replace('claude <noreply', '').replace('claude.ai/code', '').replace('.claude/worktrees', '').replace('claude-session:', ''), f'yasak söz {s}'
# düzeltme ajanının dosyaları anılmaz (AYNEN alıntılanan D satırı BM-253-H1-0 düzeltme turunun kayıt adlarını anabilir — OKUMA listesi onları yasaklar; denetim o satır dışında)
_DENETLE = METIN.replace(D_H1_0, '').replace(f'dk-{AD}-', 'dk-?-')  # kendi dosya adları (dk-h1-rapor / -istem) düzeltme ajanınınkileri içerir
assert METIN.count(D_H1_0) == 1
for r in ('h1-rapor', 'h1-istem', 'h1-girdi', 'h1-uret', '2.5.3-DEVAM/h1', f'{KANIT_GUN}/h1', 'yedek-ana/', 'ANA YANIT', 'BM-253-H1-R', 'BM-253-H1-YU', 'EK BİLGİ'):
    assert r not in _DENETLE, f'düzeltme ajanının / ana oturumun dosya adı ({r})'
for r in ('h1-rapor', f'{KANIT_GUN}/h1', 'yedek-ana/', 'BM-253-H1-R'):
    assert r not in METIN.replace(f'dk-{AD}-', 'dk-?-'), f'rapor / kanıt adı ({r})'
yol = f'{CIKTI}/dk-{AD}-istem.txt'
open(yol, 'w', encoding='utf-8').write(METIN)
print(yol, len(METIN), 'karakter', METIN.count('\n') + 1, 'satır')
