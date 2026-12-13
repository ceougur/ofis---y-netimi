# -*- coding: utf-8 -*-
# 2.5.3 P2c DAR KONTROLÜ (dk-p2c) — görev metni dk-p2c-istem.txt, girdi dk-p2c-girdi.md (ajan 'dk-p2c', yedek dalı claude/ajan-253-dk-p2c).
# Prensip §3 / §9 iskeleti: fark (t253-p2b → t253-p2c = YALNIZ P2c düzeltme turu; kâhin dizini HARİÇ) + karar metinleri AYNEN (S-D4A8-2, S-P2-ESKI-B, BM-253-SORU-6,
# dar kontrol dk-p2'nin Y-1 / DÜŞÜK-2 / DÜŞÜK-3 bulguları ve ileti dökümü, ana oturumun bulgu kaydı BM-253-DKP2-R) + baş mimar yorumları ('değerlendir').
# VERİLMEZ (prensip §3): P2c ajanının görev metni / girdisi / raporu / kanıtı / yedek dalı; D BM-253-P2C-0 / P2C-R / P2C-YK; 2.5.3 iş listesi ve KAYIT.
# Ortak bölümler (ÖNCE / YÖNTEM / KESİNTİ / RAPOR) dk-p2 üreticisinin metninden alınır, yalnız ad ve taban değişir.
# Ana oturum, 13.12.2026. Kullanım: python3 -I docs/devir/2.5.3-DEVAM/dkp2c-uret.py
import os, subprocess
ANA = '/home/user/ofis---y-netimi'
DEVAM = 'docs/devir/2.5.3-DEVAM'
SP = '/root/destek-ortam'
KANIT_GUN = '2026-12-13'
AD = 'p2c'
DKP2_COMMIT = '8a7212582'
def git(*a):
    r = subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True)
    assert r.returncode == 0, ' '.join(a) + ': ' + r.stderr
    return r.stdout.strip()
UC = {'taban': '2b3282a3a', 'kucuk1': '72e090251', 'p2b': '5323a7d62', 'p2c': '81a708429'}
for ad, sha in UC.items():
    assert git('rev-parse', f't253-{ad}^{{commit}}').startswith(sha), f't253-{ad} beklenen {sha} değil'
assert git('rev-parse', 'origin/claude/ajan-253-p2c').startswith(UC['p2c']), 'p2c yedek dalı ucu değişmiş'
PROGRAM = {'server/lib/vat-carry.mjs', 'server/lib/devir/preflight.mjs'}
gercek = set(y for y in git('diff', '--name-only', 't253-p2b', 't253-p2c', '--', '.', ':!docs', ':!test').split('\n') if y)
assert gercek == PROGRAM, 'P2c program farkının yolları değişmiş: ' + ', '.join(sorted(gercek ^ PROGRAM))
TESTLER = sorted(y for y in git('diff', '--name-only', 't253-p2b', 't253-p2c', '--', 'test', ':!test/bagimsiz').split('\n') if y)

def satir(yol, bas, im):
    s = [l for l in open(f'{ANA}/{yol}', encoding='utf-8').read().split('\n') if l.startswith(bas)]
    assert len(s) == 1, f'{bas}: {len(s)} satır'
    assert im in s[0], (bas, im)
    return s[0]
def bolum(metin, bas, bitis):
    L = metin.split('\n')
    i = [k for k, s in enumerate(L) if s.startswith(bas)]
    assert len(i) == 1, (bas, len(i))
    j = next(k for k in range(i[0] + 1, len(L)) if L[k].startswith(bitis))
    return '\n'.join(L[i[0]:j]).strip()

KARAR = [satir('docs/2.5.2-IS-LISTESI.md', '- S-D4A8-2 (', 'B + C'),
         satir('docs/devir/2.5.3-IS-LISTESI.md', '- S-P2-ESKI-B (', '2.5.2'),
         satir('docs/devir/2.5.3-IS-LISTESI.md', '- BM-253-SORU-6 (', 'hepsinde önerin'),
         satir('docs/devir/2.5.3-IS-LISTESI.md', '- BM-253-DKP2-R (', 'YENİDEN ÜRETİLDİ')]
DK = git('show', f'{DKP2_COMMIT}:{DEVAM}/dk-p2-rapor.md')
Y1 = bolum(DK, '### Y-1 (YÜKSEK)', '### DÜŞÜK-1')
D2 = bolum(DK, '### DÜŞÜK-2', '### DÜŞÜK-3')
D3 = bolum(DK, '### DÜŞÜK-3', '## DEVİR NEDEN DURDU')
ILETI = bolum(DK, '## DEVİR NEDEN DURDU', '## NE ARA')
GIRDI = '\n'.join([
    f'# DAR KONTROL P2c — KARAR METİNLERİ VE KAPATILAN BULGU (AYNEN; üretici {DEVAM}/dkp2c-uret.py)', '',
    'Bu dosyadaki karar metinleri kullanıcıya gösterildi; dayanağın bunlar ve programın kendisi. §2–§5 önceki dar kontrolün (dk-p2) bulgusu ve dökümüdür — P2c bunları kapatmak için yapıldı.', '',
    '## 1. Kullanıcı kararları ve ana oturumun bulgu kaydı (docs/2.5.2-IS-LISTESI.md S-D4A8-2; docs/devir/2.5.3-IS-LISTESI.md S-P2-ESKI-B, BM-253-SORU-6, BM-253-DKP2-R)', '',
    '\n\n'.join(KARAR), '',
    f'## 2. Kapatılan bulgu Y-1 (dk-p2 raporu, commit {DKP2_COMMIT}; AYNEN)', '', Y1, '',
    '## 3. DÜŞÜK-2 (SONRAKİ SÜRÜME bırakıldı — P2c bunu DEĞİŞTİRMEMELİ; yıl içi S4 çifti bozulmamalı)', '', D2, '',
    '## 4. DÜŞÜK-3 (P2c\'de kapatıldı — DEVİR NEDEN DURDU)', '', D3, '',
    '## 5. dk-p2\'nin ileti dökümü (P2b kodundan; değişmemesi gereken cümleler için ölçü)', '', ILETI, ''])
# BM-253-DKP2-R (AYNEN) P2c turunun görev metni adını ve ana oturumun betik yolunu anar — OKUMA listesi onları yasaklar; öbür bölümlerde yok
_G = GIRDI.replace(KARAR[3], '')
for yasak in ('p2c-rapor', 'p2c-istem', 'p2c-girdi', 'BM-253-P2C-', 'yedek-ana/'):
    assert yasak not in _G, yasak

ONCE = ("ÖNCE oku: `CLAUDE.md` (anayasa, test kuralı, dersler 1–60 — özellikle 5, 6, 10, 13, 22, 43, 59, 60; Açık iş'teki 'DEVİR NEDEN DURDU' ürün kuralı; Verimlilik 'ÖZ "
        "ELEŞTİRİ'), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (TAMAMI — §3 senin kuralların), `docs/erp/MUHASEBELESTIRME-KURAL-KITABI.md` (KDV mahsubu, 190 / 191 / 360, devir — "
        f"gereken bölümler), karar metinleri dosyası `{DEVAM}/dk-{AD}-girdi.md` (TAMAMI). OKUMA (bağımsızlık — prensip §3; yalnız farkı, kararları ve programın kendisini kullan): "
        f"düzeltme ajanlarının ve öbür ajanların görev metinleri, girdileri, raporları ve üreticileri (`{DEVAM}/` altında HER dosya — bu görev metni, karar metinleri dosyan ve kendi "
        "rapor dosyan HARİÇ; `docs/devir/2.5.2-DEVAM/**`), 2.5.3 iş listesi ve KAYIT dosyası (`docs/devir/2.5.3-IS-LISTESI*.md` — gereken kararlar girdi dosyanda AYNEN), kâhin "
        "dizini (`test/bagimsiz/**`), kanıtlar (`docs/kanit/` altında bütün günler — farkı `':!docs'` ile al; KENDİ klasörün HARİÇ; YALNIZ dk-p2'nin betikleri izinli: "
        f"`git show {DKP2_COMMIT}:docs/kanit/{KANIT_GUN}/dk-p2/<ad>` — ortak.mjs, s2-uret-v252.mjs, s2-ac.mjs, s2b-ikinci-devir.mjs, s3-yil-siniri.mjs, s5-tek-hesap.mjs), ajanların "
        f"yedek dalları (`claude/ajan-253-*` — kendi dalın ve dk-p2'nin {DKP2_COMMIT}'i HARİÇ), ana oturumun kanıtı (yedek dalı `claude/ajan-253-ana`, `/root/destek-ortam/ana-*`), "
        "öbür ajanların klasörleri (`/root/destek-ortam/` altında kendi klasörünün DIŞINDAKİ her şey — `pw-1194`, `yuk-kilit.sh` ve kilitler kullanılır), çalışma ağaçları "
        "(`/home/user/ofis---y-netimi/.claude/worktrees/**` — kendi ağacın HARİÇ). Farktaki TEST dosyalarını ve fikstürleri OKURSUN — onlar incelemenin konusu; yorumlarındaki "
        "gerekçeyi kanıt sayma, davranışı programda kendin üret.")
AGAC = (f"kendi ağacında (worktree) `git checkout -q --detach t253-p2c` ve `git log --oneline -1` ile doğrula ({UC['p2c']}); FARKIN TABANI t253-p2b ({UC['p2b']} — P2 + P2b, "
        f"önceki dar kontrolün (dk-p2) incelediği kod); `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK).")
K = f'{SP}/dk-{AD}'
YONTEM = (f"YÖNTEM: prensip §3 — her bulgu GERÇEK programda betikle zorla üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; programın API'si; sahte saat `config.now` — ders 13), "
          "çıktıda sayı (KDV Mahsup Fişi listesi durumu, KDV Özeti satırları, yeniden mahsubun 191 / 360 tutarları, mizan 191 / 190 / 360, devir ön denetiminin durdurur / uyarı "
          f"listesi ve cümlesi) VE veri tabanındaki kayıt (ders 3). Eski kod AYRI kopyada DİSKTE: `git worktree add --detach {K}/eski t253-p2b`; 2.5.2 ile DEVREDİLMİŞ dosya "
          f"o sürümün GERÇEK koduyla API'den üretilir: `git worktree add --detach {K}/v252 t253-taban` (sonra yeni / eski kod AYNI veri klasörünün KOPYASIYLA açılır); her "
          f"kopyada `ln -s {ANA}/node_modules <kopya>/node_modules`; `git archive` KULLANMA; test geçici dosyaları `TMPDIR={K}/tmp`; not defterin `{K}/` (ders 23, 25, 54). "
          "İKİ SAAT DİLİMİ: `TZ=UTC` ve `TZ=Europe/Istanbul` (ders 22). /dev/shm KULLANILMAZ; ağır koşudan önce `free -g` ve `cat /proc/loadavg` — 2 GB'ın altı / yük 4'ün üstü ise "
          "bekle; öldürülen koşu BELİRSİZ (ders 2). Koşular `bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 <sn> <komut>`; 30 dakikayı aşacak koşu parçalara bölünür (kullanıcı "
          "02.12, AYNEN: \"kapsayıcı kopmasına önlem olarak sen ve ajanlar 30 dakikayı geçecek testleri bölerek yapın\"). Tam `npm test`, kâhin koşucuları, muhasebe sürücüsü, "
          "mutabakat / güvenilirlik, uçtan uca yığını ve farkın kendi testlerinin iki TZ / eski kod / mutant koşusu ANA OTURUMDA koşuldu ya da koşulacak — YENİDEN KOŞMA (CLAUDE.md ÖZ "
          "ELEŞTİRİ (3)); yalnız bir kuşkuyu sınayan ya da bulguyu zorla üreten DAR betik koş. HEDEF SÜRE ~1,5 saat (fark: 2 program dosyası, ~50 satır); 2,5 saati aşma; yetişmeyeni "
          "DENENMEYEN'e nedeniyle yaz. İLK YÜKSEK / ORTA bulguyu üretir üretmez rapor taslağına yaz + commit + yedek dalı. `pkill` / `killall` / joker `rm` YOK (ders 36). GIT_DIR / "
          "GIT_WORK_TREE VERME (ders 54). Disk 5 GB'ın altına düşmez.")
KESINTI = (f"KESİNTİYE KARŞI (kullanıcı 02.12.2026, AYNEN: \"ortam kopmasına karşı çalışacak ajanlar iş bitince hep yüklesin\"; 03.12.2026, AYNEN: \"oertam kopması tam bir baş "
           f"belası, bu yüzden ajanların biten işleri hemen kaydetmesi çok önemli değil mi\"): rapor taslağın `{DEVAM}/dk-{AD}-rapor.md`, betiklerin ve ham çıktıların "
           f"`docs/kanit/{KANIT_GUN}/dk-{AD}/` altında; HER bölüm / bulgu biter bitmez yalnız bu yolları commit et (`git add <yol>`; `-A` / `-u` / `commit -a` YOK — ders 44) ve kendi "
           f"yedek dalına gönder: `git push origin HEAD:refs/heads/claude/ajan-253-dk-{AD}` (ağ hatasında 2 / 4 / 8 / 16 sn bekleyip en çok 4 kez; zorlama YOK). Programın ve "
           "testlerin dosyalarına commit YOK; çalışma dalına, master'a ve etiketlere PUSH YOK. Taslakta 'SÜREN KOŞU' satırı. Kendi arka plan işin sürerken rapor vermeden BİTİRME "
           "(`timeout 580 tail --pid=<pid> -f /dev/null` ile ön planda bekle; `sleep`li döngü yok). Commit iletisi sonunda TAM olarak şu iki satır (model adı HİÇBİR yerde yazılmaz):\n"
           "  Co-Authored-By: Claude <noreply@anthropic.com>\n  Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og")
RAPOR = (f"RAPOR (son iletin; aynı zamanda `{DEVAM}/dk-{AD}-rapor.md`): EN BAŞTA üç cümlelik sonuç; her bulgu için sınıf (YÜKSEK / ORTA / DÜŞÜK — ölçü: mahsup fişine / KDV "
         "beyanına / 191 / 360'a / devire giden tutar ya da kullanıcının gördüğü para sayısı yanlış olabiliyorsa, devir haksız durabiliyor ya da durması gerekirken geçebiliyorsa "
         "YÜKSEK; dar / görünümse ORTA / DÜŞÜK — ÖZ ELEŞTİRİ (1)), madde (NE ARA harfi), dosya:satır, betik yolu + çıktı (sayılarla), kök neden, eski kodda (t253-p2b) durum "
         "(GERİLEME mi), en küçük düzeltme önerisi; KDV kuralı gerekiyorsa 'KULLANICIYA SORULMALI' (iki seçenek + öneri + sayılar; uç durumsa 'Uç durum böyle kalsın (BİLİNEN "
         "SINIR)'; ders 43 — kuralı sen koyma); NE ARA maddelerinin her biri için bir satır; BAŞ MİMAR YORUMLARI için değerlendirme; DOĞRULANMADI; DENENMEYEN; 'SONRAKİ SÜRÜME' "
         "(20.11 kuralı, AYNEN: \"yapılan işlerde döngüye girmeyelim detaylara boğulup, programı yada kullanıcıyı etkileyemem hususları 2.5.1 sürümüne bırakalım\" — 2.5.3'te de "
         "aynen; önerdiğin YENİ denetim / özellik de buraya). Bulgu yoksa açıkça 'YÜKSEK / ORTA YOK'. Okuduğun dosyaların listesi. Yedek dalının son commit'i "
         f"(`git ls-remote origin claude/ajan-253-dk-{AD}`).")
TEST_LISTESI = ', '.join(f'`{t}`' for t in TESTLER)
METIN = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL P2c incelemecisisin — 2.5.3'ün KDV devri düzeltme turu P2c: önceki dar kontrolün YÜKSEK bulgusu Y-1'i (2.5.2 ile devredilmiş dosyada açılıştaki dönem etiketli 191 artığı, önceki yılın MAHSUPSUZ ayının 191 hücresiyle netleşiyordu; girdi §2) ve devir iletisi netliğini (DÜŞÜK-3, §4) kapatmak için yapılan değişiklik. Görevin: bu farkın karar metinlerine uyup uymadığını, Y-1'i gerçekten kapatıp kapatmadığını ve YENİ hata (gerileme) getirip getirmediğini GERÇEK programda bulmak. Yalnız hata ararsın; kod YAZMAZSIN, düzeltmezsin.
{ONCE}

KAPSAM (DURMA KURALI — yalnız bu fark ve onun komşuları): depo {ANA}; {AGAC} FARK: `git diff t253-p2b..t253-p2c -- . ':!docs' ':!test/bagimsiz'` — program: `server/lib/vat-carry.mjs` (açılış artığının ölçüsü), `server/lib/devir/preflight.mjs` (devir ön denetiminin KDV iletileri); testler ve fikstürler: {TEST_LISTESI}.

KARAR METİNLERİ: `{DEVAM}/dk-{AD}-girdi.md` (AYNEN) — S-D4A8-2 = B (önceki yılların mahsupsuz ayları uyarır, açılışla devreder; 191 bakiyeleri aynı), S-P2-ESKI-B = A ve yanıtı BM-253-SORU-6 (2.5.2'nin taşıması geçerli sayılır; Ocak 'Mahsuptan Sonra Değişti' görünmez; Geri Al + yeniden mahsupta artık yine Ocak'a taşınır), ana oturumun bulgu kaydı BM-253-DKP2-R (beklenen: önceki yıl hücresi olan dosya, olmayanla aynı davranır — Ocak Etkin, yeniden mahsup 100; V1'de 191 +10, V2'de +80 yerinde), dk-p2'nin Y-1 / DÜŞÜK-2 / DÜŞÜK-3 bulguları ve ileti dökümü.

DEVİR NEDEN DURDU (ürün kuralı; kullanıcı 27.11.2026 11:39 UTC, AYNEN: "devir yapılırken bir sebeple duruyorya, nedenini kullanıcıya açıkça türkçe yazsın program, önerilerine ek olarak bunuda uygula."): devri durduran HER neden kullanıcıya açık Türkçe cümleyle yazılır — ne oldu (kayıt / cari / tutar / tarih), devir neden duruyor, ne yapmalı, nereye gidilecek; iç kod / İngilizce ileti yok; birden çok neden birlikte; Devir Raporu'nda da. Farkın değiştirdiği her cümleyi bu ölçüyle OKU (önce → sonra) ve programdan üret.

BAŞ MİMAR YORUMLARI (değerlendir — karar metnine uyuyor mu; kullanıcıya gösterilir, değiştirebilir):
- (P2c-a) ÖLÇÜ: dar kontrolün önerdiği ölçü (artık = yılın ilk mahsup fişinde SAKLI taşıma; girdi §2 'En küçük düzeltme önerisi') KULLANILMADI. Uygulanan ölçü: açılışın dönem etiketli 191 hücreleri dönem sırasıyla okunur; artı hücre önce bekleyen azalışı (yıl içi ya da yıl aşan S4 çifti) karşılar; karşılayacak azalışı kalmayan artı kısım önceki yılın mahsupsuz ayıdır ve artığa sayılmaz. Gerekçe (değişikliği yapanın beyanı — DOĞRULA): önerilen ölçü, ayın KENDİ alışı mahsuptan sonra iptal edildiğinde Ocak azalışını Şubat'a taşımıyor (S4 = A'ya aykırı) ve Geri Al'dan sonra etkin fiş kalmadığı için çalışmıyor. Bu ölçü S-P2-ESKI-B = A ve S-D4A8-2 = B'nin metnine HER veride uyuyor mu? Özellikle: önceki yılda net EKSİ mahsupsuz ay, azalışla onu karşılayan 2.5.2 mahsubu ARASINDA mahsupsuz artı ay, iki ve daha fazla önceki yıl, yıl aşan S4 çifti + mahsupsuz ay birlikte, birden fazla 2.5.2 artığı. Beyana göre ilk ikisi 'bilinen sınır' (P2b'de de var) — bu durumların gerçek programdaki sayısını üret; kullanıcının günlük akışında (eski müşterinin 2.4.x'ten beri mahsupsuz geçmişi) ne kadar olası? YÜKSEK mi DÜŞÜK mü — sınıflandır.
- (P2c-b) TEK HESAP: artığın bütün okuyucuları (KDV Mahsup Fişi listesi, ön izleme, yeniden mahsup, KDV Özeti ve zinciri, devir ön denetimi, devir planı, ikinci devir) aynı veride aynı sayıyı mı gösteriyor — V1 ve V2'de yan yana koy.
- (P2c-c) İLETİ (madde 2): İndirilecek KDV kayıt girilmeden 'arttığında' yeni cümle: '… bu aya ya da aynı yılın önceki aylarına KDV'li kayıt girildi ya da değişti (bu ayın İndirilecek KDV'si önceki ayların mahsubundan sonra girilen azalışları da içerir): İndirilecek KDV eksi 20,00 TL iken 0,00 TL oldu (20,00 TL arttı).' DEVİR NEDEN DURDU ölçüsüyle açık mı; 'eksi 20,00 TL' biçimi programın başka iletileriyle tutarlı mı; bu cümle hangi gerçek akışta çıkar (zorla üret)?
- (P2c-d) DÜŞÜK-3 cümleleri (yıl sayısıyla K−1 nedeni; Aralık dışı azalışın 'mahsup bu kayıttan önce yapıldığı için düşülmedi, yeniden mahsupta düşülür') — yıl sayıları her durumda doğru yıl mı (K−2, geç devir — bugün K+2. yıl, iki saat dilimi)?
- (P2c-e) GERİLEME: dk-p2'nin ileti dökümündeki (girdi §5) cümleler ve P2 / P2b'nin davranışı (K−1 / K−2 ret, ayrı satır, yıl içi S4) bu farkla DEĞİŞMEDİ mi — yalnız madde 2 / 3 cümleleri değişmeli.

NE ARA (her biri için raporda bir satır: denendi / denenmedi + betik):
(a) Y-1 KAPANDI MI: dk-p2'nin V0 / V1 / V2 verisi (v2.5.2'nin gerçek koduyla) yeni kodla — liste, KDV Özeti, Geri Al → ön izleme, yeniden mahsup, mizan 191 / 360, ikinci devir (bugün 05.02.2028); iki saat dilimi.
(b) ÖLÇÜNÜN KENARLARI (P2c-a): yukarıdaki kenar durumların her biri 2.5.2'nin gerçek koduyla kurulur, yeni ve eski (t253-p2b) kodla açılır; beklenen kararlardan (devirsiz eşle karşılaştır: aynı veri devirsiz — yeniden mahsup ödenecek ve 360 devirli = devirsiz mi).
(c) 2.5.3'ün KENDİ devri (açılışta dönem etiketli artık doğmaz): aynı veride davranış eski kodla aynı mı (ölçü değişikliği 2.5.3 devrine sızmamalı).
(d) İLETİLER (P2c-c, P2c-d, P2c-e) ve Devir Raporu'ndaki aynı neden.
(e) KOMŞULAR (ders 10): `git grep vatOpeningResidue` ve değişen ön denetim işlevlerinin BÜTÜN çağıranları; Vergi Ödemesi, Mizan, Bilanço / Gelir Tablosu 191 / 360 — devirli dosyada eski kodla fark yalnız beklenen yerde mi.
(f) TESTLER: yeni test ve fikstürler (V1–V4) eski kodda (t253-p2b) BEKLENEN NEDENLE kırmızı mı (ders 7, 38, 51); ders 59 — kabul sayıları olası yanlış yolların (bütün hücreleri netleştiren, yalnız K yılı hücreleri, fişin saklı taşıması, artığı hiç saymayan) her birinde FARKLI mı; fikstür v2.5.2'nin gerçek koduyla mı üretilmiş (üreticisini oku, bir kipini kendin yeniden üret ve karşılaştır).
NE ARA (genel): prensip §3 listesi — eski sürümden gelen veri, sıra değiştir (Geri Al önce / ikinci devir önce), sil + aynı ayı yeniden mahsup et, iki kişi aynı anda, yıl dönümü.
{YONTEM}
{KESINTI}
{RAPOR}
"""
YASAK_SOZ = ('opus', 'sonnet', 'haiku', 'fable', 'claude-')
for metin in (METIN, GIRDI):
    kucuk = metin.lower()
    for s in YASAK_SOZ:
        assert s not in kucuk.replace('claude/ajan', '').replace('claude.md', '').replace('claude <noreply', '').replace('claude.ai/code', '').replace('.claude/worktrees', '').replace('claude-session:', ''), f'yasak söz {s}'
_D = METIN.replace(f'dk-{AD}-', 'dk-?-')
for r in ('p2c-rapor', 'p2c-istem', 'p2c-girdi', 'BM-253-P2C-', 'yedek-ana/', 'ANA YANIT'):
    assert r not in _D, f'düzeltme ajanının / ana oturumun işareti ({r})'
for ad, m in ((f'dk-{AD}-girdi.md', GIRDI), (f'dk-{AD}-istem.txt', METIN)):
    yol = f'{ANA}/{DEVAM}/{ad}'
    open(yol, 'w', encoding='utf-8').write(m)
    print(yol, len(m), 'karakter', m.count('\n') + 1, 'satır')
