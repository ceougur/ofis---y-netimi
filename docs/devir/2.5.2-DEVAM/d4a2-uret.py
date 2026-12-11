#!/usr/bin/env python3
# 2.5.2 D4a TUR 2 görev metni — DEVİR YERİ'nin beşinci işi ve TEK BORÇ SIRASI ZİNCİRİ'nin ikinci halkası: kilit paketi çalışma dalına girdi (t252-kl-birlesim) →
# D4a TUR 2 (devirli dosyanın kuralları — tek borç sırası / defter rotası / plan okuyucu tarafı; göçler 58 G-3 ve 59 G-4 + sınıflama satırları).
# Kararlar iş listelerinden AYNEN (d4c1-uret.py'nin çekim bölümü AYNEN kullanılır + 2.5.1'in 'D4a TUR 2 ŞARTI' satırları + 2.5.2'nin D4a TUR 2'ye giden kararları). Ana oturum, 03.12.2026.
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/d4a2-uret.py   (ÖNCE: etiket t252-d4a2-taban = t252-kl-birlesim + t252-d4c1-uc birleşimi; iş listesi D'de BM-D4A2-0 satırı)
import subprocess
ANA = '/home/user/ofis---y-netimi'
_d4c1 = open(ANA + '/docs/devir/2.5.2-DEVAM/d4c1-uret.py', encoding='utf-8').read()
_son = "TABAN = 't252-d4c1-taban'"
assert _d4c1.count(_son) == 1, 'd4c1 çekim bölümü bulunamadı'
exec(_d4c1[:_d4c1.index(_son)])  # ortak.py + 2.5.1 çekimleri (satir, parca, ZINCIR, NEDEN, K_0707, K_KD, PD, K_UZ1, UZ_UYG, UZMAN, UZ_EKSIK, KD_OKUMA, KD28, SUR5, BM_10, T5_DOG, K_T51) + IS2, YER_252, BM_D4B1, BM_D4B2

# 2.5.1'in D4a TUR 2 şartları (AYNEN)
K2_1 = parca('BM-K2-1 (GEREKİYOR', '(b) BM-K2-1', ' (c) BM-K2-2')
KD3_3 = parca('S-KD3-3 = a', 'S-KD3-3 = a', ' + sonraki muhasebe kâhini bakımı. SONRAYA')
T4_1 = parca('BM-T4-1 (satış yönlü', '(2) BM-T4-1', ' (3) BM-T4-2')
_d3t2 = open(ANA + '/docs/devir/2.5.1-DEVAM/d3t2-rapor.md', encoding='utf-8').read()
T2_1 = satir('**BM-T2-1 (D4a şartı', _d3t2)
T2_2 = satir('**BM-T2-2 (D4a şartı', _d3t2)
# 2.5.2'nin D4a TUR 2'ye giden kararları (AYNEN)
BM_D4A1 = satir('BM-D4A1-1 (D4a tur 1 raporu', IS2)
K_1423 = parca('KULLANICI KARARI 02.12.2026 14:23 UTC', '(1) S-D4A1-1 = A', ' (2) S-252-DISK-1', IS2)
BM_KILIT3 = satir('BM-KILIT3 (kilit paketi tur 3 raporu', IS2)
BM_SUR7 = satir('BM-SUR7-2 (sürücü bakımı 7 raporu', IS2)
BM_DKDV = satir('BM-DKDV (devir birleşiminin TEK dar kontrolü', IS2)
BM_D4C1 = satir('BM-D4C1 (D4c TUR 1 raporu', IS2)
BM_D4A2_0 = satir('BM-D4A2-0 (DEVİR YERİ', IS2)

def soru(kod, yer):
    s = satir('- ' + kod + ' (', IS2)
    if 'YANITLANDI' in s:
        return f"YANITLANAN SORU — BU TURDA KODLA ({yer}; eski kodda kırmızı / yenide yeşil, iki TZ; kâhin karşılaştırmasında ilgili fark kapanır): {s}"
    return (f"AÇIK SORU — KODLAMA ({yer}; yanıt sana GÖNDERİLMEZ — ders 46; yanıta kadar bugünkü davranış AYNEN — dokunduğun kodda bu davranışı DEĞİŞTİRME; "
            f"raporda 'D4a TUR 3'E' altında hangi yerin, hangi testin değişeceğini yaz): {s}")

SORULAR = '\n'.join([
    soru('S-SUR7-1', "tek borç sırasının kart girdisi — Excel'de ödenmiş kısmın tarihi"),
    soru('S-DKDV-1', 'ön denetimin 590 / 591 ↔ planın dönem sonucu karşılaştırması'),
    soru('S-D4B2-1', 'hesabı atanmamış 102.00 / 108.00 bakiyesinin devri — plan / ön denetim / apply.mjs'),
    soru('S-D4B1-1', 'apply.mjs — stok açılış satırının fiyatı'),
])
K3 = ("S-K3-1 ve S-K3-2 (kilit paketi tur 3 — KAPAMA kuralı; yanıt kilit paketinin sonraki küçük turuna ya da kâhine girer — BM-KILIT3 (8) ve BM-SUR7-2 (3)): "
      "kilit davranışı bu turda DEĞİŞMEZ; metinleri `docs/2.5.2-IS-LISTESI.md` C'de (OKU, KODLAMA). s73 g2b (BM-SUR7-2 (3)) bu ailedendir — senin işin değil.")

TABAN = 't252-d4a2-taban'
_uc = subprocess.run(['git', '-C', ANA, 'rev-parse', '--short=8', TABAN], capture_output=True, text=True)
assert _uc.returncode == 0, 'etiket yok: ' + TABAN
UC = _uc.stdout.strip()

D4A2 = f"""Sen DestekOfis projesinde 2.5.2'nin D4a TUR 2 kod ajanısın (DEVİR YERİ — kullanıcı 02.12.2026: "devir işine hep bir ajan çalışacak şekilde yapalım"; TEK BORÇ SIRASI ZİNCİRİ'nin ikinci halkası; devir: devirli dosyanın kuralları — tek borç sırası, defter rotası, plan okuyucu, KDV açılışı, arşiv başvurusu; PARA / DEFTER ÇEKİRDEĞİ; eforun high). Durum: çalışma dalında devir saf hesabı (D3 tur 1–6), D4 ön koşulları, D2 altyapısı, D4a TUR 1 (göçler 55–57, devir tabanı, devir satırı koruması, çek 'devir' olayı, banka hesabı açılışı, raporların devir açılışını tanıması, stok, kilit izi — rapor `{DEVAM}/d4a1-rapor.md`), D4b TUR 1 (kopyada üret → doğrula) ve KİLİT PAKETİ tur 1–3 (+ sürücü bakımı 7). Senin TABANINDA ama henüz birleşmemiş: D4b TUR 2 (takas + 001 hazırlığı + yeniden denemeli dosya işlemleri; rapor `{DEVAM}/d4b2-rapor.md`) ve D4c TUR 1 (Devri Geri Al + WhatsApp kabul testi + Devri Yenile tasarım notu; rapor `{DEVAM}/d4c1-rapor.md`) — ana oturum bunların yeniden koşusunu (birleşim (f)) senin tabanınla AYNI içerikte ayrı ağaçta yapıyor; bulgusu sonraki tura girer (sana GÖNDERİLMEZ — ders 46). Bu tur TAKASLI DEVRİN açık kalemli / evraklı / KDV'li şirkette yapılabilmesinin ön koşulu: BM-D4B2-1 gereği takas şartı bugün 'bekleyen' sınıfında DURDURUYOR; bu sınıfı KAPATAN sensin.

{hazirlik(taban=TABAN, taban_ne=f"t252-kl-birlesim (kilit paketi + sürücü bakımı 7'nin çalışma dalına girmiş hâli — ZİNCİR kuralı: 'bir öncekinin ANA DALA girmiş hâli') ile t252-d4c1-uc'nin (D4c TUR 1'in yedek dalı ucu 98a130ee — DEVİR YERİ kuralı: 'öncekinin dal ucu') birleşimi {UC}; tek çakışma maliyet bağsızlık testinde, iki taraf aynı düzeltmeyi yapmıştı — çalışma dalınınki alındı (BM-D4A2-0)")}
3. Sonra oku: `{DEVAM}/d4a1-rapor.md` ve `d4a1-tasarim.md` (TAMAMI — özellikle §9 BM-D4A1-1, §13 'D4a TUR 2'YE'), `{DEVAM}/d4b1-rapor.md` §9 ve `{DEVAM}/d4b2-rapor.md` §10 ('D4a TUR 2'YE' — kod yerleri ve sayılarıyla), `{DEVAM}/d4c1-rapor.md` §13 ('D4a TUR 2'YE') ve `{DEVAM}/d4c-yenile-tasarim.md` (yalnız plan okuyucuya / tek borç sırasına bağlı adımlar — Yenile'nin kendisi D4c TUR 2'de), `{DEVAM}/kilit3-rapor.md` (kilit paketinin tek borç sırası / defter rotası değişiklikleri — senin tabanın); `docs/devir/D3-D4-TASARIM.md` (§1.2, §2 tablo sınıflaması, §3.5–§3.7, §4.1, §4.3 G-3 / G-4 + LEDGER_RULE_VERSION notu, §4.4 kurallar 1–5, §4.5, §6.1 D4a satırı), `docs/devir/D2-ALTYAPI-TASARIM.md` (§12), `docs/devir/DEVIR-PLANI.md` (başındaki 2.5.1 OKUMA NOTU + G bölümü), 2.5.1 D3 raporları (`docs/devir/2.5.1-DEVAM/d3-rapor.md` BM-2 / BM-6, `d3t2-rapor.md` §9–§10, `d3t4-rapor.md` BM-T4-1, `d3t5-rapor.md`, ileti katalogları `d3t5-iletiler.md`, `d3t6-iletiler.md`), `docs/erp/C5-ACILIS-TASARIM.md`, `docs/erp/MUHASEBELESTIRME-KURAL-KITABI.md` (devir / açılış / KDV bölümleri). KOD: `server/lib/obligation-queue.mjs`, `server/lib/obligation-input.mjs`, `server/routes/ledger.mjs`, `server/lib/doubtful-gl.mjs`, `server/lib/accounts.mjs`, `server/lib/devir/*.mjs`, `server/routes/tax.mjs`, `server/lib/ledger-vouchers.mjs`, `server/lib/migrations.mjs` (son göç 57).

## DOSYA SINIRI
YAZAR: TEK BORÇ SIRASI — `server/lib/obligation-queue.mjs`, `server/lib/obligation-input.mjs` (ZİNCİR'in D4a TUR 2 kapsamı: netleşme, kart → net pay, BM-6, BM-T2-1 bağ yönlendirmesi, BM-T2-2 yazım sırası, BM-T4-1); DEFTER ROTASI — `server/routes/ledger.mjs` (≤K kaynaklı madde bastırma, açık kalem 519, KG-5 kartı, Kilidi Aç'ın devir tabanı, Elle Fiş ön denetiminin devir tabanını görmesi), `server/lib/doubtful-gl.mjs`; `server/lib/accounts.mjs` (accountLedger — kart → net pay); DEVİR — `server/lib/devir/plan-reader.mjs`, `plan.mjs`, `preflight.mjs` (BM-K2-1 'önce Ters Kaydet' adımı, d4b2 §10'un ön izleme bilgileri; mevcut durdurma maddelerinin METNİNE yalnız DEVİR NEDEN DURDU düzeni için dokun), `report.mjs`, `iletiler.mjs`, `apply.mjs` (PARTY_LIKE, 108.NN POS açılışı, Ödeme Sözü, G-3 / G-4 yazımı), `devir-worker.mjs`, `swap.mjs` (YALNIZ takas şartının 'bekleyen' sınıfı — takasın dosya işlemleri DEĞİŞMEZ); GÖÇ — `server/lib/migrations.mjs` (YALNIZ göç 58 = G-3 KDV açılışının dönem boyutu ve göç 59 = G-4 arşiv başvurusu; numaraları ana oturum verdi; iki tablonun devir planı tablo sınıflaması satırları göçle AYNI commit'te — BM-D4A1-1 = A; ders 10: şema kapısı ve geri yükleme testleri komşudur); KDV — `server/routes/tax.mjs`, `server/lib/ledger-vouchers.mjs` (yalnız KDV açılışının dönem boyutu — G-3); EKSİK YOLLAR (BM-DKDV (1)–(4)) — Kasa Açılışı yolu, Cari Düzenle'nin 'Açılış Bakiyesi Vade' yolu, Excel / Sheets çek ve taksit yüklemesi, Tablodan Aktar, kart kapama, çek girişleri (YALNIZ devir tabanı / devir satırı korumasının eklenmesi — `git grep` taramasıyla bulunan dosyalarda; tarama listesi rapora), Alacak Yaşlandırma raporu, cari türü değişimi yolu (S-D4A1-1 = A); bu yolların ekranında YALNIZ ret iletisinin gösterimi (istemci); YENİ testler `test/devir-d4a2-*`, gerekiyorsa yeni ekran senaryosu (ci.yml'ye EKLEME); bilerek değişen komşu test beklentileri (gerekçe satırıyla); belgeler `{DEVAM}/d4a2-tasarim.md`, `{DEVAM}/d4a2-rapor.md`.
BU TURDA DEĞİŞTİRİLMEZ (yalnız OKU): Devri Geri Al (`server/lib/devir/undo.mjs`) ve Devri Yenile (D4c TUR 2); takasın dosya işlemleri, `server/lib/company-backups.mjs`, `server/lib/companies.mjs`, `server/app.mjs`; `server/lib/whatsapp/**`; kâhin ve sürücü (`test/bagimsiz/**` — yapım aşaması listesi dahil; listeyi birleşimde ana oturum yeniden üretir); `.github/**`, `package.json`, `tools/**`. Bir kural bu dosyalarda değişiklik gerektiriyorsa KODLAMA — raporun 'D4b DÜZELTMESİNE', 'D4c TUR 2'YE', 'D5'E' ya da 'D4a TUR 3'E' başlığına (kural + gerekçe + önerilen yer + sınayan test).
TEK BORÇ SIRASI ZİNCİRİ (KULLANICI KARARIYLA KURULDU, AYNEN): {ZINCIR}
ZİNCİRİN SONRAKİ HALKASI: Ödeme Hatırlatma kod turu senin ANA DALA girmiş hâlinden başlar — tek borç sırasındaki değişikliklerin DAR ve gerekçeli olsun; devir dışı (devirsiz) dosyada davranış DEĞİŞMEZ (eski kodla fark testi + kâhin karşılaştırması bunu gösterir).
DEVİR YERİ — bu turun neden şimdi ve bu tabanla açıldığı (2.5.2 iş listesi D, BAŞ MİMAR KARARI, AYNEN): {BM_D4A2_0}
ÇALIŞAN ÖBÜR AJAN: kilit paketinin TEK dar kontrolü (yalnız okur; bulgusu kilit küçük turuna ya da D4a TUR 3'e — sana GÖNDERİLMEZ).

## Kararlar (AYNEN)
{YER_252}
DEVİR NEDEN DURDU (kullanıcı kararı, AYNEN): {NEDEN}
{K_0707}
{K_KD}
P-D BAŞ MİMAR KARARLARI (AYNEN; kullanıcıya gösterildi): {PD}
{K_UZ1}
UYGULAMASI (AYNEN): {UZ_UYG}
UZMAN GÖRÜŞÜ (kullanıcının sorusu, AYNEN): {UZMAN}
ONDAN ÇIKAN BAŞ MİMAR KARARLARI (AYNEN): {UZ_EKSIK}
MUHASEBE KÂHİNİNİN OKUMALARI (AYNEN): {KD_OKUMA} {KD28}
KARŞILAŞTIRMA AJANININ BOŞLUKLARI (AYNEN): {SUR5}
D3 TUR 1 (AYNEN): {BM_10}
D3 TUR 2'NİN D4a ŞARTLARI (2.5.1 d3t2-rapor.md §10, AYNEN): {T2_1} {T2_2}
D3 TUR 4 (2.5.1, AYNEN): {T4_1}
D3 TUR 5 (AYNEN): {T5_DOG}
{K_T51}
KİLİT PAKETİ TUR 2'NİN D4a TUR 2 ŞARTI (2.5.1, AYNEN): {K2_1}
MUHASEBE KÂHİNİ DEVİR BAKIMI 3'ÜN D4a TUR 2 ŞARTI (2.5.1, AYNEN): {KD3_3}
D4a TUR 1 RAPORUNUN BAŞ MİMAR KARARI (2.5.2, AYNEN): {BM_D4A1}
CARİ TÜRÜ — KULLANICI KARARI 02.12.2026 14:23 UTC (AYNEN: "önerilerini uygula"): {K_1423}
D4b TUR 1 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2, AYNEN): {BM_D4B1}
D4b TUR 2 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2, AYNEN): {BM_D4B2}
KİLİT PAKETİ TUR 3 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2, AYNEN): {BM_KILIT3}
SÜRÜCÜ BAKIMI 7 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2, AYNEN): {BM_SUR7}
DEVİR BİRLEŞİMİNİN TEK DAR KONTROLÜ (2.5.2, AYNEN): {BM_DKDV}
D4c TUR 1 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2, AYNEN): {BM_D4C1}
{SORULAR}
{K3}

## İşler
0. NASIL BOZULUR + KISA TASARIM (koddan ÖNCE, commit; `{DEVAM}/d4a2-tasarim.md`): her kural için yer (dosya / işlev), 'devirli = devirsiz' nasıl sağlanıyor, devirsiz dosyada davranışın neden DEĞİŞMEDİĞİ; G-3 ve G-4 tablolarının şeması, sınıflaması, kimin yazıp kimin okuduğu; bağ yönlendirmesinin (BM-T2-1) seçilen biçimi (öneriler: devir belgesi / TYK'ya bağ hedefi — ikisini yaz, önerini uygula, raporda 'BAŞ MİMAR DEĞERLENDİRSİN'); bozulma listesi (sıra değiştir, sil + aynı adla yeniden aç, iki şirket, K günü / K+1, kilitli / kilitsiz, aynı tarihli kayıtlar (ders 31), Geri Al → yeniden devir, yedek geri yükleme, eski sürüm verisi, Şirket Verisini Sıfırla, iki kişi aynı anda, gece yarısı İstanbul ↔ UTC).
1. GÖÇLER 58 (G-3) + 59 (G-4) + sınıflama satırları AYNI commit'te (BM-D4A1-1 = A) + şema kapısı + geri yükleme + eski sürümden zincirleme göç testi (v2.5.0 ve v2.5.1'in GERÇEK kodunun ürettiği dosya — ayrı `git worktree add --detach` kopyası; ders 17, 54).
2. KDV AÇILIŞI (D4a tur 1 iş 6 → bu tur; G-3 / B-4; 190 / 191 / 391 / 360 dönem boyutu): KDV Özeti ve Ocak mahsubu devirli dosyada devirsiz eşdeğeriyle aynı (önceki dönemden devreden 190 dahil); çalışma dalındaki KDV Özeti kuralları (2.5.1 küçük tur 1–3, 2.5.2 küçük tur 7 ve tur 2) devirli dosyada AYNEN; ekran = PDF = Excel.
3. ARŞİV BAŞVURUSU (G-4; D4a tur 1 iş 11'in başvuru YAZIMI + BM-T2-1 + BM-T4-1 + S-KD3-3 = a + BM-D4B2 (4)): yeni yılda eski yıl belgesiyle Kapatılacak Fatura / Mahsup Et / iade → asıl fatura / çek olayı / banka havalesi bağı devir kalemine tutunur (devirli = devirsiz; kalem sırası BM-T2-2 yazım sırasıyla); açık fatura fatura görünümündeki kalanıyla taşınır (Açık Faturalar devirli = devirsiz); K'den sonra ters kaydedilmiş ≤K fiş (BM-D4B2-5) G-4 başvurusuyla — devir durmaz, sayılar devirli = devirsiz (yoksa ön denetimin bugünkü DURDURUR maddesi kalır, nedeni raporda).
4. TEK BORÇ SIRASI — DEVİR KURALLARI (ZİNCİR'in D4a TUR 2 kapsamı; d4a1 §13, d4b1 §9, d4b2 §10): devir Borç / Alacak Toplamı netleşmesi; kart → net pay (d4a1 §13'teki 800,00 fark — cari defteri, TYK ve muhasebe defteri aynı tutarı göstermeli; D4a tur 1'in modül testindeki 'bilinen fark' haritası BOŞALIR); BM-6 (ödeme rolündeki açık kalem yeni yılda ödeme satırı, vadesi asıl tarihten); Ödeme Sözü'nün plan satırı / beklenen tarihi; POS bekleyen açılışı 108.NN (plan alanı posTerminali; N-11); Mahsup ayırımları. Devirsiz dosyada tek borç sırasının sonucu DEĞİŞMEZ (eski kodla fark testi).
5. DEFTER ROTASI (d4a1 §13, d4b1 §9): ≤K açık evrakın ≤K maddesinin bastırılması (devirli = devirsiz; 101 / 103 / 121 / 321 sınıfları ayrı), açık kalem 519 ile 600.90 / 602.90 / 649.90 / 770.90 karşılıkları, KG-5 kartı, Kilidi Aç'ın devir tabanının altına inmemesi (KD2-8), Elle Fiş ön denetiminin devir tabanını görmesi — her biri devirli = devirsiz ve DEVİR NEDEN DURDU düzeninde ret iletisiyle.
6. TAKAS ŞARTININ 'BEKLEYEN' SINIFI KAPANIR (BM-D4B2-1): açık kalemli / evraklı / KDV'li şirkette takaslı devir yapılır; d4b2 §10'un en basit carisi (519 −50.000,00 beklenen / −43.889,00 bulunan; 602.90 −333,00 / −6.444,00; fark 6.111,00) ve D4b'nin değişmez tablosunun BÜTÜN sınıfları devirli = devirsiz; 'bekleyen' sınıfı ya kaldırılır ya BOŞ kalır (hangisi — gerekçesiyle tasarım notunda). Geri Al → yeniden devirde takas şartı (d4c1 §13) aynı ölçütle.
7. PLAN OKUYUCU / ÖN İZLEME / ÖN DENETİM: BM-K2-1 ('önce Ters Kaydet' adımı saf S-KD-2'de görünür — tek satır + kalıcı test); K'den sonra ters kayıt bilgisi ön izlemede; hesabı atanmamış banka / bekleyen POS redleri 'Devri Durduran Nedenler'de (S-D4B2-1 yanıtına kadar devir DURUR — yalnız ileti DEVİR NEDEN DURDU düzeninde); Devri Yenile'nin iki dosyalı plan okuyucusu için GEREKEN arayüz (d4c1 §13 — yalnız okuyucu hazırlığı; Yenile'nin kendisi D4c TUR 2).
8. EKSİK YOLLAR (BM-DKDV (1)–(4)): Kasa Açılışı formu devir Kasa açılış satırını DEĞİŞTİREMEZ; Cari Düzenle 'Açılış Bakiyesi Vade' devir TYK satırının vadesini DEĞİŞTİREMEZ; Excel / Sheets çek ve taksit yüklemesi devir tabanını tanır (+ Tablodan Aktar, kart kapama, çek girişleri taranır — `git grep` listesi rapora); Alacak Yaşlandırma devirli = devirsiz ('Faturasız' sınıfı G-4 + TYK kalem sınıfıyla — d4a1 §13); her ret DEVİR NEDEN DURDU düzeninde. DOĞRULANMADI 'plan_imports budaması UTC güne göre' — 01.01 gecesi İstanbul saatiyle yükleme ÖLÇÜLÜR (iki TZ; sahte saat); fark varsa düzelt ya da para kuralıysa 'KULLANICIYA SORULMALI'.
9. CARİ TÜRÜ (S-D4A1-1 = A): devir açılış satırı olan carinin türü yeni yılda değişmez — ret, açık Türkçe iletiyle; yeni yılın 120 / 320 açılışı devredilen yılın türüyle tutarlı.
10. KÂHİN KARŞILAŞTIRMASI (kâhin DEĞİŞMEZ): `npm run test:kahin-cari` ve `npm run test:kahin-defter` + devir sürücüsü (`test/bagimsiz/muhasebe-surucu/kos.mjs`, devirli senaryolar, iki TZ — TEST BÖLME) tabanda ve sende; yapım aşaması listesinde 'D4a TUR 2' ile işaretli kayıtlardan hangileri kapandı, hangileri sürüyor, yeni fark var mı (her fark karar numarasıyla ya da 'KULLANICIYA SORULMALI' — kâhin kodu görmez; programı kâhine uydurmak için kural UYDURMA, ders 40).
11. HIZ (ders 47, 52, 53 (a)): 100 bin satırlık temiz veride (ana oturumun düzeneği `{SP}/ana-kabul/temiz-100k` — OKUNUR, YAZILMAZ; kopyası kendi benzersiz klasöründe; ölçüm `flock -x {SP}/olcum.lock`, yük ≤ 2) DEĞİŞEN her yol önce / sonra: cari kartı ve ekstre, Takvim / Anlık Durum (tek borç sırası), mizan ve büyük defter, KDV Özeti, Alacak Yaşlandırma, Açık Faturalar, devir ön izleme + kopyada üret + takas; 'olay döngüsü en çok' (bütçe 50 ms); kötüleşen yol varsa nedeni + önerin.

## Kabul
Her iş: eski kodda (taban; ayrı SEYREK kopya — /dev/shm bellektir: `git worktree add --detach --no-checkout <yer> {TABAN}` → `git -C <yer> sparse-checkout set server client test tools package.json package-lock.json` → `git -C <yer> checkout`) BEKLENEN NEDENLE kırmızı (ileti okunur — ders 7, 38), yenide yeşil, iki TZ; sayılar veri tabanından (canlı dosya + arşiv); DEVİRLİ = DEVİRSİZ değişmezleri D4b'nin değişmez tablosunun BÜTÜN sınıflarında (yeni sınıf: KDV açılışı, arşiv başvurusu); takaslı devir açık kalemli / evraklı / KDV'li örnek şirkette GEÇER (önce: 'bekleyen' ile durur); uzmanın kabul testi (S-UZ-1) devirli dosyada AYNEN sürer; devirsiz dosyada tek borç sırası / defter / KDV sonucu DEĞİŞMEZ (eski kodla fark testi, büyük veride); göç: şema kapısı + geri yükleme + v2.5.0 / v2.5.1 gerçek kodundan zincirleme; mutasyon (en az 12 mutant — G-3 dönem boyutu yok sayılsın, G-4 başvurusu yazılmasın, bağ yönlendirmesi kalksın (BM-T2-1), yazım sırası ters (BM-T2-2), netleşme kalksın, kart → net pay eski hâline dönsün, ≤K bastırma kalksın, Kilidi Aç tabanın altına insin, Elle Fiş ön denetimi tabanı görmesin, cari türü değişimine izin verilsin, Kasa Açılışı formu devir satırını değiştirsin, Excel / Sheets yüklemesi tabanı tanımasın, takas şartının 'bekleyen' sınıfı sessizce geçsin; yaşayan mutant = eksik test; mutasyon iki TZ — TEST BÖLME); dosyaya dokunan testler Windows'ta da geçecek biçimde (ders 48). DEVİR NEDEN DURDU: bu turda eklenen / değişen her ret / durma nedeni (ne oldu — kayıt / cari / tutar / tarih; neden duruyor; ne yapmalı; nereye gidilecek) ekranda, API yanıtında ve Devir Raporu'nda — cümleler rapora AYNEN. Ekrana dokunan her değişiklikte ekran görüntüsü alınır ve BAKILIR (ders 57); ekran = PDF = Excel.
{KURALLAR_KULLANICI}
{kurallar('d4a2', taban=TABAN)}
{rapor()}
Rapora AYRICA: değişmez tablosu (değişmez, sınıf, önce / sonra sayısı); takas şartı tablosu (sınıf, önce, sonra); kâhin karşılaştırma tablosu (kayıt, önce, sonra, karar numarası); göç tablosu (göç, tablo, sınıflama, şema kapısı, geri yükleme, eski sürüm zinciri); eksik yollar tarama listesi (yol, dosya, korumalı mı, test); hız tablosu; DEVİR NEDEN DURDU cümleleri; 'D4a TUR 3'E', 'D4b DÜZELTMESİNE', 'D4c TUR 2'YE', 'D5'E', 'KÂHİN BAKIMINA', 'SÜRÜCÜ EŞLEMESİNE' başlıkları.
"""

if __name__ == '__main__':
    yol = ANA + '/' + DEVAM + '/d4a2-istem.txt'
    open(yol, 'w', encoding='utf-8').write(D4A2)
    print('yazıldı', yol, len(D4A2))
