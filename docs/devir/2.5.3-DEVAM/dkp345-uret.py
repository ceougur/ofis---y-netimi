# -*- coding: utf-8 -*-
# 2.5.3 P4a + P3b + P5 BİRLEŞİK DAR KONTROLÜ (dk-p345) — görev metni dk-p345-istem.txt, girdi dk-p345-girdi.md (ajan 'dk-p345', yedek dalı claude/ajan-253-dk-p345).
# Prensip §3 / §9 iskeleti: fark (t253-p2-brl → t253-p345; kâhin dizini ve belgeler HARİÇ) + karar metinleri AYNEN + ana oturumun bulgu kaydı (P5) + baş mimar yorumları ('değerlendir').
# ÖZ ELEŞTİRİ (3): üç küçük paket TEK dar kontrolde. VERİLMEZ (prensip §3): düzeltme ajanlarının görev metni / girdisi / raporu / kanıtı; D BM-253-P4A-* / P3B-* / P5-*; 2.5.3 iş listesi ve KAYIT.
# Ana oturum, 13.12.2026. Kullanım: python3 -I docs/devir/2.5.3-DEVAM/dkp345-uret.py
import os, subprocess
ANA = '/home/user/ofis---y-netimi'
DEVAM = 'docs/devir/2.5.3-DEVAM'
SP = '/root/destek-ortam'
KANIT_GUN = '2026-12-13'
AD = 'p345'
G = {"__name__": "girdi"}
exec(open(os.path.join(ANA, DEVAM, "girdi-uret.py"), encoding="utf-8").read(), G)
L, P = G["L"], G["P"]
def git(*a):
    r = subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True)
    assert r.returncode == 0, ' '.join(a) + ': ' + r.stderr
    return r.stdout.strip()
UC = {'p2-brl': '4b225c04b', 'p4a': '6ab9a4963', 'p3b': '18a89ca30', 'p5': 'b6ee629b4', 'p345': 'd1e6a4dd3'}
for ad, sha in UC.items():
    assert git('rev-parse', f't253-{ad}^{{commit}}').startswith(sha), f't253-{ad} beklenen {sha} değil'
PROGRAM = set(y for y in git('diff', '--name-only', 't253-p2-brl', 't253-p345', '--', 'server', 'client').split('\n') if y)
TESTLER = sorted(y for y in git('diff', '--name-only', 't253-p2-brl', 't253-p345', '--', 'test', ':!test/bagimsiz').split('\n') if y)

# Satır numaraları 13.12.2026'da doğrulandı (p4a-uret.py / p3b-uret.py ile aynı).
assert "UX-7" in L[228 - 1] and "S-BRLD-1" in L[235 - 1] and "S-BRLD-2" in L[236 - 1]
assert L[361 - 1].startswith("- S-BRLD-1") and L[362 - 1].startswith("- S-BRLD-2") and L[869 - 1].startswith("- BM-SORU-46")
assert "MM-2" in L[219 - 1] and "UX-8" in L[229 - 1] and "UX-9" in L[230 - 1] and "UX-11" in L[232 - 1]
assert "KİLİT TUR 4a" in L[186 - 1] and "(4) BM-SUR8-R" in L[212 - 1] and "BM-KTAPOS2-19" in L[208 - 1] and "KİLİT 4a DAR KONTROLÜ" in L[190 - 1]
assert "BM-MSUX-R" in L[641 - 1][:40] and "BM-SUR8-R" in L[620 - 1][:40] and L[306 - 1].startswith("- S-DKK4A-1") and L[290 - 1].startswith("- S-DKDV-1")
assert P[278 - 1].startswith("**P4a") and P[456 - 1].startswith("**F-4") and P[307 - 1].startswith("| **P3b**") and P[542 - 1].startswith("- Kilit iletilerinin (P3b)")
DP = open(f'{ANA}/docs/devir/DEVIR-PLANI.md', encoding='utf-8').read().split('\n')
assert DP[432 - 1].startswith("## 11. Kararlar") and DP[434 - 1].startswith("1. **Sermaye / dönem sonucu:**")

def blok(baslik, satirlar, kaynak):
    return [f'### {baslik}', '\n\n'.join(kaynak[n - 1] for n in satirlar), '']
P5_BULGU = ("Ana oturumun bulgu kaydı (13.12.2026; eski kod t253-p2-brl'de UTC ve Europe/Istanbul'da yeniden üretildi): bir yılı DÖNEM KÂRI (ya da zararı) ile kapanmış ve devredilmiş "
            "dosyada bir SONRAKİ yılın devri (ilk K 31.12.2026, ikinci K 31.12.2027, bugün 05.01.2028) 'Devir Denetimi Tutmadı' ile duruyordu; ileti: '… arşivin dönem kârı / zararı "
            "beklenenden farklı çıktı. Fark: Arşivde 590 / 591 Dönem Net Kârı / Zararı: beklenen 0,00 TL, bulunan alacak yönünde 5.000,00 TL …' (2026 kârı 5.000; 2027 sonucu 0). "
            "Aynı veride 2026 sonucu sıfırlanınca ikinci devir tamamlanıyordu. BAŞ MİMAR KARARI (kullanıcıya bildirildi): yeni para kuralı değil — devir planı §11 karar 1 (aşağıda) "
            "kuralı veriyor; düzeltme yalnız devrin son denetiminde; programın yeni yıl açılışında 570 / 580'e kendiliğinden aktarım yapması bu karara aykırı, YAPILMAZ.")
GIRDI = '\n'.join(
    [f'# DAR KONTROL P4a + P3b + P5 — KARAR METİNLERİ (AYNEN; üretici {DEVAM}/dkp345-uret.py)', '',
     'Bu dosyadaki karar metinleri kullanıcıya gösterildi; dayanağın bunlar ve programın kendisi. Kaynaklar: docs/2.5.2-IS-LISTESI.md (L satır no), docs/devir/2.5.3-PLAN-TASLAK.md (plan satır no), docs/devir/DEVIR-PLANI.md.', '',
     '## A. P4a — devirli Alacak Yaşlandırma dilimleri', '']
    + blok('Plan — P4a ve F-4 (plan 278–283, 456–466)', list(range(278, 284)) + list(range(456, 467)), P)
    + blok('İş listesi B 235 / 236 / 228 ve kararlar S-BRLD-1 / S-BRLD-2 / BM-SORU-46 (F-4 = A) (L 235, 236, 228, 361, 362, 869)', [235, 236, 228, 361, 362, 869], L)
    + ['## B. P3b — Dönem Kilidi iletileri (para / defter / kilit kuralı DEĞİŞMEZ)', '']
    + blok('Plan — P3b (plan 307, 542)', [307, 542], P)
    + blok('İş listesi B 219 / 230 / 229 / 186 / 232 / 212 / 208 / 190 ve kayıtlar BM-MSUX-R / BM-SUR8-R / S-DKK4A-1 (L satırları)', [219, 230, 229, 186, 232, 212, 208, 190, 641, 620, 306], L)
    + ['## C. P5 — ikinci devirde önceki yılın dönem sonucu', '', P5_BULGU, '', '### Devir planı §11 karar 1 (DEVIR-PLANI.md 432–436)', '\n'.join(DP[431:436]), '',
       '### S-DKDV-1 (L 290; yanıtı B — Açılış Eşleştirme ile 590 / 591\'e yazılan tutar yılın kârının parçasıdır)', L[290 - 1], ''])
for yasak in ('p4a-rapor', 'p4a-istem', 'p4a-girdi', 'p3b-rapor', 'p3b-istem', 'p3b-girdi', 'p5-rapor', 'p5-istem', 'p5-girdi', 'BM-253-P4A-', 'BM-253-P3B-', 'BM-253-P5-'):  # 'yedek-ana/' 2.5.2 satırlarında (L 641) geçer — 2.5.2 geçmişi, 2.5.3 kanıtı değil
    assert yasak not in GIRDI, yasak

ONCE = ("ÖNCE oku: `CLAUDE.md` (anayasa, test kuralı, dersler 1–60 — özellikle 5, 6, 10, 13, 22, 43, 57, 59, 60; Açık iş'teki 'DEVİR NEDEN DURDU' ürün kuralı; Verimlilik 'ÖZ "
        "ELEŞTİRİ'), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (TAMAMI — §3 senin kuralların), `docs/erp/MUHASEBELESTIRME-KURAL-KITABI.md` (devir, 590 / 591, 128 / 129 — gereken bölümler), "
        f"karar metinleri dosyası `{DEVAM}/dk-{AD}-girdi.md` (TAMAMI). OKUMA (bağımsızlık — prensip §3; yalnız farkı, kararları ve programın kendisini kullan): düzeltme ajanlarının ve "
        f"öbür ajanların görev metinleri, girdileri, raporları ve üreticileri (`{DEVAM}/` altında HER dosya — bu görev metni, karar metinleri dosyan ve kendi rapor dosyan HARİÇ; "
        "`docs/devir/2.5.2-DEVAM/**`), 2.5.3 iş listesi ve KAYIT dosyası (`docs/devir/2.5.3-IS-LISTESI*.md`), kâhin dizini (`test/bagimsiz/**`), kanıtlar (`docs/kanit/` altında "
        "bütün günler — farkı `':!docs'` ile al; KENDİ klasörün HARİÇ), ajanların yedek dalları (`claude/ajan-253-*` — kendi dalın HARİÇ), ana oturumun kanıtı (yedek dalı "
        "`claude/ajan-253-ana`, `/root/destek-ortam/ana-*`), öbür ajanların klasörleri (`/root/destek-ortam/` altında kendi klasörünün DIŞINDAKİ her şey — `pw-1194`, `yuk-kilit.sh` "
        "ve kilitler kullanılır), çalışma ağaçları (`/home/user/ofis---y-netimi/.claude/worktrees/**` — kendi ağacın HARİÇ). Farktaki TEST dosyalarını OKURSUN — onlar incelemenin "
        "konusu; yorumlarındaki gerekçeyi kanıt sayma, davranışı programda kendin üret.")
AGAC = (f"kendi ağacında (worktree) `git checkout -q --detach t253-p345` ve `git log --oneline -1` ile doğrula ({UC['p345']}); FARKIN TABANI t253-p2-brl ({UC['p2-brl']}); "
        f"`ln -s {ANA}/node_modules node_modules` (`npm ci` YOK). Tarayıcı: `PLAYWRIGHT_BROWSERS_PATH={SP}/pw-1194` (`playwright install` YOK).")
K = f'{SP}/dk-{AD}'
YONTEM = (f"YÖNTEM: prensip §3 — her bulgu GERÇEK programda betikle zorla üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; programın API'si ve gerektiğinde ekran; sahte saat "
          "`config.now` — ders 13), çıktıda sayı (yaşlandırma dilimleri, Faturasız Alacak, 120 / 128 / 129 / 590 / 591 / 570, devrin durdurur / uyarı listesi ve cümlesi, kilit "
          f"reddinin yanıt kodu + gövdesi) VE veri tabanındaki kayıt (ders 3). Eski kod AYRI kopyada DİSKTE: `git worktree add --detach {K}/eski t253-p2-brl`; 2.5.2 ile "
          f"devredilmiş dosya gerekiyorsa o sürümün GERÇEK koduyla API'den: `git worktree add --detach {K}/v252 v2.5.2`; her kopyada `ln -s {ANA}/node_modules <kopya>/node_modules`; "
          f"`git archive` KULLANMA; geçici dosyalar `TMPDIR={K}/tmp`; not defterin `{K}/` (ders 23, 25, 54). İKİ SAAT DİLİMİ: `TZ=UTC` ve `TZ=Europe/Istanbul` (ders 22). "
          "/dev/shm KULLANILMAZ; ağır koşudan önce `free -g` ve `cat /proc/loadavg` — 2 GB'ın altı / yük 4'ün üstü ise bekle; öldürülen koşu BELİRSİZ (ders 2). Koşular `bash "
          "/root/destek-ortam/yuk-kilit.sh timeout -k 5 <sn> <komut>`; 30 dakikayı aşacak koşu parçalara bölünür (kullanıcı 02.12, AYNEN: \"kapsayıcı kopmasına önlem olarak sen ve "
          "ajanlar 30 dakikayı geçecek testleri bölerek yapın\"). Tam `npm test`, kâhin koşucuları, mutabakat / güvenilirlik, uçtan uca yığını ve farkın kendi testlerinin iki TZ / eski "
          "kod koşusu ANA OTURUMDA koşuldu ya da koşuluyor — YENİDEN KOŞMA (CLAUDE.md ÖZ ELEŞTİRİ (3)); yalnız bir kuşkuyu sınayan ya da bulguyu zorla üreten DAR betik koş. HEDEF "
          "SÜRE ~2 saat (program farkı ~260 satır, 20 dosya); 3 saati aşma; yetişmeyeni DENENMEYEN'e nedeniyle yaz. İLK YÜKSEK / ORTA bulguyu üretir üretmez rapor taslağına yaz + "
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
         "reddedebiliyorsa YÜKSEK; dar / görünüm / ileti netliği ORTA / DÜŞÜK — ÖZ ELEŞTİRİ (1)), paket (P4a / P3b / P5), madde (NE ARA harfi), dosya:satır, betik yolu + çıktı "
         "(sayılarla), kök neden, eski kodda (t253-p2-brl) durum (GERİLEME mi), en küçük düzeltme önerisi; para / defter kuralı gerekiyorsa 'KULLANICIYA SORULMALI' (iki seçenek + "
         "öneri + sayılar; uç durumsa 'Uç durum böyle kalsın (BİLİNEN SINIR)'; ders 43 — kuralı sen koyma); NE ARA maddelerinin her biri için bir satır; BAŞ MİMAR YORUMLARI için "
         "değerlendirme; DOĞRULANMADI; DENENMEYEN; 'SONRAKİ SÜRÜME' (20.11 kuralı, AYNEN: \"yapılan işlerde döngüye girmeyelim detaylara boğulup, programı yada kullanıcıyı etkileyemem "
         "hususları 2.5.1 sürümüne bırakalım\" — 2.5.3'te de aynen; önerdiğin YENİ denetim / özellik de buraya). Bulgu yoksa açıkça 'YÜKSEK / ORTA YOK'. Okuduğun dosyaların listesi. "
         f"Yedek dalının son commit'i (`git ls-remote origin claude/ajan-253-dk-{AD}`).")
TEST_LISTESI = ', '.join(f'`{t}`' for t in TESTLER)
PROG_LISTESI = ', '.join(f'`{t}`' for t in sorted(PROGRAM))
METIN = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL P4a + P3b + P5 incelemecisisin — 2.5.3'ün üç küçük paketi birlikte: P4a (devirli Alacak Yaşlandırma dilimleri: alıştan iade belge gününden; şüpheli devir satırının kalemlere bölünmesi; Faturasız Alacak sütunu — girdi §A), P3b (Dönem Kilidi iletilerinin yönlendirmesi ve dört alanlı biçimi, 'Nereye' yolu, Dönem Kilidi kartı, iz ve tekrar iletileri — PARA / DEFTER / KİLİT KURALI DEĞİŞMEZ — girdi §B), P5 (önceki yılı kâr / zararla devredilmiş dosyada ikinci devrin son denetimi — girdi §C). Görevin: bu farkın karar metinlerine uyup uymadığını ve YENİ hata (gerileme) getirip getirmediğini GERÇEK programda bulmak. Yalnız hata ararsın; kod YAZMAZSIN, düzeltmezsin.
{ONCE}

KAPSAM (DURMA KURALI — yalnız bu fark ve onun komşuları): depo {ANA}; {AGAC} FARK: `git diff t253-p2-brl..t253-p345 -- . ':!docs' ':!test/bagimsiz'` — program: {PROG_LISTESI}; testler: {TEST_LISTESI}.

KARAR METİNLERİ: `{DEVAM}/dk-{AD}-girdi.md` (AYNEN) — P4a: S-BRLD-1 = A (belge günü esas), S-BRLD-2 = A (şüpheli devir satırı kalemlere bölünür), F-4 = A; P3b: B 219 / 230 / 229 / 186 / 232 / 212 / 208 / 190; P5: devir planı §11 karar 1 (590 / 591 yeni yılda olduğu gibi açılır, 570 / 580 aktarımını program yapmaz), S-DKDV-1 = B, ana oturumun bulgu kaydı.

DEVİR NEDEN DURDU (ürün kuralı; kullanıcı 27.11.2026 11:39 UTC, AYNEN: "devir yapılırken bir sebeple duruyorya, nedenini kullanıcıya açıkça türkçe yazsın program, önerilerine ek olarak bunuda uygula."): devri durduran HER neden kullanıcıya açık Türkçe cümleyle yazılır — ne oldu (kayıt / cari / tutar / tarih), devir neden duruyor, ne yapmalı, nereye gidilecek; iç kod / İngilizce ileti yok; birden çok neden birlikte; Devir Raporu'nda da. Bu fark P3b'de kilit / devir iletilerini değiştirir, P5'te hangi verinin durduğunu değiştirir — her cümleyi OKU.

BAŞ MİMAR YORUMLARI (değerlendir — karar metnine uyuyor mu; kullanıcıya gösterilir, değiştirebilir):
- (P4a-a) Şüpheli devir satırının kalemlere bölünmesi devir PLANINDA yapılıyor ve kalem kimliği şüpheli kaydın kimliğine bir ek alıyor; bu ek Ana Defter (128 açılışı) ve borç sırası okuyucularına da öğretildi. Ekin tanınmadığı başka bir okuyucu (rapor, dışa aktarma, ekstre, mobil özet, Devri Yenile, Geri Al, ikinci devir) kaldı mı — sayılarla.
- (P4a-b) Nakit Akış Projeksiyonu'nda açık alıştan iade artık belge günü dayanağıyla okunuyor (devirsizde de) — S-BRLD-1 = A'nın kapsamı içinde mi, Nakit Akış'ın toplamları değişti mi?
- (P4a-c) 2.5.2 ile devredilmiş dosyada şüpheli satırı bölünmüyor (göç yok); ancak o yılın Devri Yenile'siyle bölünüyor. Böyle bir dosya yeni kodla açılınca yaşlandırma / Mizan / Faturasız Alacak tutarlı mı, çökme var mı?
- (P3b-a) Dönem kilidi reddinin yeni dört alanlı metnindeki 'Kaydı <kilit+1> ile girin' adımı, var olan kaydı düzelten ya da kart aktaran yollarda da görünüyor — kullanıcıyı yanlış yöne mi gönderiyor?
- (P3b-b) Fatura formunun numara / tarih uyarısı artık uzun dört alanlı metni gösteriyor — ekranda okunuyor mu (ders 57)?
- (P3b-c) Yanıt kodları, ret kararları ve ret alanları (`code`, `lockedUntil`) eski = yeni mi — iletiyi değiştiren fark bir reddi kaldırmış / eklemiş mi?
- (P5-a) Son denetimin beklenen tutarı: kapanış fişi (ve önceki yıl sonucu fişi) DIŞINDAKİ bütün fişlerin 590 / 591 hareketi 'bu yılın sonucu değil' sayılıyor; fiş dışı bir yoldan (modül maddesi) 590'a yazılan tutar devri durduruyor. Denetimin dişi korunuyor mu (kapanış fişinin yanlış tutarı devri YİNE durduruyor mu)? Bir fiş türü (Açılış Eşleştirme, Mahsup, Ters Kayıt, Devir Açılış) yanlış sınıfta mı?

NE ARA (her biri için raporda bir satır: denendi / denenmedi + betik):
(a) P4a kabulü: devirli = devirsiz dilimler (alıştan iade 1–30 Gün; şüpheli 90+ / 31–60 kırılımı; Faturasız Alacak); K'den sonra şüpheliden tahsilat; Devri Yenile ve Devir Raporu'nda aynı kırılım; toplam / bakiye / Mizan 120 / 128 / 129 eski = yeni; iki saat dilimi.
(b) P4a kenarları: aynı caride birden çok şüpheli kaydı; taksit kartı (plan) + şüpheli; karşılık (129) ayrılmış şüpheli; alıştan iadenin kısmen kapanmışı; satıştan iade ve tahsilat dilimleri değişmedi mi.
(c) P3b: bütün kilit reddi yollarını `git grep` ile çıkar; her yolu programda tetikle — yanıt kodu ve ret kararı eski = yeni, ileti dört alanlı ve doğru yönlendiriyor mu (devredilmiş gün: önce Devri Yenile sonra Devri Geri Al); 'Nereye' yolu ekrandaki menü adlarıyla birebir mi; Dönem Kilidi kartı (tek paragraf, tarih kutusu komşularıyla aynı boy — ders 57, eski ret yazısının hata türü değişince silinmesi); Mutabakat 'Bilgi' satırı.
(d) P5: önceki yıl kârlı / zararlı / mali müşavir virmanlı (590 → 570 fişi) / üçüncü devir / Açılış Eşleştirme ile 590'a dağıtım — ikinci devir tamamlanıyor mu, 590 / 591 / 570 sayıları devir planı §11 karar 1'e uyuyor mu; kapanış fişi bozulunca devir duruyor mu; Devri Yenile ve Geri Al ikinci yılda.
(e) KOMŞULAR (ders 10): değişen her fonksiyonun bütün çağıranları (`git grep`) — Ekstre, Cari Mizanı, Nakit Akış, mobil özet, Devir Raporu PDF / Excel, ikinci devir.
(f) TESTLER: farkın testleri eski kodda (t253-p2-brl) BEKLENEN NEDENLE kırmızı mı (ders 7, 38); ders 59 — kabul sayıları olası yanlış yolların her birinde FARKLI mı; beklentisi değiştirilen testlerde (farkın test listesi) değişiklik karar metniyle mi açıklanıyor.
NE ARA (genel): prensip §3 listesi — eski sürümden gelen veri, sıra değiştir (Yenile önce / ikinci devir önce), sil + aynı adla yeniden aç, iki kişi aynı anda, yıl dönümü.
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
for r in ('p4a-rapor', 'p3b-rapor', 'p5-rapor', 'p4a-istem', 'p3b-istem', 'p5-istem', 'BM-253-P4A-', 'BM-253-P3B-', 'BM-253-P5-', 'yedek-ana/', 'ANA YANIT'):
    assert r not in _D, f'düzeltme ajanının / ana oturumun işareti ({r})'
for ad, m in ((f'dk-{AD}-girdi.md', GIRDI), (f'dk-{AD}-istem.txt', METIN)):
    yol = f'{ANA}/{DEVAM}/{ad}'
    open(yol, 'w', encoding='utf-8').write(m)
    print(yol, len(m), 'karakter', m.count('\n') + 1, 'satır')
