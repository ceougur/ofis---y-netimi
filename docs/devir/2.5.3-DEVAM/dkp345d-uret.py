# -*- coding: utf-8 -*-
# 2.5.3 P345d DAR KONTROLÜ (dk-p345d) — görev metni dk-p345d-istem.txt, girdi dk-p345d-girdi.md (ajan 'dk-p345d', yedek dalı claude/ajan-253-dk-p345d).
# Prensip §3 / §9 iskeleti: fark (t253-p345c → t253-p345d; kâhin dizini ve belgeler HARİÇ) + karar metinleri AYNEN + dk-p345c'nin dört bulgusu + S-DKP345C-FREN / S-DKP345C-1 / S-P345D-1 = A + baş mimar yorumları ('değerlendir').
# VERİLMEZ (prensip §3): düzeltme ajanının görev metni / girdisi / raporu / kanıtı; önceki dar kontrolün raporu (bulgu metni girdide AYNEN, ana oturumun kaydı olarak); D BM-253-*; 2.5.3 iş listesi ve KAYIT.
# Ana oturum, 17.12.2026. Kullanım: python3 -I docs/devir/2.5.3-DEVAM/dkp345d-uret.py
import os, subprocess
ANA = '/home/user/ofis---y-netimi'
DEVAM = 'docs/devir/2.5.3-DEVAM'
SP = '/root/destek-ortam'
KANIT_GUN = '2026-12-17'
AD = 'p345d'
G = {"__name__": "girdi"}
exec(open(os.path.join(ANA, DEVAM, "girdi-uret.py"), encoding="utf-8").read(), G)
L, P = G["L"], G["P"]
def git(*a):
    r = subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True)
    assert r.returncode == 0, ' '.join(a) + ': ' + r.stderr
    return r.stdout.strip()
UC = {'p345c': 'd9d8a93c7', 'p345d': '18d883ebd'}
for ad, sha in UC.items():
    assert git('rev-parse', f't253-{ad}^{{commit}}').startswith(sha), f't253-{ad} beklenen {sha} değil'
PROGRAM = set(y for y in git('diff', '--name-only', 't253-p345c', 't253-p345d', '--', 'server', 'client').split('\n') if y)
TESTLER = sorted(y for y in git('diff', '--name-only', 't253-p345c', 't253-p345d', '--', 'test', ':!test/bagimsiz').split('\n') if y)
assert PROGRAM == {'server/lib/obligation-queue.mjs', 'server/lib/devir/plan.mjs', 'server/lib/receivable-aging.mjs', 'server/lib/general-ledger.mjs', 'server/routes/accounts.mjs'}, PROGRAM
assert TESTLER == ['test/devir-p4a-yaslandirma-253.test.mjs'], TESTLER
assert "S-BRLD-2" in L[236 - 1] and L[362 - 1].startswith("- S-BRLD-2") and L[869 - 1].startswith("- BM-SORU-46")
assert P[278 - 1].startswith("**P4a") and P[456 - 1].startswith("**F-4") and P[307 - 1].startswith("| **P3b**") and P[542 - 1].startswith("- Kilit iletilerinin (P3b)")
def blok(baslik, satirlar, kaynak):
    return [f'### {baslik}', '\n\n'.join(kaynak[n - 1] for n in satirlar), '']
RAP = git('show', '050fb73ca:docs/devir/2.5.3-DEVAM/dk-p345c-rapor.md').split('\n')  # dk-p345c raporu (yedek dalı ucu), bulgu bölümleri AYNEN
def _bolum(bas, bitis):
    a = [k for k, s in enumerate(RAP) if s.startswith(bas)]
    assert len(a) == 1, bas
    b = next(k for k in range(a[0] + 1, len(RAP)) if RAP[k].startswith(bitis))
    return '\n'.join(l for l in RAP[a[0]:b] if not l.startswith('- Betik:')).strip()
BUL = '\n\n'.join([_bolum('## BULGU YÜKSEK-1', '## BULGU YÜKSEK-2'), _bolum('## BULGU YÜKSEK-2', '## BULGU ORTA-1'),
                   _bolum('## BULGU ORTA-1', '## BULGU ORTA-2'), _bolum('## BULGU ORTA-2', '## NE ARA'), _bolum('## DERS 59', '## BAŞ MİMAR YORUMLARI')])
L253 = open(os.path.join(ANA, 'docs/devir/2.5.3-IS-LISTESI.md'), encoding='utf-8').read().split('\n')
def _tek(bas):
    s = [x for x in L253 if x.startswith(bas)]
    assert len(s) == 1, bas
    return s[0]
SORULAR = [_tek('- S-DKP345C-FREN '), _tek('- S-DKP345C-1 '), _tek('- S-P345D-1 '), _tek('- S-DKP345B-1 ').replace(' — D BM-253-DKP345B-R', '')]
SORULAR[2] = SORULAR[2].replace("devirsiz dosyanın ikinci devir planının 2027 ekranından farklı dağıtması dk-p345d'ye baş mimar yorumu olarak verilir, ayrı bulgu;", "devirsiz dosyanın ikinci devir planının 2027 ekranından farklı dağıtması ayrı incelenir;")
YU = ("ANA OTURUM YENİDEN ÜRETTİ (17.12.2026; dar kontrolün senaryo-1 / senaryo-5 betikleri, t253-p345c ve t253-p345b, TZ=UTC ve Europe/Istanbul; iki TZ aynı): R9 devirsiz VG 600 · 31–60 1.000, "
      "Gecikmiş 400, kart 1.400 / 600; yeni devirli VG 1.000 · 31–60 600, Gecikmiş 0, kart 1.000 / 1.000. R6 devirsiz VG 1.000 · 90+ 800, Gecikmiş 0, kart 1.200 / 1.800; devirli Gecikmiş "
      "200. X2 devirsiz 61–90 500 · 90+ 1.000; devirli 61–90 1.000 · 90+ 500. R7 devirli 'Tahsil Edilecek Borç 300'. R8 kart devirsiz 800 / 1.200, devirli 1.000 / 1.000.")
KARAR_DOSYA = ("BAŞ MİMAR KARARI (17.12.2026; kullanıcıya gösterildi, değiştirebilir): düzeltme iki dosyaya daha dokundu ve ikisi kabul edildi — (1) genel defterin devir kimliği ayrıştırması yeni "
               "parça kimliği biçimini (kart payı ':<n>t.<taksit kimliği>'; fatura payı 'k', faturasız pay 'f' aynen) tanıyor, yoksa devir 'Devir Denetimi Tutmadı' ile duruyordu; (2) cari "
               "ekranının vade kalemi okuyucusu devrin kart parçasını atlıyor (parça kartın taksitinde gösterildiği için). Parça kimliği biçimi önceki turda yayımlanmamıştı; 2.5.2 ile "
               "devredilmiş dosyanın eksiz satırı aynen; göç yok.")
GIRDI = '\n'.join(
    [f'# DAR KONTROL P345d — KARAR METİNLERİ VE BULGU KAYDI (AYNEN; üretici {DEVAM}/dkp345d-uret.py)', '',
     'Karar metinleri kullanıcıya gösterildi; dayanağın bunlar ve programın kendisi. Kaynaklar: docs/2.5.2-IS-LISTESI.md (L satır no), docs/devir/2.5.3-PLAN-TASLAK.md (plan satır no).', '',
     '## A. Bu turun konusu — önceki dar kontrolün (dk-p345c) dört bulgusu ve ders 59 notu (AYNEN; ana oturum yeniden üretti)', '', BUL, '', YU, '',
     '## B. Kullanıcı kararları (sorular ve yanıtlar; AYNEN)', '', *[x + '\n' for x in SORULAR], KARAR_DOSYA, '',
     '## C. Önceki turların kararları (bağlam; DEĞİŞMEZ)', '']
    + blok('Plan — P4a ve F-4 (plan 278–283, 456–466)', list(range(278, 284)) + list(range(456, 467)), P)
    + blok('İş listesi B 236 ve kararlar S-BRLD-2 / BM-SORU-46 (F-4 = A) (L 236, 362, 869)', [236, 362, 869], L))
for yasak in ('p345d-rapor', 'p345d-istem', 'p345d-girdi', '/p345d-uret', 'BM-253-', 'yedek-ana/', 'docs/kanit/2026-12-17/p345d'):
    assert yasak not in GIRDI, yasak
ONCE = ("ÖNCE oku: `CLAUDE.md` (anayasa, test kuralı, dersler 1–60 — özellikle 5, 6, 10, 13, 22, 43, 57, 59, 60; Açık iş'teki 'DEVİR NEDEN DURDU' ürün kuralı; Verimlilik 'ÖZ "
        "ELEŞTİRİ'), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (TAMAMI — §3 senin kuralların), "
        f"karar metinleri dosyası `{DEVAM}/dk-{AD}-girdi.md` (TAMAMI). OKUMA (bağımsızlık — prensip §3; yalnız farkı, kararları ve programın kendisini kullan): düzeltme ajanlarının, "
        f"önceki dar kontrollerin ve öbür ajanların görev metinleri, girdileri, raporları ve üreticileri (`{DEVAM}/` altında HER dosya — bu görev metni, karar metinleri dosyan ve kendi rapor dosyan HARİÇ; "
        "`docs/devir/2.5.2-DEVAM/**`), 2.5.3 iş listesi ve KAYIT dosyası (`docs/devir/2.5.3-IS-LISTESI*.md`), kâhin dizini (`test/bagimsiz/**`), kanıtlar (`docs/kanit/` altında "
        "bütün günler — farkı `':!docs'` ile al; KENDİ klasörün HARİÇ), ajanların yedek dalları (`claude/ajan-253-*` — kendi dalın HARİÇ), ana oturumun kanıtı (yedek dalı "
        "`claude/ajan-253-ana`, `/root/destek-ortam/ana-*`), öbür ajanların klasörleri (`/root/destek-ortam/` altında kendi klasörünün DIŞINDAKİ her şey — `pw-1194`, `yuk-kilit.sh` "
        "ve kilitler kullanılır), çalışma ağaçları (`/home/user/ofis---y-netimi/.claude/worktrees/**` — kendi ağacın HARİÇ). Farktaki TEST dosyalarını OKURSUN — onlar incelemenin "
        "konusu; yorumlarındaki gerekçeyi kanıt sayma, davranışı programda kendin üret.")
AGAC = (f"kendi ağacında (worktree) `git checkout -q --detach t253-p345d` ve `git log --oneline -1` ile doğrula ({UC['p345d']}); FARKIN TABANI t253-p345c ({UC['p345c']}); "
        f"`ln -s {ANA}/node_modules node_modules` (`npm ci` YOK). Tarayıcı: `PLAYWRIGHT_BROWSERS_PATH={SP}/pw-1194` (`playwright install` YOK).")
K = f'{SP}/dk-{AD}'
YONTEM = (f"YÖNTEM: prensip §3 — her bulgu GERÇEK programda betikle zorla üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; programın API'si ve gerektiğinde ekran; sahte saat "
          "`config.now` — ders 13), çıktıda sayı (yaşlandırma dilimleri, Faturasız Alacak, 120 / 128 / 129 / 590 / 591 / 570, devrin durdurur / uyarı listesi ve cümlesi, kilit "
          f"reddinin yanıt kodu + gövdesi) VE veri tabanındaki kayıt (ders 3). Eski kod AYRI kopyada DİSKTE: `git worktree add --detach {K}/eski t253-p345c`; 2.5.2 ile "
          f"devredilmiş dosya gerekiyorsa o sürümün GERÇEK koduyla API'den: `git worktree add --detach {K}/v252 v2.5.2`; her kopyada `ln -s {ANA}/node_modules <kopya>/node_modules`; "
          f"`git archive` KULLANMA; geçici dosyalar `TMPDIR={K}/tmp`; not defterin `{K}/` (ders 23, 25, 54). İKİ SAAT DİLİMİ: `TZ=UTC` ve `TZ=Europe/Istanbul` (ders 22). "
          "/dev/shm KULLANILMAZ; ağır koşudan önce `free -g` ve `cat /proc/loadavg` — 2 GB'ın altı / yük 4'ün üstü ise bekle; öldürülen koşu BELİRSİZ (ders 2). Koşular `bash "
          "/root/destek-ortam/yuk-kilit.sh timeout -k 5 <sn> <komut>`; 30 dakikayı aşacak koşu parçalara bölünür (kullanıcı 02.12, AYNEN: \"kapsayıcı kopmasına önlem olarak sen ve "
          "ajanlar 30 dakikayı geçecek testleri bölerek yapın\"). Tam `npm test`, kâhin koşucuları, mutabakat / güvenilirlik, uçtan uca yığını ve farkın kendi testlerinin iki TZ / eski "
          "kod koşusu ANA OTURUMDA koşuldu ya da koşuluyor — YENİDEN KOŞMA (CLAUDE.md ÖZ ELEŞTİRİ (3)); yalnız bir kuşkuyu sınayan ya da bulguyu zorla üreten DAR betik koş. HEDEF "
          "SÜRE ~1 saat (program farkı ~140 satır, 5 dosya — borç sırası, yaşlandırma, devir planı); 2 saati aşma; yetişmeyeni DENENMEYEN'e nedeniyle yaz. İLK YÜKSEK / ORTA bulguyu üretir üretmez rapor taslağına yaz + "
          "commit + yedek dalı. `pkill` / `killall` / joker `rm` YOK (ders 36). GIT_DIR / GIT_WORK_TREE VERME (ders 54). Disk 5 GB'ın altına düşmez.")
KESINTI = (f"KESİNTİYE KARŞI (kullanıcı 02.12.2026, AYNEN: \"ortam kopmasına karşı çalışacak ajanlar iş bitince hep yüklesin\"; 03.12.2026, AYNEN: \"oertam kopması tam bir baş "
           f"belası, bu yüzden ajanların biten işleri hemen kaydetmesi çok önemli değil mi\"): rapor taslağın `{DEVAM}/dk-{AD}-rapor.md`, betiklerin ve ham çıktıların "
           f"`docs/kanit/{KANIT_GUN}/dk-{AD}/` altında; HER bölüm / bulgu biter bitmez yalnız bu yolları commit et (`git add <yol>`; `-A` / `-u` / `commit -a` YOK — ders 44) ve kendi "
           f"yedek dalına gönder: `git push origin HEAD:refs/heads/claude/ajan-253-dk-{AD}` (ağ hatasında 2 / 4 / 8 / 16 sn bekleyip en çok 4 kez; zorlama YOK). Programın ve "
           "testlerin dosyalarına commit YOK; çalışma dalına, master'a ve etiketlere PUSH YOK. Taslakta 'SÜREN KOŞU' satırı. Kendi arka plan işin sürerken rapor vermeden BİTİRME "
           "(`timeout 580 tail --pid=<pid> -f /dev/null` ile ön planda bekle; `sleep`li döngü yok). Commit iletisi sonunda TAM olarak şu iki satır (model adı HİÇBİR yerde yazılmaz):\n"
           "  Co-Authored-By: Claude <noreply@anthropic.com>\n  Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og")
RAPOR = (f"RAPOR (son iletin; aynı zamanda `{DEVAM}/dk-{AD}-rapor.md`): EN BAŞTA üç cümlelik sonuç; her bulgu için sınıf (YÜKSEK / ORTA / DÜŞÜK — ölçü: kullanıcının gördüğü para "
         "sayısı, defter, devir tutarı yanlış olabiliyorsa, devir haksız durabiliyor ya da durması gerekirken geçebiliyorsa, kilit gereken kaydı geçirebiliyor / gerekmeyeni "
         "reddedebiliyorsa YÜKSEK; dar / görünüm / ileti netliği ORTA / DÜŞÜK — ÖZ ELEŞTİRİ (1)), konu (1 / 2), madde (NE ARA harfi), dosya:satır, betik yolu + çıktı "
         "(sayılarla), kök neden, eski kodda (t253-p345c) durum (GERİLEME mi), en küçük düzeltme önerisi; para / defter kuralı gerekiyorsa 'KULLANICIYA SORULMALI' (iki seçenek + "
         "öneri + sayılar; uç durumsa 'Uç durum böyle kalsın (BİLİNEN SINIR)'; ders 43 — kuralı sen koyma); NE ARA maddelerinin her biri için bir satır; BAŞ MİMAR YORUMLARI için "
         "değerlendirme; DOĞRULANMADI; DENENMEYEN; 'SONRAKİ SÜRÜME' (20.11 kuralı, AYNEN: \"yapılan işlerde döngüye girmeyelim detaylara boğulup, programı yada kullanıcıyı etkileyemem "
         "hususları 2.5.1 sürümüne bırakalım\" — 2.5.3'te de aynen; önerdiğin YENİ denetim / özellik de buraya). Bulgu yoksa açıkça 'YÜKSEK / ORTA YOK'. Okuduğun dosyaların listesi. "
         f"Yedek dalının son commit'i (`git ls-remote origin claude/ajan-253-dk-{AD}`).")
TEST_LISTESI = ', '.join(f'`{t}`' for t in TESTLER)
PROG_LISTESI = ', '.join(f'`{t}`' for t in sorted(PROGRAM))
METIN = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL P345d incelemecisisin — 2.5.3'ün borç sırası düzeltme turu (PARA ÇEKİRDEĞİ; bu ailede ÜÇÜNCÜ tur — önceki iki dar kontrol gerileme buldu): önceki dar kontrolün dört bulgusu (girdi §A: YÜKSEK-1 fatura payının parçası karta eşleniyordu; YÜKSEK-2 'Hangi Taksite' bağlı tahsilatın artanı; ORTA-1 parçanın şüphesiz kalanının adı; ORTA-2 Taksit Kartları) ve kullanıcının kararları (girdi §B: S-DKP345C-1 = A Taksit Kartları devirsiz gibi; S-P345D-1 = A ikinci devir yılın ekranlarını izler). Görevin: bu farkın karar metinlerine uyup uymadığını ve YENİ hata (gerileme) getirip getirmediğini GERÇEK programda bulmak. Yalnız hata ararsın; kod YAZMAZSIN, düzeltmezsin.
{ONCE}

KAPSAM (DURMA KURALI — yalnız bu fark ve onun komşuları): depo {ANA}; {AGAC} FARK: `git diff t253-p345c..t253-p345d -- . ':!docs' ':!test/bagimsiz'` — program: {PROG_LISTESI}; testler: {TEST_LISTESI}. Önceki dar kontrolün betikleri (senaryo-1 … 5, ozet.py) yedek dalında: `git show 050fb73ca:docs/kanit/2026-12-17/dk-p345c/<dosya>` — kopyalayıp kullanabilirsin; kendi verini de kur (yalnız önceki verilerle yetinme).

KARAR METİNLERİ: `{DEVAM}/dk-{AD}-girdi.md` (AYNEN).

DEVİR NEDEN DURDU (ürün kuralı; kullanıcı 27.11.2026 11:39 UTC, AYNEN: "devir yapılırken bir sebeple duruyorya, nedenini kullanıcıya açıkça türkçe yazsın program, önerilerine ek olarak bunuda uygula."): devri durduran HER neden kullanıcıya açık Türkçe cümleyle yazılır — ne oldu, neden duruyor, ne yapmalı, nereye gidilecek; iç kod / İngilizce ileti yok. Bu fark genel defterin devir kimliği ayrıştırmasına dokunuyor — devir ön denetimi, devir, Devri Yenile, Geri Al ve ikinci devirde devrin durup durmadığını ve cümleleri OKU.

BAŞ MİMAR YORUMLARI (değerlendir — karar metnine uyuyor mu; kullanıcıya gösterilir, değiştirebilir):
- (1) Parça kimliği biçimi değişti (kart payı ':<n>t.<taksit kimliği>'). Bunu okuyan HER yol (genel defter ayrıştırması, devir planı, plan okuyucusu, Devri Yenile, Geri Al, ikinci devir, Devir Raporu PDF / Excel, şüpheli kalem bağı, 128 / 129 kapaması) yeni ve 2.5.2 biçimini doğru okuyor mu? Taksit kartı silinir / taksit kimliği değişir / taksit bölünürse ne oluyor?
- (2) Cari ekranının vade kalemi okuyucusu devrin kart parçasını atlıyor: cari kartında Gecikmiş, vade listesi, Tahsil Et yönlendirmesi, WhatsApp / taksit hatırlatmasının eleme listesi devirsizle aynı mı; parça hiç gösterilmeden kayboluyor mu (kartın taksiti yoksa, kart silinmişse)?
- (3) Taksit Kartları devirsiz gibi: K'den sonra hiç işlem yokken şüpheliye alınmış taksit artık 'Gecikti' ve Ödenen 0 / Kalan 2.000 (önceden 'Ödendi' 1.000 / 1.000). Kartın tahsilat formu ('Hangi Taksite' listesi ve taksitin kalanı), Geciken Taksitler, Vade Takip ve tahsilat girilince oluşan bağ devirsizle aynı mı; kullanıcı 128'e alınmış taksite 'Hangi Taksite' ile tahsilat girebiliyor ve bu doğru kapanıyor mu?
- (4) S-P345D-1 = A: ikinci devirde 2. taksit 600 ve fatura kalanı 400 ayrı açık kalem. Devirsiz dosyanın TEK devrinin planı (2. taksit 1.000, fatura kalanı Borç Toplamı içinde) 2027 ekranından farklı dağıtıyor — bu farkla ilgisi var mı, gerileme mi, kullanıcıya görünen sayı (Devir Raporu, yeni yıl yaşlandırması) ne? Yalnız bu farkla ilgisi varsa bulgu; yoksa 'ÖNCEDEN VAR' diye yaz.
- (5) Önceki dar kontrolün 'önceden var' sınıfı: devirli dosyada K öncesi fatura kalemi Nakit Akış / takvimde 'account' kaynağıyla ('Tahsil Edilecek Borç' ya da adsız 'Satış faturası') — bu farkla değişti mi (R5, R9, RA, X1, X3)?
- (6) Düzeltmenin kendi notu: yaşlandırmada kuyruk kalanı yolu, ancak fatura payı parçası kısmen kapanıp ondan eski açık kalem varken iş görüyor; test verisinde böyle bir durum yok. Bu veri kurulabilir mi, kurulunca devirli = devirsiz mi?

NE ARA (her biri için raporda bir satır: denendi / denenmedi + betik):
(a) Dört bulgunun kabulü ve kenarları iki saat diliminde, eski kodla (t253-p345c) karşılaştırmalı: aynı vadeli iki kart + fatura, iki kartta tutulmayan pay (çapraz eşleme), kart + Borç Yaz + fatura, bağlı tahsilat parçadan büyük / küçük / tam, iade, karşılıksız çekle ödenmiş kart tahsilatı (eksi havuz), tahsilat silme / düzenleme, kısmen şüpheli + kısmen ödenmiş taksit.
(b) KİLİT VE KAYIT BAĞI: Dönem Kilidi altındaki tahsilatın düzenlenmesi / silinmesi, bağlı tahsilat sınırı — reddedilmesi gereken işlem geçiyor ya da geçmesi gereken reddediliyor mu (yanıt kodu + gövde + veri tabanı).
(c) KOMŞULAR (ders 10, 60): değişen fonksiyonların bütün çağıranları (`git grep`) — Alacak Yaşlandırma, Nakit Akış, Vade Takip / takvim, Geciken Taksitler, Taksit Kartları, cari kartı, Ekstre, Cari Mizanı, mobil özet, Devir Raporu, Devri Yenile, Geri Al, ikinci devir, 2.5.2 ile devredilmiş dosya, devirsiz dosya (eski = yeni olmalı).
(d) TESTLER: farkın testleri eski kodda (t253-p345c) BEKLENEN NEDENLE kırmızı mı (ders 7, 38); ders 59 — kabul sayıları olası yanlış yolların (parçayı yalnız vadeyle eşle, 'Hangi Taksite'yi yok say, artanı kapanmış taksite yaz, kartta parçaya giden tahsilatı gösterme, parçayı her zaman öne al) her birinde FARKLI mı; ayırt edemeyen yanlış yolu yaz.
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
for r in ('p345d-rapor', 'p345d-istem', 'p345d-girdi', 'BM-253-', 'yedek-ana/', 'ANA YANIT'):
    assert r not in _D, f'düzeltme ajanının / ana oturumun işareti ({r})'
for ad, m in ((f'dk-{AD}-girdi.md', GIRDI), (f'dk-{AD}-istem.txt', METIN)):
    yol = f'{ANA}/{DEVAM}/{ad}'
    open(yol, 'w', encoding='utf-8').write(m)
    print(yol, len(m), 'karakter', m.count('\n') + 1, 'satır')
