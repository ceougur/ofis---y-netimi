# -*- coding: utf-8 -*-
# 2.5.3 P345c DAR KONTROLÜ (dk-p345c) — görev metni dk-p345c-istem.txt, girdi dk-p345c-girdi.md (ajan 'dk-p345c', yedek dalı claude/ajan-253-dk-p345c).
# Prensip §3 / §9 iskeleti: fark (t253-p345b → t253-p345c; kâhin dizini ve belgeler HARİÇ) + karar metinleri AYNEN + ana oturumun bulgu kaydı (dk-p345b ORTA-1 + S-DKP345B-1 = A) + baş mimar yorumları ('değerlendir').
# VERİLMEZ (prensip §3): düzeltme ajanının görev metni / girdisi / raporu / kanıtı; önceki dar kontrolün raporu (bulgu metni girdide AYNEN, ana oturumun kaydı olarak); D BM-253-*; 2.5.3 iş listesi ve KAYIT.
# Ana oturum, 17.12.2026. Kullanım: python3 -I docs/devir/2.5.3-DEVAM/dkp345c-uret.py
import os, subprocess
ANA = '/home/user/ofis---y-netimi'
DEVAM = 'docs/devir/2.5.3-DEVAM'
SP = '/root/destek-ortam'
KANIT_GUN = '2026-12-17'
AD = 'p345c'
G = {"__name__": "girdi"}
exec(open(os.path.join(ANA, DEVAM, "girdi-uret.py"), encoding="utf-8").read(), G)
L, P = G["L"], G["P"]
def git(*a):
    r = subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True)
    assert r.returncode == 0, ' '.join(a) + ': ' + r.stderr
    return r.stdout.strip()
UC = {'p345b': 'e2689048a', 'p345c': 'd9d8a93c7'}
for ad, sha in UC.items():
    assert git('rev-parse', f't253-{ad}^{{commit}}').startswith(sha), f't253-{ad} beklenen {sha} değil'
PROGRAM = set(y for y in git('diff', '--name-only', 't253-p345b', 't253-p345c', '--', 'server', 'client').split('\n') if y)
TESTLER = sorted(y for y in git('diff', '--name-only', 't253-p345b', 't253-p345c', '--', 'test', ':!test/bagimsiz').split('\n') if y)
assert PROGRAM == {'server/lib/obligation-queue.mjs'}, PROGRAM
assert TESTLER == ['test/devir-p4a-yaslandirma-253.test.mjs'], TESTLER
assert "S-BRLD-2" in L[236 - 1] and L[362 - 1].startswith("- S-BRLD-2") and L[869 - 1].startswith("- BM-SORU-46")
assert P[278 - 1].startswith("**P4a") and P[456 - 1].startswith("**F-4") and P[307 - 1].startswith("| **P3b**") and P[542 - 1].startswith("- Kilit iletilerinin (P3b)")
def blok(baslik, satirlar, kaynak):
    return [f'### {baslik}', '\n\n'.join(kaynak[n - 1] for n in satirlar), '']
B0 = ("Önceki tur (t253-p345 → t253-p345b) kararı, KISA: S-BRLD-2 = A ve F-4 = A — devirde şüpheli devir satırı kalemlere bölünür ve her parça kendi gününü (taksit kartında "
      "taksitin vadesini) alır; devirli = devirsiz Alacak Yaşlandırma dilimleri. Toplam / bakiye / Mizan değişmez. (Karar metinleri aşağıda AYNEN.)")
ORTA1 = git('show', '74cb17b1a:docs/devir/2.5.3-DEVAM/dk-p345b-rapor.md').split('\n')  # dk-p345b raporu (yedek dalı ucu), bulgu bölümleri AYNEN
_b = ORTA1.index(next(l for l in ORTA1 if l.startswith('## Bulgu ORTA-1')))
_s = ORTA1.index(next(l for l in ORTA1 if l.startswith('## Önceden var olan bulgu')))
_n = ORTA1.index('## NE ARA')
def _temiz(satirlar):
    return [l for l in satirlar if not l.startswith('- Betik:')]
B1 = '\n'.join(_temiz(ORTA1[_b + 1:_s])).strip()
B2 = '\n'.join(_temiz(ORTA1[_s + 1:_n])).strip()
YU = ("ANA OTURUM YENİDEN ÜRETTİ (14.12.2026; aynı betik, t253-p345b, TZ=UTC ve Europe/Istanbul): ORTA-1 — devirli 'A 2026-11-20 in 500 account Tahsil Edilecek Borç', devirsiz "
      "'A kart … 3. taksit (kalan)'; eski kod (t253-p345) iki TZ devirli = devirsiz. ÖNCE-1 — devirli VG 600 · 31–60 1.000, cari Gecikmiş 400; devirsiz VG 1.000 · 31–60 600, "
      "Gecikmiş 0. Karar: ORTA-1 kural sorusu değil (karar 'devirli = devirsiz') → düzeltildi; ÖNCE-1 kapama sırası → kullanıcıya soruldu (aşağıda).")
SORU = ("S-DKP345B-1 (kullanıcıya soruldu; YANITLANDI 14.12.2026 03:49 UTC, kullanıcı AYNEN: \"Önerini uygula\" → A; ders 43 — devirden sonra taksit tahsilatının kapama sırası): "
        "taksit kartının (taksitler 20.11.2026 ve 20.01.2027, 1.000'er) 1. taksiti şüpheliye alınıp devredildi; yeni yılda karta 400 taksit tahsilatı girildi. Devirsiz dosyada 400 "
        "gecikmiş şüpheli 1. taksidi kapatır (Gecikmiş 0, VG 1.000 · 31–60 600). Devirli dosyada (eski ve yeni kod aynı) 400 gelecek 2. taksidi kapatır (VG 600 · 31–60 1.000; cari "
        "kartında Gecikmiş 400; Nakit Akış'ta ayrıca 400 'Tahsil Edilecek Borç'). Toplam 1.600 iki dosyada aynı. A (ÖNERİ): karta gelen taksit tahsilatı önce şüpheliye (128) "
        "alınmış taksit parçasını kapatsın — devirli = devirsiz, F-4 = A ile aynı yön. B: bugünkü gibi kalsın. C: Uç durum böyle kalsın (BİLİNEN SINIR). Yaygın programlarda nasıl: okunmadı.")
GIRDI = '\n'.join(
    [f'# DAR KONTROL P345c — KARAR METİNLERİ VE BULGU KAYDI (AYNEN; üretici {DEVAM}/dkp345c-uret.py)', '',
     'Karar metinleri kullanıcıya gösterildi; dayanağın bunlar ve programın kendisi. Kaynaklar: docs/2.5.2-IS-LISTESI.md (L satır no), docs/devir/2.5.3-PLAN-TASLAK.md (plan satır no).', '',
     '## A. Bu turun konusu 1 — önceki dar kontrolün bulgusu ORTA-1 (AYNEN; ana oturum yeniden üretti)', '', B1, '',
     '## B. Bu turun konusu 2 — önceden var olan bulgu ÖNCE-1 (AYNEN) ve kullanıcının kararı', '', B2, '', YU, '', SORU, '',
     '## C. Önceki turun kararı (bağlam; bu turda DEĞİŞMEZ)', '', B0, '']
    + blok('Plan — P4a ve F-4 (plan 278–283, 456–466)', list(range(278, 284)) + list(range(456, 467)), P)
    + blok('İş listesi B 236 ve kararlar S-BRLD-2 / BM-SORU-46 (F-4 = A) (L 236, 362, 869)', [236, 362, 869], L))
for yasak in ('p345c-rapor', 'p345c-istem', 'p345c-girdi', '/p345c-uret', 'dk-p345b-rapor', 'BM-253-', 'yedek-ana/', 'docs/kanit/2026-12-14'):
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
AGAC = (f"kendi ağacında (worktree) `git checkout -q --detach t253-p345c` ve `git log --oneline -1` ile doğrula ({UC['p345c']}); FARKIN TABANI t253-p345b ({UC['p345b']}); "
        f"`ln -s {ANA}/node_modules node_modules` (`npm ci` YOK). Tarayıcı: `PLAYWRIGHT_BROWSERS_PATH={SP}/pw-1194` (`playwright install` YOK).")
K = f'{SP}/dk-{AD}'
YONTEM = (f"YÖNTEM: prensip §3 — her bulgu GERÇEK programda betikle zorla üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; programın API'si ve gerektiğinde ekran; sahte saat "
          "`config.now` — ders 13), çıktıda sayı (yaşlandırma dilimleri, Faturasız Alacak, 120 / 128 / 129 / 590 / 591 / 570, devrin durdurur / uyarı listesi ve cümlesi, kilit "
          f"reddinin yanıt kodu + gövdesi) VE veri tabanındaki kayıt (ders 3). Eski kod AYRI kopyada DİSKTE: `git worktree add --detach {K}/eski t253-p345b`; 2.5.2 ile "
          f"devredilmiş dosya gerekiyorsa o sürümün GERÇEK koduyla API'den: `git worktree add --detach {K}/v252 v2.5.2`; her kopyada `ln -s {ANA}/node_modules <kopya>/node_modules`; "
          f"`git archive` KULLANMA; geçici dosyalar `TMPDIR={K}/tmp`; not defterin `{K}/` (ders 23, 25, 54). İKİ SAAT DİLİMİ: `TZ=UTC` ve `TZ=Europe/Istanbul` (ders 22). "
          "/dev/shm KULLANILMAZ; ağır koşudan önce `free -g` ve `cat /proc/loadavg` — 2 GB'ın altı / yük 4'ün üstü ise bekle; öldürülen koşu BELİRSİZ (ders 2). Koşular `bash "
          "/root/destek-ortam/yuk-kilit.sh timeout -k 5 <sn> <komut>`; 30 dakikayı aşacak koşu parçalara bölünür (kullanıcı 02.12, AYNEN: \"kapsayıcı kopmasına önlem olarak sen ve "
          "ajanlar 30 dakikayı geçecek testleri bölerek yapın\"). Tam `npm test`, kâhin koşucuları, mutabakat / güvenilirlik, uçtan uca yığını ve farkın kendi testlerinin iki TZ / eski "
          "kod koşusu ANA OTURUMDA koşuldu ya da koşuluyor — YENİDEN KOŞMA (CLAUDE.md ÖZ ELEŞTİRİ (3)); yalnız bir kuşkuyu sınayan ya da bulguyu zorla üreten DAR betik koş. HEDEF "
          "SÜRE ~1 saat (program farkı ~80 satır, 1 dosya — borç sırası); 2 saati aşma; yetişmeyeni DENENMEYEN'e nedeniyle yaz. İLK YÜKSEK / ORTA bulguyu üretir üretmez rapor taslağına yaz + "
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
         "(sayılarla), kök neden, eski kodda (t253-p345b) durum (GERİLEME mi), en küçük düzeltme önerisi; para / defter kuralı gerekiyorsa 'KULLANICIYA SORULMALI' (iki seçenek + "
         "öneri + sayılar; uç durumsa 'Uç durum böyle kalsın (BİLİNEN SINIR)'; ders 43 — kuralı sen koyma); NE ARA maddelerinin her biri için bir satır; BAŞ MİMAR YORUMLARI için "
         "değerlendirme; DOĞRULANMADI; DENENMEYEN; 'SONRAKİ SÜRÜME' (20.11 kuralı, AYNEN: \"yapılan işlerde döngüye girmeyelim detaylara boğulup, programı yada kullanıcıyı etkileyemem "
         "hususları 2.5.1 sürümüne bırakalım\" — 2.5.3'te de aynen; önerdiğin YENİ denetim / özellik de buraya). Bulgu yoksa açıkça 'YÜKSEK / ORTA YOK'. Okuduğun dosyaların listesi. "
         f"Yedek dalının son commit'i (`git ls-remote origin claude/ajan-253-dk-{AD}`).")
TEST_LISTESI = ', '.join(f'`{t}`' for t in TESTLER)
PROG_LISTESI = ', '.join(f'`{t}`' for t in sorted(PROGRAM))
METIN = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL P345c incelemecisisin — 2.5.3'ün borç sırası düzeltme turu (PARA ÇEKİRDEĞİ): konu 1, önceki dar kontrolün ORTA-1 gerilemesi — kısmen şüpheli taksitte devirli dosyanın yeni yıl borç sırası şüpheli payı devir parçası yerine kartın taksitine koyuyordu (girdi §A); konu 2, kullanıcının S-DKP345B-1 = A kararı — devirden sonra karta gelen taksit tahsilatı önce şüpheliye (128) alınmış taksit parçasını kapatır, devirli = devirsiz (girdi §B). Görevin: bu farkın karar metinlerine uyup uymadığını ve YENİ hata (gerileme) getirip getirmediğini GERÇEK programda bulmak. Yalnız hata ararsın; kod YAZMAZSIN, düzeltmezsin.
{ONCE}

KAPSAM (DURMA KURALI — yalnız bu fark ve onun komşuları): depo {ANA}; {AGAC} FARK: `git diff t253-p345b..t253-p345c -- . ':!docs' ':!test/bagimsiz'` — program: {PROG_LISTESI}; testler: {TEST_LISTESI}.

KARAR METİNLERİ: `{DEVAM}/dk-{AD}-girdi.md` (AYNEN) — ORTA-1 bulgu metni ve ana oturumun yeniden üretimi, S-DKP345B-1 = A, önceki turun S-BRLD-2 = A / F-4 = A kararı (bağlam).

DEVİR NEDEN DURDU (ürün kuralı; kullanıcı 27.11.2026 11:39 UTC, AYNEN: "devir yapılırken bir sebeple duruyorya, nedenini kullanıcıya açıkça türkçe yazsın program, önerilerine ek olarak bunuda uygula."): devri durduran HER neden kullanıcıya açık Türkçe cümleyle yazılır — ne oldu, neden duruyor, ne yapmalı, nereye gidilecek; iç kod / İngilizce ileti yok. Bu fark devir denetimini değiştirmiyor görünüyor — devir ön denetimi, Devri Yenile ve Geri Al'ın eski = yeni olduğunu bir veride gör.

BAŞ MİMAR YORUMLARI (değerlendir — karar metnine uyuyor mu; kullanıcıya gösterilir, değiştirebilir):
- (1-a) Eşit vadede devrin şüpheli parça satırı kart taksitinden ÖNCE tutuluyor. Aynı vadeli iki taksit (biri şüpheli, öbürü değil), kısmen ödenmiş + kısmen şüpheli taksit, ikinci devir (parça satırı yeniden devredilince adı / günü), 2.5.2 ile devredilmiş dosya (tek parçalı şüpheli satır) — devirli = devirsiz mi (Nakit Akış kalemi ve kaynağı, Vade Takip / takvim, Geciken Taksitler, Alacak Yaşlandırma, cari kartı Gecikmiş)?
- (1-b) Ana oturumun ölçtüğü sınır: borç sırasında 'parça önce' kuralı yalnız EŞİT vadede mi uygulanıyor? Parçadan DAHA ERKEN vadeli, şüphesiz açık bir kalem kurulabilir mi (fatura vadesi, Borç Yaz, açılış bakiyesi, iade, taksit iadesi, Excel'den gelen açılış)? Kurulabiliyorsa 'parçayı her zaman öne al' yanlış yolu ile bu kod ayrışıyor mu — ayrışmıyorsa testler bu yolu ayırt edemez (ders 59).
- (2-a) Karta gelen taksit tahsilatı önce şüpheli parçayı kapatıyor: 'Hangi Taksite' seçili tahsilat (yalnız o taksitin parçası), seçimsiz tahsilat, tahsilat parçadan büyük (artan kısım kartın taşınan taksitine), birden çok parça, tahsilat iptali / silinmesi / düzenlenmesi (parça yeniden açılıyor mu), Dönem Kilidi'nin altındaki tahsilat, devir açılış ödemesi (hariç olmalı). Her birinde bakiye, 120 / 128 / 129 Mizan ve Alacak Yaşlandırma özeti eski = yeni toplam, devirli = devirsiz dilimler mi?
- (2-b) Ana oturumun gördüğü (eski kodda da aynı türden; kart okuyucusu bu farkın dışında): Taksit Kartları satırında devirli dosyada şüpheliye aktarılan pay kartta görünmüyor — C kartı (2.000; 1. taksit 1.000 şüpheli; devirden sonra 400 taksit tahsilatı) devirsiz Ödenen 400 / Kalan 1.600, devirli YENİ Ödenen 1.000 / Kalan 1.000 (eski: 1.400 / 600). Cari bakiyesi (1.600) iki dosyada aynı. Bu fark tahsilatın kartta 'görünmemesine' (kullanıcı kartta 400'ü göremez) yol açıyor mu; kullanıcının taksit kartında, tahsilat formunda, Geciken Taksitler'de, cari ekstresinde ve WhatsApp / taksit hatırlatmasında gördüğü sayı ne? Gerileme mi, yoksa önceki görünümün aynı sınıfı mı? Para kuralıysa 'KULLANICIYA SORULMALI'.
- (2-c) Ana oturumun gördüğü (eski kodda da): devirli dosyada K'den önceki fatura kalemi Nakit Akış ve takvimde kaynağı 'Satış faturası' değil 'Tahsil Edilecek Borç' / cari olarak görünüyor; Devir Raporu'nun şüpheli satırlarının sırası saat dilimine göre değişiyor (içerik aynı). Bu farkla ilgisi var mı — yalnız ilgisi varsa bulgu.

NE ARA (her biri için raporda bir satır: denendi / denenmedi + betik):
(a) Konu 1 ve 2'nin kabulü ve kenarları (1-a, 1-b, 2-a) iki saat diliminde, eski kodla (t253-p345b) karşılaştırmalı.
(b) KİLİT VE KAYIT BAĞI: tahsilatın parçaya bağlanması kayıt bağını / kilit sınırını (bağlı tahsilat sınırı, kilitli dönemdeki tahsilatın düzenlenmesi) değiştiriyor mu — reddedilmesi gereken işlem geçiyor ya da geçmesi gereken reddediliyor mu (yanıt kodu + gövde + veri tabanı).
(c) KOMŞULAR (ders 10, 60): değişen fonksiyonların bütün çağıranları (`git grep`) — Alacak Yaşlandırma, Nakit Akış, Vade Takip / takvim, Geciken Taksitler, Taksit Kartları, Ekstre, Cari Mizanı, mobil özet, Devir Raporu, Devri Yenile, Geri Al, ikinci devir, devirsiz dosya (devir satırı yokken davranış eski = yeni olmalı).
(d) TESTLER: farkın testleri eski kodda (t253-p345b) BEKLENEN NEDENLE kırmızı mı (ders 7, 38); ders 59 — kabul sayıları olası yanlış yolların (parçayı her zaman öne al, belge tarihine göre sırala, tahsilatı kartın taşınan taksitine yaz, 'Hangi Taksite' seçimini yok say) her birinde FARKLI mı; ayırt edemeyen yanlış yolu yaz.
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
for r in ('p345c-rapor', 'p345c-istem', 'p345c-girdi', 'dk-p345b-rapor', 'BM-253-', 'yedek-ana/', 'ANA YANIT'):
    assert r not in _D, f'düzeltme ajanının / ana oturumun işareti ({r})'
for ad, m in ((f'dk-{AD}-girdi.md', GIRDI), (f'dk-{AD}-istem.txt', METIN)):
    yol = f'{ANA}/{DEVAM}/{ad}'
    open(yol, 'w', encoding='utf-8').write(m)
    print(yol, len(m), 'karakter', m.count('\n') + 1, 'satır')
