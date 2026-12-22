# -*- coding: utf-8 -*-
# 2.5.3 P345b DAR KONTROLÜ (dk-p345b) — görev metni dk-p345b-istem.txt, girdi dk-p345b-girdi.md (ajan 'dk-p345b', yedek dalı claude/ajan-253-dk-p345b).
# Prensip §3 / §9 iskeleti: fark (t253-p345 → t253-p345b; kâhin dizini ve belgeler HARİÇ) + karar metinleri AYNEN + ana oturumun bulgu kaydı (P5) + baş mimar yorumları ('değerlendir').
# VERİLMEZ (prensip §3): düzeltme ajanının görev metni / girdisi / raporu / kanıtı; önceki dar kontrolün raporu; D BM-253-P345B-* / DKP345-*; 2.5.3 iş listesi ve KAYIT.
# Ana oturum, 14.12.2026. Kullanım: python3 -I docs/devir/2.5.3-DEVAM/dkp345-uret.py
import os, subprocess
ANA = '/home/user/ofis---y-netimi'
DEVAM = 'docs/devir/2.5.3-DEVAM'
SP = '/root/destek-ortam'
KANIT_GUN = '2026-12-14'
AD = 'p345b'
G = {"__name__": "girdi"}
exec(open(os.path.join(ANA, DEVAM, "girdi-uret.py"), encoding="utf-8").read(), G)
L, P = G["L"], G["P"]
def git(*a):
    r = subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True)
    assert r.returncode == 0, ' '.join(a) + ': ' + r.stderr
    return r.stdout.strip()
UC = {'p345': 'd1e6a4dd3', 'p345b': 'e2689048a'}
for ad, sha in UC.items():
    assert git('rev-parse', f't253-{ad}^{{commit}}').startswith(sha), f't253-{ad} beklenen {sha} değil'
PROGRAM = set(y for y in git('diff', '--name-only', 't253-p345', 't253-p345b', '--', 'server', 'client').split('\n') if y)
TESTLER = sorted(y for y in git('diff', '--name-only', 't253-p345', 't253-p345b', '--', 'test', ':!test/bagimsiz').split('\n') if y)
assert PROGRAM == {'server/lib/devir/plan.mjs', 'server/lib/period.mjs', 'server/lib/devir/kurallar.mjs'}, PROGRAM
assert "S-BRLD-2" in L[236 - 1] and L[362 - 1].startswith("- S-BRLD-2") and L[869 - 1].startswith("- BM-SORU-46")
assert P[278 - 1].startswith("**P4a") and P[456 - 1].startswith("**F-4") and P[307 - 1].startswith("| **P3b**") and P[542 - 1].startswith("- Kilit iletilerinin (P3b)")
def blok(baslik, satirlar, kaynak):
    return [f'### {baslik}', '\n\n'.join(kaynak[n - 1] for n in satirlar), '']
B1 = ("Ana oturumun bulgu kaydı 1 (13.12.2026; eski kod t253-p345'te UTC ve Europe/Istanbul'da yeniden üretildi): bir carinin TAKSİT KARTI (kayıt günü 01.09.2026, taksit vadeleri "
      "20.09 ve 20.10) şüpheliye alınıp devredilince devirli dosyanın Alacak Yaşlandırma'sı 90+ 2.000 · 61–90 0 · 31–60 1.000, Vade Gecikme 126 gösteriyordu; aynı veride devirsiz "
      "dosya 90+ 1.000 · 61–90 1.000 · 31–60 1.000, Vade Gecikme 107. Şüpheli pay tek parça ve kartın kayıt günüyle devrediliyordu. Karar: S-BRLD-2 = A ve F-4 = A (aşağıda) — "
      "şüpheli devir satırı kalemlere bölünür ve her parça kendi gününü (taksit kartında taksitin vadesini) alır; devirli = devirsiz dilimler. Toplam / bakiye / Mizan değişmez.")
B2 = ("Ana oturumun bulgu kaydı 2 (13.12.2026): Dönem Kilidi reddinin dört alanlı iletisinin 'Ne yapmalı' 1. adımı ('Kaydı <kilit+1> ya da sonraki bir tarihle girin') var olan "
      "kaydı değiştiren yollarda da (fatura iptali, kart aktarımı) görünüyor ve kullanıcıyı yanlış yöne gönderiyordu. BAŞ MİMAR KARARI (kullanıcıya gösterildi, değiştirebilir): 1. "
      "adım nötr — 'Yeni bir kayıt giriyorsanız tarihini <kilit+1> ya da sonraki bir gün seçin'; 2. adım (yöneticinin kilidi açması), 'Nereye', güvence cümlesi, yanıt kodu, ret "
      "kararı ve ret alanları AYNEN. Aynı kökten ikinci BAŞ MİMAR KARARI: devredilmiş yıl reddinin (devir-closed) 1. adımı da aynı nötr cümle; o iletinin öbür adımları, ret ve "
      "kodu AYNEN.")
GIRDI = '\n'.join(
    [f'# DAR KONTROL P345b — KARAR METİNLERİ (AYNEN; üretici {DEVAM}/dkp345b-uret.py)', '',
     'Karar metinleri kullanıcıya gösterildi; dayanağın bunlar ve programın kendisi. Kaynaklar: docs/2.5.2-IS-LISTESI.md (L satır no), docs/devir/2.5.3-PLAN-TASLAK.md (plan satır no).', '',
     '## A. Madde 1 — taksit kartının şüpheli payı', '', B1, '']
    + blok('Plan — P4a ve F-4 (plan 278–283, 456–466)', list(range(278, 284)) + list(range(456, 467)), P)
    + blok('İş listesi B 236 ve kararlar S-BRLD-2 / BM-SORU-46 (F-4 = A) (L 236, 362, 869)', [236, 362, 869], L)
    + ['## B. Madde 2 ve 3 — kilit / devredilmiş yıl iletisinin 1. adımı', '', B2, '']
    + blok('Plan — P3b (plan 307, 542)', [307, 542], P))
for yasak in ('p345b-rapor', 'p345b-istem', 'p345b-girdi', 'dk-p345-rapor', 'BM-253-P345B', 'BM-253-DKP345', 'yedek-ana/'):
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
AGAC = (f"kendi ağacında (worktree) `git checkout -q --detach t253-p345b` ve `git log --oneline -1` ile doğrula ({UC['p345b']}); FARKIN TABANI t253-p345 ({UC['p345']}); "
        f"`ln -s {ANA}/node_modules node_modules` (`npm ci` YOK). Tarayıcı: `PLAYWRIGHT_BROWSERS_PATH={SP}/pw-1194` (`playwright install` YOK).")
K = f'{SP}/dk-{AD}'
YONTEM = (f"YÖNTEM: prensip §3 — her bulgu GERÇEK programda betikle zorla üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; programın API'si ve gerektiğinde ekran; sahte saat "
          "`config.now` — ders 13), çıktıda sayı (yaşlandırma dilimleri, Faturasız Alacak, 120 / 128 / 129 / 590 / 591 / 570, devrin durdurur / uyarı listesi ve cümlesi, kilit "
          f"reddinin yanıt kodu + gövdesi) VE veri tabanındaki kayıt (ders 3). Eski kod AYRI kopyada DİSKTE: `git worktree add --detach {K}/eski t253-p345`; 2.5.2 ile "
          f"devredilmiş dosya gerekiyorsa o sürümün GERÇEK koduyla API'den: `git worktree add --detach {K}/v252 v2.5.2`; her kopyada `ln -s {ANA}/node_modules <kopya>/node_modules`; "
          f"`git archive` KULLANMA; geçici dosyalar `TMPDIR={K}/tmp`; not defterin `{K}/` (ders 23, 25, 54). İKİ SAAT DİLİMİ: `TZ=UTC` ve `TZ=Europe/Istanbul` (ders 22). "
          "/dev/shm KULLANILMAZ; ağır koşudan önce `free -g` ve `cat /proc/loadavg` — 2 GB'ın altı / yük 4'ün üstü ise bekle; öldürülen koşu BELİRSİZ (ders 2). Koşular `bash "
          "/root/destek-ortam/yuk-kilit.sh timeout -k 5 <sn> <komut>`; 30 dakikayı aşacak koşu parçalara bölünür (kullanıcı 02.12, AYNEN: \"kapsayıcı kopmasına önlem olarak sen ve "
          "ajanlar 30 dakikayı geçecek testleri bölerek yapın\"). Tam `npm test`, kâhin koşucuları, mutabakat / güvenilirlik, uçtan uca yığını ve farkın kendi testlerinin iki TZ / eski "
          "kod koşusu ANA OTURUMDA koşuldu ya da koşuluyor — YENİDEN KOŞMA (CLAUDE.md ÖZ ELEŞTİRİ (3)); yalnız bir kuşkuyu sınayan ya da bulguyu zorla üreten DAR betik koş. HEDEF "
          "SÜRE ~1 saat (program farkı ~15 satır, 3 dosya); 2 saati aşma; yetişmeyeni DENENMEYEN'e nedeniyle yaz. İLK YÜKSEK / ORTA bulguyu üretir üretmez rapor taslağına yaz + "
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
         "reddedebiliyorsa YÜKSEK; dar / görünüm / ileti netliği ORTA / DÜŞÜK — ÖZ ELEŞTİRİ (1)), madde (1 / 2 / 3), madde (NE ARA harfi), dosya:satır, betik yolu + çıktı "
         "(sayılarla), kök neden, eski kodda (t253-p345) durum (GERİLEME mi), en küçük düzeltme önerisi; para / defter kuralı gerekiyorsa 'KULLANICIYA SORULMALI' (iki seçenek + "
         "öneri + sayılar; uç durumsa 'Uç durum böyle kalsın (BİLİNEN SINIR)'; ders 43 — kuralı sen koyma); NE ARA maddelerinin her biri için bir satır; BAŞ MİMAR YORUMLARI için "
         "değerlendirme; DOĞRULANMADI; DENENMEYEN; 'SONRAKİ SÜRÜME' (20.11 kuralı, AYNEN: \"yapılan işlerde döngüye girmeyelim detaylara boğulup, programı yada kullanıcıyı etkileyemem "
         "hususları 2.5.1 sürümüne bırakalım\" — 2.5.3'te de aynen; önerdiğin YENİ denetim / özellik de buraya). Bulgu yoksa açıkça 'YÜKSEK / ORTA YOK'. Okuduğun dosyaların listesi. "
         f"Yedek dalının son commit'i (`git ls-remote origin claude/ajan-253-dk-{AD}`).")
TEST_LISTESI = ', '.join(f'`{t}`' for t in TESTLER)
PROG_LISTESI = ', '.join(f'`{t}`' for t in sorted(PROGRAM))
METIN = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL P345b incelemecisisin — 2.5.3'ün küçük düzeltme turu: madde 1 taksit kartının şüpheli payının devirde taksit vadeleriyle parçalanması (girdi §A); madde 2 Dönem Kilidi reddi iletisinin 1. adımının nötr cümlesi; madde 3 devredilmiş yıl reddi iletisinin 1. adımının aynı nötr cümlesi (girdi §B; PARA / DEFTER / KİLİT / DEVİR KURALI DEĞİŞMEZ). Görevin: bu farkın karar metinlerine uyup uymadığını ve YENİ hata (gerileme) getirip getirmediğini GERÇEK programda bulmak. Yalnız hata ararsın; kod YAZMAZSIN, düzeltmezsin.
{ONCE}

KAPSAM (DURMA KURALI — yalnız bu fark ve onun komşuları): depo {ANA}; {AGAC} FARK: `git diff t253-p345..t253-p345b -- . ':!docs' ':!test/bagimsiz'` — program: {PROG_LISTESI}; testler: {TEST_LISTESI}.

KARAR METİNLERİ: `{DEVAM}/dk-{AD}-girdi.md` (AYNEN) — S-BRLD-2 = A, F-4 = A; iki baş mimar kararı (nötr 1. adım).

DEVİR NEDEN DURDU (ürün kuralı; kullanıcı 27.11.2026 11:39 UTC, AYNEN: "devir yapılırken bir sebeple duruyorya, nedenini kullanıcıya açıkça türkçe yazsın program, önerilerine ek olarak bunuda uygula."): devri durduran HER neden kullanıcıya açık Türkçe cümleyle yazılır — ne oldu, neden duruyor, ne yapmalı, nereye gidilecek; iç kod / İngilizce ileti yok. Madde 2 / 3 iletileri değiştirir — her cümleyi OKU.

BAŞ MİMAR YORUMLARI (değerlendir — karar metnine uyuyor mu; kullanıcıya gösterilir, değiştirebilir):
- (1-a) Payın hangi taksite düştüğü programın borç sırasından okunuyor (taksit, kart kalanı, taksit iadesi aynı 'taksit kartı kalemi' sayılıyor). Kısmen ödenmiş taksit, kısmen şüpheli kart, taksit iadesi, aynı caride kart + fatura + faturasız hareket, ikinci devir ve 2.5.2 ile devredilmiş dosya: devirli = devirsiz dilimler mi, Vade Gecikme aynı mı, Mizan 120 / 128 / 129 ve toplam eski = yeni mi?
- (1-b) Vadesi K'den SONRA olan taksitte şüpheli pay: parça günü vade (gelecek) — Yaşlandırma'da 'Vadesi Gelmemiş' mi görünür, devirsizle aynı mı? Devir Raporu 'Kalemler' satırı ve Devri Yenile aynı kırılımı veriyor mu?
- (2-a) Nötr cümle her kilit reddi yolunda (yeni kayıt, düzenleme, silme, iptal, kart aktarımı, geri getirme, devredilmiş gün) anlamlı mı; bağlı tahsilat iletisi (1. adımsız) değişmedi mi; yanıt kodu / `code` / `lockedUntil` eski = yeni mi?
- (3-a) Devredilmiş yıl reddi: yeni kayıt girerken ve var olan kaydı değiştirirken ileti doğru yönlendiriyor mu; öbür adımlar (Devri Yenile / Geri Al yolu) ve 'Nereye' aynı mı?

NE ARA (her biri için raporda bir satır: denendi / denenmedi + betik):
(a) Madde 1 kabulü ve kenarları (1-a, 1-b) iki saat diliminde, eski kodla karşılaştırmalı.
(b) Madde 2 / 3: bütün kilit ve devredilmiş yıl reddi yollarını `git grep` ile çıkar; programda tetikle, iletiyi oku; ekranda (fatura formu Toplamlar kutusu, Dönem Kilidi kartı) taşma / okunurluk (ders 57).
(c) KOMŞULAR (ders 10): değişen fonksiyonların bütün çağıranları (`git grep`) — Alacak Yaşlandırma, Nakit Akış, Ekstre, Cari Mizanı, mobil özet, Devir Raporu PDF / Excel, Devri Yenile, Geri Al, ikinci devir.
(d) TESTLER: farkın testleri eski kodda (t253-p345) BEKLENEN NEDENLE kırmızı mı (ders 7, 38); ders 59 — kabul sayıları olası yanlış yolların (kartın kayıt günü, ilk taksit, son taksit, tek parça) her birinde FARKLI mı; beklentisi değiştirilen testlerde değişiklik karar metniyle mi açıklanıyor.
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
for r in ('p345b-rapor', 'p345b-istem', 'dk-p345-rapor', 'BM-253-P345B', 'BM-253-DKP345', 'yedek-ana/', 'ANA YANIT'):
    assert r not in _D, f'düzeltme ajanının / ana oturumun işareti ({r})'
for ad, m in ((f'dk-{AD}-girdi.md', GIRDI), (f'dk-{AD}-istem.txt', METIN)):
    yol = f'{ANA}/{DEVAM}/{ad}'
    open(yol, 'w', encoding='utf-8').write(m)
    print(yol, len(m), 'karakter', m.count('\n') + 1, 'satır')
