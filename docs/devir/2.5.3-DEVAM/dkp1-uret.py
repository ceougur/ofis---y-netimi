# -*- coding: utf-8 -*-
# 2.5.3 P1 AİLESİ SON DAR KONTROLÜ (dk-p1) — P1 + P1b + P1b2 + P1c + P1d + P1e (iade – taksit kartı ailesi; PARA ÇEKİRDEĞİ). Görev metni dk-p1-istem.txt, girdi dk-p1-girdi.md
# (ajan 'dk-p1', yedek dalı claude/ajan-253-dk-p1). Ailenin TEK dar kontrolü (BM-253-ARA planı; DÖNGÜ FRENİ (3): ana oturumun tam test / komşu / kâhin / hız / ekran koşularını beklemez).
# Prensip §3 / §9 iskeleti: fark (c030d1351 = çalışma dalının P1 ailesinden önceki hâli → t253-p1e; belgeler ve kâhin HARİÇ) + karar metinleri AYNEN + baş mimar yorumları ('değerlendir').
# VERİLMEZ (prensip §3): düzeltme ajanlarının görev metni / girdisi / raporu / kanıtı; ana oturumun D kayıtları (kullanıcı KARARI satırları etiketi silinerek AYNEN verilir); 2.5.3 KAYIT.
# Ana oturum, 21.12.2026. Kullanım (depo kökünden): python3 -I docs/devir/2.5.3-DEVAM/dkp1-uret.py
import os, re, subprocess
ANA = '/home/user/ofis---y-netimi'
DEVAM = 'docs/devir/2.5.3-DEVAM'
SP = '/root/destek-ortam'
KANIT_GUN = '2026-12-21'
AD = 'p1'
TABAN = 'c030d1351'
def git(*a):
    r = subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True)
    assert r.returncode == 0, ' '.join(a) + ': ' + r.stderr
    return r.stdout.strip()
assert git('rev-parse', 't253-p1e^{commit}').startswith('d5a3d8524'), 't253-p1e beklenen değil'
assert git('rev-parse', 't253-p1e-taban^{commit}').startswith('71360f6f6')
assert git('rev-parse', 't253-p1b-taban2^{commit}').startswith('7e03917f4')
assert git('merge-base', TABAN, 't253-p1e').startswith(TABAN), 'taban P1e ağacının atası değil'
PROGRAM = sorted(y for y in git('diff', '--name-only', TABAN, 't253-p1e', '--', 'server', 'client').split('\n') if y)
TESTLER = sorted(y for y in git('diff', '--name-only', TABAN, 't253-p1e', '--', 'test', ':!test/bagimsiz').split('\n') if y)
assert PROGRAM == ['server/app.mjs', 'server/lib/held-replay.mjs', 'server/lib/migrations.mjs', 'server/lib/obligation-input.mjs', 'server/lib/obligation-queue.mjs',
                   'server/routes/accounts.mjs', 'server/routes/invoices.mjs', 'server/routes/plans.mjs', 'server/routes/whatsapp.mjs'], PROGRAM

def satirlar(yol):
    return open(os.path.join(ANA, yol), encoding='utf-8').read().split('\n')
L253 = satirlar('docs/devir/2.5.3-IS-LISTESI.md')
L252 = satirlar('docs/2.5.2-IS-LISTESI.md')
PLANL = satirlar('docs/devir/2.5.3-PLAN-TASLAK.md')
def temizle(s):
    s = re.sub(r"\s*[;,]?\s*—?\s*D BM-253-[A-Z0-9-]+(\s*\([^)]*\))?", "", s)
    s = re.sub(r"\bBM-253-[A-Z0-9-]+", "(kayıt)", s)
    return s
def tek(bas, *icerir):
    s = [x for x in L253 if x.startswith(bas)]
    assert len(s) == 1, (bas, len(s))
    for k in icerir:
        assert k in s[0], (bas, k)
    return temizle(s[0])
def karar(etiket, *icerir):
    s = [x for x in L253 if x.startswith(f'- {etiket} (')]
    assert len(s) == 1, (etiket, len(s))
    for k in icerir:
        assert k in s[0], (etiket, k)
    return temizle('- KARAR (' + s[0][len(f'- {etiket} ('):])
def plan_blok(ilk_bas, son_bas):
    i = [k for k, s in enumerate(PLANL) if s.startswith(ilk_bas)]
    assert len(i) == 1, ilk_bas
    j = next(k for k in range(i[0], len(PLANL)) if PLANL[k].startswith(son_bas))
    return '\n'.join(PLANL[i[0]:j + 1])
def l252(n, *icerir):
    s = L252[n - 1]
    assert s.startswith('- '), (n, s[:60])
    for k in icerir:
        assert k in s, (n, k)
    return s

# A. Kullanıcı kararları — 2.5.3 (soru satırları + yanıt satırları; AYNEN, yalnız iç kayıt etiketleri silindi)
KARARLAR_253 = [
    tek('- KS41-1…5 (', 'KS41-3', 'KS41-5', 'YANITLANDI'), karar('BM-253-SORU-1', 'KS41-1 = B', 'KS41-3 = A', 'KS41-5 = A'),
    tek('- KS42-1…4 (', 'YANITLANDI'), karar('BM-253-SORU-5', '1A 2A 3A 4A'),
    tek('- KS43-1 ('), tek('- KS43-2 ('), karar('BM-253-SORU-7', 'KS43-2 = A'),
    tek('- KS44-1 ('), karar('BM-253-SORU-9', 'KS44-1'),
    tek('- S-K32-TEYIT ('), tek('- S-KSEML-S20 ('), tek('- S-KSEML-S20b ('), karar('BM-253-SORU-8', 'S-K32-TEYIT = A'),
    tek('- S-P1-GOC-1 ('), karar('BM-253-SORU-4', 'S-P1-GOC-1'),
    tek('- S-P1B2-1 ('), tek('- BM-SORU-S-P1B2-1 (', 'S-P1B2-1 = A'),
    tek('- S-P1B2-2 ('), tek('- S-P1C-1 ('), tek('- S-P1C-1 DÜZELTME ('), karar('BM-253-SORU-P1C', 'S-P1C-1 = B', 'S-P1B2-2 = A'),
]
# B. Plan (2.5.3 planı, kullanıcı onaylı) — P1 paketi ve F-5 (göç 68'in kararı)
P1_PLAN = plan_blok('**P1 — İadenin kestiği taksit kaydı**', '- Bağımlılık: P0 birleşmiş, KB-1 birleşmiş, F-5 yanıtı.')
F5_PLAN = plan_blok('**F-5 (ders 43; KÖR NOKTA)', '- C: Uç durum böyle kalsın (BİLİNEN SINIR) — kilitli dönemde iki iade')
# C. 2.5.2'den süren kararlar (2.5.2 iş listesi AYNEN; B maddeleri ve karar satırları)
B252 = [f'### 2.5.2 iş listesi satır {n}\n' + l252(n, k) for n, k in (
    (260, 'S-DKUD4586E-1 = B'), (267, 'S-FARK251-1 = B'), (261, 'BAŞ MİMAR KARARI'), (263, 'BAŞ MİMAR KARARI'), (259, 'S-BITIS-1 = A'),
    (213, 'S-D82-1 = A'), (269, 'S-UD4932-2 = A'))]
CD252 = [f'### 2.5.2 iş listesi satır {n}\n' + l252(n, k) for n, k in (
    (294, 'S-KLDK-2'), (301, 'S-KS35-2'), (351, 'S-KTA2-1'), (377, 'S-DKUD4586E-1'), (379, 'S-FARK251-1'), (381, 'S-UD4932-1'), (384, 'S-UD4932-2'),
    (850, 'kullanıcı AYNEN'), (869, 'KULLANICI KARARI'), (872, 'KULLANICI KARARI'))]
KANIT_269 = ' Kanıt: yedek dalı claude/ajan-252-ana, yedek-ana/d2/aday3/ud4932-mut9/.'
assert sum(KANIT_269 in x for x in B252) == 1
B252 = [x.replace(KANIT_269, ' (kanıt yolu silindi)') for x in B252]
YORUM = """BAŞ MİMAR YORUMLARI (değerlendir — karar metnine uyuyor mu; ders 40: kâhin / test modeli programa uydurulmaz):
- (1) MOTOR MODELİ (test/mutabakat/motor.mjs; P1e): kartın Toplam'ı modelin hedefinden en çok 'kartın taksitlerine düşen bağsız para' (kart penceresinin taksit satırlarındaki accountPaid toplamı) kadar YUKARIDA olabilir — dayanak yalnız KS41-3 = A metni ('ödenmiş taksit kartta kalır: Toplam 300 / Ödenen 300 / Kalan 0'). Ana oturum ayrı kopyada gördü: YENİ motor + P1e'den ÖNCEKİ program (t253-p1e-taban) → banka-210-gg2-hiz + banka-210-hiz-esdegerlik 16/16 yeşil; ESKİ motor + aynı program → kırmızı (kart Toplam 870,23, model 154,40; ekranda Toplam 870,23 / Ödenen 870,23 / Kalan 0). DEĞERLENDİR: bu gevşeme KS41-3 = A'nın dediğinden GENİŞ mi? 'Hangi yanlış program bu motoru geçer?' (ders 59): kart iadede hiç küçülmezse, kart tahsilatlı kartta, kısmi iadede, iade iptalinde, iki iadede, kilit altında yazılmış iadede, accountPaid'in kendisi yanlışsa — motor yine yakalıyor mu?
- (2) İADE BELGESİNİN AÇIĞI (server/lib/obligation-queue.mjs assemble; P1b2 + P1e): kendi kartlı faturanın iadesinde artan alacak KİLİT VARKEN yazılmışsa (yazım anı işareti) carinin AVANSI (iade belgesi açık 0 — KS41-1 = B), KİLİT YOKKEN yazılmışsa iade belgesinin açığı (K1, karar (4) 2B-S3 = A — eski kararlar docs/GECMIS-KARARLAR.md'de). DEĞERLENDİR: işaret yazım anında doğru konuyor mu ve sonradan değişen durumda (kilit kalkar / yeniden konur, iade iptal / düzenleme, ikinci iade, devir, yedekten geri yükleme, 2.5.2 verisi — göç 68) davranış karar metinleriyle uyumlu mu; cari bakiye iki hâlde aynı mı (KS41-3: 'para sayıları her okumada aynı')?
- (3) KAPALI KART (KS41-5 = A / KS42): kapalı karta Taksit Tahsilatı 409 + Türkçe ileti (ret yazısı kullanıcıya açık mı); düzenlenmiş kartta sınır düzenlenmiş tutar; eski sürümden gelen kapalı karttaki VAR OLAN tahsilatın düzeltmesi / silinmesi ne oluyor (yanıt kodu + gövde + veri tabanı)?
- (4) KAPI SORGUSU (server/routes/invoices.mjs keptPlanIds + accounts.mjs; P1e madde 1): carilerin listesiyle dar okuma = listesiz okuma ∩ o carilerin kartları — devirli dosyada arşivdeki faturanın kartı, iade iptali, kartsız fatura, iki cari aynı anda; ders 47 (büyük veride sorgu planı).
- (5) GÖÇ 68 (server/lib/migrations.mjs + held-replay.mjs; F-5 = A, S-P1-GOC-1 = B): 2.5.2'de kilit varken yazılmış iadenin kesim kaydı işlem geçmişinden; okunamayanda B'ye düşüş ve kullanıcıya Türkçe cümle (açılışta). Yarıda kesilme, ikinci açılış, 2.5.1 verisi (işaretsiz), yedekten geri yükleme sonrası — kayıt iki kez yazılıyor ya da yanlış taksiti kesiyor mu?
- (6) KAPSAYAN MEVCUT BORÇ KARTI (KS41-2 = B, KS42, S-P1C-1 = B, S-P1B2-2 = A, S-K32-TEYIT = A): kilit kalkınca / yeniden konunca kartın Toplam / Kalan'ı ve sınırı ('Kalanı Aşan Tutar' reddi) karar metinlerindeki sayıları veriyor mu; aynı kilit günü → aynı kart (sonuç kilidin geçmişine bağlı değil).
- (7) DEVİRLİ = DEVİRSİZ: ailenin değiştirdiği her ekran (Cari Listesi, cari kartı, Açık Faturalar, Taksit Kartları, kart penceresi, Alacak Yaşlandırma, Nakit Akış, takvim) devirli dosyada aynı işlemleri görmüş devirsiz eşiyle aynı mı; devir durursa cümle (DEVİR NEDEN DURDU).
- (8) WhatsApp (server/routes/whatsapp.mjs; P1b2): {Son Ödeme} / son tahsilat tutarı açılış satırını saymıyor mu; 'KİME KAÇ KEZ' ilkesi etkilenmiyor mu?"""
GIRDI = '\n'.join([
    f'# DAR KONTROL P1 AİLESİ — KARAR METİNLERİ (AYNEN; üretici {DEVAM}/dkp1-uret.py)', '',
    'Karar metinleri kullanıcıya gösterildi; dayanağın bunlar ve programın kendisi. Satırlardaki "(kayıt)" iç kayıt etiketinin, "(kanıt yolu silindi)" ana oturumun kanıt yolunun silindiği yerdir; satırların geri kalanı AYNEN.', '',
    '## A. 2.5.3 kullanıcı kararları — iade / taksit kartı / kilit (sorular ve yanıtlar; ders 43)', '', *[x + '\n' for x in KARARLAR_253],
    '## B. 2.5.3 planı (kullanıcı onaylı; AYNEN) — P1 paketi ve F-5', '', P1_PLAN, '', F5_PLAN, '',
    '## C. 2.5.2\'den süren kararlar (2.5.2 iş listesi AYNEN)', '', *[x + '\n' for x in B252], *[x + '\n' for x in CD252],
    '## D. Daha eski kararlar', '', 'K1 (2.1.0), karar (4) 2B-S3, S99, S118, S-K3-2, S-KLDK-2, S-UD4932-2, S-BITIS-1 (B 259), K8 ve devirli = devirsiz ilkesi: `docs/GECMIS-KARARLAR.md`\'de AYNEN (grep ile bul; kodun yorumundaki özet dayanak değildir).', ''])
_G = GIRDI
for yasak in ('BM-253-', 'p1-rapor', 'p1b-rapor', 'p1b2-rapor', 'p1c-rapor', 'p1d-rapor', 'p1e-rapor', '-istem.txt', '-girdi.md', 'yedek-ana/', 'docs/kanit/2026-12-2', 'ANA YANIT'):
    assert yasak not in _G, yasak
K = f'{SP}/dk-{AD}'
PRG = ', '.join(f'`{y}`' for y in PROGRAM)
METIN = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL P1 incelemecisisin — 2.5.3'ün iade – taksit kartı ailesinin (P1, P1b, P1b2, P1c, P1d, P1e; PARA ÇEKİRDEĞİ) TEK ve SON dar kontrolü. Aile kilit varken / yokken yazılmış satış iadesinin faturanın kendi taksit kartını ve kapsayan Mevcut Borç kartını nasıl kestiğini, kapalı karta tahsilatı, iade belgesinin açığını, kapı sorgusunu ve 2.5.2 verisinin göçünü (göç 68) değiştirdi. Ailenin ara turlarında bir gerileme (iade belgesinin açığı her iadede 0) sonraki turlar boyunca görülmeden kaldı; son tur onu düzeltti ve test modelini (mutabakat motoru) bir kullanıcı kararına göre güncelledi. İşin: farkın kullanıcı kararlarına AYKIRI ya da bir önceki kabul edilmiş duruma (t253-p1e'nin atası {TABAN}, çalışma dalı) göre GERİLEME getiren davranışını GERÇEK programda bulmak. Sorun bulmak işin; onay vermek değil.

ÖNCE oku: `CLAUDE.md` (anayasa, test kuralı, dersler 1–61 — özellikle 3, 5, 6, 10, 13, 22, 31, 40, 43, 47, 59, 60; Açık iş'teki 'DEVİR NEDEN DURDU' ürün kuralı; Verimlilik 'ÖZ ELEŞTİRİ'), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (TAMAMI — §3 senin kuralların), karar metinleri dosyası `{ANA}/{DEVAM}/dk-{AD}-girdi.md` (TAMAMI; ağacını t253-p1e'ye geçirmeden ÖNCE, ana deponun bu mutlak yolundan). OKUMA (bağımsızlık — prensip §3): `{DEVAM}/` altında bu görev metni, karar metinleri dosyan ve kendi rapor dosyan DIŞINDAKİ her dosya; `docs/devir/2.5.2-DEVAM/**`; 2.5.3 iş listesi ve KAYIT (`docs/devir/2.5.3-IS-LISTESI*.md`); `test/bagimsiz/**`; `docs/kanit/` (kendi klasörün HARİÇ); ajanların ve ana oturumun yedek dalları (`claude/ajan-253-*` — kendi dalın HARİÇ); `/root/destek-ortam/` altında kendi klasörünün dışı (`pw-1194`, `yuk-kilit.sh` ve kilitler kullanılır); `/home/user/ofis---y-netimi/.claude/worktrees/**` (kendi ağacın HARİÇ). Farktaki TEST dosyalarını OKURSUN — incelemenin konusu; yorumlarındaki gerekçeyi ve 'BEKLENTİ BİLEREK DEĞİŞTİ' notlarını kanıt sayma, davranışı programda kendin üret ve karar metniyle karşılaştır.

KAPSAM (DURMA KURALI): depo {ANA}; kendi ağacında `git checkout -q --detach t253-p1e`, `git log --oneline -1` ile doğrula (d5a3d8524); `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK); tarayıcı `PLAYWRIGHT_BROWSERS_PATH={SP}/pw-1194`. FARK: `git diff {TABAN}..t253-p1e -- . ':!docs' ':!test/bagimsiz'` — program: {PRG}; test: ailenin {len(TESTLER)} test dosyası (aynı komutla listelenir; `test/mutabakat/motor.mjs` test MODELİDİR). KARŞILAŞTIRMA KODLARI: {TABAN} (ÖLÇÜT — ailenin öncesi, çalışma dalı; CI'de bütün işler yeşil), t253-p1e-taban (71360f6f6; son turdan önce), gerekirse v2.5.2 (yayımdaki sürüm; göç 68'in girdisi olan veri bu sürümün GERÇEK koduyla üretilir — CLAUDE.md test kuralı).

ÖLÇÜT VE SINIFLAMA: her farkı şu üç sınıftan birine koy: (i) KARARA AYKIRI: programın sayısı / davranışı girdideki bir kullanıcı kararının metnine uymuyor → YÜKSEK (para / kart / fatura / defter sayısı, veri) / ORTA; (ii) GERİLEME: {TABAN}'da doğru olan (bir karar ya da önceki kabul edilmiş davranış) t253-p1e'de bozulmuş ve bunu bir karar açıklamıyor → YÜKSEK / ORTA; (iii) KARARLA AÇIKLANAN: fark bir karar metninin doğrudan sonucu → yalnız sayının karar metniyle uyduğunu doğrula. Karar susuyorsa ya da iki karar çelişiyorsa 'KULLANICIYA SORULMALI' (ders 43; kuralı sen koyma; uç durumsa seçeneklere 'Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır)' eklenir).

KARAR METİNLERİ: `{ANA}/{DEVAM}/dk-{AD}-girdi.md` (AYNEN).

DEVİR NEDEN DURDU (ürün kuralı; kullanıcı 27.11.2026 11:39 UTC, AYNEN: "devir yapılırken bir sebeple duruyorya, nedenini kullanıcıya açıkça türkçe yazsın program, önerilerine ek olarak bunuda uygula."): devri durduran HER neden kullanıcıya açık Türkçe cümleyle yazılır; devir durursa cümleyi OKU ve raporla.

{YORUM}

NE ARA (her biri için raporda bir satır: denendi / denenmedi + betik):
(a) Yorum (1): motorun tanıdığı payı bozacak AYIRT EDİCİ hücreler (ders 59) — en az iki yanlış program (ör. kendi kart iadede hiç küçülmez; küçülür ama bağsız paralı taksiti de keser) motorla koşulup yakalanıyor mu; motor koşusu dar tutulur (300–500 işlem, bir iki tohum).
(b) Yorum (2)–(3): kilitli / kilitsiz yazılmış iade × kendi kartlı / kartsız fatura × kart tahsilatlı / bağsız tahsilatlı × iade iptali / ikinci iade / kilit kalkar – yeniden konur; her hücrede iade belgesinin açığı, cari bakiye, fatura açığı, kart Toplam / Ödenen / Kalan, kapalı karta tahsilatın yanıtı. Sayılar karar metniyle ve {TABAN} ile yan yana.
(c) Yorum (5): v2.5.2'nin GERÇEK koduyla kilit varken yazılmış iade içeren veri üret → t253-p1e ile aç (göç 68) → kesim kaydı, kart sayıları, okunamayan hâlde kullanıcıya cümle; ikinci açılışta değişmezlik.
(d) Yorum (4) ve (6)–(8): dar betikler; devirli dosyada devirsiz eşle karşılaştırma.
(e) Komşular (ders 10, 60): değişen fonksiyonların bütün okuyucuları (`git grep`); farklı bir ekranda / raporda {TABAN}'a göre açıklanmamış yeni fark.
YÖNTEM: prensip §3 — her bulgu GERÇEK programda betikle zorla üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; programın API'si; sahte saat `config.now` — ders 13), çıktıda sayı VE veri tabanındaki kayıt (ders 3). Eski kodlar AYRI kopyalarda DİSKTE: `git worktree add --detach {K}/t {TABAN}`, gerekirse `git worktree add --detach {K}/e t253-p1e-taban` ve `git worktree add --detach {K}/v252 v2.5.2`; her kopyada `ln -s {ANA}/node_modules <kopya>/node_modules`; `git archive` KULLANMA; `TMPDIR={K}/tmp`; not defterin `{K}/` (ders 23, 25, 54). İKİ SAAT DİLİMİ: `TZ=UTC` ve `TZ=Europe/Istanbul` (ders 22). /dev/shm KULLANILMAZ; ağır koşudan önce `free -g` ve `cat /proc/loadavg` — 2 GB'ın altı / yük 4'ün üstü ise bekle; öldürülen koşu BELİRSİZ (ders 2). Koşular `bash {SP}/yuk-kilit.sh timeout -k 5 <sn> <komut>`; 30 dakikayı aşacak koşu parçalara bölünür. Tam `npm test`, kâhin koşucuları, mutabakat / güvenilirlik koşucuları, uçtan uca yığını, ailenin kendi testlerinin iki TZ / eski kod koşusu ve hız ölçümü ANA OTURUMDA koşuluyor — YENİDEN KOŞMA (ÖZ ELEŞTİRİ (3)); yalnız kuşkuyu sınayan DAR betik. HEDEF SÜRE ~2 saat; 2,5 saati aşma; yetişmeyeni DENENMEYEN'e nedeniyle yaz. İLK YÜKSEK / ORTA bulguyu üretir üretmez rapor taslağına yaz + commit + yedek dalı. `pkill` / `killall` / joker `rm` YOK (ders 36). GIT_DIR / GIT_WORK_TREE VERME (ders 54). Disk 5 GB'ın altına düşmez.
KESİNTİYE KARŞI (kullanıcı 02.12.2026, AYNEN: "ortam kopmasına karşı çalışacak ajanlar iş bitince hep yüklesin"; 03.12.2026, AYNEN: "oertam kopması tam bir baş belası, bu yüzden ajanların biten işleri hemen kaydetmesi çok önemli değil mi"): rapor taslağın `{DEVAM}/dk-{AD}-rapor.md`, betiklerin ve ham çıktıların `docs/kanit/{KANIT_GUN}/dk-{AD}/` altında; HER bölüm / bulgu biter bitmez yalnız bu yolları commit et (`git add <yol>`; `-A` / `-u` / `commit -a` YOK — ders 44) ve kendi yedek dalına gönder: `git push origin HEAD:refs/heads/claude/ajan-253-dk-{AD}` (ağ hatasında 2 / 4 / 8 / 16 sn bekleyip en çok 4 kez; zorlama YOK). Programın ve testlerin dosyalarına commit YOK; çalışma dalına, master'a ve etiketlere PUSH YOK. Taslakta 'SÜREN KOŞU' satırı. Kendi arka plan işin sürerken rapor vermeden BİTİRME (`timeout 580 tail --pid=<pid> -f /dev/null` ile ön planda bekle; `sleep`li döngü yok). Commit iletisi sonunda TAM olarak şu iki satır (model adı HİÇBİR yerde yazılmaz):
  Co-Authored-By: Claude <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og
RAPOR (son iletin; aynı zamanda `{DEVAM}/dk-{AD}-rapor.md`): EN BAŞTA üç cümlelik sonuç ve AÇIK HÜKÜM: 'KARARA AYKIRI ya da GERİLEME bulgusu VAR / YOK'; her bulgu için sınıf (KARARA AYKIRI / GERİLEME / KARARLA AÇIKLANAN) ve önem (YÜKSEK: kullanıcının gördüğü para sayısı, kart / fatura / iade açığı, defter, devir tutarı, devirli ≠ devirsiz para sayısı, veri kaybı / çift kayıt, kilit hatası; ORTA / DÜŞÜK: dar / görünüm), dosya:satır, betik yolu + çıktı (sayılarla; {TABAN}, t253-p1e-taban, t253-p1e yan yana; ilgili karar metni AYNEN), kök neden, en küçük düzeltme önerisi; 'KULLANICIYA SORULMALI' (iki seçenek + öneri + her seçeneğin bu veride verdiği sayı; uç durumsa 'Uç durum böyle kalsın (BİLİNEN SINIR)'); NE ARA maddelerinin her biri için bir satır; BAŞ MİMAR YORUMLARI için değerlendirme; DOĞRULANMADI; DENENMEYEN; 'SONRAKİ SÜRÜME' (20.11 kuralı, AYNEN: "yapılan işlerde döngüye girmeyelim detaylara boğulup, programı yada kullanıcıyı etkileyemem hususları 2.5.1 sürümüne bırakalım" — 2.5.3'te de aynen). Okuduğun dosyaların listesi. Yedek dalının son commit'i (`git ls-remote origin claude/ajan-253-dk-{AD}`).
"""
YASAK_SOZ = ('opus', 'sonnet', 'haiku', 'fable', 'claude-')
for metin in (METIN, GIRDI):
    kucuk = metin.lower()
    for s in YASAK_SOZ:
        assert s not in kucuk.replace('claude/ajan', '').replace('claude.md', '').replace('claude <noreply', '').replace('claude.ai/code', '').replace('.claude/worktrees', '').replace('claude-session:', ''), f'yasak söz {s}'
_D = METIN.replace(f'dk-{AD}-', 'dk-?-')
for r in ('p1-rapor', 'p1b2-rapor', 'p1c-rapor', 'p1d-rapor', 'p1e-rapor', 'p1e-istem', 'p1e-girdi', 'BM-253-', 'yedek-ana/', 'ANA YANIT'):
    assert r not in _D, f'düzeltme ajanının / ana oturumun işareti ({r})'
for ad, m in ((f'dk-{AD}-girdi.md', GIRDI), (f'dk-{AD}-istem.txt', METIN)):
    yol = f'{ANA}/{DEVAM}/{ad}'
    open(yol, 'w', encoding='utf-8').write(m)
    print(yol, len(m), 'karakter', m.count('\n') + 1, 'satır')
print('B252:', len(B252), 'CD252:', len(CD252), 'TESTLER:', len(TESTLER))
