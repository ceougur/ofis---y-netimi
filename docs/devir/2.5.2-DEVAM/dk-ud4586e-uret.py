#!/usr/bin/env python3
# 2.5.2 ud4586e (S-UD4586-4 = A — kilit değişince kesilen taksitlerin kaydı + K8 kilitli hâlde kartın kendi hesabı) DÜZELTMESİNİN DAR KONTROLÜ — görev metni: dk-ud4586e-istem.txt
# (ajan 'dk-ud4586e', yedek dalı claude/ajan-252-dk-ud4586e).
# KULLANICI KARARLARI: S-UD4586-4 = A + BM-SORU-39 (düzeltme şimdi; düşük bulgu K8 ve dar kontrol dk-ud4586d'nin bulguları aynı turda; kapsam ÖZ ELEŞTİRİ'ye göre dar),
# S-BITIS-1 = A (yeni (2) sınıfı bulgu → fren sorusu), BM-SURE-1 (kullanıcı 11.12.2026 ~07:48 UTC: ajan gereksiz uzun çalışmaz).
# Fark: 4a40408b3..UD (UD = t252-ud4586e-son = ajan ud4586e'nin yedek dalı ucu 3b52f4ddc + ana oturumun kaynak taraması izin listesi değişikliği; 4a40408b3 = t252-ud4586d-son,
# önceki dar kontrolün (dk-ud4586d) incelediği kod).
# VERİLMEZ (prensip §3, §9): düzeltme ajanının görev metninin bütünü — YALNIZ kullanıcı kararları, bulgunun iş listesi satırları (AYNEN) ve BAŞ MİMAR KARARI / TASARIM /
# BEKLENEN SAYILAR bölümleri ('değerlendir' diye) alınır —, üreticisi, raporu, tasarım notu, kanıtı; KAYIT; iş listesi D'de ajan raporlarını özetleyen satırlar
# (BM-UD4586E-R, BM-UD4586E-B2 — ajanın ölçümü — ve sonrası; BM-UD4586D-R ve ud4586d'nin öbür rapor satırları); ana oturumun ham kanıtı.
# Ana oturum, 11.12.2026. Önizleme: DENEME=1 UD=<commit> python3 -I docs/devir/2.5.2-DEVAM/dk-ud4586e-uret.py (not defterine); gerçek: UD=<commit> python3 -I ... (DEVAM klasörüne).
import os, subprocess, datetime
ANA = '/home/user/ofis---y-netimi'
DEVAM = ANA + '/docs/devir/2.5.2-DEVAM'
SP = '/tmp/claude-0/s/464153500745/scratchpad'
DENEME = os.environ.get('DENEME') == '1'
UD_ARG = os.environ['UD']
AD = 'dk-ud4586e'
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


def baslik_satiri(metin, baslik):
    bas = metin.index('\n## ' + baslik) + 4
    return metin[bas:metin.index('\n', bas)]


def ata_mi(ata, torun):
    return subprocess.run(['git', '-C', ANA, 'merge-base', '--is-ancestor', ata, torun], capture_output=True).returncode == 0


ONCEKI = git('rev-parse', '4a40408b3^{commit}')
assert ONCEKI == '4a40408b32b343533158ec81dbefa43ab637064b', ONCEKI
assert git('rev-parse', 't252-ud4586d-son^{commit}') == ONCEKI
UD = git('rev-parse', UD_ARG + '^{commit}')
UD9 = UD[:9]
assert git('rev-parse', 't252-ud4586e-son^{commit}') == UD, 'UD t252-ud4586e-son değil'
AJAN_UC = git('ls-remote', 'origin', 'refs/heads/claude/ajan-252-ud4586e').split()[0]
assert AJAN_UC == '3b52f4ddc48c447bb84649d40a4e6589382027e8', AJAN_UC
assert ata_mi(ONCEKI, AJAN_UC) and ata_mi(AJAN_UC, UD), 'soy zinciri'
assert git('diff', '--name-only', AJAN_UC, UD) == 'test/tyk-birlesik8-ekranlar-250.test.mjs', 'ana oturum yalnız kaynak taramasını değiştirdi'
_ad = git('diff', '--name-status', ONCEKI, UD, '--', '.', ':!docs')
DEGISEN = []
for satir in _ad.split('\n'):
    if not satir:
        continue
    durum, yol = satir.split('\t', 1)
    DEGISEN.append((durum[0], yol))
PROGRAM = sorted(y for d, y in DEGISEN if not y.startswith('test/'))
assert set(PROGRAM) <= {'server/routes/invoices.mjs', 'server/routes/plans.mjs', 'server/app.mjs'}, 'dosya sınırı dışı: ' + ', '.join(PROGRAM)
assert 'server/routes/invoices.mjs' in PROGRAM and 'server/routes/plans.mjs' in PROGRAM, PROGRAM
YENI_TEST = sorted(y for d, y in DEGISEN if y.startswith('test/') and d == 'A')
DEGISEN_TEST = sorted(y for d, y in DEGISEN if y.startswith('test/') and d != 'A')
assert all(d in 'AM' for d, y in DEGISEN), DEGISEN
assert YENI_TEST == ['test/ud4586e-kilit-kaydi-252.test.mjs'], YENI_TEST
assert DEGISEN_TEST == ['test/tyk-birlesik8-ekranlar-250.test.mjs', 'test/ud4586b-iade-kart-252.test.mjs'], DEGISEN_TEST

T = open(DEVAM + '/ud4586e-istem.txt', encoding='utf-8').read()
T1 = open(DEVAM + '/ud4586-istem.txt', encoding='utf-8').read()
KARAR = bolum(T, 'KULLANICI KARARI S-UD4586-4 = A (iş listesi C, AYNEN)')
UYG = bolum(T, 'UYGULAMASI (iş listesi D, AYNEN — BM-SORU-39;')
K8 = bolum(T, 'K8 KAPSAMI — BAŞ MİMAR KARARI (iş listesi D, AYNEN;')
BULGU = bolum(T, 'DAR KONTROLÜN SONUCU VE ANA OTURUMUN YENİDEN ÜRETİMİ (iş listesi D, AYNEN)')
ONCEKI_K = bolum(T, 'ÖNCEKİ KARAR (iş listesi D, AYNEN — BM-SORU-38;')
KURAL = bolum(T, 'KURAL KAYNAKLARI (AYNEN)')
TAS = bolum(T, 'TASARIM (dar;')
BEK_BASLIK = baslik_satiri(T, 'BEKLENEN SAYILAR (program kodundan TÜRETİLMEDİ')
BEK = bolum(T, 'BEKLENEN SAYILAR (program kodundan TÜRETİLMEDİ')
ONCEKI_KARARLAR = bolum(T1, 'KULLANICI KARARLARI (iş listesi C / D, AYNEN)')
for ad, b in (('KARAR', KARAR), ('UYG', UYG), ('K8', K8), ('BULGU', BULGU), ('ONCEKI_K', ONCEKI_K), ('KURAL', KURAL), ('TAS', TAS), ('BEK', BEK),
              ('ONCEKI_KARARLAR', ONCEKI_KARARLAR)):
    assert len(b) > 300, ad
assert KARAR.lstrip('- ').startswith('S-UD4586-4 (') and 'YANITLANDI 12:21 UTC' in KARAR, KARAR[:120]
assert UYG.lstrip('- ').startswith('BM-SORU-39 (') and K8.lstrip('- ').startswith('BM-UD4586E-K8 (') and BULGU.lstrip('- ').startswith('BM-DKUD4586D-R (')
assert ONCEKI_K.lstrip('- ').startswith('BM-SORU-38 (') and 'KS35-1' in KURAL and 'S118' in KURAL and 'S129' in KURAL and 'S238' in KURAL
for kod in ('S-KS35-2 (', 'S-KLDK-2 (', 'S-K4B4-1 (', 'S-KTA2-1 (', 'S-UD4586-1 (', 'BM-SORU-28 ('):
    assert kod in ONCEKI_KARARLAR, kod
_is = open(ANA + '/docs/2.5.2-IS-LISTESI.md', encoding='utf-8').read()
_c = _is[_is.index('\n## C. SORULAR'):_is.index('\n## D. KARARLAR')]
_i = _c.index('\n- KS39-1 (')
_j = _c.find('\n- ', _i + 1)
KS39 = _c[_i + 1:_j if _j >= 0 else len(_c)].strip('\n')
assert len(KS39) > 200 and 'YANITLANDI' in KS39, KS39[:120]


def d_satiri(kod):
    i = _is.index('\n- ' + kod + ' (') + 1
    return _is[i:_is.index('\n', i)]


TYK = d_satiri('BM-UD4586E-TYK')
DEVIR = d_satiri('BM-UD4586D-DEVIR')
_iz = "; ajanın 'baş mimar kararı gereken ikinci nokta'sı"
assert DEVIR.count(_iz) == 1, 'DEVIR ibaresi'
DEVIR = DEVIR.replace(_iz, '')
assert 'BAŞ MİMAR KARARI = A' in TYK and 'heldLedger' in TYK and 'ajan' not in TYK, TYK[:200]
assert 'setLock' in DEVIR and 'ajan' not in DEVIR.replace('ajanı', ''), DEVIR[:200]
# Ajan raporlarının özeti verilmez (prensip §3): ud4586e'nin raporu / ölçümü (BM-UD4586E-R, BM-UD4586E-B2) ve ud4586d'nin rapor satırı (BM-UD4586D-R) hiçbir bölümde geçmez.
# BULGU (BM-DKUD4586D-R AYNEN) önceki dar kontrolün bulgusudur ve ana oturumun yeniden üretimi — bu turun girdisi (prensip §9: 'bulgunun iş listesi satırları AYNEN');
# içindeki rapor yolu yalnız ad olarak geçer, OKUMA listesinde yasak.
for b in (KARAR, UYG, K8, BULGU, ONCEKI_K, KURAL, TAS, BEK, ONCEKI_KARARLAR, KS39, TYK, DEVIR):
    for yasak_iz in ('BM-UD4586E-R ', 'BM-UD4586E-R)', 'BM-UD4586E-B2', 'ud4586e-rapor', 'ud4586e-tasarim', 'BM-UD4586D-R ', 'BM-UD4586D-R)', 'ÖNCEKİ AJANIN SON RAPORU'):
        assert yasak_iz not in b, yasak_iz

_dk = open(DEVAM + '/dk-duz-istem.txt', encoding='utf-8').read().split('\n')
GENEL = [l for l in _dk if l.startswith(('KULLANICI KURALI — ', 'DERS 58 ', 'DERS 59 ', 'KULLANICI (03.12.2026 ~09:40 UTC'))]
assert len(GENEL) == 7, len(GENEL)
_dk2 = open(DEVAM + '/dk-ud4586-istem.txt', encoding='utf-8').read().split('\n')
BITIS = [l for l in _dk2 if l.startswith('BİTİŞ ÇİZGİSİ — SINIFLAMA (S-BITIS-1 = A')]
assert len(BITIS) == 1, len(BITIS)
BITIS = BITIS[0].replace('Ana Defter — bu farkın konusu',
                         'Ana Defter — bu farkın konusu kilit değişince kesilen taksitlerin kaydı, kartın aynı taksitlere geri büyümesi ve kilitli hâlde kartın kendi hesabı')
assert 'kartın aynı taksitlere geri büyümesi' in BITIS


def yol_listesi(yollar):
    return ', '.join('`' + y + '`' for y in yollar) if yollar else 'YOK'


YASAK = ("düzeltme ajanlarının görev metinleri, üreticileri, raporları ve tasarım notları (`docs/devir/2.5.2-DEVAM/` altında `ud4586*` — `ud4586e-istem.txt`, `ud4586e-uret.py`, "
         "`ud4586e-rapor.md`, `ud4586e-tasarim.md` ve öbür `ud4586*` dosyaları —; öbür bütün `*-rapor.md`, `*-tasarim.md`, `*-istem.txt`, `*-uret.py`; `docs/devir/2.5.1-DEVAM/**`), "
         "dar kontrollerin görev metinleri ve raporları (`docs/devir/2.5.2-DEVAM/dk-*` — bu dosya ve önceki dar kontrolün raporu dahil), kanıtlar (`docs/kanit/2026-12-*/` — farkta da "
         "görünürler, AÇMA; kendi klasörün HARİÇ), ajanların yedek dalları (`claude/ajan-252-*` — ud4586e'nin dalını YALNIZ `git fetch` için kullan; kendi dalın HARİÇ), ana "
         "oturumun yeniden koşu ve ölçüm kanıtı (yedek dalı `claude/ajan-252-ana`, `/root/destek-ortam/ana-*`), öbür ajanların klasörleri (`/root/destek-ortam/` altında kendi "
         f"`{AD}` klasörün DIŞINDAKİ her şey — `pw-1194`, `yuk-kilit.sh` ve kilitler kullanılır), çalışma ağaçları (`/home/user/ofis---y-netimi/.claude/worktrees/**` — kendi "
         "ağacın HARİÇ); iş listesinin KAYIT dosyası (`docs/2.5.2-IS-LISTESI-KAYIT.md`); iş listesi D'nin ajan raporlarını özetleyen satırları (`BM-UD4586D-R`, `BM-UD4586D-YK`, "
         "`BM-UD4586D-YK2`, `BM-UD4586E-` ile başlayanlar — bu metinde AYNEN verilen `BM-UD4586E-K8` ve `BM-UD4586E-TYK` HARİÇ — ve çalışma dalında bunlardan sonra yazılanlar; "
         "gereken kararlar bu metinde AYNEN verildi)")

DK = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin — 2.5.2 'kilit değişince kesilen taksitlerin kaydı + kilitli hâlde kartın kendi hesabı (K8)' düzeltmesinin (S-UD4586-4 = A) TEK dar kontrolü (kullanıcı kararları S-UD4586-4 = A: düzeltme şimdi, düşük bulgu K8 ve önceki dar kontrolün bulguları aynı turda, kapsam dar; S-BITIS-1 = A: son adaydan sonra en çok bir düzeltme turu ve onun dar kontrolü; eforun high). Prensip: `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` §3 — yalnız HATA ararsın; kod YAZMAZSIN, düzeltme YAPMAZSIN (programın ve testlerin dosyalarına dokunma).

ÖNCE oku: `CLAUDE.md` (anayasa, test kuralı, dersler 1–60, Verimlilik 'ÖZ ELEŞTİRİ'), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (TAMAMI — §3 senin kuralların); gerekirse `docs/devir/DEVIR-PLANI.md` (devirli dosyada kilit). OKUMA (bağımsızlık — prensip §3; yalnız farkı, kararları ve programın kendisini kullan): {YASAK}.

KAPSAM (DURMA KURALI — yalnız bu fark ve onun komşuları): depo /home/user/ofis---y-netimi; kendi ağacında `git fetch -q origin claude/ajan-252-ud4586e && git reset --hard {UD}` ve `git log --oneline -1` ile doğrula ({UD9}; yerel commit — düzeltme ajanının dal ucu {AJAN_UC[:9]} + ana oturumun kaynak taraması izin listesi değişikliği; depo ortak olduğu için ağacında görünür). Taban 4a40408b3 (önceki düzeltmenin ucu; önceki dar kontrolün incelediği kod). FARK: `git diff 4a40408b3..{UD9} -- . ':!docs'` — program: {yol_listesi(PROGRAM)}; yeni test dosyaları: {yol_listesi(YENI_TEST)}; değişen test dosyaları: {yol_listesi(DEGISEN_TEST)}. Programın başka dosyası DEĞİŞMEDİ. Bu ağacın programı yeni yayın adayının programıdır; güncellemeyle BÜTÜN müşterilere gider (2.5.2 yayımlanmadı — müşteri verisinde kilit işaretli iade YOK; işaret yalnız 2.5.2'nin kilitliyken yazdığı iadede, S-KTA2-1 = B). Konu: (A) kilit altında yazılmış (işaretli) iadeden sonra Dönem Kilidi kaldırılınca / geri alınınca kartın 2.5.1'deki gibi küçülmesinin hangi taksitten ne kadar kestiğinin KAYDI ve kilit yeniden konunca, kilit kalkıkken iade iptal edilince / düzenlenince kartın AYNI taksitlere (aynı vade ve tutarlarla) geri büyümesi; açılışta aynı onarım; (B) K8 — kilitli hâlde (kural iadeyi tutuyorken) kartın KENDİ hesabının (tahsilat sınırı, taksit seçimi, formun önerdiği taksit, kartın kendi kalanı, fazla tahsilat) 2.5.1'deki gibi olması, gösterilen sayıların değişmemesi; (C) açılış onarımının notu.

{BITIS}

KULLANICI KARARI S-UD4586-4 = A (iş listesi C, AYNEN):
{KARAR}

UYGULAMASI (iş listesi D, AYNEN — BAŞ MİMAR yorumları kullanıcıya gösterilir, değiştirebilir; DEĞERLENDİR: kullanıcı kararlarının metnine uyuyor mu; para / kapama sırasında kullanıcı kararının ötesine geçen bir yorum var mı — varsa 'KULLANICIYA SORULMALI'):
{UYG}

K8 KAPSAMI — BAŞ MİMAR KARARI (iş listesi D, AYNEN — kullanıcıya gösterilir, değiştirebilir; DEĞERLENDİR: 2.5.1'in gerçek koduyla aynı sonucu veriyor mu, gösterilen sayılara dokunuyor mu):
{K8}

FARKA GİREN TEST DEĞİŞİKLİĞİ — BAŞ MİMAR KARARI (iş listesi D, AYNEN — kullanıcıya gösterilir, değiştirebilir; DEĞERLENDİR: izin listesine eklenen iç yardımcı gerçekten gösterim yeri değil mi, kaynak taramasının dişi zayıflıyor mu):
{TYK}

DEVİR YOLLARI — BAŞ MİMAR DEĞERLENDİRMESİ (önceki tur; iş listesi D — bir ibare çıkarıldı, gerisi AYNEN — ÇÜRÜTMEYE ÇALIŞ, bu fark kesim kaydı eklediği için yeniden: kilidi değiştiren ama kesim kaydını yazmayan / okumayan bir yol kart ile kaydı ayrıştırıyor mu; para / devir yapılabilirliği etkisi çıkarsa YÜKSEK / ORTA):
{DEVIR}

ÖNCEKİ KARAR (iş listesi D, AYNEN):
{ONCEKI_K}

KURAL KAYNAKLARI (AYNEN):
{KURAL}

ÖNCEKİ KULLANICI KARARLARI (iş listesi C / D, AYNEN — UD #4586 düzeltme turunun görev metninden):
{ONCEKI_KARARLAR}

KİLİT GERİ ALINIP YENİDEN KONUNCA (iş listesi C, AYNEN):
{KS39}

BULGU — ÖNCEKİ DAR KONTROLÜN SONUCU VE ANA OTURUMUN YENİDEN ÜRETİMİ (iş listesi D, AYNEN — bu turun girdisi; içinde adı geçen rapor dosyasını AÇMA):
{BULGU}

TASARIM (BAŞ MİMAR, dar — düzeltmeye verilen tasarım; DEĞERLENDİR):
{TAS}

{BEK_BASLIK} — AYNEN, DEĞERLENDİR:
{BEK}

""" + '\n'.join(GENEL) + f"""

NE ARA (her biri için raporda bir satır: denendi / denenmedi + betik):
(a) KESİM KAYDININ YAŞAM DÖNGÜSÜ: kilit kaldır → yeniden koy (iki döngü), kaldır → ara güne koy → eski güne koy, kilit ileri / geri alma (kısmi kapsam: iade ya da fatura kilit dışında kalır), kilit günü faturanın / iadenin gününe denk (gün dönümü), kapat → aç (açılış onarımı — kayıt ikinci kez yazılmamalı, kart değişmemeli); iki TZ (UTC ve Europe/Istanbul). Kilidi yazan BÜTÜN yolları `git grep -n "setLock(" -- server` ile listele (fişlerin toplu kaydındaki kilitleme, devir uygulaması, arşiv kopyası, Devri Geri Al / Devri Yenile, Şirket Verisini Sıfırla, yedekten geri yükleme dahil — ders 10); kesim kaydını aynı şekilde yazmayan / okumayan her yol için bir kurguyla sayı ya da gerekçeli 'etkilenmez'. Her durumda kartın taksitleri (vade × tutar), açık taksitler, faturanın açığı, carinin öbür borçları, Gecikmiş Borç, Alacak Yaşlandırma, bakiye — BEKLENEN SAYILAR'la yan yana.
(b) KAYIT DURURKEN YAZIM (yol bağımsızlığı): kesim kaydı dururken (kilit kalkık) iadenin Düzenle'si (adet / tutar / tarih — kurala girip çıkmasını değiştiren tarih dahil), iptali / silinmesi; kartın tahsilatının girilmesi / düzenlenmesi / silinmesi; kartın elle düzenlenmesi (taksit ekle / sil, vade / tutar değiştir), yeniden taksitlendirilmesi, Kartı Kapat; faturanın düzenlenmesi; ardından kilit yeniden konunca kayıttaki taksit artık yoksa / tutarı ya da vadesi değişmişse ne oluyor — sonuç, aynı kayıtlar o kilitle baştan yazılınca çıkan sayılarla aynı mı (para, Gecikmiş Borç, açık taksitler); kart toplamı faturanın tutarını aşıyor ya da eksiye düşüyor mu.
(c) PAYLARIN BÖLÜNMESİ: aynı faturaya iki (ve üç) işaretli iade — biri kurala giren biri girmeyen; yazım sırası ile tarih sırası farklı; birinin iptali (yalnız kendi payı kadar geri büyüme, öbürünün kaydı yerinde); kayıtlı payların toplamı = kesilen toplam mı (kuruş yuvarlaması dahil); aynı caride iki taksitli fatura (biri yeni kilidin içinde, biri dışında).
(d) K8 — KİLİTLİ HÂLDE KARTIN KENDİ HESABI: tahsilat sınırı (plan-paid / plan-overpay), taksit seçimi (installment-paid), Fazlasını Avans Yaz (fazla tahsilat), tahsilat düzeltmesi (kendi tahsilatı hariç tutulur), çek / senetle tahsilat, toplu / Excel tahsilat yolu ve mobil yazma yolu (varsa) — 2.5.1'in gerçek koduyla aynı ret / kabul ve aynı kendi hesabı mı (BEKLENEN SAYILAR); kilit kalkınca pay sayılmamalı; devirli dosyada (arşiv başvurulu iade) devirli = devirsiz mi; gösterilen sayılar (Toplam / Tahsil Edilen / Kalan, satırların Ödenen / Kalan'ı, durum rozeti, Gecikmiş) ve Mutabakat Testi 'Taksit kartları' 4a40408b3 ile AYNI mı. Değişmeyen giriş noktaları (kart listesi, cari kartının ve dosya / kayıt penceresinin taksit özeti, 'Tahsil Et') kartın eski kendi hesabını okur (TASARIM B4): para yanlış yazılabiliyor mu, ekranda yanlış SAYI görünüyor mu (yalnız boşa düşen bir öneriyse DÜŞÜK).
(e) DEĞİŞMEMESİ GEREKENLER: 2.5.1'in yazdığı işaretsiz iade, kilitsizken yazılmış iade (S-K4B4-1 = A), kapsayan Mevcut Borç kartı (S-KLDK-2 = A), başka carinin kartları, kartsız (peşin / açık hesap) fatura, alış iadesi — kilit değişince ve K8'de HİÇBİRİ değişmemeli (önce / sonra sayılarla); 2.5.1'in gerçek koduyla (etiket v2.5.1, ayrı kopya, API'den) yazılmış veri bu ağaçta açılıp kilidi değiştirilince hiçbir sayı değişmemeli (S-KTA2-1 = B).
(f) AÇILIŞ, YEDEK, YARIDA KESİLME, AYNI ANDA: kesim kaydı ile kartın değişimi aynı işlemde mi (hata olursa ikisi birden geri alınıyor mu — kilit değişmiş ama kayıt / kart eski kalmamalı ya da tersi); kayıt dururken alınmış yedeğin kilidi farklı bir anda geri yüklenmesi; kilit değişirken aynı anda iade / tahsilat yazımı; ders 47 — toplu yolda (Excel tahsilatı, açılış onarımı) öğe başına ağır okuma var mı (yalnız kaynak okuması; süre ölçümü ana oturumda).
(g) PARA / DEFTER: kilit değişimi ve K8 Ana Defter, KDV, Cari Mizanı, Kasa ve carinin bakiyesini DEĞİŞTİRMEMELİ — 4a40408b3 ile yan yana, sayılarla.
(h) TESTLER: yeni test 4a40408b3'te BEKLENEN NEDENLE kırmızı mı (ders 7, 38; eski kopyaya yalnız yeni test girer — ders 51); ders 59 — testlerin verisi yanlış yolları AYIRT EDİYOR mu (kaydı yazıp okumayan, son taksite yığan, kaydı silmeyen, payı kilit kalkınca da sayan, iki iadenin payını yanlış bölen, gösterileni değiştiren kod — kendin yanıtla, geçeni sayılarla yaz); kaynak taraması değişikliğinin dişi zayıflatıp zayıflatmadığı; dosya adları (ders 33).
(i) KOMŞULAR (ders 10, 60): ana oturum farkın testlerini iki TZ'de, eski kod kırmızısını, önceki turların testlerini, kilit eylemlerini üç kodla (bu ağaç, 4a40408b3, v2.5.1), tohumları, kâhin koşucularını ve sonra yeni adayın tam kapısını (tam test, uçtan uca, gerçek veri, hız, ekran yürüyüşü) koşuyor — sen YENİDEN KOŞMA; yalnız bir kuşkunu sınayan tek dosyayı / tek kurguyu koş.

NE ARA (genel): prensip §3 listesi — iki kişi aynı anda, yarıda kesilme, eski sürümden gelen veri, sıra değiştir (kilit önce / iade önce; tahsilat önce / iade önce), sil + aynı adla yeniden aç, gün / ay / yıl dönümü, iki TZ.

YÖNTEM: prensip §3 — her bulgu GERÇEK programda betikle zorla üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; gerçek dış servis YOK), çıktıda sayı; eski kod AYRI kopyada DİSKTE (`git worktree add --detach /root/destek-ortam/{AD}/eski 4a40408b3` → `ln -s /home/user/ofis---y-netimi/node_modules /root/destek-ortam/{AD}/eski/node_modules`; 2.5.1 için aynı düzenle `/root/destek-ortam/{AD}/v251` (etiket v2.5.1) — en çok iki eski kopyayı aynı anda tut, biri bitince `git worktree remove` zorlamasız; ders 23, 54; `git archive` KULLANMA — etiketler görünmez); test geçici dosyaları `TMPDIR=/root/destek-ortam/{AD}/tmp` (önce `mkdir -p`); not defterin BENZERSİZ: `/root/destek-ortam/{AD}/` (ders 25). BELLEK GRUBU: ana oturumun ve bütün ajanların süreçleri TEK bellek grubunu paylaşır (~13,7 GB) ve `/dev/shm` bu sınıra sayılır — `/dev/shm` KULLANILMAZ; ağır koşudan önce `free -g` ve `cat /proc/loadavg` okunur, kullanılabilir bellek 2 GB'ın altında ya da yük 4'ün üstündeyse ağır koşu BAŞLATILMAZ (tek seferlik bekle); disk: `df -h /` 5 GB'ın altına düşürülmez; öldürülen koşu ('Killed', sinyal 9) BELİRSİZ sayılır, yeniden koşulur (ders 2). Koşular `bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 <sn> <komut>` (ölçüm kilidini paylaşılan alır; çıkış 75 = bir ölçüm sürdü, sonra yeniden koş); 30 dakikayı aşacak koşu ≤ 30 dk'lık parçalara bölünür (kullanıcı 02.12, AYNEN: "kapsayıcı kopmasına önlem olarak sen ve ajanlar 30 dakikayı geçecek testleri bölerek yapın"). `npm ci` YOK; tarayıcı `PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194`. Tam `npm test` YOK. Ortam değişkenlerini (TZ, TMPDIR, HUKUK_LICENSE_URL) her koşuda komutun önünde ya da `export` ile ver; çıktıyı yalnız kendi klasörüne yaz (kök dizine dosya bırakma). ANA OTURUMUN / CI'NİN KOŞULARI (kullanıcı 10.12.2026 ~16:29 UTC, AYNEN: "2 saattir ajan neyin kök nedenini arıyor bulamadı"; CLAUDE.md ÖZ ELEŞTİRİ (3)): (i) maddesindeki koşular, tam `npm test`, ci.yml'nin ve CI dışı listenin uçtan uca senaryoları, gerçek veri ve ekran yürüyüşü ana oturumda ve CI'de koşuluyor ya da koşulacak — bunları toptan YENİDEN KOŞMA; yalnız bir kuşkuyu sınayan ya da bir bulguyu zorla üreten DAR betik / tek kurgu / tek test dosyası koş (bulgunun eski kodda durumu için de yalnız o betik). Zamanını farkı okumaya, `git grep` komşu taramasına ve bulguyu üretmeye ayır. SÜRE (kullanıcı 11.12.2026 ~07:48 UTC, AYNEN: "DÜN AKŞAM ÖZ ELEŞTİRİNDE BAHSETTİĞİN AJANLARI GEREKSİZ UZUN ÇALIŞTIRMAMA KURALINI UYGULA"; kullanıcı 11.12.2026 12:21 UTC, AYNEN: "ajan kapsamını özeleştirine göre yap"): fark küçük — HEDEF ~1,5 saat, 2,5 saati AŞMA; İLK ~45–60 dakikada bulduğun her YÜKSEK / ORTA bulguyu (betik + sayılar) hemen rapor taslağına yaz ve gönder — ana oturum paralel yeniden üretir; yetişmeyen maddeleri DENENMEYEN'e nedeniyle yaz; 'bitir ve raporla' gelirse o an raporla.

KESİNTİYE KARŞI (kullanıcı 02.12.2026, AYNEN: "ortam kopmasına karşı çalışacak ajanlar iş bitince hep yüklesin"; 03.12.2026, AYNEN: "oertam kopması tam bir baş belası, bu yüzden ajanların biten işleri hemen kaydetmesi çok önemli değil mi"): kapsayıcı DİSKİYLE birlikte yenilenebilir. Rapor taslağın `docs/devir/2.5.2-DEVAM/{AD}-rapor.md`, betiklerin ve ham çıktıların `docs/kanit/{GUN}/{AD}/` altında; HER bölüm / bulgu biter bitmez yalnız bu yolları commit et (`git add <yol>`; `-A` / `-u` / `commit -a` YOK — ders 44) ve kendi yedek dalına gönder: `git push origin HEAD:refs/heads/claude/ajan-252-{AD}` (ağ hatasında 2 / 4 / 8 / 16 sn bekleyip en çok 4 kez; zorlama YOK). Programın ve testlerin dosyalarına commit YOK; çalışma dalına, master'a ve etiketlere PUSH YOK. Taslakta 'SÜREN KOŞU' satırı (koşu adı, başlangıç saati, çıktı yolu) koşu başlarken yazılır, bitince sonuçla değiştirilir. Kendi arka plan işin sürerken rapor vermeden BİTİRME. Commit iletisi sonunda TAM olarak şu iki satır (model adı HİÇBİR yerde yazılmaz):
  Co-Authored-By: Claude <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og

RAPOR (son iletin; aynı zamanda `docs/devir/2.5.2-DEVAM/{AD}-rapor.md`; Türkçe): EN BAŞTA üç cümlelik sonuç; her bulgu için sınıf (YÜKSEK / ORTA / DÜŞÜK — yukarıdaki BİTİŞ ÇİZGİSİ ölçüsüyle), dosya:satır, betik yolu + çıktı (sayılarla), kök neden, eski kodda durum (GERİLEME mi, önceden var mı — 4a40408b3; gerekiyorsa v2.5.1), en küçük düzeltme önerisi; para / kapama / defter kuralı gerekiyorsa 'KULLANICIYA SORULMALI' (iki seçenek + öneri + sayılar; uç durumsa 'Uç durum böyle kalsın (BİLİNEN SINIR)'); NE ARA maddelerinin her biri için bir satır (denendi / denenmedi + betik); UYGULAMASI, K8 KAPSAMI, TEST DEĞİŞİKLİĞİ, TASARIM ve BEKLENEN SAYILAR için değerlendirme (uyuyor / uymuyor + neden); sonra DOĞRULANMADI ve DENENMEYEN; 'SONRAKİ SÜRÜME' (programı / kullanıcıyı etkilemeyenler — 20.11 kuralı). Bulgu yoksa açıkça 'YÜKSEK / ORTA YOK'. Okuduğun dosyaların listesi (bağımsızlık denetimi için). Yedek dalının son commit'i (`git ls-remote origin claude/ajan-252-{AD}`).
"""

for yasak in ('$(', '`$'):
    assert yasak not in DK, yasak
hedef = (SP + '/' if DENEME else DEVAM + '/') + AD + '-istem.txt'
open(hedef, 'w', encoding='utf-8').write(DK)
print(hedef, len(DK), 'karakter', DK.count('\n') + 1, 'satır', 'UD', UD9, 'program', PROGRAM, 'yeni', YENI_TEST, 'değişen', DEGISEN_TEST)
