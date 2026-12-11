#!/usr/bin/env python3
# 2.5.2 UD #4586 DÜZELTME TURUNUN TEK DAR KONTROLÜ — görev metni: dk-ud4586-istem.txt (ajan 'dk-ud4586', yedek dalı claude/ajan-252-dk-ud4586).
# KULLANICI KARARLARI: S-UD4586-1 = A + BM-SORU-36 (GitHub koşularından sonra TEK düzeltme turu), S-BITIS-1 = A (en çok bir düzeltme turu + onun dar kontrolü;
# yeni (2) sınıfı bulgu → fren sorusu), BM-SURE-1 (kullanıcı 11.12.2026 ~07:48 UTC: ajan görev metni dar, ajan gereksiz uzun çalışmaz).
# BAŞ MİMAR KARARI BM-UD4586-DVR-1 = A (11.12.2026 ~10:31 UTC kullanıcıya gösterildi): devirli dosyadaki aynı hata AYNI turda, temiz devam ajanıyla (ud4586c);
# 'bütün UD4586 farkına TEK dar kontrol' — bu üretici iki ajanın ardışık işini TEK fark olarak verir.
# Fark: t252-ud4586-taban..UC (UC = ajan ud4586c'nin son commit'i; ud4586b'nin son commit'i b506d2bd0'ın torunu olmalı; ortam değişkeni UC).
# VERİLMEZ (prensip §3, §9): düzeltme ajanlarının görev metinleri — YALNIZ kullanıcı kararları ve bulgunun iş listesi satırları (AYNEN) ile BAŞ MİMAR
# NETLEŞTİRMESİ / KARARI / TASARIM / BEKLENEN SAYILAR bölümleri ('değerlendir' diye) alınır —, üreticileri, raporları, tasarım notları, kanıtları; KAYIT;
# iş listesi D'de ajan raporlarını özetleyen satırlar (BM-UD4586-AJ-R, BM-UD4586B-*, BM-UD4586C-*; ud4586c görev metninin 'ÖNCEKİ AJANIN SON RAPORUNUN
# ANA OTURUM ÖZETİ' bölümü); ana oturumun ham kanıtı.
# Ana oturum, 11.12.2026. Önizleme: DENEME=1 UC=<commit> python3 -I docs/devir/2.5.2-DEVAM/dk-ud4586-uret.py (not defterine); gerçek: UC=<commit> python3 -I ... (DEVAM klasörüne).
import os, subprocess, datetime
ANA = '/home/user/ofis---y-netimi'
DEVAM = ANA + '/docs/devir/2.5.2-DEVAM'
SP = '/tmp/claude-0/s/464153500745/scratchpad'
DENEME = os.environ.get('DENEME') == '1'
UC_ARG = os.environ['UC']
AD = 'dk-ud4586'
GUN = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d')


def git(*a):
    r = subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True)
    assert r.returncode == 0, ' '.join(a) + ': ' + r.stderr
    return r.stdout.strip()


def bolum(metin, baslik):
    """'## <baslik>' ile başlayan bölüm (başlık satırı hariç), bir sonraki '## ' başlığına kadar — AYNEN."""
    bas = metin.index('\n## ' + baslik)
    govde = metin.index('\n', bas + 1) + 1
    son = metin.find('\n## ', govde)
    return metin[govde:son if son >= 0 else len(metin)].strip('\n')


def ata_mi(ata, torun):
    return subprocess.run(['git', '-C', ANA, 'merge-base', '--is-ancestor', ata, torun], capture_output=True).returncode == 0


TABAN = git('rev-parse', 't252-ud4586-taban^{commit}')
assert TABAN.startswith('93335e958'), TABAN
B_SON = git('rev-parse', 'b506d2bd0^{commit}')  # ud4586b'nin son commit'i (ana oturumun yeniden koşusu bunun üstünde)
UC = git('rev-parse', UC_ARG + '^{commit}')
UC9 = UC[:9]
assert ata_mi('t252-ud4586-taban', UC), 'UC tabandan gelmiyor'
assert ata_mi(B_SON, UC), 'UC ud4586b\'nin son commit\'inden (b506d2bd0) gelmiyor'
_ad = git('diff', '--name-status', TABAN, UC, '--', '.', ':!docs')
DEGISEN = []
for satir in _ad.split('\n'):
    if not satir:
        continue
    durum, yol = satir.split('\t', 1)
    DEGISEN.append((durum[0], yol))
PROGRAM = sorted(y for d, y in DEGISEN if not y.startswith('test/'))
assert set(PROGRAM) <= {'server/routes/invoices.mjs', 'server/lib/obligation-queue.mjs', 'server/lib/invoice-settle.mjs',
                        'server/lib/devir/archive-invoices.mjs', 'server/lib/obligation-input.mjs'}, 'dosya sınırı dışı: ' + ', '.join(PROGRAM)
assert 'server/lib/obligation-queue.mjs' in PROGRAM and 'server/routes/invoices.mjs' in PROGRAM, PROGRAM
YENI_TEST = sorted(y for d, y in DEGISEN if y.startswith('test/') and d == 'A')
DEGISEN_TEST = sorted(y for d, y in DEGISEN if y.startswith('test/') and d != 'A')
assert all(d in 'AM' for d, y in DEGISEN), DEGISEN
assert YENI_TEST, 'yeni test yok'
# ud4586c turunun farkı (b506d2bd0..UC) ayrıca — dar kontrol iki adımı ayırt edebilsin diye yalnız dosya adları
_c = git('diff', '--name-only', B_SON, UC, '--', '.', ':!docs')
C_DOSYA = sorted(y for y in _c.split('\n') if y)

T1 = open(DEVAM + '/ud4586-istem.txt', encoding='utf-8').read()
T2 = open(DEVAM + '/ud4586b-istem.txt', encoding='utf-8').read()
T3 = open(DEVAM + '/ud4586c-istem.txt', encoding='utf-8').read()
KARARLAR = bolum(T1, 'KULLANICI KARARLARI (iş listesi C / D, AYNEN)')
BULGU = bolum(T1, 'BULGU (iş listesi D, AYNEN')
EK = bolum(T1, 'EK BULGULAR (aynı tur)')
NET = bolum(T1, 'BAŞ MİMAR NETLEŞTİRMESİ (bu tur;')
AJ1 = bolum(T2, 'BAŞ MİMAR KARARI BM-UD4586-AJ-1 = A')
TAS = bolum(T2, 'UYGULANACAK TASARIM')
BEK = bolum(T2, 'BEKLENEN SAYILAR (program kodundan TÜRETİLMEDİ')
DVR = bolum(T3, 'BAŞ MİMAR KARARI BM-UD4586-DVR-1 = A')
TAS2 = bolum(T3, 'UYGULANACAK TASARIM')
BEK2 = bolum(T3, 'BEKLENEN SAYILAR (program kodundan TÜRETİLMEDİ — kaynak: devir ilkesi')
for ad, b in (('KARARLAR', KARARLAR), ('BULGU', BULGU), ('EK', EK), ('NET', NET), ('AJ1', AJ1), ('TAS', TAS), ('BEK', BEK),
              ('DVR', DVR), ('TAS2', TAS2), ('BEK2', BEK2)):
    assert len(b) > 300, ad
for kod in ('S-UD4586-1 (', 'S-KS35-2 (', 'S-KLDK-2 (', 'S-K4B2-3 (', 'S-K4B3-2 (', 'S-K4B4-1 (', 'S-KTA2-1 (', 'KS38-3 (', 'S-D82-1 (', 'S-DKD2-3 (', 'BM-SORU-28 (', 'BM-SORU-36 ('):
    assert kod in KARARLAR, kod
assert 'BM-UD4586-1' in BULGU and 'BM-UD4586-YU' in BULGU and 'BM-UD4586-SK' in BULGU
assert 'BM-CI1172-B5' in EK
assert DVR.startswith('- BM-UD4586-DVR-1 (BAŞ MİMAR KARARI = A'), DVR[:80]
assert 'devirli = devirsiz' in BEK2 and 'K2' in BEK2
# Ajan raporlarının özeti verilmez (prensip §3): bu bölümlerde ajan raporu satırı olmamalı
for b in (KARARLAR, BULGU, EK, NET, AJ1, TAS, BEK, DVR, TAS2, BEK2):
    for yasak_iz in ('BM-UD4586-AJ-R', 'BM-UD4586B-', 'BM-UD4586C-', 'ud4586-rapor', 'ud4586b-rapor', 'ud4586c-rapor', 'ÖNCEKİ AJANIN SON RAPORU'):
        assert yasak_iz not in b, yasak_iz

# BAŞ MİMAR KARARI BM-UD4586-SINIR-1 — iş listesi D'den AYNEN (dosya sınırı genişletmesi + uzantı sınırı değerlendirmesi; ajan raporu satırı değil)
_d = open(ANA + '/docs/2.5.2-IS-LISTESI.md', encoding='utf-8').read()
_i = _d.index('\n- BM-UD4586-SINIR-1 (BAŞ MİMAR KARARI = A')
_j = _d.find('\n\n', _i + 1)
SINIR = _d[_i + 1:_j if _j >= 0 else len(_d)].strip('\n')
assert len(SINIR) > 300 and 'BM-UD4586C-' not in SINIR and 'rapor' not in SINIR, 'SINIR-1 bölümü'

# Genel kullanıcı kuralları — son dar kontrol görev metninden AYNEN (ders 56: yeniden yazılmaz)
_dk = open(DEVAM + '/dk-duz-istem.txt', encoding='utf-8').read().split('\n')
GENEL = [l for l in _dk if l.startswith(('KULLANICI KURALI — ', 'DERS 58 ', 'DERS 59 ', 'KULLANICI (03.12.2026 ~09:40 UTC'))]
assert len(GENEL) == 7, len(GENEL)


def yol_listesi(yollar):
    return ', '.join('`' + y + '`' for y in yollar) if yollar else 'YOK'


YASAK = ("düzeltme ajanlarının görev metinleri, üreticileri, raporları ve tasarım notları (`docs/devir/2.5.2-DEVAM/` altında `ud4586*` — `ud4586-istem.txt`, `ud4586b-istem.txt`, "
         "`ud4586c-istem.txt`, `ud4586-uret.py`, `ud4586c-uret.py`, `ud4586-rapor.md`, `ud4586b-rapor.md`, `ud4586c-rapor.md`, `ud4586-tasarim.md`, `ud4586b-tasarim.md`, "
         "`ud4586c-tasarim.md` —; öbür bütün `*-rapor.md`, `*-tasarim.md`, `*-istem.txt`, `*-uret.py`; "
         "`docs/devir/2.5.1-DEVAM/**`), dar kontrollerin görev metinleri ve raporları (`docs/devir/2.5.2-DEVAM/dk-*` — bu dosya dahil), kanıtlar (`docs/kanit/2026-12-*/` — "
         "farkta da görünürler, AÇMA; kendi klasörün HARİÇ), ajanların yedek dalları (`claude/ajan-252-*` — ud4586c'nin dalını YALNIZ `git fetch` + `git reset --hard` için "
         "kullan; kendi dalın HARİÇ), ana oturumun yeniden koşu ve ölçüm kanıtı (yedek dalı `claude/ajan-252-ana`, `/root/destek-ortam/ana-*`), öbür ajanların klasörleri "
         "(`/root/destek-ortam/` altında kendi `dk-ud4586` klasörün DIŞINDAKİ her şey — `pw-1194`, `yuk-kilit.sh` ve kilitler kullanılır), çalışma ağaçları "
         "(`/home/user/ofis---y-netimi/.claude/worktrees/**` — kendi ağacın HARİÇ); iş listesinin KAYIT dosyası (`docs/2.5.2-IS-LISTESI-KAYIT.md`); iş listesi D'nin ajan "
         "raporlarını özetleyen satırları (`BM-UD4586-AJ-R`, `BM-UD4586B-` ve `BM-UD4586C-` ile başlayanlar ve çalışma dalında bunlardan sonra yazılanlar — "
         "BM-UD4586-DVR-1 bu metinde AYNEN verildi)")

DK = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin — 2.5.2 UD #4586 DÜZELTME TURUNUN TEK dar kontrolü (kullanıcı kararları S-UD4586-1 = A: GitHub koşuları bitince bütün bulgularla TEK düzeltme turu, ve S-BITIS-1 = A: son adaydan sonra en çok bir düzeltme turu ve onun dar kontrolü; eforun high). Fark: kilitten (Dönem Kilidi) SONRA yazılmış, kilitli döneme düşen taksitli faturaya bağlı işaretli satış iadesi — (1) faturanın KENDİ taksit kartının Toplam'ı iadenin faturayı aşan kısmıyla artık küçülmüyor (S-KS35-2 = A), (2) kuralına giren iade faturanın açığını önce faturanın kalemiyle, sonra faturanın KENDİ kartının açık taksitleriyle (en eski vadeden) kapatıyor, yalnız artanı carinin en eski açık borcuna gidiyor (BM-UD4586-AJ-1 = A — BAŞ MİMAR KARARI), (3) aynısı devirli dosyada: devirden sonra yeni yılda geçen yılın (arşivdeki) taksitli faturasına yazılan kuralına giren iade, faturanın yeni yıla taşınan KENDİ kartının açık taksitlerini aynı kuralla kapatıyor — beklenen sayılar devirli = devirsiz (BM-UD4586-DVR-1 = A — BAŞ MİMAR KARARI); ayrıca bir uçtan uca senaryonun verisi kullanıcı kararı S-DKD2-2 = A'ya uyduruldu (yalnız test — BM-CI1172-B5). Fark iki ardışık düzeltme ajanının işidir; TEK fark olarak incele. Yalnız HATA ararsın; ürün / test dosyasına dokunmazsın.

ÖNCE oku: `CLAUDE.md` (anayasa, test kuralı, dersler 1–60, Verimlilik 'ÖZ ELEŞTİRİ'), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (TAMAMI — §3 senin kuralların); gerekirse `docs/devir/DEVIR-PLANI.md` (devirden sonra yeni yılda geçen yılın faturasına iade bu yoldan geçer). OKUMA (bağımsızlık — prensip §3; yalnız farkı, kararları ve programın kendisini kullan): {YASAK}. İş listesinin (`docs/2.5.2-IS-LISTESI.md`) B / C / D satırlarına bir kararı aramak için bakabilirsin (yukarıdaki ajan raporu satırları HARİÇ). Farktaki TEST dosyalarını (yeni ve değişen testler, uçtan uca senaryo) OKURSUN — onlar incelemenin konusu; yorumlarındaki gerekçeyi kanıt sayma, davranışı programda kendin üret.

KAPSAM (DURMA KURALI — yalnız bu fark ve onun komşuları): depo /home/user/ofis---y-netimi; kendi ağacında `git fetch -q origin claude/ajan-252-ud4586c && git reset --hard {UC}` ve `git log --oneline -1` ile doğrula ({UC9}). Taban `t252-ud4586-taban` = {TABAN[:9]} (programı son aday 1289379b6 ile AYNI — Uzun Doğrulama #4586'nın koştuğu program). FARK: `git diff t252-ud4586-taban..{UC9} -- . ':!docs'` — program: {yol_listesi(PROGRAM)}; yeni test dosyaları: {yol_listesi(YENI_TEST)}; değişen test dosyaları: {yol_listesi(DEGISEN_TEST)}. Programın başka dosyası DEĞİŞMEDİ. İki adım: ilk düzeltme ajanının son commit'i {B_SON[:9]} (devirsiz yol); devirli yolun farkı `git diff {B_SON[:9]}..{UC9} -- . ':!docs'` — dosyalar: {yol_listesi(C_DOSYA)}. Devir iş parçacığı, plan okuyucu, takas, Devri Yenile / Devri Geri Al kodu DEĞİŞMEDİ (farkta yoksa) — devirli dosyadaki sayılar yalnız iadenin bağ / kapama yolundan değişmeli. Bu ağacın programı yeni yayın adayının programıdır; güncellemeyle BÜTÜN müşterilere gider (2.5.2 yayımlanmadı — müşteri verisinde işaretli iade YOK, devirli dosya YOK; 2.5.1'in yazdığı iadeler işaretsizdir). Kilitli dönem iadesinin öbür kuralları (işaretsiz, kilitsizken yazılmış, kilitsizken yazılıp kilitten sonra düzenlenmiş iade; kapsayan Mevcut Borç kartı; kilit kalkınca) DEĞİŞMEMELİ.

BİTİŞ ÇİZGİSİ — SINIFLAMA (S-BITIS-1 = A, BM-SORU-28 (2) — etkiye göre): YÜKSEK / ORTA yalnız para / defter / KDV SAYISI yanlışı (kartın Toplam / Ödenen / Kalan'ı, faturanın açığı, carinin öbür borçlarının açığı, Gecikmiş Borç, Alacak Yaşlandırma dilimleri, Ödeme Hatırlatma, bakiye, Ana Defter — bu farkın konusu), veri kaybı / bozulması, devrin yapılamaması; gerisi (ileti, rozet, görünüm, test düzeni, ölçüm nüansı) DÜŞÜK → BİLİNEN SINIR + 2.5.3. Bu dar kontrol yeni bir (2) sınıfı hata bulursa kullanıcıya fren sorusu sorulur — bulguyu sayılarla ve en küçük düzeltme önerisiyle yaz.

KULLANICI KARARLARI (iş listesi C / D, AYNEN):
{KARARLAR}

BULGU (iş listesi D, AYNEN — ana oturum yerelde birebir yeniden üretti):
{BULGU}

EK BULGU (aynı tur; iş listesi D, AYNEN — yalnız test verisi):
{EK}

BAŞ MİMAR NETLEŞTİRMESİ, KARARLARI, TASARIMLARI VE BEKLENEN SAYILARI (ana oturum, 11.12.2026; kullanıcıya gösterildi, değiştirebilir — DEĞERLENDİR: kullanıcı kararlarının metnine uyuyor mu; para / kapama sırasında kullanıcı kararının ötesine geçen bir yorum var mı — varsa 'KULLANICIYA SORULMALI'; içlerinde adı geçen tasarım notu / rapor dosyalarını AÇMA — yukarıdaki OKUMA listesi):
NETLEŞTİRME (turun ilk görev metninden AYNEN):
{NET}

BAŞ MİMAR KARARI BM-UD4586-AJ-1 = A (iş listesi D, AYNEN):
{AJ1}

UYGULANACAK TASARIM — DEVİRSİZ YOL (ikinci görev metninden AYNEN):
{TAS}

BEKLENEN SAYILAR — DEVİRSİZ YOL (AYNEN):
{BEK}

BAŞ MİMAR KARARI BM-UD4586-DVR-1 = A (iş listesi D, AYNEN):
{DVR}

UYGULANACAK TASARIM — DEVİRLİ YOL (üçüncü görev metninden AYNEN):
{TAS2}

BEKLENEN SAYILAR — DEVİRLİ YOL (AYNEN):
{BEK2}

BAŞ MİMAR KARARI BM-UD4586-SINIR-1 = A (iş listesi D, AYNEN):
{SINIR}

""" + '\n'.join(GENEL) + f"""

NE ARA (her biri için raporda bir satır: denendi / denenmedi + betik):
(a) TEK ÖLÇÜ: kartın Toplam'ını belirleyen kural (kilit anında tutulan pay — `server/routes/invoices.mjs`) ile tek borç sırasındaki uzantının kuralı (sıra 4'teki bağın kilit dalı + iadenin işareti — `server/lib/obligation-queue.mjs`) HER durumda AYNI iadeyi mi 'kuralına giren' sayıyor — devirsiz yolda da, devirli dosyada arşiv başvurulu iadede de (işaret arşiv yolunda aynı ölçüyle mi yazılıyor; asıl faturanın tarihi arşiv başvurusundan mı okunuyor)? İkisinin ayrıştığı her durum kartta Ödenen + Kalan ≠ Toplam, faturada hayalet açık taksit ya da eksik Gecikmiş Borç demektir. Dene: tek kilit / kilit zinciri (iki kilit), kilidin kaldırılıp yeniden konması (KS39-1), kilidin iadeden önceye / sonraya alınması, kilitten önce yazılıp kilitten sonra düzenlenen iade (S-K4B4-1 = A), iadenin tutarının / tarihinin / bağlı faturasının Düzenle'yle değişmesi, iadenin silinmesi, 2.5.1'in yazdığı (işaretsiz) iade (S-KTA2-1 = B), alış iadesi; her durumda kart Toplam / Ödenen / Kalan, faturanın açığı, carinin öbür borçları, Gecikmiş Borç, bakiye — sayılarla, iki TZ.
(b) UZANTININ SINIRI VE SIRASI: kilit anında bağsız tahsilatın kapattığı taksit yerinde mi (S-T4-1 = A, S-KLDK-2 = A); kartın kendi tahsilatı kilitten önce / sonra, iadeden önce / sonra yazılmış; kilitli dönemde kısmen ödenmiş taksit; iadenin kendi geri ödemesi (Kasa / Banka) ile birlikte artanın hesabı; aynı faturaya İKİ iade (sıraları, ikincinin artanı); peşin + kart karışık fatura; POS'la tahsil edilmiş fatura ve POS iadesi (S-KTAPOS-1); Mahsup Et ile kapanmış fatura; çek / senetle tahsil; kapsayan Mevcut Borç kartı (uzantı YOK — d79) ve carinin BAŞKA kartları (uzantı onlara uzanmamalı); faturanın kendi kartının taksit vadeleri sonradan değişmiş (en eski vade sırası); taksit sayısı 1 ve 12.
(c) OKUYAN HER YOL (tek kaynak — ders 10): `git grep -l -E "obligation-queue|buildObligations" -- server` ile çağıranların listesi ve arşiv başvurusunu okuyan / yazan yollar için `git grep -l -E "archive_refs|writeReturnArchiveRef|arsiv:" -- server`; her biri için bir kurguyla sayı ya da gerekçeli 'etkilenmez' — en az: kart ekranı (Taksitler), faturanın Kapatanlar listesi (iadenin kapanışı önceden 'Otomatik' görünüyordu, şimdi bağlı — rozet ve tutarlar), Açık Faturalar / Açık Kalemler, Cari Ekstre, Cari Listesi (Tahsilat / Kalan / gecikmiş), Alacak Yaşlandırma, Ödeme Hatırlatma, takvim / zil, Mahsup Et'in kalem listesi, devir ön izlemesi ve devir planı, Mutabakat.
(d) YENİDEN BAŞLATMA VE ESKİ VERİ: sunucu yeniden başlatılınca (açılış onarımı — kartların hedefi) sayılar aynı mı; 2.5.1'in gerçek koduyla (etiket v2.5.1, ayrı kopya, API'den) yazılmış veri bu ağaca geçince HİÇBİR sayı değişmemeli (S-KTA2-1 = B); yedek → geri yükleme sonrası aynı.
(e) DEVİR (BM-UD4586-DVR-1 = A): devirden sonra yeni yılda geçen yılın (arşivdeki) taksitli faturasına açığı aşan ve açığın içinde kalan iade (S-DKD2-3 = A) — kart taksitleri, bakiye, Gecikmiş Borç ve Alacak Yaşlandırma devirli = devirsiz mi (BEKLENEN SAYILAR — DEVİRLİ YOL); uzantı devir kalemine, kapsayan Mevcut Borç kartına ve carinin BAŞKA kartlarına uzanmamalı; faturanın kartı yeni yıla taşınmamışsa ya da taksitleri kilitli dönemde ödenmişse ne oluyor; aynı arşiv faturasına iki iade, iki arşiv faturası, arşiv iadesinin Düzenle / Sil'i, kilit kaldırılıp yeniden konunca; Devri Yenile'den sonra sayılar aynı mı, Devri Geri Al'dan sonra devirsiz sayılara dönüyor mu; Açık Faturalar ve Mahsup Et kalem listesindeki gösterim; yeni yılda devir ön izlemesi ve Mutabakat.
(f) TESTLER: yeni testler tabanda BEKLENEN NEDENLE kırmızı mı (ders 7, 38; eski kopyaya yalnız yeni test girer — ders 51; devirli yolun testleri ilk ajanın son commit'inde {B_SON[:9]} de kırmızı olmalı); ders 59 — testlerin verisi yanlış yolları AYIRT EDİYOR mu (taksitleri en yeniden kapatan, bağ sınırını yok sayan, uzantıyı kapsayan karta ya da başka karta uygulayan, kural dışı iadeye uygulayan, arşiv başvurusunu yok sayan, uzantıyı devir kalemine uygulayan, uzantısız kod — kendin yanıtla, geçeni sayılarla yaz); değişen uçtan uca senaryonun beklentisi GEVŞEDİ mi; dosya adları (ders 33).
(g) PARA / DEFTER: Ana Defter, KDV, Cari Mizanı ve carinin bakiyesi tabanla AYNI olmalı (fark yalnız açık kalemlerin dağılımında) — tabanla yan yana, sayılarla; devirli dosyada da.
(i) UZANTI SINIRI (BM-UD4586-SINIR-1 — DEVİRSİZ yola da dokunur): uzantı bağının üst sınırı artık ölçüm geçişindeki kilit duyarsız kapanışları düşmüyor (farktaki `ownReturnCap`). Dene: devirsiz ve devirli dosyada kilitten SONRA (K+1 ve sonrası) kartla tahsilat + kuralına giren iade (açığın içinde / açığı aşan), kilitten ÖNCE kart tahsilatı + aynı iade, kilit anında bağsız tahsilatın kapattığı taksit (S-T4-1 = A, S-KLDK-2 = A); her durumda iade en eski açık taksitten mi kapatıyor, bir taksit kilit anındaki açığından fazla kapanıyor mu, kartta Ödenen + Kalan = Toplam mı, Gecikmiş Borç — tabanla (t252-ud4586-taban), ilk ajanın son commit'iyle ({B_SON[:9]}) ve 2.5.1 ile yan yana; devirsiz bir sayı ilk ajanın commit'ine göre değişiyorsa beklenen sayının kullanıcı kararından (S-KS35-2 = A 'en eski taksitten', S-UD4586-1 = A) türeyip türemediğini yaz — türemiyorsa 'KULLANICIYA SORULMALI'.
(h) KOMŞULAR / MUTABAKAT (ders 10, 60): ana oturum komşu taramasını, bütün mutabakat / güvenilirlik testlerini iki TZ'de, kâhin koşucularını ve Uzun Doğrulama'nın altı kırmızı tohumunu yamasız koşuyor — sen YENİDEN KOŞMA; yalnız bir kuşkunu sınayan tek dosyayı / tek tohumu koş.

NE ARA (genel): prensip §3 listesi — iki kişi aynı anda, yarıda kesilme, eski sürümden gelen veri, sıra değiştir (iade önce / tahsilat önce; kilit önce / iade önce; devir önce / iade önce), sil + aynı adla yeniden aç, gün / ay / yıl dönümü, iki TZ (UTC ve Europe/Istanbul).

YÖNTEM: prensip §3 — her bulgu GERÇEK programda betikle zorla üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; gerçek dış servis YOK), çıktıda sayı; eski kod AYRI kopyada DİSKTE (`git worktree add --detach /root/destek-ortam/{AD}/eski t252-ud4586-taban` → `ln -s /home/user/ofis---y-netimi/node_modules /root/destek-ortam/{AD}/eski/node_modules`; 2.5.1 için aynı düzenle `/root/destek-ortam/{AD}/v251` (etiket v2.5.1) — en çok iki eski kopyayı aynı anda tut, biri bitince `git worktree remove` zorlamasız; ders 23, 54; `git archive` KULLANMA — etiketler görünmez); test geçici dosyaları `TMPDIR=/root/destek-ortam/{AD}/tmp`; not defterin BENZERSİZ: `/root/destek-ortam/{AD}/` (ders 25). BELLEK GRUBU: ana oturumun ve bütün ajanların süreçleri TEK bellek grubunu paylaşır (~13,7 GB) ve `/dev/shm` bu sınıra sayılır — `/dev/shm` KULLANILMAZ; ağır koşudan önce `free -g` ve `cat /proc/loadavg` okunur, kullanılabilir bellek 2 GB'ın altında ya da yük 4'ün üstündeyse ağır koşu BAŞLATILMAZ (tek seferlik bekle); öldürülen koşu ('Killed', sinyal 9) BELİRSİZ sayılır, yeniden koşulur (ders 2). Koşular `bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 <sn> <komut>` (ölçüm kilidini paylaşılan alır; çıkış 75 = bir ölçüm sürdü, sonra yeniden koş); 30 dakikayı aşacak koşu ≤ 30 dk'lık parçalara bölünür (kullanıcı 02.12, AYNEN: "kapsayıcı kopmasına önlem olarak sen ve ajanlar 30 dakikayı geçecek testleri bölerek yapın"). `npm ci` YOK; tarayıcı `PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194`; ekran denemesinde tarayıcının saati sunucunun sahte saatiyle aynı güne alınır (ders 14). Tam `npm test` YOK. ANA OTURUMUN / CI'NİN KOŞULARI (kullanıcı 10.12.2026 ~16:29 UTC, AYNEN: "2 saattir ajan neyin kök nedenini arıyor bulamadı"; CLAUDE.md ÖZ ELEŞTİRİ (3)): farkın yeni ve değişen testleri (iki TZ, eski kod kırmızısı, mutantlar), tam `npm test`, iki TZ komşu taraması, mutabakat ve güvenilirlik testleri, Uzun Doğrulama'nın kırmızı tohumları, kâhin koşucuları, ci.yml'nin ve CI dışı listenin uçtan uca senaryoları, 100 bin satırlık hız ölçümü, gerçek veri ve ekran yürüyüşü ana oturumda ve CI'de koşuluyor ya da koşulacak — bunları toptan YENİDEN KOŞMA; yalnız bir kuşkuyu sınayan ya da bir bulguyu zorla üreten DAR betik / tek senaryo / tek test dosyası koş (bulgunun eski kodda durumu için de yalnız o betik). Zamanını farkı okumaya, `git grep` komşu taramasına ve bulguyu üretmeye ayır. SÜRE (kullanıcı 11.12.2026 ~07:48 UTC, AYNEN: "DÜN AKŞAM ÖZ ELEŞTİRİNDE BAHSETTİĞİN AJANLARI GEREKSİZ UZUN ÇALIŞTIRMAMA KURALINI UYGULA"): HEDEF ~2 saat, 3 saati AŞMA; İLK ~60–90 dakikada bulduğun her YÜKSEK / ORTA bulguyu (betik + sayılar) hemen rapor taslağına yaz ve gönder — ana oturum paralel yeniden üretir; yetişmeyen maddeleri DENENMEYEN'e nedeniyle yaz; 'bitir ve raporla' gelirse o an raporla. `pkill` / `killall` / joker `rm` YOK; yalnız kendi tam yolun silinir (ders 36). GIT_DIR / GIT_WORK_TREE VERME (ders 54). Disk 5 GB'ın altına düşmez.

KESİNTİYE KARŞI (kullanıcı 02.12.2026, AYNEN: "ortam kopmasına karşı çalışacak ajanlar iş bitince hep yüklesin"; 03.12.2026, AYNEN: "oertam kopması tam bir baş belası, bu yüzden ajanların biten işleri hemen kaydetmesi çok önemli değil mi"): kapsayıcı DİSKİYLE birlikte yenilenebilir. Rapor taslağın `docs/devir/2.5.2-DEVAM/{AD}-rapor.md`, betiklerin ve ham çıktıların `docs/kanit/{GUN}/{AD}/` altında; HER bölüm / bulgu biter bitmez yalnız bu yolları commit et (`git add <yol>`; `-A` / `-u` / `commit -a` YOK — ders 44) ve kendi yedek dalına gönder: `git push origin HEAD:refs/heads/claude/ajan-252-{AD}` (ağ hatasında 2 / 4 / 8 / 16 sn bekleyip en çok 4 kez; zorlama YOK). Programın ve testlerin dosyalarına commit YOK; çalışma dalına, master'a ve etiketlere PUSH YOK. Taslakta 'SÜREN KOŞU' satırı (koşu adı, başlangıç saati, çıktı yolu) koşu başlarken yazılır, bitince sonuçla değiştirilir. Kendi arka plan işin sürerken rapor vermeden BİTİRME. Commit iletisi sonunda TAM olarak şu iki satır (model adı HİÇBİR yerde yazılmaz):
  Co-Authored-By: Claude <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og

RAPOR (son iletin; aynı zamanda `docs/devir/2.5.2-DEVAM/{AD}-rapor.md`): EN BAŞTA üç cümlelik sonuç; her bulgu için sınıf (YÜKSEK / ORTA / DÜŞÜK — yukarıdaki BİTİŞ ÇİZGİSİ ölçüsüyle), dosya:satır, betik yolu + çıktı (sayılarla), kök neden, eski kodda durum (GERİLEME mi, önceden var mı — t252-ud4586-taban; gerekiyorsa v2.5.1), en küçük düzeltme önerisi; para / kapama / defter kuralı gerekiyorsa 'KULLANICIYA SORULMALI' (iki seçenek + öneri + sayılar; uç durumsa 'Uç durum böyle kalsın (BİLİNEN SINIR)'); NE ARA maddelerinin her biri için bir satır (denendi / denenmedi + betik); BAŞ MİMAR NETLEŞTİRMESİ, BM-UD4586-AJ-1, BM-UD4586-DVR-1, BM-UD4586-SINIR-1, iki UYGULANACAK TASARIM ve iki BEKLENEN SAYILAR için değerlendirme (uyuyor / uymuyor + neden); sonra DOĞRULANMADI ve DENENMEYEN; 'SONRAKİ SÜRÜME' (programı / kullanıcıyı etkilemeyenler — 20.11 kuralı). Bulgu yoksa açıkça 'YÜKSEK / ORTA YOK'. Okuduğun dosyaların listesi (bağımsızlık denetimi için). Yedek dalının son commit'i (`git ls-remote origin claude/ajan-252-{AD}`).
"""

for yasak in ('$(', '`$'):
    assert yasak not in DK, yasak
hedef = (SP + '/' if DENEME else DEVAM + '/') + AD + '-istem.txt'
open(hedef, 'w', encoding='utf-8').write(DK)
print(hedef, len(DK), 'bayt-karakter', DK.count('\n') + 1, 'satır', 'UC', UC9, 'program', PROGRAM, 'yeni', YENI_TEST, 'değişen', DEGISEN_TEST, 'devirli adım', C_DOSYA)
