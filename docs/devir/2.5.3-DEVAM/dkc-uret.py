# -*- coding: utf-8 -*-
# 2.5.3 DZ1 DAR KONTROLÜ (dk-c) — görev metni dk-c-istem.txt (ajan 'dk-c', yedek dalı claude/ajan-253-dk-c).
# Prensip §3 / §9 iskeleti: fark (t253-d3b → t253-d3c = DZ1 düzeltmesi) + karar metinleri AYNEN (DZ1 girdisinin §1 Dayanak, §2 M1–M4, §3 K1–K6 — §2'nin 'Ana oturumun
# yeniden üretimi' alt bölümü (ana oturum kanıtına işaret eder) ve §4 Kaynaklar (düzeltme turunun kaynakları) VERİLMEZ) + ilgili D satırı (BM-253-DZ1-0, AYNEN) + baş mimar
# yorumları ('değerlendir').
# VERİLMEZ (prensip §3): düzeltme ajanının görev metni, girdisi, raporu, kanıtı, yedek dalı; ana oturumun yeniden koşu kanıtı; 2.5.3 iş listesi ve KAYIT (gerekli kararlar aşağıda).
# Ana oturum, 12.12.2026. Önizleme: DENEME=1 python3 -I docs/devir/2.5.3-DEVAM/dkc-uret.py (not defterine); gerçek: python3 -I ... (DEVAM klasörüne).
import os, subprocess

ANA = '/home/user/ofis---y-netimi'
DEVAM = 'docs/devir/2.5.3-DEVAM'
SP = '/root/destek-ortam'
DENEME = os.environ.get('DENEME') == '1'
CIKTI = '/tmp/claude-0/s/464153500745/scratchpad' if DENEME else ANA + '/' + DEVAM
KANIT_GUN = '2026-12-12'
AD = 'c'


def git(*a):
    r = subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True)
    assert r.returncode == 0, ' '.join(a) + ': ' + r.stderr
    return r.stdout.strip()


UC = {'taban': '2b3282a3a', 'd3b': '42982336d', 'd3c': '1a078e9a9'}
for ad, sha in UC.items():
    assert git('rev-parse', f't253-{ad}^{{commit}}').startswith(sha), f't253-{ad} beklenen {sha} değil'
assert subprocess.run(['git', '-C', ANA, 'merge-base', '--is-ancestor', 't253-d3b', 't253-d3c'], capture_output=True).returncode == 0
assert git('rev-parse', 'origin/claude/ajan-253-dz1').startswith(UC['d3c']), 'dz1 yedek dalı ucu değişmiş'
for etiket in ('v2.5.0', 'v2.5.1'):
    assert git('rev-parse', f'{etiket}^{{commit}}'), etiket

YOLLAR = {'client/assets/hof-devir.js', 'server/lib/devir/report.mjs', 'server/routes/devir.mjs', 'test/devir-dz1-253.test.mjs',
          'test/e2e/senaryo-p3a-devir-253.mjs', 'test/fixtures/devir-dz1-252-sakli-rapor.json'}
gercek = set(y for y in git('diff', '--name-only', 't253-d3b', 't253-d3c', '--', '.', ':!docs').split('\n') if y)
assert gercek == YOLLAR, 'DZ1 farkının yolları değişmiş: ' + ', '.join(sorted(gercek ^ YOLLAR))

# ---- karar metinleri: DZ1 girdisinden AYNEN (§1, §2'nin M1–M4'ü, §3)
G = open(f'{ANA}/{DEVAM}/dz1-girdi.md', encoding='utf-8').read()
i1, i2 = G.index('\n## 1. Dayanak (AYNEN)'), G.index('\n## 2. Maddeler')
i3, i4 = G.index('\n### Ana oturumun yeniden üretimi'), G.index('\n## 3. BAŞ MİMAR KARARLARI')
i5 = G.index('\n## 4. Kaynaklar')
assert i1 < i2 < i3 < i4 < i5
KARAR = (G[i1:i3] + G[i4:i5]).strip()
for k in ('### M1 — P3A-YU-1', '### M2 — ', '### M3 — ', '### M4 — ', '- K1 — ', '- K2 — ', '- K3 — ', '- K4 — ', '- K5 — ', '- K6 — '):
    assert KARAR.count(k) == 1, k
assert 'yedek-ana/' not in KARAR and 'dkb-yu' not in KARAR and 'claude/ajan-253-ana' not in KARAR, 'karar metninde ana oturum kanıtına işaret kaldı'
KARAR = KARAR.replace('\n## ', '\n#### ').replace('\n### ', '\n##### ')
if KARAR.startswith('## '):
    KARAR = '#### ' + KARAR[3:]

IS3 = open(f'{ANA}/docs/devir/2.5.3-IS-LISTESI.md', encoding='utf-8').read()


def satir(bas):
    s = [l for l in IS3.split('\n') if l.startswith(bas)]
    assert len(s) == 1, f'{bas}: {len(s)} satır'
    return s[0]


D_DZ1_0 = satir('- BM-253-DZ1-0 (')
S_P3A_1 = satir('- S-P3A-1 (')

ONCE = ("ÖNCE oku: `CLAUDE.md` (anayasa, test kuralı, dersler 1–60, DEVİR NEDEN DURDU, Verimlilik 'ÖZ ELEŞTİRİ'), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (TAMAMI — §3 senin "
        "kuralların), `docs/devir/DEVIR-PLANI.md` (devrin ne yapması gerektiği — gereken bölümler: Devir Raporu, Devri Geri Al, ön denetim). OKUMA (bağımsızlık — prensip §3; yalnız "
        f"farkı, kararları, planı ve programın kendisini kullan): düzeltme ajanının ve öbür ajanların görev metinleri, girdileri, raporları ve üreticileri (`{DEVAM}/` altında HER "
        "dosya — bu görev metni ve kendi rapor dosyan HARİÇ; `docs/devir/2.5.2-DEVAM/**`, `docs/devir/2.5.1-DEVAM/**`), 2.5.3 iş listesi ve KAYIT dosyası "
        f"(`docs/devir/2.5.3-IS-LISTESI*.md` — gereken kararlar aşağıda AYNEN), kanıtlar (`docs/kanit/{KANIT_GUN}/` ve öbür günler — farkı `':!docs'` ile al; düzeltme turunun "
        "kanıt klasörü de farkta görünür, AÇMA; kendi klasörün HARİÇ), ajanların yedek dalları (`claude/ajan-253-*` — kendi dalın HARİÇ), ana oturumun yeniden koşu ve ölçüm kanıtı "
        "(yedek dalı `claude/ajan-253-ana`, `/root/destek-ortam/ana-*`), öbür ajanların klasörleri (`/root/destek-ortam/` altında kendi klasörünün DIŞINDAKİ her şey — `pw-1194`, "
        "`yuk-kilit.sh` ve kilitler kullanılır), çalışma ağaçları (`/home/user/ofis---y-netimi/.claude/worktrees/**` — kendi ağacın HARİÇ). 2.5.2 iş listesinin "
        "(`docs/2.5.2-IS-LISTESI.md`) B / C / D satırlarına bir kararı aramak için bakabilirsin. Farktaki TEST dosyalarını (yeni test, fikstür, değişen uçtan uca senaryo) "
        "OKURSUN — onlar incelemenin konusu; yorumlarındaki gerekçeyi kanıt sayma, davranışı programda kendin üret.")

AGAC = (f"kendi ağacında (worktree) `git checkout -q --detach t253-d3c` ve `git log --oneline -1` ile doğrula ({UC['d3c']} — DZ1 düzeltmesinin ucu = t253-d3b ({UC['d3b']} — "
        f"Dalga 0 birleşik sınama ağacı: v2.5.2'nin kodu t253-taban ({UC['taban']}) + dört Dalga 0 paketi P0, P3a, P4b, P00) + DZ1 TEK DÜZELTME TURU (yalnız P3a alanı, dört "
        f"madde)); `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK).")

K = f'{SP}/dk-{AD}'
YONTEM = (f"YÖNTEM: prensip §3 — her bulgu GERÇEK programda betikle zorla üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; gerçek dış servis YOK), çıktıda sayı; eski kod AYRI "
          f"kopyada DİSKTE: DZ1'den önceki kod `git worktree add --detach {K}/eski t253-d3b`; saklı rapor üretmek için yayındaki 2.5.2'nin kodu `git worktree add --detach "
          f"{K}/v252 t253-taban` (gerekirse `{K}/v251` — etiket v2.5.1, `{K}/v250` — etiket v2.5.0); her kopyada `ln -s {ANA}/node_modules <kopya>/node_modules`; en çok İKİ "
          "eski kopyayı aynı anda tut, biri bitince `git worktree remove` zorlamasız (ders 23, 54; `git archive` KULLANMA — etiketler görünmez); eski sürüm verisi o sürümün "
          f"GERÇEK koduyla API'den üretilir (test kuralı), sonra yeni kod AYNI veri klasörünün KOPYASIYLA açılır; test geçici dosyaları `TMPDIR={K}/tmp`; not defterin BENZERSİZ: "
          f"`{K}/` (ders 25). BELLEK GRUBU: ana oturumun ve bütün ajanların süreçleri TEK bellek grubunu paylaşır (~13,7 GB) ve `/dev/shm` bu sınıra sayılır — `/dev/shm` "
          "KULLANILMAZ; ağır koşudan önce `free -g` ve `cat /proc/loadavg` okunur, kullanılabilir bellek 2 GB'ın altında ya da yük 4'ün üstündeyse ağır koşu BAŞLATILMAZ (tek "
          "seferlik bekle); öldürülen koşu ('Killed', sinyal 9) BELİRSİZ sayılır, yeniden koşulur (ders 2). Koşular `bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 <sn> <komut>` "
          "(ölçüm kilidini paylaşılan alır; çıkış 75 = bir ölçüm sürdü, sonra yeniden koş); 30 dakikayı aşacak koşu ≤ 30 dk'lık parçalara bölünür (kullanıcı 02.12, AYNEN: "
          "\"kapsayıcı kopmasına önlem olarak sen ve ajanlar 30 dakikayı geçecek testleri bölerek yapın\"). Tarayıcı `PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194` "
          "(`playwright install` KOŞMA); ekran denemesinde tarayıcının saati sunucunun sahte saatiyle aynı güne alınır (ders 14). Tam `npm test` YOK. ANA OTURUMUN / CI'NİN "
          "KOŞULARI (CLAUDE.md ÖZ ELEŞTİRİ (3)): farkın yeni ve değişen testleri (iki TZ, eski kod kırmızısı), tam `npm test`, iki TZ komşu taraması, ci.yml'nin uçtan uca "
          "senaryoları, kâhin koşucuları, hız ölçümü, gerçek veri ve ekran yürüyüşü ana oturumda ve CI'de koşuldu ya da koşulacak — bunları toptan YENİDEN KOŞMA; yalnız bir "
          "kuşkuyu sınayan ya da bir bulguyu zorla üreten DAR betik / tek senaryo / tek test dosyası koş (bulgunun eski kodda durumu için de yalnız o betik). Zamanını farkı "
          "okumaya, `git grep` komşu taramasına ve bulguyu üretmeye ayır. HEDEF SÜRE ~1,5 saat (fark küçük): 2,5 saati aşma; yetişmeyen maddeleri DENENMEYEN'e nedeniyle yaz. "
          "İLK YÜKSEK / ORTA bulguyu üretir üretmez rapor taslağına yaz + commit + yedek dalı (ana oturum düzeltme turunu hazırlamaya başlar). `pkill` / `killall` / joker `rm` "
          "YOK; yalnız kendi tam yolun silinir (ders 36). GIT_DIR / GIT_WORK_TREE VERME (ders 54). Disk 5 GB'ın altına düşmez.")

KESINTI = (f"KESİNTİYE KARŞI (kullanıcı 02.12.2026, AYNEN: \"ortam kopmasına karşı çalışacak ajanlar iş bitince hep yüklesin\"; 03.12.2026, AYNEN: \"oertam kopması tam bir baş "
           f"belası, bu yüzden ajanların biten işleri hemen kaydetmesi çok önemli değil mi\"): kapsayıcı DİSKİYLE birlikte yenilenebilir. Rapor taslağın `{DEVAM}/dk-{AD}-rapor.md`, "
           f"betiklerin ve ham çıktıların `docs/kanit/{KANIT_GUN}/dk-{AD}/` altında; HER bölüm / bulgu biter bitmez yalnız bu yolları commit et (`git add <yol>`; `-A` / `-u` / "
           f"`commit -a` YOK — ders 44) ve kendi yedek dalına gönder: `git push origin HEAD:refs/heads/claude/ajan-253-dk-{AD}` (ağ hatasında 2 / 4 / 8 / 16 sn bekleyip en çok "
           "4 kez; zorlama YOK). Programın ve testlerin dosyalarına commit YOK; çalışma dalına, master'a ve etiketlere PUSH YOK. Taslakta 'SÜREN KOŞU' satırı (koşu adı, başlangıç "
           "saati, çıktı yolu) koşu başlarken yazılır, bitince sonuçla değiştirilir. Kendi arka plan işin sürerken rapor vermeden BİTİRME — uzun koşuyu arka planda başlattıysan "
           "bitişini ÖN PLANDA bekle (`timeout 580 tail --pid=<pid> -f /dev/null`, gerekirse art arda), `sleep`li boş döngü kurma. Commit iletisi sonunda TAM olarak şu iki satır "
           "(model adı HİÇBİR yerde yazılmaz):\n  Co-Authored-By: Claude <noreply@anthropic.com>\n  Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og")

RAPOR = (f"RAPOR (son iletin; aynı zamanda `{DEVAM}/dk-{AD}-rapor.md`): EN BAŞTA üç cümlelik sonuç; her bulgu için sınıf (YÜKSEK / ORTA / DÜŞÜK — ölçü: kullanıcının gördüğü para / "
         "defter / KDV sayısı, veri, devir, kilit sonucu yanlış ya da kaybolabiliyorsa YÜKSEK; yanlış ama dar / kendiliğinden düzelen ya da görünümse ORTA / DÜŞÜK — CLAUDE.md ÖZ "
         "ELEŞTİRİ (1)), madde (M1–M4 / komşu), dosya:satır, betik yolu + çıktı (sayılarla), kök neden, eski kodda durum (GERİLEME mi, önceden var mı — t253-d3b; gerekirse "
         "t253-taban), en küçük düzeltme önerisi; para / kapama / defter kuralı gerekiyorsa 'KULLANICIYA SORULMALI' (iki seçenek + öneri + sayılar; uç durumsa 'Uç durum böyle "
         "kalsın (BİLİNEN SINIR)'); NE ARA maddelerinin her biri için bir satır (denendi / denenmedi + betik); BAŞ MİMAR YORUMLARI için değerlendirme (uyuyor / uymuyor + neden); "
         "sonra DOĞRULANMADI ve DENENMEYEN; 'SONRAKİ SÜRÜME' (programı / kullanıcıyı etkilemeyenler — 20.11 kuralı, AYNEN: \"yapılan işlerde döngüye girmeyelim detaylara "
         "boğulup, programı yada kullanıcıyı etkileyemem hususları 2.5.1 sürümüne bırakalım\" — 2.5.3'te de aynen). Bulgu yoksa açıkça 'YÜKSEK / ORTA YOK'. Okuduğun dosyaların "
         f"listesi (bağımsızlık denetimi için). Yedek dalının son commit'i (`git ls-remote origin claude/ajan-253-dk-{AD}`).")

DEVIR_NEDEN = ("DEVİR NEDEN DURDU (kullanıcı 27.11.2026 11:39 UTC, AYNEN: \"devir yapılırken bir sebeple duruyorya, nedenini kullanıcıya açıkça türkçe yazsın program, önerilerine ek "
               "olarak bunuda uygula.\"): devri durduran HER neden kullanıcıya açık Türkçe cümleyle yazılır — ne oldu (kayıt / cari / tutar / tarih), devir neden duruyor, ne yapmalı, "
               "nereye gidilecek; iç kod / İngilizce ileti yok; birden çok neden birlikte; Devir Raporu'nda da.")

METIN = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL C incelemecisisin — 2.5.3 Dalga 0'ın TEK DÜZELTME TURU (DZ1; yalnız P3a alanı — devir ekranı ve Devir Raporu, görünüm paketi, SAYI DEĞİŞMEZ): M1 devir ekranında denetim bitince eski durma nedeninin 'Denetim Tamam' ile bir an birlikte görünmesi, M2 2.5.2 ile yapılmış devrin SAKLI Devir Raporu'nda iç tablo adları, M3 Geri Al penceresinde yedeği alan kişinin kaybolması, M4 Devir Raporu'nda Stok Kodu olmayan ürünün iç kimliği. Eforun high. Yalnız HATA ararsın; ürün / test dosyasına dokunmazsın. Yanıtın Türkçe.

{ONCE}

KAPSAM (DURMA KURALI — yalnız bu fark ve onun komşuları): depo {ANA}; {AGAC} FARK: `git diff t253-d3b..t253-d3c -- . ':!docs'` (`client/assets/hof-devir.js` — denetim yoklaması ve ön izleme tazelemesi, Geri Al penceresinin yedek metni; `server/lib/devir/report.mjs` — Devir Raporu'nun stok satırı Kod hücresi ve saklı raporun okuma anında çevrilmesi; `server/routes/devir.mjs` — saklı raporun okunduğu yer (ekran / PDF / Excel) ve Geri Al ön bilgisinin yedek alanı; yeni test `test/devir-dz1-253.test.mjs` + fikstürü `test/fixtures/devir-dz1-252-sakli-rapor.json`; değişen uçtan uca `test/e2e/senaryo-p3a-devir-253.mjs` — CI listesine henüz EKLENMEDİ, K6). Bulgu bu farkın değiştirdiği davranışta ya da onu kullanan komşu yolda olmalı; P3a'nın ve öbür Dalga 0 paketlerinin farkın DIŞINDAKİ kodu dar kontrol A / B'de incelendi (yeniden inceleme).

KARAR METİNLERİ (AYNEN — tek düzeltme turunun girdisinden: dayanak, dört maddenin kaynak metni, baş mimar kararları K1–K6; kullanıcıya gösterildi, değiştirebilir):

{KARAR}

(K4'teki 'aşağıdaki betik' düzeltme turunun kaynaklarındaydı — sana verilmez: saklı raporu kendin GERÇEK 2.5.2 koduyla (t253-taban) üret.)

İLGİLİ D SATIRI (AYNEN — 2.5.3 iş listesi D):
{D_DZ1_0}

2.5.3'TE VERİLEN İLGİLİ KARAR (AYNEN — 2.5.3 iş listesi C; Devir Raporu kutusu):
{S_P3A_1}

{DEVIR_NEDEN}

BAŞ MİMAR YORUMLARI (değerlendir — karar metnine uyuyor mu; kullanıcıya gösterilir, değiştirebilir):
- (DZ1-a) K2 uygulaması: Stok Kodu olmayan ürünün Kod hücresi 'Stok' (kodlu ürün 'Stok · <kod>' aynen); gerekçe — programın öbür stok raporlarında kodsuz ürünün Stok Kodu hücresi BOŞ, ad yan sütunda; bu yüzden K2'nin 'öyle bir gösterim yoksa ürün adı' yedeğine geçilmedi, ad zaten Ad sütununda. K2'ye uyuyor mu — öbür stok raporlarını (Stok Durumu / Stok Listesi / Stok Değerleme / Dönem Stok Değeri) programda kendin açıp kodsuz ürünün gösterimini oku; aynı adlı iki kodsuz ürün Devir Raporu'nda ayırt edilebiliyor mu.
- (DZ1-b) Saklı rapor çevirisi YALNIZ şu biçimleri tanıyor: 'Hareketler' Kod hücresinde küçük harf + alt çizgili iç ad (rakamsız; ana oturum okudu: eşleme tablosunun 39 anahtarının hiçbirinde rakam / büyük harf yok), 'Modüller'de 'Stok · stock-<uuid>' ve 'Listeler'in iki bağ satırı etiketi. 2.5.0 / 2.5.1 / 2.5.2'nin GERÇEKTEN ürettiği kimlik ve tablo adlarının hepsi bu desenlere giriyor mu (eski sürümlerden göçle gelen, Excel / Sheets'ten yüklenen, kopyalanan ürünlerin kimlik biçimi — `git grep` ile programın kimlik üreticileri); eşleme tablosunda olmayan iç ad 'Diğer Kayıtlar' olur — saklı raporda böyle bir satır kalıyor mu; zaten Türkçe bir hücre yanlışlıkla çevriliyor mu.
- (DZ1-c) 'Listeler'in bağ satırlarının çevirisi yalnız saf işlev testinde sınandı (gerçek 2.5.2 devriyle üretilmiş saklı rapor fikstüründe bu satır yok) — gerçek 2.5.2 koduyla bağ satırı ÜRETEN bir devir kurgula (arşiv başvurusuna çevrilen ödeme / açık kaleme yönelen ödeme) ve yeni kodla oku.
- (DZ1-d) Uygulama yoklamasında (Devri Başlat / Devri Yenile / Devri Geri Al işi DURUNCA) ekran hâlâ tazelemeden ÖNCE çiziliyor, tazeleme bitince yeniden çiziliyor — M1'in kökü bu yolda kullanıcıya eski / eksik neden gösteriyor mu (bir an bile 'tamam' ile eski neden birlikte, ya da durma nedeni hiç görünmeden).
- (DZ1-e) Ön izleme tazelemesi okunamayınca (program yeniden başladı, bağlantı koptu) tamam biten denetimden sonra eski durma nedeni ekrandan düşürülüyor — sunucunun her yeni denemenin başında eski nedenleri sildiği varsayımına dayanıyor. Bu varsayım her yolda doğru mu; okunamayan ön izlemede GEÇERLİ bir neden de düşebilir mi (ders 4: okunamayan veri 'boş' değildir); tazeleme hiç dönmezse ekran 'sürüyor'da takılı kalıyor mu.
- (DZ1-f) Geri Al penceresi: yedeği alan kişi bildirgenin yapılandırılmış kişi alanından; kişi yoksa (otomatik yedek, eski sürümün yedeği, silinmiş / adı değişmiş kullanıcı) metin kişisiz kalıyor; ad tanınmayan yedekte sunucu başlığı. Kişi adında HTML özel karakteri (`<`, `"`, `&`) kaçışlı mı; sunucu ve tarayıcı FARKLI saat diliminde iken saat doğru mu (ders 13, 14; B 225).
- (DZ1-g) K1 'saklı veri DEĞİŞMEZ': okuma (ekran, PDF, Excel; yönetici ve Muhasebe rolü) saklı dosyayı yeniden yazmıyor mu (dosya özeti ve değiştirilme zamanı önce / sonra); yedekten geri yüklenen şirkette saklı rapor yine çevriliyor mu; ekran = PDF = Excel aynı satırlar (ders 11 — TOPLAM satırı dahil).

NE ARA (her biri için raporda bir satır: denendi / denenmedi + betik):
(a) M1 ZORLA: Denetle → duruyor (neden görünür) → nedeni düzelt → yeniden Denetle → 'Denetim Tamam': hiçbir anda 'Denetim Tamam' ile eski 'Devir Denetimi Tutmadı' nedeni birlikte görünmüyor mu — ön izleme yanıtı tarayıcıda istek yakalamayla GECİKTİRİLEREK (K5, ders 20; süre uzatma / yeniden deneme yok); tazeleme yanıtı hata / zaman aşımı; iki sekme ya da iki kullanıcı aynı devir ekranında; denetim sürerken başka adıma geçip geri dönme; eski kodda (t253-d3b) aynı betik kırmızı mı.
(b) M1 KOMŞULARI: ön izleme tazelemesini ve durma raporunu kullanan öbür yollar (`git grep` — tazeleme işlevi, durma raporu alanı, yoklama işlevleri): Devri Başlat durunca, Devri Yenile, Devri Geri Al sonrası ekran; ekranda görünen ile indirilen Devir Raporu (PDF / Excel) aynı nedeni mi taşıyor.
(c) M2 SAKLI RAPOR: GERÇEK 2.5.2 koduyla (t253-taban) şirket kur, işlem gir (API), devir yap → veri klasörünün kopyasını yeni kodla (t253-d3c) aç: ekran / PDF / Excel'de 'Hareketler' Kod sütununda iç ad kaldı mı (sayıyla); satır sayısı, sırası ve tutar hücreleri eski kodun (t253-d3b) aynı kopyada okuduğuyla BİREBİR mi (yalnız Kod / ad hücresi değişmeli); arşiv klasöründeki önceki raporlar (Devri Yenile ile oluşan eski rapor dosyaları) ve onların listesi; 2.5.2'de devredilmiş arşivin üstüne yeni kodla Devri Yenile.
(d) M2 ESKİ SÜRÜMLER: v2.5.1 (ve v2.5.0 — devir modülünün ilk sürümü) ile yapılmış devrin saklı raporu yeni kodla açılıyor mu, çevriliyor mu, eksik alanlı eski raporda hata veriyor mu (ekran / PDF / Excel).
(e) M3 GERİ AL: 'Dönülecek Yedek' metni — kişi adı geri geldi mi (sunucu başlığındaki kişiyle aynı mı); kişi yok / boş / çok uzun / özel karakterli ad; saat iki TZ'de doğru; ad tanınmayan yedek; iki şirket (öbür şirketin yedeği karışıyor mu).
(f) M4 STOK: kodlu / kodsuz / eksi stoklu / birden çok birimli ürün; 'Modüller' satırının Kod hücresi ekran / PDF / Excel'de; aynı adlı iki kodsuz ürün; saklı 2.5.2 raporunda kodsuz ürün (çeviri yalnız Kod hücresini mi değiştiriyor — ad ve tutar aynen mi).
(g) K1 SAKLI VERİ: her okuma yolundan sonra saklı dosyanın özeti ve değiştirilme zamanı aynı mı; yetkisiz kullanıcıya rapor açılmıyor mu (yetki DZ1'de değişmedi — yalnız çevirinin yetki denetiminden ÖNCE bir şey sızdırıp sızdırmadığına bak).
(h) K4 TEST VERİSİ: kalıcı testin saklı rapor fikstürü gerçek 2.5.2 kodunun ürettiği raporla aynı biçimde mi (kendin t253-taban ile üret, alan alan karşılaştır — iç ad listesi, stok satırı biçimi, başlık alanları); elle uydurulmuş ya da gerçek raporda olmayan bir biçim var mı.
(i) TESTLER: yeni / değişen testler eski kodda (t253-d3b) BEKLENEN NEDENLE kırmızı mı (ders 7, 38; eski kopyaya yalnız yeni test ve fikstür — ders 51); uçtan uca senaryonun yeni beklemesi zamanlamadan bağımsız mı (ders 20 — ön izleme yanıtı geciktirilince eski kodda düşüyor, yeni kodda geçiyor mu); pencere seçicisi (ders 39); ders 59 — 'hangi yanlış kod bu testi geçerdi?' (kendin yanıtla, gerekirse tek mutantla göster: ör. çeviriyi yalnız ekranda yapıp PDF / Excel'de yapmayan kod, kodsuz üründe Kod'u boş bırakan kod, kişiyi başlık metninden ayrıştıran kod).
(j) KOMŞULAR (ders 10): değişen işlevleri kullanan HER çağıran `git grep` ile (saklı rapor okuması, Devir Raporu üretimi ve stok satırı, Geri Al ön bilgisi, yedek adı / başlığı, ön izleme tazelemesi); YENİ kodla yapılan devrin Devir Raporu eski kodla (t253-d3b) aynı veride BİREBİR mi — kodlu ürünlerde hiç fark yok, kodsuz üründe yalnız Kod hücresi.
(k) DEVİR NEDEN DURDU: durma raporu ve son denetim nedeni ekranda VE Devir Raporu'nda dört alanla (ne oldu / neden duruyor / ne yapmalı / nereye gidilecek) — M1 değişikliğinden sonra hiçbir yolda neden KAYBOLMUYOR mu (tazeleme okunamayınca düşürülen neden dahil); birden çok neden birlikte.
NE ARA (genel): prensip §3 listesi — iki kişi aynı anda, yarıda kesilme, eski sürümden gelen veri, sıra değiştir, gün / ay / yıl dönümü ve saat dilimi (ders 13, 22).
{YONTEM}
{KESINTI}
{RAPOR}
"""

YASAK_SOZ = ('opus', 'sonnet', 'haiku', 'fable', 'claude-')
kucuk = METIN.lower()
for s in YASAK_SOZ:
    assert s not in kucuk.replace('claude/ajan', '').replace('claude.md', '').replace('claude <noreply', '').replace('claude.ai/code', '').replace('.claude/worktrees', '').replace('claude-session:', ''), f'yasak söz {s}'
# düzeltme ajanının dosyaları anılmaz (AYNEN alıntılanan D satırı BM-253-DZ1-0 girdi / görev metni / üretici adlarını anar — OKUMA listesi onları yasaklar; denetim o satır dışında)
_DENETLE = METIN.replace(D_DZ1_0, '')
assert METIN.count(D_DZ1_0) == 1
for r in ('dz1-rapor', 'dz1-istem', 'dz1-girdi', 'dz1-uret', '2.5.3-DEVAM/dz1', f'{KANIT_GUN}/dz1', 'dk-a-rapor', 'dk-b-rapor', 'yedek-ana/', 'ANA YANIT', 'BM-253-DZ1-R'):
    assert r not in _DENETLE, f'düzeltme ajanının / ana oturumun dosya adı ({r})'
for r in ('dz1-rapor', f'{KANIT_GUN}/dz1', 'yedek-ana/', 'BM-253-DZ1-R'):
    assert r not in METIN, f'rapor / kanıt adı ({r})'
yol = f'{CIKTI}/dk-{AD}-istem.txt'
open(yol, 'w', encoding='utf-8').write(METIN)
print(yol, len(METIN), 'karakter', METIN.count('\n') + 1, 'satır')
