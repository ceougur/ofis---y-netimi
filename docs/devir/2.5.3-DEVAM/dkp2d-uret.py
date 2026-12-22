# -*- coding: utf-8 -*-
# 2.5.3 P2d + P2e DAR KONTROLÜ (dk-p2d) — görev metni dk-p2d-istem.txt, girdi dk-p2d-girdi.md (ajan 'dk-p2d', yedek dalı claude/ajan-253-dk-p2d).
# Prensip §3 / §9 iskeleti: fark (t253-p2c → t253-p2e = P2d düzeltme turu + P2e (S-P2D-1 = A, ana oturum); kâhin dizini HARİÇ) + karar metinleri AYNEN (S-D4A8-2, S-P2-ESKI-B,
# BM-253-SORU-6, S-P2D-1 ve yanıtı, ana oturumun bulgu kaydı BM-253-DKP2C-R, dk-p2c'nin Y-1c / Y-1 kalıntısı bulguları) + baş mimar yorumları ('değerlendir').
# VERİLMEZ (prensip §3): P2d ajanının görev metni / girdisi / raporu / kanıtı; D BM-253-P2D-0 / P2D-R / SORU-10; 2.5.3 iş listesi ve KAYIT.
# Ortak bölümler (ÖNCE / YÖNTEM / KESİNTİ / RAPOR) dkp2c-uret.py'den alınır (kaynağından kesilip; yalnız ad, taban ve izinli betik değişir).
# Ana oturum, 13.12.2026. Kullanım: python3 -I docs/devir/2.5.3-DEVAM/dkp2d-uret.py
import os, subprocess
ANA = '/home/user/ofis---y-netimi'
DEVAM = 'docs/devir/2.5.3-DEVAM'
SP = '/root/destek-ortam'
KANIT_GUN = '2026-12-13'
AD = 'p2d'
DKP2_COMMIT = 'bc07723e1'
def git(*a):
    r = subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True)
    assert r.returncode == 0, ' '.join(a) + ': ' + r.stderr
    return r.stdout.strip()
UC = {'taban': '2b3282a3a', 'p2b': '5323a7d62', 'p2c': '81a708429', 'p2d': '157cd19ef', 'p2e': 'bb49c6207'}
for ad, sha in UC.items():
    assert git('rev-parse', f't253-{ad}^{{commit}}').startswith(sha), f't253-{ad} beklenen {sha} değil'
PROGRAM = {'server/lib/vat-carry.mjs'}
gercek = set(y for y in git('diff', '--name-only', 't253-p2c', 't253-p2e', '--', '.', ':!docs', ':!test').split('\n') if y)
assert gercek == PROGRAM, 'program farkının yolları değişmiş: ' + ', '.join(sorted(gercek ^ PROGRAM))
TESTLER = sorted(y for y in git('diff', '--name-only', 't253-p2c', 't253-p2e', '--', 'test', ':!test/bagimsiz').split('\n') if y)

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
         satir('docs/devir/2.5.3-IS-LISTESI.md', '- S-P2D-1 (', 'YANITLANDI'),
         satir('docs/devir/2.5.3-IS-LISTESI.md', '- BM-253-DKP2C-R (', 'Y-1c YÜKSEK, GERİLEME')]
DK = git('show', f'{DKP2_COMMIT}:{DEVAM}/dk-p2c-rapor.md')
Y1C = bolum(DK, '### Y-1c (YÜKSEK', '### Y-1 KALINTISI')
E2 = bolum(DK, '### Y-1 KALINTISI', '## NE ARA')
GIRDI = '\n'.join([
    f'# DAR KONTROL P2d — KARAR METİNLERİ VE KAPATILAN BULGULAR (AYNEN; üretici {DEVAM}/dkp2d-uret.py)', '',
    'Bu dosyadaki karar metinleri kullanıcıya gösterildi; dayanağın bunlar ve programın kendisi. §2–§3 önceki dar kontrolün (dk-p2c) bulgularıdır — P2d ve P2e bunları kapatmak için yapıldı.', '',
    '## 1. Kullanıcı kararları ve ana oturumun bulgu kaydı (docs/2.5.2-IS-LISTESI.md S-D4A8-2; docs/devir/2.5.3-IS-LISTESI.md S-P2-ESKI-B, BM-253-SORU-6, S-P2D-1, BM-253-DKP2C-R)', '',
    '\n\n'.join(KARAR), '',
    f'## 2. Kapatılan bulgu Y-1c (dk-p2c raporu, commit {DKP2_COMMIT}; AYNEN)', '', Y1C, '',
    '## 3. Kapatılan bulgu: Y-1 kalıntısı E2 (aynı rapor; AYNEN)', '', E2, ''])
# S-P2D-1 satırı kaydın adını (D BM-253-P2D-R), DKP2C-R ana oturumun betik yolunu anar — OKUMA listesi onları yasaklar; öbür bölümlerde yok
_G = GIRDI.replace(KARAR[4], '').replace(KARAR[3], '')
for yasak in ('p2d-rapor', 'p2d-istem', 'p2d-girdi', 'BM-253-P2D-', 'BM-253-SORU-10', 'yedek-ana/', 'p2e-yk'):
    assert yasak not in _G, yasak

ONCE = ("ÖNCE oku: `CLAUDE.md` (anayasa, test kuralı, dersler 1–60 — özellikle 5, 6, 10, 13, 22, 43, 59, 60; Açık iş'teki 'DEVİR NEDEN DURDU' ürün kuralı; Verimlilik 'ÖZ "
        "ELEŞTİRİ'), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (TAMAMI — §3 senin kuralların), `docs/erp/MUHASEBELESTIRME-KURAL-KITABI.md` (KDV mahsubu, 190 / 191 / 360, devir — "
        f"gereken bölümler), karar metinleri dosyası `{DEVAM}/dk-{AD}-girdi.md` (TAMAMI). OKUMA (bağımsızlık — prensip §3; yalnız farkı, kararları ve programın kendisini kullan): "
        f"düzeltme ajanlarının ve öbür ajanların görev metinleri, girdileri, raporları ve üreticileri (`{DEVAM}/` altında HER dosya — bu görev metni, karar metinleri dosyan ve kendi "
        "rapor dosyan HARİÇ; `docs/devir/2.5.2-DEVAM/**`), 2.5.3 iş listesi ve KAYIT dosyası (`docs/devir/2.5.3-IS-LISTESI*.md` — gereken kararlar girdi dosyanda AYNEN), kâhin "
        "dizini (`test/bagimsiz/**`), kanıtlar (`docs/kanit/` altında bütün günler — farkı `':!docs'` ile al; KENDİ klasörün HARİÇ; YALNIZ dk-p2c'nin betikleri izinli: "
        f"`git show {DKP2_COMMIT}:docs/kanit/{KANIT_GUN}/dk-p2c/<ad>` — ortak.mjs, ortak-dkp2.mjs, uret-v252.mjs, ac.mjs, ikinci-devir.mjs, uret-c.mjs, s3-dkp2.mjs; dk-p2c'nin v2.5.2 ile ürettiği veri `/root/destek-ortam/dk-p2c/veri/<KİP>` — yalnız KOPYASINI aç), ajanların "
        f"yedek dalları (`claude/ajan-253-*` — kendi dalın ve dk-p2c'nin {DKP2_COMMIT}'i HARİÇ), ana oturumun kanıtı (yedek dalı `claude/ajan-253-ana`, `/root/destek-ortam/ana-*`), "
        "öbür ajanların klasörleri (`/root/destek-ortam/` altında kendi klasörünün ve dk-p2c/veri'nin DIŞINDAKİ her şey — `pw-1194`, `yuk-kilit.sh` ve kilitler kullanılır), çalışma ağaçları "
        "(`/home/user/ofis---y-netimi/.claude/worktrees/**` — kendi ağacın HARİÇ). Farktaki TEST dosyalarını ve fikstürleri OKURSUN — onlar incelemenin konusu; yorumlarındaki "
        "gerekçeyi kanıt sayma, davranışı programda kendin üret.")
AGAC = (f"kendi ağacında (worktree) `git checkout -q --detach t253-p2e` ve `git log --oneline -1` ile doğrula ({UC['p2e']}); FARKIN TABANI t253-p2c ({UC['p2c']} — P2 + P2b + P2c, "
        f"önceki dar kontrolün (dk-p2c) incelediği kod); `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK).")
K = f'{SP}/dk-{AD}'
YONTEM = (f"YÖNTEM: prensip §3 — her bulgu GERÇEK programda betikle zorla üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; programın API'si; sahte saat `config.now` — ders 13), "
          "çıktıda sayı (KDV Mahsup Fişi listesi durumu, KDV Özeti satırları, yeniden mahsubun 191 / 360 tutarları, mizan 191 / 190 / 360, devir ön denetiminin durdurur / uyarı "
          f"listesi ve cümlesi) VE veri tabanındaki kayıt (ders 3). Eski kod AYRI kopyada DİSKTE: `git worktree add --detach {K}/eski t253-p2c`; 2.5.2 ile DEVREDİLMİŞ dosya "
          f"o sürümün GERÇEK koduyla API'den üretilir: `git worktree add --detach {K}/v252 t253-taban` (sonra yeni / eski kod AYNI veri klasörünün KOPYASIYLA açılır); her "
          f"kopyada `ln -s {ANA}/node_modules <kopya>/node_modules`; `git archive` KULLANMA; test geçici dosyaları `TMPDIR={K}/tmp`; not defterin `{K}/` (ders 23, 25, 54). "
          "İKİ SAAT DİLİMİ: `TZ=UTC` ve `TZ=Europe/Istanbul` (ders 22). /dev/shm KULLANILMAZ; ağır koşudan önce `free -g` ve `cat /proc/loadavg` — 2 GB'ın altı / yük 4'ün üstü ise "
          "bekle; öldürülen koşu BELİRSİZ (ders 2). Koşular `bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 <sn> <komut>`; 30 dakikayı aşacak koşu parçalara bölünür (kullanıcı "
          "02.12, AYNEN: \"kapsayıcı kopmasına önlem olarak sen ve ajanlar 30 dakikayı geçecek testleri bölerek yapın\"). Tam `npm test`, kâhin koşucuları, muhasebe sürücüsü, "
          "mutabakat / güvenilirlik, uçtan uca yığını ve farkın kendi testlerinin iki TZ / eski kod / mutant koşusu ANA OTURUMDA koşuldu ya da koşulacak — YENİDEN KOŞMA (CLAUDE.md ÖZ "
          "ELEŞTİRİ (3)); yalnız bir kuşkuyu sınayan ya da bulguyu zorla üreten DAR betik koş. HEDEF SÜRE ~1,5 saat (fark: 1 program dosyası, ~60 satır); 2,5 saati aşma; yetişmeyeni "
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
         "YÜKSEK; dar / görünümse ORTA / DÜŞÜK — ÖZ ELEŞTİRİ (1)), madde (NE ARA harfi), dosya:satır, betik yolu + çıktı (sayılarla), kök neden, eski kodda (t253-p2c) durum "
         "(GERİLEME mi), en küçük düzeltme önerisi; KDV kuralı gerekiyorsa 'KULLANICIYA SORULMALI' (iki seçenek + öneri + sayılar; uç durumsa 'Uç durum böyle kalsın (BİLİNEN "
         "SINIR)'; ders 43 — kuralı sen koyma); NE ARA maddelerinin her biri için bir satır; BAŞ MİMAR YORUMLARI için değerlendirme; DOĞRULANMADI; DENENMEYEN; 'SONRAKİ SÜRÜME' "
         "(20.11 kuralı, AYNEN: \"yapılan işlerde döngüye girmeyelim detaylara boğulup, programı yada kullanıcıyı etkileyemem hususları 2.5.1 sürümüne bırakalım\" — 2.5.3'te de "
         "aynen; önerdiğin YENİ denetim / özellik de buraya). Bulgu yoksa açıkça 'YÜKSEK / ORTA YOK'. Okuduğun dosyaların listesi. Yedek dalının son commit'i "
         f"(`git ls-remote origin claude/ajan-253-dk-{AD}`).")
TEST_LISTESI = ', '.join(f'`{t}`' for t in TESTLER)
METIN = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL P2d incelemecisisin — 2.5.3'ün KDV devri düzeltme turları P2d ve P2e: önceki dar kontrolün YÜKSEK bulgusu Y-1c (gerileme: 2.5.3'ün kendi devrinde önceki yılın mahsupsuz aylarındaki 'artı önce, eksi sonra' hareketi açılış artığı doğuruyordu; girdi §2) ve Y-1 kalıntısını (E2; §3) kapatmak için açılış artığının ölçüsünü değiştiren fark, ve kullanıcı kararı S-P2D-1 = A'nın (önceki yılların mahsupsuz aylarında NET EKSİ kalan 191 de yeni yılın ilk mahsubunda düşülmez) uygulaması. Görevin: bu farkın karar metinlerine uyup uymadığını, bulguları gerçekten kapatıp kapatmadığını ve YENİ hata (gerileme) getirip getirmediğini GERÇEK programda bulmak. Yalnız hata ararsın; kod YAZMAZSIN, düzeltmezsin.
{ONCE}

KAPSAM (DURMA KURALI — yalnız bu fark ve onun komşuları): depo {ANA}; {AGAC} FARK: `git diff t253-p2c..t253-p2e -- . ':!docs' ':!test/bagimsiz'` — program: `server/lib/vat-carry.mjs` (açılış artığının ölçüsü — `vatOpeningResidue`); testler ve fikstürler: {TEST_LISTESI}.

KARAR METİNLERİ: `{DEVAM}/dk-{AD}-girdi.md` (AYNEN) — S-D4A8-2 = B (önceki yılların mahsupsuz ayları uyarır, açılışla devreder; 191 bakiyeleri aynı), S-P2-ESKI-B = A ve yanıtı BM-253-SORU-6 (2.5.2'nin taşıması geçerli sayılır; Ocak 'Mahsuptan Sonra Değişti' görünmez; Geri Al + yeniden mahsupta artık yine Ocak'a taşınır), S-P2D-1 = A (önceki yılların mahsupsuz aylarında net eksi kalan 191 düşülmez, devirli = devirsiz), ana oturumun bulgu kaydı BM-253-DKP2C-R, dk-p2c'nin Y-1c ve Y-1 kalıntısı bulguları.

DEVİR NEDEN DURDU (ürün kuralı; kullanıcı 27.11.2026 11:39 UTC, AYNEN: "devir yapılırken bir sebeple duruyorya, nedenini kullanıcıya açıkça türkçe yazsın program, önerilerine ek olarak bunuda uygula."): devri durduran HER neden kullanıcıya açık Türkçe cümleyle yazılır — ne oldu (kayıt / cari / tutar / tarih), devir neden duruyor, ne yapmalı, nereye gidilecek; iç kod / İngilizce ileti yok; birden çok neden birlikte; Devir Raporu'nda da. Bu fark ileti METNİ değiştirmez; ama hangi verinin hangi cümleyle durduğunu değiştirir — durduran / durdurmayan her durumu bu ölçüyle OKU.

BAŞ MİMAR YORUMLARI (değerlendir — karar metnine uyuyor mu; kullanıcıya gösterilir, değiştirebilir):
- (P2d-a) ÖLÇÜ: devredilen yılın artı hücresi kendinden önceki EN YAKIN eksiyle eşleşir (yıl aşan ya da yıl içi S4 çiftinin ikinci yarısı; kısmi tutarda kalan taraf sürer); kalan daha eski yıl hücreleri işaretten bağımsız SAYILMAZ (S-D4A8-2 = B, S-P2D-1 = A); artık = devredilen yılın eşlenmeyen eksileri + eşlenmeyen artıları. 2.5.3'ün kendi devrinde her veride devirli = devirsiz mi (Ocak ödenecek, mizan 191 / 360)? Kendi rastgele önceki yıl dizilerini kur (alış / eski yönlü iade / mahsuplu ve mahsupsuz ay karışık) — hangi desen hâlâ ayrışıyor?
- (P2d-b) KISMİ YIL AŞAN ÇİFT: 2.5.2 verisinde önceki yılın azalışının yalnız bir kısmını devredilen yılın mahsubu karşılamışsa (ör. 2025-12 −30 / 2026-01 +10), kalan −20 artık S-P2D-1 = A ile sayılmıyor (önce sayılıyordu). Böyle bir 2.5.2 verisi v2.5.2'nin GERÇEK koduyla üretilebiliyor mu? Üretilebiliyorsa sayılmaması S-P2-ESKI-B = A'ya (2.5.2'nin taşıması geçerli) uyuyor mu — sayılarla.
- (P2d-c) TEK HESAP: artığın bütün okuyucuları (KDV Mahsup Fişi listesi, ön izleme, yeniden mahsup, KDV Özeti ve zinciri, devir ön denetimi, devir planı, ikinci devir) aynı veride aynı sayıyı mı gösteriyor — C1 ve E1 / E2'de yan yana koy.
- (P2d-d) P2e (S-P2D-1 = A) ana oturumca uygulandı: P2c'nin sıralı ölçüsü tamamen kaldırıldı. Kaldırılan ölçünün kapsadığı bir yol (ör. önceki yılın S4 çifti + mahsupsuz ay birlikte, iki önceki yıl, aynı ayda artı ve eksi) şimdi yanlış mı?
- (P2d-e) GERİLEME: P2c'de doğru olan veriler (önceki yıl hücresi olmayan / yalnız artı mahsupsuz ay / yıl aşan S4 çifti / yıl içi S4 çifti / Ocak'ı Geri Al edilmiş 2.5.2 dosyası / Şubat'ı da mahsuplu 2.5.2 dosyası) bu farkla DEĞİŞMEDİ mi?

NE ARA (her biri için raporda bir satır: denendi / denenmedi + betik):
(a) Y-1c KAPANDI MI: dk-p2c'nin C1'i (2.5.3'ün kendi devri) ve E1'i (v2.5.2 verisi) yeni kodla — liste, KDV Özeti, Geri Al → ön izleme, yeniden mahsup, mizan 191 / 360, ikinci devir (bugün 05.02.2028); iki saat dilimi; devirsiz eşle karşılaştır.
(b) E2 KAPANDI MI: aynı sayılar.
(c) ÖLÇÜNÜN KENARLARI (P2d-a, P2d-b, P2d-d): her biri gerçek programın API'siyle (2.5.2 verisi v2.5.2'nin gerçek koduyla) kurulur, yeni ve eski (t253-p2c) kodla açılır.
(d) S-P2D-1 = A: önceki yılın mahsuplu ayında indirilmiş alışın mahsupsuz ayda eski yönde iadesi — devirli = devirsiz mi; 191'deki eksi yerinde mi; ön denetim bu dosyada ne diyor?
(e) KOMŞULAR (ders 10): `git grep vatOpeningResidue` ile BÜTÜN çağıranlar; Vergi Ödemesi, Mizan, Bilanço / Gelir Tablosu 191 / 360 — devirli dosyada eski kodla fark yalnız beklenen yerde mi.
(f) TESTLER: yeni test ve fikstürler (E1 / E2 / E3 / E5) eski kodda (t253-p2c) BEKLENEN NEDENLE kırmızı mı (ders 7, 38, 51); ders 59 — kabul sayıları olası yanlış yolların (P2c'nin sıralı eşlemesi, bütün hücreleri netleştiren, yalnız devredilen yıl, net eksi bloğu sayan, ilk eksiyle eşleyen) her birinde FARKLI mı; fikstür v2.5.2'nin gerçek koduyla mı üretilmiş (üreticisini oku, bir kipini kendin yeniden üret ve karşılaştır).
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
for r in ('p2d-rapor', 'p2d-istem', 'p2d-girdi', 'BM-253-P2D-', 'BM-253-SORU-10', 'yedek-ana/', 'ANA YANIT', 'kanit/2026-12-13/p2d/'):
    assert r not in _D, f'düzeltme ajanının / ana oturumun işareti ({r})'
for ad, m in ((f'dk-{AD}-girdi.md', GIRDI), (f'dk-{AD}-istem.txt', METIN)):
    yol = f'{ANA}/{DEVAM}/{ad}'
    open(yol, 'w', encoding='utf-8').write(m)
    print(yol, len(m), 'karakter', m.count('\n') + 1, 'satır')
