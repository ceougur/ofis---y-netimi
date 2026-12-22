#!/usr/bin/env python3
# 2.5.3 — DAR KONTROL dk-ks413: KS41-3'ün geri alınması (S-KS413-1 = A). Görev metni + karar metinleri üreticisi (ana oturum, 22.12.2026).
# Karar metinleri belgelerden AYNEN çekilir (elle özet yok). Çalıştır (depo kökünden): python3 -I docs/devir/2.5.3-DEVAM/dk-ks413-uret.py
import subprocess

ANA = '/home/user/ofis---y-netimi'
DEV = ANA + '/docs/devir/2.5.3-DEVAM'
TABAN, ADAY = 't253-ks413-taban', 't253-ks413-aday'


def git(*a):
    return subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True, check=True).stdout


TABAN_C = git('rev-parse', '--short=9', TABAN + '^{commit}').strip()
ADAY_C = git('rev-parse', '--short=9', ADAY + '^{commit}').strip()
DOSYALAR = git('diff', '--name-only', TABAN, ADAY).strip().split('\n')
assert set(DOSYALAR) == {'docs/2.5.3-DEGISIKLIKLER.md', 'server/lib/obligation-queue.mjs', 'server/routes/accounts.mjs', 'server/routes/invoices.mjs', 'test/izt-izleyen-tur-250.test.mjs',
                         'test/ks413-iade-taksit-253.test.mjs', 'test/mutabakat/motor.mjs', 'test/p1b-iade-taksit-253.test.mjs'}, DOSYALAR


def oku(p):
    return open(p, encoding='utf-8').read()


def satir(p, bas):
    s = [l for l in oku(p).split('\n') if l.startswith(bas)]
    assert len(s) == 1, (p, bas, len(s))
    return s[0]


def parca(p, bas, son):
    m = oku(p)
    a = m.index(bas)
    return m[a:m.index(son, a)].rstrip()


L253 = ANA + '/docs/devir/2.5.3-IS-LISTESI.md'
L252 = ANA + '/docs/2.5.2-IS-LISTESI.md'
KB1B, KB1C = DEV + '/kb1b-kararlar.md', DEV + '/kb1c-kararlar.md'
FREN = satir(L253, '- BM-253-SORU-P1FREN ')
FREN = FREN[:FREN.index(' KULLANICI İSTİSNASI:')]
DUZELT = satir(L253, '- BM-253-SORU-P1F-DUZELT ')
assert 'S-DKP1-B2 A\'dan B\'ye döner' in DUZELT
K4 = [l for l in oku(ANA + '/docs/2.5.0-IS-LISTESI.md').split('\n') if '(4) 2B-S3 = A: kart küçülmesi' in l]
assert len(K4) == 1

GIRDI = f"""# DAR KONTROL dk-ks413 — KARAR METİNLERİ (AYNEN; ana oturum belgelerden çekti, 22.12.2026)

Fark: {TABAN} ({TABAN_C}) → {ADAY} ({ADAY_C}). Karar metinleri aşağıda AYNEN; içlerindeki örnekler ölçüttür. Seçilmeyen şıkkın cümlesi kural DEĞİLDİR.

## A. Bu farkın kararı
{satir(L253, '- S-KS413-1 ')}

{satir(L253, '- BM-253-SORU-KS413 ')}

## B. Geri alınan karar — KS41-3'ün 12.12.2026'daki soru metni (o gün A seçilmişti; bugün A GERİ ALINDI, yürürlükteki şık B)
{parca(KB1B, '**KS41-3 (1.6', 'YANIT: A (öneri)')}

## C. DEĞİŞMEYEN komşu kararlar
### C.1 KS41-1 = B
{parca(KB1B, '**KS41-1 —', 'KÂHİNE DÜŞEN:')}

### C.2 KS41-2 = B
{parca(KB1B, '**KS41-2 —', 'KÂHİNE DÜŞEN:')}

### C.3 KS42-1 = A
{parca(KB1C, '1. **KS42-1 —', 'KÂHİNE DÜŞEN:')}

### C.4 KS42-4 = A
{parca(KB1C, 'Kullanıcıya sorulan şıklar (ana oturumun sorusu; örnek senin k41-08', 'KÂHİNE DÜŞEN:')}
(k41-08'in kurgusu: C.1'in örneği — F 900, D 200, bağsız 300, kilit 31.12, tam iade — sonra kilit kaldırılır.)

### C.5 Karar (4) 2B-S3 = A
{K4[0].strip()}
(Aynı kararın devamı: "parası geri verilen iadede kart değişmez".)

### C.6 S-KS35-2 = A ve S-KLDK-2 = A
{satir(L252, '- S-KS35-2 ')}

{satir(L252, '- S-KLDK-2 ')}

### C.7 S-P1-FREN = A (WhatsApp / Ödeme Hatırlatma)
{FREN}
DİKKAT: yukarıdaki satırda yazan S-DKP1-B2 = A aynı gün 10:35 UTC'de B'YE DÖNDÜ; yürürlükteki hâli C.8'dir.

### C.8 S-DKP1-B2 = B (kilit varken yazılan iadenin kestiği taksit KAYDI bağsız parayı da sayar)
{DUZELT}
"""

ISTEM = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin — 2.5.3'ün KS41-3 GERİ ALMA farkının dar kontrolü: kullanıcı 12.12'de verdiği 'iadeden sonra ödenmiş taksit kartta kalır' kararını geri aldı; taksitli faturaya yazılan iade faturanın kendi kartını yeniden 2.5.2'deki gibi küçültüyor. Farkı ana oturum yazdı. İddiası: program yalnız bu kuralda 2.5.2'ye döndü, 2.5.3'ün öbür kararlarına dokunulmadı, geride yarım kalan bir parça yok. İşin bu iddiayı GERÇEK programda çürütmeye çalışmak. Sorun bulmak işin; onay vermek değil.

ÖNCE oku: `CLAUDE.md` (anayasa, test kuralı, dersler 1–61 — özellikle 3, 5, 6, 7, 9, 10, 13, 14, 17, 40, 43, 59, 60; Açık iş'teki 'BULGU DÜZELTMELERİ ANA OTURUMDA', 'DÖNGÜ FRENİ' ve 'HIZ İLKESİ'; Verimlilik 'ÖZ ELEŞTİRİ'), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (TAMAMI — §3 senin kuralların), karar metinleri dosyası `{DEV}/dk-ks413-girdi.md` (TAMAMI; ağacını {ADAY}'e geçirmeden ÖNCE, ana deponun bu mutlak yolundan). OKUMA (bağımsızlık — prensip §3): `docs/devir/2.5.3-DEVAM/` altında bu görev metni, karar metinleri dosyan ve kendi rapor dosyan DIŞINDAKİ her dosya (hedef ağaçta da durabilir, AÇMA); `docs/devir/2.5.2-DEVAM/**`; 2.5.3 iş listesi ve KAYIT (`docs/devir/2.5.3-IS-LISTESI*.md`); `docs/devir/2.5.4-PLAN-TASLAK.md`; `test/bagimsiz/**`; `docs/kanit/` (kendi klasörün HARİÇ); ajanların ve ana oturumun yedek dalları (`claude/ajan-253-*` — kendi dalın HARİÇ); `/root/destek-ortam/` altında kendi klasörünün dışı (`pw-1194`, `yuk-kilit.sh` ve kilitler kullanılır); `{ANA}/.claude/worktrees/**` (kendi ağacın HARİÇ); commit iletilerinin gövdesi (`git log` yalnız tek satır başlıkla). Farktaki testleri ve yorumları OKURSUN — incelemenin konusu; gerekçelerini kanıt sayma, davranışı programda kendin üret.

KAPSAM (DURMA KURALI): depo {ANA}; kendi ağacında `git checkout -q --detach {ADAY}`, `git log --oneline -1` ile doğrula ({ADAY_C}); `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK). FARK: `git diff {TABAN}..{ADAY}` ({len(DOSYALAR)} dosya; programda davranış değiştiren tek dosya `server/routes/invoices.mjs`). KARŞILAŞTIRMA KODLARI (AYRI kopyada): `v2.5.2` (yayındaki sürüm — kararın cümlesindeki '2.5.2'deki gibi'nin ölçüsü) ve `{TABAN}` ({TABAN_C}; geri almadan önceki aday).

ÖLÇÜT VE SINIFLAMA: her bulguyu şu dört sınıftan birine koy: (i) KARARA AYKIRI: sayı / davranış girdideki bir kararın metnine uymuyor; (ii) YARIM GERİ ALMA: kullanıcının gördüğü bir sayı {ADAY}'de 2.5.2'den farklı ve bu farkı girdideki DEĞİŞMEYEN kararlardan (C) hiçbiri açıklamıyor — 2.5.3'te geri alınan kural varsayılarak yazılmış bir parça kalmış; (iii) GERİLEME: {TABAN}'da karar metnine uyan bir davranış {ADAY}'de bozulmuş; (iv) KARARLA AÇIKLANAN: fark kararın doğrudan sonucu → yalnız metinle uyduğunu doğrula. Önem: YÜKSEK (para / kart / fatura / defter sayısı, yanlış hatırlatma, kabul / ret farkı, veri) / ORTA (kullanıcının gördüğü yanlış sınır, öneri, cümle; bir hata sınıfını artık yakalamayan test) / DÜŞÜK. Karar susuyorsa ya da iki karar çelişiyorsa 'KULLANICIYA SORULMALI' (ders 43; kuralı sen koyma; uç durumsa seçeneklere 'Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır)' eklenir). 2.5.2'de de aynen var olan ve bu farkın dokunmadığı davranış bu kontrolün konusu DEĞİL — 'SONRAKİ SÜRÜME'ye yaz. Bu aile tur sınırını doldurdu (DÖNGÜ FRENİ (2)): her bulguda 'gerçekten hata mı' sorusunu (karar metni + yeniden üretim + 2.5.2'de ne) açıkça yanıtla.

KARAR METİNLERİ: `{DEV}/dk-ks413-girdi.md` (AYNEN).

BAŞ MİMAR YORUMLARI (değerlendir — karar metnine uyuyor mu; ders 40):
- (1) GERİ ALMA TAM MI: `ownCard` 2.5.2'nin gövdesine döndü (küçültme = kartın kendi kalanı − faturanın açığı; kartın kendi kalanı yalnız KARTTAN alınan parayı düşer). `server/routes/accounts.mjs` ve `server/lib/obligation-queue.mjs`'te yalnız yorum değişti. DEĞERLENDİR: 2.5.3'te KS41-3 = A yürürlükteyken yazılmış ve ona dayanan BAŞKA kod var mı? Bak: iadenin kestiği taksit kaydı ve iade iptalinde geri yazılması; iadenin Düzenle'si; kilit kalkınca / geri alınınca kartın kayıttan küçülmesi; kart penceresinin 'İade ile Kapanan' / 'Tahsil Edilen' ayrımı ve tahsilat formunun sınırı; WhatsApp / Ödeme Hatırlatma gecikmişi (C.7); Taksitler listesi, Vade Takip, Nakit Akış, mobil özet, raporlar; yıl sonu devrinde yeni yıla taşınan kart ve Devri Yenile; 2.5.2 verisinin 2.5.3'te açılışındaki onarım.
- (2) KİLİDİ SONRADAN KALKMIŞ İADE: kilit VARKEN yazılmış iade kartı kilit sürerken küçültmez (C.6; Toplam 900), kilit kalkınca küçültür ve kart 0'a iner (C.4'ün örneği; 2.5.2'de de 0). Geri almadan önceki aday burada 300 gösteriyordu. DEĞERLENDİR: kararın 'iade kartı 2.5.2'deki gibi küçültür' cümlesi bu hâli kapsıyor mu; kilit yeniden konunca kart 2.5.2'deki gibi geri büyüyor mu.
- (3) KARTTAN ALINMIŞ PARA kartta kalır (kendi kartına 300 → iadeden sonra Toplam 300): kararın 'bağsız sayılır' sözü yalnız kart seçilmeden alınmış para içindir. DEĞERLENDİR: karttan alınmış ve kart seçilmeden alınmış para AYNI kartta birlikteyken, kısmi iadede, ikinci iadede, tahsilat sonradan silinince ya da başka borca kayınca sayılar 2.5.2 ile aynı mı.
- (4) MODEL (`test/mutabakat/motor.mjs`): geri alınan kural için konmuş hoşgörü kalktı (sıkı karşılaştırma). Yeni eklenen tek istisna `heldCover`: kilit varken iadesi yazılmış faturayı içine alan Mevcut Borç kartında (C.2, C.3) tahsilat sınırı kart penceresinin görünen Kalan'ından okunuyor (model tek borç sırasını kurmadığı için); üstten modelin kendi sayısıyla kırpılıyor. DEĞERLENDİR: bu sınıfta hangi yanlış program kodu motoru artık geçerdi (Kalan'ı olması gerekenden KÜÇÜK gösteren kod?), sınıf gereğinden geniş mi, aynı hatayı başka bir kalıcı test yakalıyor mu (yalnız raporla; motora commit YOK).
- (5) KABUL TESTİ (`test/ks413-iade-taksit-253.test.mjs`, `test/p1b-iade-taksit-253.test.mjs` AB2 / AB4): beklenen sayılar karar metinlerinden mi geliyor; 'hangi yanlış kod bu testleri geçerdi' (ders 59) — kendi dar mutantınla (AYRI kopyada, commit'siz) en az iki yanlış yolu sına.
ZATEN BİLİNEN (ana oturum koşuyor — YENİDEN KOŞMA; yalnız başka bir okuyucu / sınıf bulursan yaz):
- (Z1) Farktaki testlerin iki saat dilimi ve eski kod koşusu, 621 dosyalık komşu taraması, tam `npm test`, mutabakat tohumları (5.000 işlem), kâhin karşılaştırması, uçtan uca yığını, hız ölçümü.
- (Z2) Rastgele sıralı üç kodlu karşılaştırma ({ADAY} ↔ v2.5.2 ↔ {TABAN}): taksitli fatura + kart seçilmeden alınan nakit / çek + silme / karşılıksız + iade + iptal + yeni borç + Mevcut Borç kartı + karttan tahsilat, kilitsiz ve kilitli kipte; bakiye, gecikmiş, fatura / iade açığı, kart sayıları, hatırlatma. Sen bunun DIŞINDA kalan yollara bak: iadenin Düzenle'si, kartın Düzenle'si, Kartı Kapat / Yeniden Aç, devir ve Devri Yenile, yedekten geri yükleme, 2.5.2 verisinin 2.5.3'te açılması, raporlar / PDF / mobil özet, ekranlar, taksitli ALIŞ faturası ve alış iadesi, dövizsiz KDV'li kuruşlu tutarlar.
- (Z5) HANGİ TAKSİT (soru kullanıcıda; bulgu olarak YAZMA): kart seçilmeden alınmış 300 1. taksiti kapatmışken 1 adetlik (300) iade — kart her kodda 600 / 300 / 300. Ödeme sonradan silinirse: kilit yokken yazılan iadede 1. taksit çıkmıştır (v2.5.2 = {TABAN} = {ADAY}; 15.02'de gecikmiş 0), kilit varken yazılıp kilidi kalkmış iadede kayıt 2. taksiti keser (C.8; {TABAN} = {ADAY}; gecikmiş 300; v2.5.2 0). Ana oturum üç gerçek kodda iki saat diliminde ölçtü. Yaz: yalnız {ADAY}'in {TABAN}'dan AYRILDIĞI bir hâl bulursan.
- (Z3) Kartta 'iadeden önce ödenen' notu 2.5.4 için ayrı öneridir; bulgu olarak YAZMA.
- (Z4) KULLANICININ KABUL ETTİĞİ BİLİNEN SINIRLAR (bulgu olarak YAZMA; yalnız bu fark birini büyütüyorsa yaz): 2.5.2'de Dönem Kilidi varken yazılmış iade güncellemeden sonra o gün kestiği / kapattığı taksitte kalabilir (işlem geçmişinden kurulamayan iade; taksit kartı olmayan faturaya yazılıp kapsayan Mevcut Borç kartını kesmiş iade); kilit geri alınıp yeniden İLERİ alınınca eşiğin kalkması; devirli dosyada şüpheli pay, taksite bağlı tahsilat + Taksit İadesi ve ikinci devir sınıflarında Gecikmiş / vade diliminin devirsizden farklı olması (bakiye, Mizan, rapor Toplam aynı); taksitli satış faturasının iadesi Devri Yenile düzeltme oturumunda girilince Bitir'in durması ve oturumda devir gününden sonraki tarihle girilen kayıt (ikisi 2.5.2'de de aynı); devirden önce Şüpheli Alacaklar'a alınmış faturanın devirli dosyada Açık Faturalar'da ve '+ Tahsilat'ın 'Kapatılacak Fatura' seçiminde görünmemesi (2.5.4'te düzeltilecek); '+ Tahsilat' formundaki kapsama notunun iade payına da 'avans' demesi; Dönem Kilidi kaldırma / koyma ve açılış süreleri.

NE ARA (her biri için raporda bir satır: denendi / denenmedi + betik):
(a) Farkın iddiası: `git diff --stat`; program davranışı yalnız `server/routes/invoices.mjs`'te; `ownCard` ve `retarget` 2.5.2 ile yan yana (`git show v2.5.2:server/routes/invoices.mjs`).
(b) Yorum (1): geri alınan kuralı varsayan kod taraması (hangi arama, kaç yer, her biri ne yapıyor) + (Z2)'nin dışındaki yolların her birinde {ADAY} ↔ v2.5.2 sayı karşılaştırması. Fark çıkarsa hangi C kararı açıklıyor — açıklanmıyorsa YARIM GERİ ALMA.
(c) Yorum (2) ve (3): dar betik, üç kodda yan yana.
(d) DEVİR: kilitsiz iade + kart seçilmeden 300, devirden ÖNCE yazılmış; ödeme devirden SONRA silinir / karşılıksız çıkar; aynısı iade devirden sonra yazılınca. Yeni yıldaki kart, gecikmiş, bakiye: v2.5.2 ile ve devirsiz dosyayla aynı mı (kural: devirli = devirsiz).
(e) EKRAN: günlük iş akışı bir kez arayüzden (fatura → tahsilat → iade → kart penceresi → cari → Vade Takip → Ödeme Hatırlatma önizlemesi); ekran görüntüsüne BAK: kart 0 / 0 / 0 iken pencerede, listede ve cari kartında kırık ya da çelişen yazı / sayı var mı (2.5.2'nin ekranıyla yan yana).
(f) Yorum (4) ve (5).
YÖNTEM: prensip §3 — her bulgu GERÇEK programda betikle zorla üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; programın API'si; sahte saat `config.now` AKAN — ders 13 / 14), çıktıda sayı VE veri tabanındaki kayıt (ders 3). Eski kodlar AYRI kopyada DİSKTE: `git worktree add --detach /root/destek-ortam/dk-ks413/v v2.5.2`, `… /root/destek-ortam/dk-ks413/t {TABAN}`, mutant `… /root/destek-ortam/dk-ks413/m {ADAY}` (commit'siz); her kopyada `ln -s {ANA}/node_modules <kopya>/node_modules`; `git archive` KULLANMA; `TMPDIR=/root/destek-ortam/dk-ks413/tmp`; not defterin `/root/destek-ortam/dk-ks413/` (ders 23, 25, 54). Ekran için Playwright (`PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194`; `playwright install` KOŞMA). İKİ SAAT DİLİMİ: bulgu iddia ediyorsan `TZ=UTC` ve `TZ=Europe/Istanbul` (ders 22). /dev/shm KULLANILMAZ; ağır koşudan önce `free -g` ve `cat /proc/loadavg` — 2 GB'ın altı / yük 4'ün üstü ise bekle; öldürülen koşu BELİRSİZ (ders 2). Koşular `bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 <sn> <komut>`. Birbirinden bağımsız dar betikleri aynı anda koşabilirsin (yük kuralı içinde). HEDEF SÜRE ~60 dk; 80 dakikayı aşma; yetişmeyeni DENENMEYEN'e nedeniyle yaz. İLK YÜKSEK / ORTA bulguyu üretir üretmez rapor taslağına yaz + commit + yedek dalı. `pkill` / `killall` / joker `rm` YOK (ders 36). GIT_DIR / GIT_WORK_TREE VERME (ders 54). Disk 5 GB'ın altına düşmez. İşin bitince kendi kopyalarını `git worktree remove --force <tam yol>` ile kaldır.
KESİNTİYE KARŞI (kullanıcı 02.12.2026, AYNEN: "ortam kopmasına karşı çalışacak ajanlar iş bitince hep yüklesin"; 03.12.2026, AYNEN: "oertam kopması tam bir baş belası, bu yüzden ajanların biten işleri hemen kaydetmesi çok önemli değil mi"): rapor taslağın `docs/devir/2.5.3-DEVAM/dk-ks413-rapor.md`, betiklerin ve ham çıktıların `docs/kanit/2026-12-22/dk-ks413/` altında; HER bölüm / bulgu biter bitmez yalnız bu yolları commit et (`git add <yol>`; `-A` / `-u` / `commit -a` YOK — ders 44) ve kendi yedek dalına gönder: `git push origin HEAD:refs/heads/claude/ajan-253-dk-ks413` (ağ hatasında 2 / 4 / 8 / 16 sn bekleyip en çok 4 kez; zorlama YOK). Programın ve testlerin dosyalarına commit YOK; çalışma dalına, master'a ve etiketlere PUSH YOK. Taslakta 'SÜREN KOŞU' satırı. Kendi arka plan işin sürerken rapor vermeden BİTİRME (`timeout 580 tail --pid=<pid> -f /dev/null` ile ön planda bekle; `sleep`li döngü yok). Commit iletisi sonunda TAM olarak şu iki satır (model adı HİÇBİR yerde yazılmaz):
  Co-Authored-By: Claude <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og
RAPOR (son iletin; aynı zamanda `docs/devir/2.5.3-DEVAM/dk-ks413-rapor.md`): EN BAŞTA üç cümlelik sonuç ve AÇIK HÜKÜM: 'KARARA AYKIRI, YARIM GERİ ALMA ya da GERİLEME bulgusu VAR / YOK'; her bulgu için yorum no, sınıf ve önem (tanımlar yukarıda), dosya:satır, betik yolu + çıktı (sayılarla; üç kod yan yana; ilgili karar metni AYNEN), kök neden, en küçük düzeltme önerisi; 'KULLANICIYA SORULMALI' (iki seçenek + öneri + her seçeneğin bu veride verdiği sonuç; uç durumsa 'Uç durum böyle kalsın (BİLİNEN SINIR)'); NE ARA maddelerinin her biri için bir satır; BAŞ MİMAR YORUMLARI (1)–(5) için değerlendirme; DOĞRULANMADI; DENENMEYEN; 'SONRAKİ SÜRÜME' (20.11 kuralı, AYNEN: "yapılan işlerde döngüye girmeyelim detaylara boğulup, programı yada kullanıcıyı etkileyemem hususları 2.5.1 sürümüne bırakalım" — 2.5.3'te de aynen). Okuduğun dosyaların listesi. Yedek dalının son commit'i (`git ls-remote origin claude/ajan-253-dk-ks413`).
"""
for ad, metin in (('dk-ks413-girdi.md', GIRDI), ('dk-ks413-istem.txt', ISTEM)):
    open(DEV + '/' + ad, 'w', encoding='utf-8').write(metin)
    print('yazıldı', ad, len(metin), 'karakter')
