# -*- coding: utf-8 -*-
# 2.5.3 P345e DAR KONTROLÜ (dk-p345e) — görev metni dk-p345e-istem.txt, girdi dk-p345e-girdi.md (ajan 'dk-p345e', yedek dalı claude/ajan-253-dk-p345e).
# Prensip §3 / §9 iskeleti: fark (t253-p345d → t253-p345e; kâhin dizini ve belgeler HARİÇ) + karar metinleri AYNEN + dk-p345d'nin üç bulgusu (ana oturumun yeniden üretimiyle) + kullanıcı kararları + baş mimar yorumları ('değerlendir').
# VERİLMEZ (prensip §3): düzeltme ajanının görev metni / girdisi / raporu / kanıtı; D BM-253-*; 2.5.3 iş listesi ve KAYIT.
# Ana oturum, 17.12.2026. Kullanım: python3 -I docs/devir/2.5.3-DEVAM/dkp345e-uret.py
import os, re, subprocess
ANA = '/home/user/ofis---y-netimi'
DEVAM = 'docs/devir/2.5.3-DEVAM'
SP = '/root/destek-ortam'
KANIT_GUN = '2026-12-17'
AD = 'p345e'
G = {"__name__": "girdi"}
exec(open(os.path.join(ANA, DEVAM, "girdi-uret.py"), encoding="utf-8").read(), G)
L, P = G["L"], G["P"]
def git(*a):
    r = subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True)
    assert r.returncode == 0, ' '.join(a) + ': ' + r.stderr
    return r.stdout.strip()
UC = {'p345d': '18d883ebd', 'p345e': 'dc8ab2e08'}
for ad, sha in UC.items():
    assert git('rev-parse', f't253-{ad}^{{commit}}').startswith(sha), f't253-{ad} beklenen {sha} değil'
PROGRAM = set(y for y in git('diff', '--name-only', 't253-p345d', 't253-p345e', '--', 'server', 'client').split('\n') if y)
TESTLER = sorted(y for y in git('diff', '--name-only', 't253-p345d', 't253-p345e', '--', 'test', ':!test/bagimsiz').split('\n') if y)
assert PROGRAM == {'server/lib/obligation-queue.mjs', 'server/lib/devir/plan.mjs', 'server/lib/receivable-aging.mjs'}, PROGRAM
assert TESTLER == ['test/devir-p345e-matris-253.test.mjs', 'test/fixtures/p345e-v252/sonrasi.sqlite.gz', 'test/fixtures/p345e-v252/uret.mjs.txt', 'test/fixtures/p345e-v252/v252e.json'], TESTLER
assert "S-BRLD-2" in L[236 - 1] and L[362 - 1].startswith("- S-BRLD-2") and L[869 - 1].startswith("- BM-SORU-46")
assert P[278 - 1].startswith("**P4a") and P[456 - 1].startswith("**F-4")
def blok(baslik, satirlar, kaynak):
    return [f'### {baslik}', '\n\n'.join(kaynak[n - 1] for n in satirlar), '']
DK_UC = 'fae09bdfe'
RAP = git('show', f'{DK_UC}:{DEVAM}/dk-p345d-rapor.md').split('\n')  # dk-p345d raporu (yedek dalı ucu), 'Kabul'den 'Okunan dosyalar'a AYNEN
i = [k for k, s in enumerate(RAP) if s.startswith("## Kabul (dört bulgu)")]
j = [k for k, s in enumerate(RAP) if s.startswith("## Okunan dosyalar")]
assert len(i) == 1 and len(j) == 1 and i[0] < j[0]
BUL = "\n".join(l for l in RAP[i[0]:j[0]] if not l.startswith('- Betik:')).strip()
for bb in ("## BULGU YÜKSEK-1 (GERİLEME)", "## BULGU YÜKSEK-2 (GERİLEME)", "## BULGU YÜKSEK-3 (GERİLEME)"):
    assert bb in BUL, bb
L253 = open(os.path.join(ANA, 'docs/devir/2.5.3-IS-LISTESI.md'), encoding='utf-8').read().split('\n')
def _tek(bas):
    s = [x for x in L253 if x.startswith(bas)]
    assert len(s) == 1, bas
    return re.sub(r"\s*(;|—)\s*D BM-253-[A-Z0-9-]+", "", s[0])
FREN_D = _tek('- S-DKP345D-FREN ')
assert 'YANITLANDI' in FREN_D and 'MAXIMUM' in FREN_D
# FREN satırının sonundaki ana oturum iş notu (düzeltme ajanının adı / başlangıcı) bağımsızlık için kesilir; karar metni AYNEN kalır.
FREN_D = FREN_D.split(' → P345e')[0]
SORULAR = [FREN_D, _tek('- S-P345D-1 '), _tek('- S-DKP345C-1 '), _tek('- S-DKP345C-FREN '), _tek('- S-DKP345B-1 ')]
YU = """ANA OTURUM YENİDEN ÜRETTİ (17.12.2026; dk-p345d'nin senaryo-6 / 8 / 10 / 12a / 12c betikleri ana oturumun KENDİ kopyasında; o turun kodu t253-p345d, ondan önceki t253-p345c, 12a v2.5.2'nin GERÇEK koduyla; TZ=UTC ve Europe/Istanbul; iki TZ AYNI). Alacak Yaşlandırma cari satırı [Vadesi Gelmemiş · 1–30 · 31–60 · 61–90 · 90+ · Faturasız · Şüpheli · Toplam]:
- Y1 (1. taksite BAĞLI 400 + Taksit İadesi 400): devirsiz [1.000 · 0 · 1.000 · 0 · 0 · 0 · 600 · 2.000]; t253-p345d devirli [600 · 400 · 1.000 · 0 · 0 · 400 · 600 · 2.000]. Taksit Kartları devirsiz Ödenen 0 / Kalan 2.000; t253-p345d 400 / 1.600 (1. taksit 1.000 · ödenen 400 · kalan 1.000 — Tutar ≠ Ödenen + Kalan).
- Y9 (2. taksite BAĞLI 500 + Taksit İadesi 500): devirsiz [1.000 · 0 · 0 · 1.000 · 1.000 · 0 · 1.500 · 3.000]; t253-p345d [500 · 500 · 0 · 1.000 · 1.000 · 500 · 1.500 · 3.000].
- K1 (1. taksite BAĞLI çek 400 → karşılıksız): devirsiz [1.000 · 0 · 1.000 · 0 · 0 · 0 · 600 · 2.000]; t253-p345d [600 · 400 · 1.000 · 0 · 0 · 400 · 600 · 2.000].
- Y3 (devirden sonra 1. taksit 1.000 → 600 + yeni 400'lük taksit 05.12.2026; 03.01.2027'de karta 300): devirsiz [1.000 · 0 · 700 · 0 · 0 · 0 · 700 · 1.700]; t253-p345d [1.000 · 100 · 600 · 0 · 0 · 100 · 700 · 1.700]; kart devirsiz 300 / 1.700, t253-p345d 400 / 1.600.
- ÖNCEDEN VAR (t253-p345c'de de): taksit silme — devirsiz [1.000 · 0 · 0 · 0 · 700 · 0 · 700 · 1.700] Gecikmiş 0, devirli [700 · 0 · 1.000 · 0 · 0 · 0 · 700 · 1.700] Gecikmiş 300.
- E1–E3 (2.5.2 ile devredilmiş dosya; ikinci devir 31.12.2027): t253-p345d şüpheli satırları ':1k' (t253-p345c ':1f'); 2028 'Faturasız Alacak' t253-p345d 1.200, t253-p345c 3.500."""
KARAR_DOSYA = ("BAŞ MİMAR KARARI (17.12.2026; kullanıcıya gösterildi, değiştirebilir): P345d iki dosyaya daha dokundu ve ikisi kabul edildi — (1) genel defterin devir kimliği ayrıştırması yeni "
               "parça kimliği biçimini (kart payı ':<n>t.<taksit kimliği>'; fatura payı 'k', faturasız pay 'f' aynen) tanıyor, yoksa devir 'Devir Denetimi Tutmadı' ile duruyordu; (2) cari "
               "ekranının vade kalemi okuyucusu devrin kart parçasını atlıyor (parça kartın taksitinde gösterildiği için). Parça kimliği biçimi önceki turda yayımlanmamıştı; 2.5.2 ile "
               "devredilmiş dosyanın eksiz satırı AYNEN (faturasız okunur); göç yok.")
ORTAK_ILKE = ("ORTAK İLKE (S-DKP345D-FREN = A ile kullanıcıya gösterilen son düzeltme turunun ölçüsü): devirli dosya, aynı işlemleri görmüş DEVİRSİZ eşiyle Alacak Yaşlandırma, Gecikmiş, "
              "Nakit Akış, takvim / Vade Takip, Geciken Taksitler, Taksit Kartları ve Mizan 120 / 128 / 129'da AYNI görünür; devirsiz dosyanın davranışı değişmez.")
GIRDI = '\n'.join(
    [f'# DAR KONTROL P345e — KARAR METİNLERİ VE BULGU KAYDI (AYNEN; üretici {DEVAM}/dkp345e-uret.py)', '',
     'Karar metinleri kullanıcıya gösterildi; dayanağın bunlar ve programın kendisi. Kaynaklar: docs/2.5.2-IS-LISTESI.md (L satır no), docs/devir/2.5.3-PLAN-TASLAK.md (plan satır no).', '',
     '## A. Bu turun konusu — önceki dar kontrolün (dk-p345d) üç bulgusu (AYNEN; ana oturum yeniden üretti)', '', BUL, '', YU, '', ORTAK_ILKE, '',
     '## B. Kullanıcı kararları (sorular ve yanıtlar; AYNEN)', '', *[x + '\n' for x in SORULAR],
     'KULLANICI YANITI (14.12.2026, AYNEN: "Önerini uygula") → S-DKP345B-1 = A.', '', KARAR_DOSYA, '',
     '## C. Önceki turların kararları (bağlam; DEĞİŞMEZ)', '']
    + blok('Plan — P4a ve F-4 (plan 278–283, 456–466)', list(range(278, 284)) + list(range(456, 467)), P)
    + blok('İş listesi B 236 ve kararlar S-BRLD-2 / BM-SORU-46 (F-4 = A) (L 236, 362, 869)', [236, 362, 869], L))
_G = GIRDI.replace('dk-p345d-', 'dk-?-')
for yasak in ('p345e-rapor', 'p345e-istem', 'p345e-girdi', '/p345e-uret', 'p345d-rapor', 'p345d-istem', 'p345d-girdi', 'BM-253-', 'yedek-ana/', 'docs/kanit/2026-12-17/p345', 'ANA YANIT', 'P345e BAŞLADI'):
    assert yasak not in _G, yasak
ONCE = ("ÖNCE oku: `CLAUDE.md` (anayasa, test kuralı, dersler 1–60 — özellikle 5, 6, 10, 13, 22, 43, 57, 59, 60; Açık iş'teki 'DEVİR NEDEN DURDU' ürün kuralı; Verimlilik 'ÖZ "
        "ELEŞTİRİ'), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (TAMAMI — §3 senin kuralların), "
        f"karar metinleri dosyası `{DEVAM}/dk-{AD}-girdi.md` (TAMAMI). OKUMA (bağımsızlık — prensip §3; yalnız farkı, kararları ve programın kendisini kullan): düzeltme ajanlarının, "
        f"önceki dar kontrollerin ve öbür ajanların görev metinleri, girdileri, raporları ve üreticileri (`{DEVAM}/` altında HER dosya — bu görev metni, karar metinleri dosyan ve kendi rapor dosyan HARİÇ; "
        "`docs/devir/2.5.2-DEVAM/**`), 2.5.3 iş listesi ve KAYIT dosyası (`docs/devir/2.5.3-IS-LISTESI*.md`), kâhin dizini (`test/bagimsiz/**`), kanıtlar (`docs/kanit/` altında "
        "bütün günler — farkı `':!docs'` ile al; KENDİ klasörün HARİÇ), ajanların yedek dalları (`claude/ajan-253-*` — kendi dalın HARİÇ), ana oturumun kanıtı (yedek dalı "
        "`claude/ajan-253-ana`, `/root/destek-ortam/ana-*`), öbür ajanların klasörleri (`/root/destek-ortam/` altında kendi klasörünün DIŞINDAKİ her şey — `pw-1194`, `yuk-kilit.sh` "
        "ve kilitler kullanılır), çalışma ağaçları (`/home/user/ofis---y-netimi/.claude/worktrees/**` — kendi ağacın HARİÇ). Farktaki TEST dosyalarını OKURSUN — onlar incelemenin "
        "konusu; yorumlarındaki gerekçeyi ve testin 'BİLİNEN FARK' / 'izinli' saydığı sınıfları kanıt sayma, davranışı programda kendin üret ve karar metniyle karşılaştır.")
AGAC = (f"kendi ağacında (worktree) `git checkout -q --detach t253-p345e` ve `git log --oneline -1` ile doğrula ({UC['p345e']}); FARKIN TABANI t253-p345d ({UC['p345d']}); "
        f"`ln -s {ANA}/node_modules node_modules` (`npm ci` YOK). Tarayıcı: `PLAYWRIGHT_BROWSERS_PATH={SP}/pw-1194` (`playwright install` YOK).")
K = f'{SP}/dk-{AD}'
YONTEM = (f"YÖNTEM: prensip §3 — her bulgu GERÇEK programda betikle zorla üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; programın API'si ve gerektiğinde ekran; sahte saat "
          "`config.now` — ders 13), çıktıda sayı (yaşlandırma dilimleri, Faturasız Alacak, Gecikmiş, Taksit Kartları Ödenen / Kalan, Nakit Akış / takvim satırları, 120 / 128 / 129, "
          "devrin durdurur / uyarı listesi ve cümlesi, kilit reddinin yanıt kodu + gövdesi) VE veri tabanındaki kayıt (ders 3). HER bulguda DEVİRSİZ EŞ: aynı işlemleri devirsiz dosyada "
          f"(Dönem Kilidi K ile) aynı günlerle gir ve karşılaştır. Eski kod AYRI kopyada DİSKTE: `git worktree add --detach {K}/eski t253-p345d`; 2.5.2 ile "
          f"devredilmiş dosya gerekiyorsa o sürümün GERÇEK koduyla API'den: `git worktree add --detach {K}/v252 v2.5.2`; her kopyada `ln -s {ANA}/node_modules <kopya>/node_modules`; "
          f"`git archive` KULLANMA; geçici dosyalar `TMPDIR={K}/tmp`; not defterin `{K}/` (ders 23, 25, 54). İKİ SAAT DİLİMİ: `TZ=UTC` ve `TZ=Europe/Istanbul` (ders 22). "
          "/dev/shm KULLANILMAZ; ağır koşudan önce `free -g` ve `cat /proc/loadavg` — 2 GB'ın altı / yük 4'ün üstü ise bekle; öldürülen koşu BELİRSİZ (ders 2). Koşular `bash "
          "/root/destek-ortam/yuk-kilit.sh timeout -k 5 <sn> <komut>`; 30 dakikayı aşacak koşu parçalara bölünür (kullanıcı 02.12, AYNEN: \"kapsayıcı kopmasına önlem olarak sen ve "
          "ajanlar 30 dakikayı geçecek testleri bölerek yapın\"). Tam `npm test`, kâhin koşucuları, mutabakat / güvenilirlik, uçtan uca yığını ve farkın kendi testlerinin iki TZ / eski "
          "kod koşusu ANA OTURUMDA koşuldu ya da koşuluyor — YENİDEN KOŞMA (CLAUDE.md ÖZ ELEŞTİRİ (3)); yalnız bir kuşkuyu sınayan ya da bulguyu zorla üreten DAR betik koş. HEDEF "
          "SÜRE ~1,5 saat (program farkı ~185 satır, 3 dosya — borç sırası, yaşlandırma, devir planı); 2,5 saati aşma; yetişmeyeni DENENMEYEN'e nedeniyle yaz. İLK YÜKSEK / ORTA bulguyu üretir üretmez rapor taslağına yaz + "
          "commit + yedek dalı. `pkill` / `killall` / joker `rm` YOK (ders 36). GIT_DIR / GIT_WORK_TREE VERME (ders 54). Disk 5 GB'ın altına düşmez.")
KESINTI = (f"KESİNTİYE KARŞI (kullanıcı 02.12.2026, AYNEN: \"ortam kopmasına karşı çalışacak ajanlar iş bitince hep yüklesin\"; 03.12.2026, AYNEN: \"oertam kopması tam bir baş "
           f"belası, bu yüzden ajanların biten işleri hemen kaydetmesi çok önemli değil mi\"): rapor taslağın `{DEVAM}/dk-{AD}-rapor.md`, betiklerin ve ham çıktıların "
           f"`docs/kanit/{KANIT_GUN}/dk-{AD}/` altında; HER bölüm / bulgu biter bitmez yalnız bu yolları commit et (`git add <yol>`; `-A` / `-u` / `commit -a` YOK — ders 44) ve kendi "
           f"yedek dalına gönder: `git push origin HEAD:refs/heads/claude/ajan-253-dk-{AD}` (ağ hatasında 2 / 4 / 8 / 16 sn bekleyip en çok 4 kez; zorlama YOK). Programın ve "
           "testlerin dosyalarına commit YOK; çalışma dalına, master'a ve etiketlere PUSH YOK. Taslakta 'SÜREN KOŞU' satırı. Kendi arka plan işin sürerken rapor vermeden BİTİRME "
           "(`timeout 580 tail --pid=<pid> -f /dev/null` ile ön planda bekle; `sleep`li döngü yok). Kullanım sınırına takılırsan iş yedek dalında olsun; sürdürüldüğünde önce ağacın ve dalın "
           "durumunu oku. Commit iletisi sonunda TAM olarak şu iki satır (model adı HİÇBİR yerde yazılmaz):\n"
           "  Co-Authored-By: Claude <noreply@anthropic.com>\n  Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og")
RAPOR = (f"RAPOR (son iletin; aynı zamanda `{DEVAM}/dk-{AD}-rapor.md`): EN BAŞTA üç cümlelik sonuç; her bulgu için sınıf (YÜKSEK / ORTA / DÜŞÜK — ölçü: kullanıcının gördüğü para "
         "sayısı, defter, devir tutarı yanlış olabiliyorsa, devirli dosya devirsiz eşinden farklı para sayısı gösteriyorsa, devir haksız durabiliyor ya da durması gerekirken geçebiliyorsa, "
         "kilit gereken kaydı geçirebiliyor / gerekmeyeni reddedebiliyorsa YÜKSEK; dar / görünüm / ileti netliği ORTA / DÜŞÜK — ÖZ ELEŞTİRİ (1)), madde (NE ARA harfi / yorum no), "
         "dosya:satır, betik yolu + çıktı (sayılarla, devirsiz eşiyle yan yana), kök neden, eski kodda (t253-p345d) durum (GERİLEME mi, ÖNCEDEN VAR mı — gerekiyorsa t253-p345c'de de bak), "
         "en küçük düzeltme önerisi; para / kapama / defter kuralı gerekiyorsa 'KULLANICIYA SORULMALI' (iki seçenek + öneri + sayılar; uç durumsa 'Uç durum böyle kalsın (BİLİNEN SINIR)'; "
         "ders 43 — kuralı sen koyma); NE ARA maddelerinin her biri için bir satır; BAŞ MİMAR YORUMLARI için değerlendirme; DOĞRULANMADI; DENENMEYEN; 'SONRAKİ SÜRÜME' (20.11 kuralı, "
         "AYNEN: \"yapılan işlerde döngüye girmeyelim detaylara boğulup, programı yada kullanıcıyı etkileyemem hususları 2.5.1 sürümüne bırakalım\" — 2.5.3'te de aynen; önerdiğin YENİ "
         "denetim / özellik de buraya). Bulgu yoksa açıkça 'YÜKSEK / ORTA YOK'. Okuduğun dosyaların listesi. "
         f"Yedek dalının son commit'i (`git ls-remote origin claude/ajan-253-dk-{AD}`).")
TEST_LISTESI = ', '.join(f'`{t}`' for t in TESTLER)
PROG_LISTESI = ', '.join(f'`{t}`' for t in sorted(PROGRAM))
METIN = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL P345e incelemecisisin — 2.5.3'ün borç sırası ailesinin SON düzeltme turu (PARA ÇEKİRDEĞİ; bu ailede DÖRDÜNCÜ tur — önceki üç dar kontrol gerileme buldu): önceki dar kontrolün üç YÜKSEK bulgusu (girdi §A: YÜKSEK-1 'Hangi Taksite' bağlı tahsilat + Taksit İadesi / karşılıksız çek; YÜKSEK-2 devirden sonra taksit değişikliği; YÜKSEK-3 2.5.2 ile devredilmiş dosyanın eksiz şüpheli satırı) ve kullanıcının kararları (girdi §B; ölçü girdi §A'nın sonundaki ORTAK İLKE: devirli = devirsiz). Görevin: bu farkın karar metinlerine uyup uymadığını ve YENİ hata (gerileme) getirip getirmediğini GERÇEK programda bulmak. Yalnız hata ararsın; kod YAZMAZSIN, düzeltmezsin.
{ONCE}

KAPSAM (DURMA KURALI — yalnız bu fark ve onun komşuları): depo {ANA}; {AGAC} FARK: `git diff t253-p345d..t253-p345e -- . ':!docs' ':!test/bagimsiz'` — program: {PROG_LISTESI}; testler: {TEST_LISTESI}. Önceki dar kontrollerin betikleri yedek dallarında: dk-p345d `git show {DK_UC}:docs/kanit/2026-12-17/dk-p345d/<dosya>` (senaryo-1, 4–12a/b/c, ozet), dk-p345c `git show 050fb73ca:docs/kanit/2026-12-17/dk-p345c/<dosya>`, dk-p345b `git show 74cb17b1a:docs/kanit/2026-12-17/dk-p345b/p1-taksit-kenar.mjs` — kopyalayıp kullanabilirsin; kendi verini de kur (yalnız önceki verilerle ve farkın test verisiyle yetinme).

KARAR METİNLERİ: `{DEVAM}/dk-{AD}-girdi.md` (AYNEN).

DEVİR NEDEN DURDU (ürün kuralı; kullanıcı 27.11.2026 11:39 UTC, AYNEN: "devir yapılırken bir sebeple duruyorya, nedenini kullanıcıya açıkça türkçe yazsın program, önerilerine ek olarak bunuda uygula."): devri durduran HER neden kullanıcıya açık Türkçe cümleyle yazılır — ne oldu, neden duruyor, ne yapmalı, nereye gidilecek; iç kod / İngilizce ileti yok. Bu fark devir planının şüpheli parça okumasına dokunuyor — devir ön denetimi, devir, Devri Yenile, Geri Al ve ikinci devirde devrin durup durmadığını ve cümleleri OKU.

BAŞ MİMAR YORUMLARI (değerlendir — karar metnine uyuyor mu; kullanıcıya gösterilir, değiştirebilir):
- (1) Şüpheli parça artık kartın GÜNCEL taksitlerine eşleniyor: önce kendi kalemi, artan aynı kartın en yeni boş payına, yerleşmeyen hiç eşlenmiyor. Devirden sonraki taksit değişikliklerinin HER türünde (tutar küçültme / büyütme, bölme, vade öne / geri alma, taksit silme, yeni taksit, kart silme, kart tutarı değişikliği, aynı kartta birden çok parça) devirli = devirsiz mi? Yerleşmeyen parça bir yerde KAYBOLUYOR mu (Alacak Yaşlandırma Şüpheli / Toplam, cari bakiye, Mizan 128, Devir Raporu) ya da iki yerde birden sayılıyor mu?
- (2) Bağlı tahsilatın parçaya düşen kısmı Taksit İadesi / karşılıksız çekle netleniyor ve Dönem Kilidi'nin bağlı tahsilat sınırı kullanımı geri alınıyor. İade / karşılıksız K'den önce / sonra, kısmi iade, iadenin silinmesi, iadeden sonra aynı taksite yeniden tahsilat, iki ayrı bağlı tahsilattan birinin iadesi: devirli = devirsiz mi; kilit altındaki tahsilatın düzenleme / silme reddi (yanıt kodu + gövde) değişti mi; sınırın geri alınması kilitli bir kaydın değişmesine yol açabiliyor mu?
- (3) 2.5.2 ile devredilmiş dosyanın eksiz şüpheli satırı artık faturasız okunuyor (tek satır). 2.5.2 dosyasının 2027 ekranları, Devri Yenile, Geri Al ve ikinci devri — ikinci devir planı ':1f' yazıyor mu, 2028 sayıları hiç devredilmemiş eşiyle aynı mı? Gerçek v2.5.2 koduyla üretilmiş dosyada dene (farkın fikstürüyle yetinme).
- (4) Alacak Yaşlandırma: ikinci devirde kalem payı parçasının şüphesiz kalanı kalem okunuyor ve faturanın vadesiyle yaşlandırılıyor. Fatura vadesi devirden sonra değiştiyse, kalem payı tamamen kapandıysa ya da kart payı parçasıysa ne oluyor; Gecikmiş ve Nakit Akış aynı kalanı aynı günle mi okuyor?
- (5) İki devir kartlı caride devirden sonra kart B'nin vadesi kart A'nın önüne alınınca devirli dosya devirsizden farklı (kart A Ödenen / Kalan ve Nakit Akış günü; bakiye, Gecikmiş, Şüpheli, Mizan aynı). Bu ÖNCEDEN VAR bir sınıf; kapama / gösterim sırası olduğu için kullanıcıya soruluyor (ders 43) — sen kural KOYMA. Değerlendir: bu sınıfın başka biçimleri (üç ve daha çok devir kartı, vade geri alma, kart silme, parçası olmayan kart) var mı; herhangi birinde PARA sayısı (Alacak Yaşlandırma 'Faturasız Alacak', Gecikmiş, bakiye, Mizan) devirsizden farklı çıkıyor mu?
- (6) WhatsApp {{Son Ödeme}}: devirli dosyada HİÇ tahsilatı olmayan caride devir açılış satırı '01.01.2027 · 0,00 TL' diye çıkıyor (devirsizde 'yok'; ÖNCEDEN VAR, sonraki düzeltme turunda kapanacak). K'den önce son ödemesi olan caride devirli dosya ne gösteriyor; bu fark WhatsApp hedefini (sıradaki taksit, gecikmiş, bakiye) değiştirdi mi?
- (7) Devirsiz dosyanın davranışı değişmemeli (eski = yeni): yeni kod yolları yalnız devir satırı olan carilerde çalışıyor mu?
- (8) Yeni eşleme ve netleme döngüleri öğe başına veri tabanı okuması yapıyor mu (ders 47)? Çok kartlı / çok parçalı devirli caride kod okumasıyla değerlendir (ölçüm ana oturumda).

NE ARA (her biri için raporda bir satır: denendi / denenmedi + betik):
(a) Üç bulgunun kabulü ve kenarları iki saat diliminde, eski kodla (t253-p345d) ve devirsiz eşiyle karşılaştırmalı (girdi §A sayıları).
(b) KİLİT VE KAYIT BAĞI: Dönem Kilidi altındaki tahsilatın düzenlenmesi / silinmesi, bağlı tahsilat sınırı — reddedilmesi gereken işlem geçiyor ya da geçmesi gereken reddediliyor mu (yanıt kodu + gövde + veri tabanı).
(c) KOMŞULAR (ders 10, 60): değişen fonksiyonların bütün çağıranları (`git grep`) — Alacak Yaşlandırma, Nakit Akış, Vade Takip / takvim, Geciken Taksitler, Taksit Kartları, cari kartı, Ekstre, Cari Mizanı, mobil özet, WhatsApp hedefi, Devir Raporu, Devri Yenile, Geri Al, ikinci devir, 2.5.2 ile devredilmiş dosya, devirsiz dosya (eski = yeni olmalı).
(d) TESTLER: farkın testi eski kodda (t253-p345d) BEKLENEN NEDENLE kırmızı mı (ders 7, 38); ders 59 — kabul sayıları olası yanlış yolların (iade / karşılıksızı netlememe, parçayı yalnız kendi kalemine eşleme, artanı en eski boş paya yazma, eksiz satırı kalem okuma, kalanı açıklama günüyle yaşlandırma) her birinde FARKLI mı; testin 'BİLİNEN FARK' ya da 'izinli' saydığı her sınıf karar metniyle örtüşüyor mu, yoksa bir gerilemeyi mi örtüyor (ders 34)?
{YONTEM}
{KESINTI}
{RAPOR}
"""
YASAK_SOZ = ('opus', 'sonnet', 'haiku', 'fable', 'claude-')
for metin in (METIN, GIRDI):
    kucuk = metin.lower()
    for s in YASAK_SOZ:
        assert s not in kucuk.replace('claude/ajan', '').replace('claude.md', '').replace('claude <noreply', '').replace('claude.ai/code', '').replace('.claude/worktrees', '').replace('claude-session:', ''), f'yasak söz {s}'
_D = METIN.replace(f'dk-{AD}-', 'dk-?-').replace('dk-p345d-', 'dk-?-')
for r in ('p345e-rapor', 'p345e-istem', 'p345e-girdi', 'p345d-rapor', 'BM-253-', 'yedek-ana/', 'ANA YANIT'):
    assert r not in _D, f'düzeltme ajanının / ana oturumun işareti ({r})'
for ad, m in ((f'dk-{AD}-girdi.md', GIRDI), (f'dk-{AD}-istem.txt', METIN)):
    yol = f'{ANA}/{DEVAM}/{ad}'
    open(yol, 'w', encoding='utf-8').write(m)
    print(yol, len(m), 'karakter', m.count('\n') + 1, 'satır')
