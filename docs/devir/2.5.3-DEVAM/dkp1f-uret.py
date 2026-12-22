# -*- coding: utf-8 -*-
# 2.5.3 P1f DAR KONTROLÜ (dk-p1f) — P1 ailesinin TEK ve SON turu P1f'nin farkı (S-P1-FREN = A; düzeltmeleri ANA OTURUM yaptı — kullanıcı istisnası, BM-253-SORU-P1FREN).
# Görev metni dk-p1f-istem.txt, girdi dk-p1f-girdi.md (ajan 'dk-p1f', yedek dalı claude/ajan-253-dk-p1f). Prensip §3 / §9 iskeleti: YALNIZ P1f farkı
# (t253-p1e → t253-p1f-aday; belgeler ve kâhin HARİÇ) + karar metinleri AYNEN + baş mimar yorumları ('değerlendir').
# VERİLMEZ (prensip §3): ana oturumun D kayıtları ve kanıtı (kullanıcı KARARI satırları etiketi silinerek AYNEN verilir); 2.5.3 KAYIT; önceki dar kontrolün raporu.
# Ana oturum, 21.12.2026. Kullanım (depo kökünden): python3 -I docs/devir/2.5.3-DEVAM/dkp1f-uret.py
import os, re, subprocess
ANA = '/home/user/ofis---y-netimi'
DEVAM = 'docs/devir/2.5.3-DEVAM'
SP = '/root/destek-ortam'
KANIT_GUN = '2026-12-21'
AD = 'p1f'
TABAN = 't253-p1e'
HEDEF = 't253-p1f-aday'
ONCEKI = 'c030d1351'
def git(*a):
    r = subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True)
    assert r.returncode == 0, ' '.join(a) + ': ' + r.stderr
    return r.stdout.strip()
assert git('rev-parse', 't253-p1e^{commit}').startswith('d5a3d8524'), 't253-p1e beklenen değil'
HEDEF_SHA = git('rev-parse', f'{HEDEF}^{{commit}}')
assert git('merge-base', TABAN, HEDEF).startswith('d5a3d8524'), 'taban P1f adayının atası değil'
assert git('merge-base', ONCEKI, HEDEF).startswith(ONCEKI), 'çalışma dalı tabanı P1f adayının atası değil'
PROGRAM = sorted(y for y in git('diff', '--name-only', TABAN, HEDEF, '--', 'server', 'client').split('\n') if y)
TESTLER = sorted(y for y in git('diff', '--name-only', TABAN, HEDEF, '--', 'test', ':!test/bagimsiz').split('\n') if y)
assert PROGRAM == ['server/lib/held-replay.mjs', 'server/lib/obligation-queue.mjs', 'server/routes/accounts.mjs', 'server/routes/invoices.mjs', 'server/routes/plans.mjs'], PROGRAM
assert len(TESTLER) == 7, TESTLER
assert 'test/p1f-tutulan-kart-hiz-253.test.mjs' in TESTLER, TESTLER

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

# A1. P1f'yi açan kullanıcı kararı (soru satırları + yanıt; AYNEN, yalnız iç kayıt etiketleri silindi)
P1F_KARAR = [
    tek('- S-P1E-KAHIN-1 (', 'BİRLEŞTİ', 'A (ÖNERİ)'),
    tek('- S-P1-FREN (', 'YANITLANDI', 'S-DKP1-B2', 'S-P1E-KAHIN-2'),
    karar('BM-253-SORU-P1FREN', 'S-P1-FREN = A', 'S-DKP1-B2 = A', 'S-P1E-KAHIN-2 = B', 'Kartı Kapat'),
    karar('BM-253-SORU-P1F-DUZELT', 'bulguyu düzelt eğer gerçekten hataysa', "S-DKP1-B2 A'dan B'ye döner", 'GÖÇ 68'),
]
# A2. P1 ailesinin önceki kararları (dk-p1 ile aynı küme)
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
# C. 2.5.2'den süren kararlar (2.5.2 iş listesi AYNEN; dk-p1 ile aynı satırlar)
B252 = [f'### 2.5.2 iş listesi satır {n}\n' + l252(n, k) for n, k in (
    (260, 'S-DKUD4586E-1 = B'), (267, 'S-FARK251-1 = B'), (261, 'BAŞ MİMAR KARARI'), (263, 'BAŞ MİMAR KARARI'), (259, 'S-BITIS-1 = A'),
    (213, 'S-D82-1 = A'), (269, 'S-UD4932-2 = A'))]
CD252 = [f'### 2.5.2 iş listesi satır {n}\n' + l252(n, k) for n, k in (
    (294, 'S-KLDK-2'), (301, 'S-KS35-2'), (351, 'S-KTA2-1'), (377, 'S-DKUD4586E-1'), (379, 'S-FARK251-1'), (381, 'S-UD4932-1'), (384, 'S-UD4932-2'),
    (850, 'kullanıcı AYNEN'), (869, 'KULLANICI KARARI'), (872, 'KULLANICI KARARI'))]
KANIT_269 = ' Kanıt: yedek dalı claude/ajan-252-ana, yedek-ana/d2/aday3/ud4932-mut9/.'
assert sum(KANIT_269 in x for x in B252) == 1
B252 = [x.replace(KANIT_269, ' (kanıt yolu silindi)') for x in B252]
YORUM = f"""BAŞ MİMAR YORUMLARI (değerlendir — karar metnine uyuyor mu; ders 40: test beklentisi programa uydurulmaz):
- (1) B1 — WhatsApp / Ödeme Hatırlatma (server/routes/accounts.mjs detail + waFacts; okuyanlar server/routes/whatsapp.mjs /whatsapp/targets ve server/lib/whatsapp/queue.mjs overdueOf): cari kartının WhatsApp'a giden 'eski anlam gecikmişi' (tutar + taksit sayısı) artık ETKİN taksit kartlarının kart penceresinde GÖRÜNEN dağılımından: kartın vadesi geçmiş TAKSİTLERİNİN görünen Kalan'ı (kart dışı geç kalemler — taksit olmayan — katılmaz; 'eski anlam' = taksit gecikmişi); Kapalı kart (Kartı Kapat — Borçta Kalsın dahil) sayılmaz (P1e'de de sayılmıyordu); 'Sıradaki taksit' satırı ve Ödeme Hatırlatma şablonunun tarih alanı da görünen dağılımın sıradaki taksitinden. Ekranların okuduğu alanlar (cari kartının Gecikmiş Borç'u, kart penceresi, Geciken Taksitler) DEĞİŞMEDİ; cari ayrıntısının yeni 'overdueInstallments' alanı eski değeri taşır. BAŞ MİMAR KARARI: kararın metni 'kartın görünen dağılımı' diyor; sıradaki taksit / tarih alanını da aynı dağılımdan almak ve kart dışı geç kalemi dışarıda tutmak bu okuma. DEĞERLENDİR: alacaklı müşteri, kapsayan kartlı kilitli iade, bağsız para, iki kart, kapalı kart, devirli dosya (devirli ≠ devirsiz farkı yalnız kart penceresinin zaten farklı olduğu hücrelerde mi), kuyruğa önceden girmiş hatırlatmanın gönderim anındaki yeniden denetimi ('KİME KAÇ KEZ' ilkesi).
- (2) İadenin kesim kaydı — önce S-DKP1-B2 = A diye yazılıp (kayıtlı önceki iadeler → kartın tahsilatları → bu iade; bağsız para belirlemez) sonra GERİ ALINDI; girdideki son kullanıcı kararıyla S-DKP1-B2 A'dan B'ye döndü (A'nın öncülü '2.5.2 ve güncellenen dosya ile aynı' tek iadeli örnekte yanlış çıktı: A, 2.5.2'nin gösterdiği sayıyı değiştiriyordu). Canlı yazım (server/routes/invoices.mjs captureHeld) {TABAN}'daki gibi: kilit varken yazılan iadenin kestiği taksit tek borç sırasından — bağsız para da sayılır. Düzeltme GÖÇ 68'de (server/lib/held-replay.mjs replay + server/routes/invoices.mjs settleLegacyHeld): göç olay sırasından (yalnız kartın kendi tahsilatları ve faturanın iadeleri) ADAY kayıt yazar; açılışta tek borç sırası kartın taksitlerine DIŞARIDAN (bağlı olmayan: kart seçilmeden alınan tahsilat, avans, mahsup) para değdiğini gösteriyorsa F-5 = A'nın kendi B yolu (güncelleme anındaki dağıtım donar) + Mutabakat Günlüğü'ne açık Türkçe cümle; değmiyorsa aday kayıt olur (F-5 = A — olay sırası). Cümleler her iade için AYRI satır ve kesilmeden (önceden birden çok iadede tek genel satır ve 500 karakterde kesik cümle). Bilinen sonuç: iki iadeli ve karta dışarıdan para değen dosyada canlı 1.300 / güncellenen 1.000 (F-5'in B yolu, cümleyle); dışarıdan para iadeden SONRA gelmişse de B'ye düşer (2.5.2'nin sayısı korunur). DEĞERLENDİR: (i) bir karar metnine aykırı mı (F-5 = A, S-FARK251-1 = B, KS41-3 = A, S-DKUD4586E-1, S-DKP1-B2 = B); (ii) yeni kurulum ↔ v2.5.2'nin GERÇEK koduyla yazılıp {HEDEF} ile açılan dosya: tek iade, iki iade, iade iptali, araya giren bağsız / kartlı tahsilat; (iii) dışarıdan para algısı yanlış pozitif / negatif veriyor mu (avans, mahsup, başka faturanın kartı, çek / senet tahsilatı, kart seçilerek alınan tahsilat, kilidi kaldırılmış dosya); (iv) cümleler (ne oldu / neden / ne yapıldı / ne yapmalı; iç kod / İngilizce yok; ikinci açılışta tekrar yok; Mutabakat Günlüğü raporunda okunuyor mu).
- (3) B4 — kapalı kart (server/routes/plans.mjs assertRoom): Kartı Kapat görmüş kartta var olan TAHSİLATIN tutarını BÜYÜTEN düzeltme 409 'plan-closed' ('Fazlasını Avans Yaz' dahil); küçültme, silme, tutarı değişmeyen düzeltme serbest; Yeniden Aç'tan sonra normal sınır. Ana oturumun gözlemi: kapalı kartta İADE (ödeme) satırının küçültülmesi / silinmesi / yeni iade serbest — kartın net Ödenen'i değişir, sayılar tutarlı (cari bakiyesi = kartın Kalan'ı); kararın metni yalnız 'tahsilat' diyor → yeni kural sonraki sürümün listesinde (ÖZ ELEŞTİRİ (4)). DEĞERLENDİR: ret iletisi kullanıcıya açık mı; reddedilen istekte veri tabanına hiçbir şey yazılmıyor mu; eski sürümden gelen kapalı kart.
- (4) P1e madde 2 geri (server/lib/obligation-queue.mjs): kilit YOKKEN yazılmış kendi kartlı iadede artan carinin AVANSI, iade belgesinin açığı 0 (2B-S3 = A, S-D82-1 = A, KS41-1 = B, KS41-3 = A — kararlar girdide ve docs/GECMIS-KARARLAR.md'de); iki test dosyasının (iade-kapama-k1, izt-izleyen-tur-250) beklentisi buna göre değişti (iade açık 0; bakiye AYNEN). DEĞERLENDİR: d82 / k40 tipinde örnekte iade belgesi, cari bakiyesi, fatura açığı.
- (5) devir-p345e-matris-253 testi: M74 / M75 BİLİNEN FARK hücrelerinde WhatsApp sıradaki / gecikmiş artık Taksit Kartları farkını taşıyor (B1'in sonucu; bakiye AYNI). DEĞERLENDİR: başka hücrede devirli ≠ devirsiz WhatsApp farkı çıkıyor mu.
- (6) S-P1E-KAHIN-2 = B: kilit geri alınıp yeniden İLERİ alınınca eşiğin kalkması BİLİNEN SINIR (2.5.4) — BULGU olarak raporlama; yalnız P1f'nin bu davranışı GENİŞLETİP genişletmediğine bak.
- (7) HIZ (BAŞ MİMAR KARARI; ana oturumun hız hazırlığında bulundu — ders 47 / 53: kötüleşen kod birleşmez): P1 ailesinin B 259 yolu (Cari Listesi'nde, işaretli etkin iadesi olan kartların Kalan'ı) temiz 100 bin satırlık veride Cari Listesi'ni ~17 sn'ye, WhatsApp alıcı listesini ~18–20 sn'ye çıkarmıştı ({ONCEKI}'de WhatsApp alıcı listesi ~3,8 sn; düzeltmeyle Cari Listesi ~1,6 sn, WhatsApp alıcı listesi ~3,3–4,2 sn): listedeki her kart için iki sorgu ve istatistiksiz SQLite planlayıcısı her çağrıda bütün etkin faturaları / iadeleri dolaşıyordu ({ONCEKI}'de bu yol yoktu). Düzeltme (server/routes/invoices.mjs lockKeptReturns + ownCardHeld + yeni heldInvoicesOf; server/routes/plans.mjs heldOwnRemaining; server/routes/accounts.mjs list): iade, asıl fatura kimliğiyle okunur; kartın işaretli etkin iadesi olan etkin faturası İADE tarafından okunur; liste yolu kart kümesini TEK sorguda okur. Koşullar ve seçim (birden çok uygun faturada tür ve yazım sırasıyla ilki) AYNEN kalmalı — yalnız hız değişmeli. Ana oturumun ölçümü: büyük veride 45 yanıt (Cari Listesi iki sıralama, WhatsApp alıcı listesi iki şablon, 41 cari ayrıntısı) düzeltmeden önceki P1f ile birebir. DEĞERLENDİR: (i) toplu okuma ile kart başına okuma her durumda AYNI faturayı ve AYNI Kalan'ı veriyor mu — kartın iki faturası (biri iptal / biri iadesiz / ikisi de işaretli iadeli), iptal edilmiş iade, işaretsiz iade, açık hesap faturasının iadesi, arşivlenmiş (devirli) fatura, silinmiş kart, kimliği boş kart, kilit altında yazılmış iade; (ii) Cari Listesi'nin, WhatsApp alıcı listesinin ve cari ayrıntısının SAYILARI {TABAN} ile aynı mı (sayı farkı = GERİLEME)."""
GIRDI = '\n'.join([
    f'# DAR KONTROL P1f — KARAR METİNLERİ (AYNEN; üretici {DEVAM}/dkp1f-uret.py)', '',
    'Karar metinleri kullanıcıya gösterildi; dayanağın bunlar ve programın kendisi. Satırlardaki "(kayıt)" iç kayıt etiketinin, "(kanıt yolu silindi)" ana oturumun kanıt yolunun silindiği yerdir; satırların geri kalanı AYNEN.', '',
    '## A1. P1f\'yi açan kullanıcı kararı (soru ve yanıt; ders 43)', '', *[x + '\n' for x in P1F_KARAR],
    '## A2. 2.5.3 kullanıcı kararları — iade / taksit kartı / kilit (P1 ailesinin önceki soruları ve yanıtları)', '', *[x + '\n' for x in KARARLAR_253],
    '## B. 2.5.3 planı (kullanıcı onaylı; AYNEN) — P1 paketi ve F-5', '', P1_PLAN, '', F5_PLAN, '',
    '## C. 2.5.2\'den süren kararlar (2.5.2 iş listesi AYNEN)', '', *[x + '\n' for x in B252], *[x + '\n' for x in CD252],
    '## D. Daha eski kararlar', '', 'K1 (2.1.0), karar (4) 2B-S3, 2B-S4 / S9 = A (\'Bakiyeden Netleşsin\'), Ç5-C\'nin WhatsApp maddesi (\'Ödeme Hatırlatma eski gecikmiş anlamında kalır\'), WhatsApp \'KİME KAÇ KEZ\' genel ilkesi, S99, S118, S-K3-2, S-KLDK-2, S-UD4932-2, S-BITIS-1 (B 259), K8, S-T4-1-K-İ ve devirli = devirsiz ilkesi: `docs/GECMIS-KARARLAR.md`\'de AYNEN (grep ile bul; kodun yorumundaki özet dayanak değildir).', ''])
_G = GIRDI
for yasak in ('BM-253-', 'p1-rapor', 'dk-p1-rapor', '-istem.txt', '-girdi.md', 'yedek-ana/', 'docs/kanit/2026-12-2', 'ANA YANIT'):
    assert yasak not in _G, yasak
K = f'{SP}/dk-{AD}'
PRG = ', '.join(f'`{y}`' for y in PROGRAM)
TST = ', '.join(f'`{y}`' for y in TESTLER)
METIN = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL P1f incelemecisisin — 2.5.3'ün iade – taksit kartı ailesinin (PARA ÇEKİRDEĞİ) TEK ve SON turu P1f'nin dar kontrolü. P1f'yi kullanıcı kararıyla ANA OTURUM yazdı (düzeltme ajanı yok); önceki dar kontrolün üç bulgusunu (WhatsApp / Ödeme Hatırlatma'nın gecikmişi, iadenin kesim kaydının 2.5.2'den güncellenen dosyada yeni kurulumdan farklı çıkması — düzeltmesi göç 68'de —, kapalı kartta tahsilatın büyütülmesi) kapatıyor, bir önceki turun tek satırlık gerilemesini (kilitsiz kendi kartlı iadede iade belgesinin açığı) geri alıyor ve ana oturumun hız hazırlığında bulunan P1 ailesi hız gerilemesini (Cari Listesi / WhatsApp alıcı listesi) düzeltiyor. İşin: YALNIZ bu farkın kullanıcı kararlarına AYKIRI ya da bir önceki kabul edilmiş duruma (t253-p1e ve çalışma dalı {ONCEKI}) göre GERİLEME getiren davranışını GERÇEK programda bulmak. Sorun bulmak işin; onay vermek değil.

ÖNCE oku: `CLAUDE.md` (anayasa, test kuralı, dersler 1–61 — özellikle 3, 5, 6, 10, 13, 22, 31, 40, 43, 47, 59, 60, 61; Açık iş'teki 'DEVİR NEDEN DURDU' ürün kuralı ve WHATSAPP satırı; Verimlilik 'ÖZ ELEŞTİRİ'), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (TAMAMI — §3 senin kuralların), karar metinleri dosyası `{ANA}/{DEVAM}/dk-{AD}-girdi.md` (TAMAMI; ağacını {HEDEF}'e geçirmeden ÖNCE, ana deponun bu mutlak yolundan). OKUMA (bağımsızlık — prensip §3): `docs/devir/2.5.3-DEVAM/` altında bu görev metni, karar metinleri dosyan ve kendi rapor dosyan DIŞINDAKİ her dosya (önceki dar kontrollerin raporları dahil); `docs/devir/2.5.2-DEVAM/**`; 2.5.3 iş listesi ve KAYIT (`docs/devir/2.5.3-IS-LISTESI*.md`); `test/bagimsiz/**`; `docs/kanit/` (kendi klasörün HARİÇ); ajanların ve ana oturumun yedek dalları (`claude/ajan-253-*` — kendi dalın HARİÇ); `{SP}/` altında kendi klasörünün dışı (`pw-1194`, `yuk-kilit.sh` ve kilitler kullanılır); `{ANA}/.claude/worktrees/**` (kendi ağacın HARİÇ); commit iletilerinin gövdesi (`git log` yalnız tek satır başlıkla). Farktaki TEST dosyalarını OKURSUN — incelemenin konusu; yorumlarındaki gerekçeyi kanıt sayma, davranışı programda kendin üret ve karar metniyle karşılaştır.

KAPSAM (DURMA KURALI): depo {ANA}; kendi ağacında `git checkout -q --detach {HEDEF}`, `git log --oneline -1` ile doğrula ({HEDEF_SHA[:9]}); `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK); tarayıcı `PLAYWRIGHT_BROWSERS_PATH={SP}/pw-1194`. FARK: `git diff {TABAN}..{HEDEF} -- . ':!docs' ':!test/bagimsiz'` — program: {PRG}; test: {TST}. KARŞILAŞTIRMA KODLARI: {TABAN} (d5a3d8524; P1f'den önce — GERİLEME ölçütü), {ONCEKI} (çalışma dalı, P1 ailesinden önce; CI'de bütün işler yeşil), gerekirse v2.5.2 (yayımdaki sürüm; güncellenen dosyanın verisi bu sürümün GERÇEK koduyla üretilir — CLAUDE.md test kuralı).

ÖLÇÜT VE SINIFLAMA: her farkı şu üç sınıftan birine koy: (i) KARARA AYKIRI: programın sayısı / davranışı girdideki bir kullanıcı kararının metnine uymuyor → YÜKSEK (para / kart / fatura / defter sayısı, gönderilen mesajın tutarı, veri) / ORTA; (ii) GERİLEME: {TABAN}'da (ya da {ONCEKI}'de) doğru olan {HEDEF}'te bozulmuş ve bunu bir karar açıklamıyor → YÜKSEK / ORTA; (iii) KARARLA AÇIKLANAN: fark bir karar metninin doğrudan sonucu → yalnız sayının karar metniyle uyduğunu doğrula. Karar susuyorsa ya da iki karar çelişiyorsa 'KULLANICIYA SORULMALI' (ders 43; kuralı sen koyma; uç durumsa seçeneklere 'Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır)' eklenir). P1f'den ÖNCE de var olan ve P1f'nin dokunmadığı davranış bu kontrolün konusu DEĞİL — 'SONRAKİ SÜRÜME'ye yaz.

KARAR METİNLERİ: `{ANA}/{DEVAM}/dk-{AD}-girdi.md` (AYNEN).

DEVİR NEDEN DURDU (ürün kuralı; kullanıcı 27.11.2026 11:39 UTC, AYNEN: "devir yapılırken bir sebeple duruyorya, nedenini kullanıcıya açıkça türkçe yazsın program, önerilerine ek olarak bunuda uygula."): devri durduran HER neden kullanıcıya açık Türkçe cümleyle yazılır; devir durursa cümleyi OKU ve raporla.

{YORUM}

NE ARA (her biri için raporda bir satır: denendi / denenmedi + betik):
(a) Yorum (1): aynı veride üç okuma yan yana — kart penceresi (görünen dağılım), cari kartının WhatsApp hedefi (Mesaj: 'Vadesi geçen' / 'Sıradaki taksit' satırları) ve Ödeme Hatırlatma (ön izleme elemesi + gönderimde şablon alanları) — en az şu hücrelerde: bağsız parayla kapanmış taksit, kapsayan kartlı kilitli iade, alacaklı müşteri, iki kart (biri kapalı), kart dışı geç kalem, devirli dosya ve devirsiz eşi. Ayırt edici veri seç (ders 59): yanlış dağılım (kendi / görünen, taksit / geç kalem, kapalı kart sayılır / sayılmaz) her birinde FARKLI sayı versin.
(b) Yorum (2): S-DKP1-B2'nin örneği (tek iade; bağsız para kilitten önce kartın ilk taksitini kapatmış) ve varyantları (ikinci iade, iade iptali, araya giren bağsız / kartlı tahsilat, bağsız para iadeden sonra, avans / mahsup / çekle kapanış, kilidi kaldırılmış dosya) — v2.5.2'nin GERÇEK koduyla yazılıp {HEDEF} ile açılan dosyada ve aynı işlemler {HEDEF}'te sıfırdan girilince: kart, Gecikmiş Borç, Geciken Taksitler, fatura açığı ve Mutabakat Günlüğü. Canlı ≠ güncellenen olan her hücrede farkı hangi karar açıklıyor (F-5'in B yolu, cümleyle) — açıklamayan fark GERİLEME; 2.5.2'nin gösterdiğinden farklı güncellenen sayı ayrıca yazılır.
(c) Yorum (3): kapalı kartta düzeltme yolları (büyüt / küçült / aynı / sil / Silinenler'den geri yükle / avans) ve Yeniden Aç; her retten sonra satır, kartın Ödenen'i ve cari bakiyesi (veri tabanından).
(d) Yorum (4)–(5): d82 / k40 tipinde iade; devirli = devirsiz.
(e) Komşular (ders 10, 60): değişen fonksiyonların bütün okuyucuları (`git grep`: cari ayrıntısı ve WhatsApp olguları — mobil özet dahil —, held-replay'i çağıranlar, assertRoom'u çağıranlar, ownCardHeld / heldOwnRemaining / lockKeptReturns'ü çağıranlar); farklı bir ekranda / raporda {TABAN}'a göre açıklanmamış yeni fark.
(f) Yorum (7): toplu okuma ↔ kart başına okuma eşdeğerliği (yorumdaki hücrelerde; küçük veride, sayılarla) — Cari Listesi ve WhatsApp alıcı listesinin Kalan / tutar sütunları {TABAN} ↔ {HEDEF}. Hız ÖLÇME (ana oturumda).
YÖNTEM: prensip §3 — her bulgu GERÇEK programda betikle zorla üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; programın API'si; sahte saat `config.now` AKAN — ders 13 / 14), çıktıda sayı VE veri tabanındaki kayıt (ders 3). WhatsApp için gerçek Meta'ya ULAŞMA: deponun test yardımcılarındaki sahte Meta ile (ders 61 — sahte, gerçeğin kısıtlarını taşır). Eski kodlar AYRI kopyalarda DİSKTE: `git worktree add --detach {K}/t {TABAN}`, gerekirse `git worktree add --detach {K}/c {ONCEKI}` ve `git worktree add --detach {K}/v252 v2.5.2`; her kopyada `ln -s {ANA}/node_modules <kopya>/node_modules`; `git archive` KULLANMA; `TMPDIR={K}/tmp`; not defterin `{K}/` (ders 23, 25, 54). İKİ SAAT DİLİMİ: `TZ=UTC` ve `TZ=Europe/Istanbul` (ders 22). /dev/shm KULLANILMAZ; ağır koşudan önce `free -g` ve `cat /proc/loadavg` — 2 GB'ın altı / yük 4'ün üstü ise bekle; öldürülen koşu BELİRSİZ (ders 2). Koşular `bash {SP}/yuk-kilit.sh timeout -k 5 <sn> <komut>`; 30 dakikayı aşacak koşu parçalara bölünür. Tam `npm test`, kâhin koşucuları, mutabakat / güvenilirlik koşucuları, uçtan uca yığını, farktaki testlerin iki TZ / eski kod koşusu ve hız ölçümü ANA OTURUMDA koşuluyor — YENİDEN KOŞMA (ÖZ ELEŞTİRİ (3)); yalnız kuşkuyu sınayan DAR betik. HEDEF SÜRE ~2 saat; 2,5 saati aşma; yetişmeyeni DENENMEYEN'e nedeniyle yaz. İLK YÜKSEK / ORTA bulguyu üretir üretmez rapor taslağına yaz + commit + yedek dalı. `pkill` / `killall` / joker `rm` YOK (ders 36). GIT_DIR / GIT_WORK_TREE VERME (ders 54). Disk 5 GB'ın altına düşmez.
KESİNTİYE KARŞI (kullanıcı 02.12.2026, AYNEN: "ortam kopmasına karşı çalışacak ajanlar iş bitince hep yüklesin"; 03.12.2026, AYNEN: "oertam kopması tam bir baş belası, bu yüzden ajanların biten işleri hemen kaydetmesi çok önemli değil mi"): rapor taslağın `{DEVAM}/dk-{AD}-rapor.md`, betiklerin ve ham çıktıların `docs/kanit/{KANIT_GUN}/dk-{AD}/` altında; HER bölüm / bulgu biter bitmez yalnız bu yolları commit et (`git add <yol>`; `-A` / `-u` / `commit -a` YOK — ders 44) ve kendi yedek dalına gönder: `git push origin HEAD:refs/heads/claude/ajan-253-dk-{AD}` (ağ hatasında 2 / 4 / 8 / 16 sn bekleyip en çok 4 kez; zorlama YOK). Programın ve testlerin dosyalarına commit YOK; çalışma dalına, master'a ve etiketlere PUSH YOK. Taslakta 'SÜREN KOŞU' satırı. Kendi arka plan işin sürerken rapor vermeden BİTİRME (`timeout 580 tail --pid=<pid> -f /dev/null` ile ön planda bekle; `sleep`li döngü yok). Commit iletisi sonunda TAM olarak şu iki satır (model adı HİÇBİR yerde yazılmaz):
  Co-Authored-By: Claude <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og
RAPOR (son iletin; aynı zamanda `{DEVAM}/dk-{AD}-rapor.md`): EN BAŞTA üç cümlelik sonuç ve AÇIK HÜKÜM: 'KARARA AYKIRI ya da GERİLEME bulgusu VAR / YOK'; her bulgu için sınıf (KARARA AYKIRI / GERİLEME / KARARLA AÇIKLANAN) ve önem (YÜKSEK: kullanıcının gördüğü ya da müşteriye giden para sayısı, kart / fatura / iade açığı, defter, devir tutarı, devirli ≠ devirsiz para sayısı, veri kaybı / çift kayıt, kilit hatası; ORTA / DÜŞÜK: dar / görünüm), dosya:satır, betik yolu + çıktı (sayılarla; {ONCEKI}, {TABAN}, {HEDEF} yan yana; ilgili karar metni AYNEN), kök neden, en küçük düzeltme önerisi; 'KULLANICIYA SORULMALI' (iki seçenek + öneri + her seçeneğin bu veride verdiği sayı; uç durumsa 'Uç durum böyle kalsın (BİLİNEN SINIR)'); NE ARA maddelerinin her biri için bir satır; BAŞ MİMAR YORUMLARI için değerlendirme; DOĞRULANMADI; DENENMEYEN; 'SONRAKİ SÜRÜME' (20.11 kuralı, AYNEN: "yapılan işlerde döngüye girmeyelim detaylara boğulup, programı yada kullanıcıyı etkileyemem hususları 2.5.1 sürümüne bırakalım" — 2.5.3'te de aynen). Okuduğun dosyaların listesi. Yedek dalının son commit'i (`git ls-remote origin claude/ajan-253-dk-{AD}`).
"""
YASAK_SOZ = ('opus', 'sonnet', 'haiku', 'fable', 'claude-')
for metin in (METIN, GIRDI):
    kucuk = metin.lower()
    for s in YASAK_SOZ:
        assert s not in kucuk.replace('claude/ajan', '').replace('claude.md', '').replace('claude <noreply', '').replace('claude.ai/code', '').replace('.claude/worktrees', '').replace('claude-session:', ''), f'yasak söz {s}'
_D = METIN.replace(f'dk-{AD}-', 'dk-?-')
for r in ('dk-p1-rapor', 'p1e-rapor', 'p1e-istem', 'p1e-girdi', 'BM-253-', 'yedek-ana/', 'ana-yk/', 'ANA YANIT'):
    assert r not in _D, f'ana oturumun / önceki ajanın işareti ({r})'
for ad, m in ((f'dk-{AD}-girdi.md', GIRDI), (f'dk-{AD}-istem.txt', METIN)):
    yol = f'{ANA}/{DEVAM}/{ad}'
    open(yol, 'w', encoding='utf-8').write(m)
    print(yol, len(m), 'karakter', m.count('\n') + 1, 'satır')
print('P1F_KARAR:', len(P1F_KARAR), 'KARARLAR_253:', len(KARARLAR_253), 'B252:', len(B252), 'CD252:', len(CD252), 'TESTLER:', len(TESTLER), 'HEDEF:', HEDEF_SHA[:9])
