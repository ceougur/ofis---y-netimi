#!/usr/bin/env python3
# 2.5.2 D4a TUR 9 görev metni — DEVİR YERİ: D4a TUR 8'in raporu geldi (04.12 ~05:40 UTC) → D4a TUR 9
# (BULGU-2 = KG-17 A + S-D4A2345-1 = A: yeni yıl defterinde cari başına NET devir maddesi ve Cari Mizanı'nın Devir sütunu; BULGU-1: devirli dosyada
# devirden habersiz kilit iletisi; S-SUR7-2 = A: Excel'de ödenmiş kısmın tarihi; BM-D4A8-2 / 3: KDV mahsubu iletisinin yeri ve uzun ay listesi;
# TUR 8 §18'in küçük senaryosu; v2.5.1 zinciri (TUR 7 / 8 İş 3); BM-D4A8-1 = X'in tasarım notu — kod YOK).
# Kararlar iş listesinden AYNEN (d4a8-uret.py'nin çekim bölümü AYNEN + BM-D4A8-3 + BM-D4A2345-EKRAN + BM-SORU-3 + S-D4A2345-1 + S-D4A8-2 (yalnız bilgi))
# + D4a TUR 8 raporunun §1 / §8 / §9 / §10 / §17 / §18'i. Ana oturum, 04.12.2026.
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/d4a9-uret.py   (ÖNCE: etiket t252-d4a9-taban = t252-d4a8-uc; iş listesi D'de BM-D4A8-3)
import subprocess
ANA = '/home/user/ofis---y-netimi'
_d4a8 = open(ANA + '/docs/devir/2.5.2-DEVAM/d4a8-uret.py', encoding='utf-8').read()
_son = 'D4A8 = f"""'
assert _d4a8.count(_son) == 1, 'd4a8 çekim bölümü bulunamadı'
exec(_d4a8[:_d4a8.index(_son)])  # d4a7 / d4a6 / … çekimleri + BM_D4A7_2, S_D4A2_1_K, BM_K4A_1, S_DKK4A_1_K, R7_*

BM_D4A8_3 = satir('BM-D4A8-3 (D4a TUR 8 raporu', IS2)
BM_EKRAN = satir('BM-D4A2345-EKRAN (D4a TUR 2 + 3 + 4 + 5', IS2)
BM_SORU3 = satir('BM-SORU-3 (kullanıcı AYNEN', IS2)
S_D4A2345_1 = satir('S-D4A2345-1 (SORULACAK', IS2)
S_D4A8_2 = satir('S-D4A8-2 (SORULACAK', IS2)
BM_D4A2345_BIR = satir('BM-D4A2345-BIR (D4a TUR 2 + 3 + 4 + 5 BİRLEŞİMİ', IS2)
assert 'D4a TUR 9' in BM_D4A8_3 and 'D4a TUR 9' in BM_EKRAN, 'karar satırı beklenmedik'

_rap8 = _git_show('t252-d4a8-uc:docs/devir/2.5.2-DEVAM/d4a8-rapor.md')
def _bolum8(bas, son):
    assert _rap8.count(bas) == 1, 'tekil değil: ' + bas
    a = _rap8.index(bas)
    b = _rap8.index(son, a)
    return _rap8[a:b].strip()
R8_1 = _bolum8('## 1. Değişen gözlenebilir davranış', '## 2. ')
R8_8 = _bolum8('## 8. BAŞ MİMAR KARARI GEREKİYOR', '## 9. ')
R8_9 = _bolum8('## 9. DEVİR NEDEN DURDU', '## 10. ')
R8_10 = _bolum8('## 10. KULLANICIYA SORULMALI', '## 11. ')
R8_17 = _bolum8('## 17. SONRAKİ DEVİR TURUNA', '## 18. ')
R8_18 = _bolum8('## 18. DOĞRULANMADI', '## 19. ')
R8_14b = _bolum8('## 14b. TAM `npm test`', '## 15. ')

_i8 = open(ANA + '/docs/devir/2.5.2-DEVAM/d4a8-istem.txt', encoding='utf-8').read()
_a = _i8.index('3. v2.5.1 ZİNCİRİNİN HACMİ')
IS3_V251 = _i8[_a + len('3. '):_i8.index('\nHer iş için ÖNCE küçük senaryoda', _a)].strip()

TABAN = 't252-d4a9-taban'
_uc = subprocess.run(['git', '-C', ANA, 'rev-parse', '--short=9', TABAN], capture_output=True, text=True)
assert _uc.returncode == 0, 'etiket yok: ' + TABAN
UC = _uc.stdout.strip()
_e = subprocess.run(['git', '-C', ANA, 'rev-parse', '--short=9', 't252-d4a8-uc'], capture_output=True, text=True)
assert _e.returncode == 0 and _e.stdout.strip() == UC, 't252-d4a9-taban ≠ t252-d4a8-uc'

D4A9 = f"""Sen DestekOfis projesinde 2.5.2'nin D4a TUR 9 kod ajanısın (DEVİR YERİ — kullanıcı 02.12.2026: "devir işine hep bir ajan çalışacak şekilde yapalım"; YENİ YIL DEFTERİNDE CARİ BAŞINA NET DEVİR (KG-17 A) + CARİ MİZANI'NIN DEVİR SÜTUNU + DEVİRLİ DOSYADA KİLİT İLETİSİ + EXCEL'DE ÖDENMİŞ KISMIN TARİHİ + KDV MAHSUBU İLETİSİ + v2.5.1 ZİNCİRİ + POS TAŞIMA TASARIMI; PARA / DEFTER ÇEKİRDEĞİ; eforun high). Senin TABANIN = D4a TUR 8'in ucu (TUR 8'in tabanı = TUR 7'nin ucu = … = çalışma dalı (KİLİT TUR 4a DAHİL) + D4a TUR 2–8). Ana oturum aynı anda D4a TUR 6 + 7'nin ve TUR 8'in AKIŞ'ını (yeniden koşu, hız, tam test, ekran yürüyüşü, dar kontrol) ayrı ağaçta yapıyor; D4a TUR 2 + 3 + 4 + 5 çalışma dalına girdi ve onun TEK dar kontrolü sürüyor — bulguları sonraki tura girer (sana GÖNDERİLMEZ — ders 46). SENİN TURUN AYRI birleşir (TUR 8'den sonra).

{hazirlik(taban=TABAN, taban_ne=f"t252-d4a8-uc = {UC} (D4a TUR 8'in yedek dalı ucu; ürün kodunun son hâli b17219ee4 — sonraki commit'ler yalnız kanıt / rapor; KİLİT TUR 4b-1, BKT-2 ve D4a TUR 2–5 birleşimi çalışma dalında ama senin tabanında YOK; BKT-3, KC-35 + SE2 ve Ç6-ÖN ana oturumda birleşmeyi bekliyor)")}
3. Sonra oku: `{DEVAM}/d4a8-rapor.md` (TAMAMI — özellikle §3 KDV TABLOSU, §6b, §7 POS TABLOSU, §8, §14b, §16) ve `{DEVAM}/d4a8-tasarim.md`; `{DEVAM}/d4a7-rapor.md` (§1, §12, §18, §19, §26, §27); TUR 8'in POS deney yamaları ve çıktıları `docs/kanit/2026-12-04/d4a8-is1-oneri/` (OKU — ürün koduna GİRMEDİ); TUR 8'in betikleri `docs/kanit/2026-12-04/d4a8-*/` (100 bin veride sınıf tablosu, devirsiz eşdeğerlik, mutasyon, kâhin, tam test, hız — OKU, kendi kopyanla çalıştır); devir planı `docs/devir/DEVIR-PLANI.md` (G14 — 'Borç ve Alacakları Aktar') ve `docs/devir/D3-D4-TASARIM.md` (G2 satırı); ana oturumun ekran yürüyüşü kanıtı `docs/kanit/2026-12-04/ana-d4a2345/` (OKU-BENI + `ekran/` — BULGU-1 / BULGU-2 burada yeniden üretildi). KOD: `server/lib/devir/*.mjs`, `server/routes/devir.mjs`, devir satırlarının büyük defter türetmesi (`git grep -n "devir" server/lib/general-ledger.mjs server/lib/ledger-opening.mjs | head -40` ile bul), Cari Mizanı ve cari türü / silme / geri getirme uçları (`server/routes/accounts.mjs` — 'Devirli Carinin Türü Değiştirilemez' ~348), taksit kartı aktarımı, Excel / Sheets taksit yükleme yolu (`server/lib/obligation-input.mjs`, `server/lib/accounts.mjs`), devir test yardımcısı `test/fixtures/devir-d4a-yeni-yil.mjs` (programın KENDİ devrini çağırır).

## DOSYA SINIRI
YAZAR: `server/lib/devir/*.mjs` ve `server/routes/devir.mjs` (Devri Geri Al / Devri Yenile'nin MANTIĞI HARİÇ — D4c TUR 2'nin); `server/lib/general-ledger.mjs` ve gerekirse `server/lib/ledger-opening.mjs` (YALNIZ İş 1: devir satırlarının yeni yıl defterinde cari başına NET tek açılış maddesi olarak türetilmesi — devirsiz dosyada her okuma bayt bayt AYNI); `server/routes/accounts.mjs` (YALNIZ İş 1'in Cari Mizanı Devir sütunu ve İş 2'nin tür / silme / geri getirme denetim sırası — BKT-2 / BKT-3'ün Tahsilat ve Grup Özeti satırlarına DOKUNMA); taksit kartı aktarımının sunucu yolu (YALNIZ İş 2); `server/lib/obligation-input.mjs`, `server/lib/accounts.mjs` ve Excel / Sheets taksit yükleme yolunun sunucu dosyaları (YALNIZ İş 3); `server/lib/integrity.mjs` (YALNIZ İş 1'in gerektirdiği değişmez, gerekirse — devirsiz dosyada sonuç aynen); `server/lib/migrations.mjs` (YALNIZ göç 64, gerekirse; dosyanın sonuna — BM-D4A6-1 (9); 65 ve sonrası Gider Ödemesi'nin); testler (`test/**`, `test/bagimsiz/**` HARİÇ).
YAZILMAZ (yalnız OKU): `client/**` (ekranda değişen cümle / sütun ana oturumun ekran yürüyüşünde okunur; D5 Devir ekranı ayrı tur); POS modülü (`server/lib/bank/**`, açılış onarımı `server/lib/bank/repair.mjs` dahil — İş 7 YALNIZ TASARIM); `server/lib/financial-statements.mjs` (Ç6-ÖN); Dönem Kilidi'nin kilit uçları, kilit kartı ve Kural Farkı ileti / ipuçları ile kilit iletisinin TEK YER işlevi (`server/routes/ledger.mjs`, `server/lib/ledger-snapshots.mjs` — KİLİT 4b-2'nin işi, S-DKK4A-1 = A; İş 2'de yalnız devirli dosyada DEVİR denetiminin kilit denetiminden ÖNCE koşmasını sağlarsın, kilit iletisinin metnini değiştirmezsin); `server/routes/report-center.mjs` ve `server/lib/account-collections.mjs` (BKT-2 / BKT-3); Tahsilat raporlarının hesabı (S-SUR7-2 = A: bugünkü gibi YÜKLEME GÜNÜNDE — değişmez); kâhin ve sürücü (`test/bagimsiz/**`); `.github/**`, `package.json`, `tools/**`.
DOSYA SINIRI DIŞINDA KALIRSA KODLAMA: bir iş yukarıdaki YAZILMAZ dosyalarından birine dokunmadan yapılamıyorsa DUR — 'BAŞ MİMAR KARARI GEREKİYOR' (neden, hangi satır, en küçük değişiklik önerisi); öbür işlere geç.
GÖÇ NUMARASI: YALNIZ 64. Kullanmazsan raporda yaz; birden fazla göç gerekirse KODLAMA — 'BAŞ MİMAR KARARI GEREKİYOR'. Göç yazarsan: boş veride, TUR 8'in ucunun ürettiği veride ve v2.5.1'in gerçek kodunun ürettiği veride koşar; yarıda kesilince yeniden koşulabilir; yedekten geri yüklemede uygulanır — şema kapısı (`sema-kapisi-bs7`) ve geri yükleme testleri KOMŞUDUR (ders 10).
BİTİŞTE KURU BİRLEŞİM (ZORUNLU, rapora): `git merge-tree --write-tree HEAD <etiket>` — `claude/epic-thompson-w0lc2l` (çalışma dalının uzak ucu: `git fetch origin claude/epic-thompson-w0lc2l` → `FETCH_HEAD`; KİLİT 4b-1, BKT-2 ve D4a TUR 2–5 birleşimi orada), `t252-bkt3-sinama1` (BKT-3 — `server/routes/accounts.mjs`'te aynı dosya!), `t252-se2-sinama1` (KC-35 + SE2) ve `t252-c6on-uc` için ÇAKIŞMASIZ; çakışma varsa senin tarafını daralt (onların satırlarına dokunmadan) ve rapora yaz.
TEK BORÇ SIRASI ZİNCİRİ (KULLANICI KARARIYLA KURULDU, AYNEN): {ZINCIR}
ZİNCİRİN SONRAKİ HALKASI: Ödeme Hatırlatma kod turu, KİLİT TUR 4b-2 ve Gider Ödemesi kod turu D4a'nın ANA DALA girmiş hâlinden başlar — değişikliklerin DAR ve gerekçeli olsun; devirsiz dosyada hiçbir sayı değişmez (eşdeğerlik testiyle gösterilir — Mutabakat, Ana Defter, Hesap Planı Mizanı, Cari Mizanı, Cari Ekstre dahil).
ÇALIŞAN ÖBÜR İŞLER (dokunma): ana oturumun sınama ağaçları ve kopyaları (`/dev/shm/bkt3-*`, `/dev/shm/d4a2345-*`, `/dev/shm/k252-*`, `/dev/shm/d4a67-*`, `/dev/shm/d4a8-ana*`, `/dev/shm/sa-*`), D4a2345 TEK dar kontrol ajanı (`/dev/shm/dk-d4a2345-*`, not defterinde `dk-d4a2345/`); kendi kopyaların `/dev/shm/d4a9-*` ve not defterinde `{SP}/d4a9/`. Ölçüm kilidi ortak: `{SP}/olcum.lock` (ana oturum BKT-3'ün ve D4a TUR 6 + 7'nin hız ölçümlerini bu kilitle yapıyor — sıra beklenir, kilit zorlanmaz). DİSK: `df -h /` boş alan 5 GB'ın altına düşürülmez (şu an ~5,5 GB — SINIRDA) — büyük veriyi DİSKE AÇMA, `/dev/shm` kullan (bellektir: kopma ve yenilemede silinir — sonucu hemen commit'le); bitmiş kopyayı TAM yolla sil. BELLEK: `free -g` boş < 2 GB iken yeni 100 bin kopyası açma.

## Kararlar (AYNEN)
D4a TUR 8 RAPORUNUN BAŞ MİMAR KARARLARI VE TUR 9'UN KAPSAMI (2.5.2 iş listesi D, AYNEN — bu turun kapsamı (6)'da; (1) X'in yalnız TASARIMI bu turda, kodu TUR 10'da): {BM_D4A8_3}
D4a TUR 2 + 3 + 4 + 5 EKRAN YÜRÜYÜŞÜ — BULGU-1 / BULGU-2 (2.5.2 iş listesi D, AYNEN — iki bulgunun KARAR'ı ve kabulü buradan): {BM_EKRAN}
YANITLANAN DÖRT SORU — KULLANICI KARARI (2.5.2 BM-SORU-3, AYNEN — (1) S-SUR7-2 = A bu turun İş 3'ü; (2) S-D4A6-2 = A BİLİNEN SINIR, kod YOK; Cari Mizanı'nın Devir sütunu (S-D4A2345-1 = A) bu turun İş 1'i): {BM_SORU3}
S-D4A2345-1 — SORUNUN TAM METNİ (2.5.2 iş listesi C, AYNEN — yanıt A, kod İş 1'de): {S_D4A2345_1}
S-SUR7-2 — SORUNUN TAM METNİ (2.5.2 iş listesi C, AYNEN — yanıt A, kod İş 3'te): {S_SUR7_2}
KULLANICIYA SORULAN SORU (2.5.2 iş listesi C, AYNEN — YALNIZ BİLGİ: yanıta kadar KOD YOK, bugünkü kod (kural A) korunur; yanıt sana GÖNDERİLMEZ, D4a TUR 10'a girer): {S_D4A8_2}
D4a TUR 2 + 3 + 4 + 5 BİRLEŞİMİ (2.5.2 iş listesi D, AYNEN — bilgi): {BM_D4A2345_BIR}
D4a TUR 7 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2 iş listesi D, AYNEN — bilgi; (2)'deki sıra BM-D4A2345-EKRAN ile güncellendi: TUR 8 → TUR 9 → D4c TUR 2): {BM_D4A7_2}
S-D4A2-1 — KULLANICI KARARI (2.5.2 iş listesi D, AYNEN — TUR 8'de kodlandı; bilgi ve gerileme koruması): {S_D4A2_1_K}
KİLİT TUR 4a — DEVİR ÖN DENETİMİ BULGUSU (2.5.2 iş listesi D, AYNEN — bilgi; kod YOK, KİLİT 4b-2'den sonra): {BM_K4A_1}
KİLİT FREN SORUSU — KULLANICI KARARI (2.5.2 iş listesi D, AYNEN — kilit ileti / ipucunun tek yer işlevi KİLİT 4b-2'nin; sen DOKUNMAZSIN — İş 2 yalnız devir denetiminin sırası): {S_DKK4A_1_K}
D4a TUR 6 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2 iş listesi D, AYNEN — bilgi; (4) (i) v2.5.1 zinciri bu turun İş 6'sı, (9) göç numarası): {BM_D4A6_1}
D4a TUR 5 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2 iş listesi D, AYNEN — bilgi): {BM_D4A5_1}
STOK DEĞERİ — KULLANICI KARARI (2.5.2 iş listesi D, AYNEN — bilgi): {S_D4A4_K}
D4a TUR 4 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2 iş listesi D, AYNEN): {BM_D4A4_1}
D4a TUR 3 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2 iş listesi D, AYNEN): {BM_D4A3_1}
YANITLANAN DÖRT SORU — KULLANICI KARARI (2.5.2 BM-SORU-1, AYNEN): {BM_SORU1}
S-SUR7-1 — D4a TUR 3 GÖREV METNİNDEKİ DİKKAT (AYNEN; bilgi — İş 3'ün komşusu): {SUR7_DIKKAT}
2.5.1'DEN GELEN VERİ (2.5.2 iş listesi D, AYNEN): {BM_K4A_2}
D4a TUR 2'NİN KARAR BLOĞU (D4a TUR 2–8'in görev metinlerinde de AYNEN; tek borç sırası / defter rotası / 519 / şüpheli kuralları buradan):
{KARARLAR_D4A2}
D4a TUR 2 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2, AYNEN): {BM_D4A2_1}
D4a TUR 2'NİN ANA OTURUM TAM TESTİ (2.5.2 iş listesi D, AYNEN — bilgi ve gerileme koruması için): {BM_D4A2_AK2}
DEVİR NEDEN DURDU: yukarıdaki karar bloğundaki kullanıcı kararı bu turda eklediğin / değiştirdiğin / kaldırdığın HER durma nedeni ve devirli dosyada gösterilen HER ret iletisi için geçerli (açık Türkçe cümle: ne oldu — kayıt / cari / hesap / tutar / tarih, neden duruyor, ne yapmalı, nereye gidilecek; iç kod / iç iş adı / İngilizce yok; birden çok neden birlikte listelenir; Devir Raporu'nda da yer alır). İş 2'nin devir iletileri ve İş 4'ün kısaltılmış KDV cümlesi bu kurala AYNEN uyar; değişen her cümle rapora AYNEN.

D4a TUR 8 RAPORU — DEĞİŞEN GÖZLENEBİLİR DAVRANIŞ (AYNEN; bilgi — senin tabanın bu):
{R8_1}

{R8_8}

{R8_9}

{R8_10}

{R8_17}

{R8_18}

{R8_14b}

## İşler (SIRA ÖNEMLİ: 0 → 1 → 2 → 3 → 4 → 5, sonra kanıt 8 → 11; 6 ve 7 zaman kalırsa — yetmezse sonraki devir turuna yazılır, ama 0–5 ve kanıtı (8–11) MUTLAKA biter)
0. İLK İŞ — YENİDEN ÜRET + NASIL BOZULUR + KISA TASARIM (koddan ÖNCE, commit; `{DEVAM}/d4a9-tasarim.md`): (a) BULGU-2 / KG-17: küçük devir senaryosunda (iki müşteri — biri K'ye kadar çok sayıda borç / alacak satırlı, biri alacaklı; bir tedarikçi; bir personel / ortak cari (336 / 331 ne varsa); biri şüpheliye ayrılmış) TABANINDA devir yap: yeni yılın Hesap Planı Mizanı 120 / 320 / 336 borç / alacak, yevmiye ve Ana Defter'deki devir maddeleri (madde sayısı, tutarlar), Cari Mizanı (Devir / Dönem Borç / Dönem Alacak / Bakiye), cari ekstre (iki satır mı) — hepsini AYNEN yaz; devir satırlarının deftere nerede türetildiğini koddan göster (dosya / işlev / sorgu satırı); DEVIR-PLANI G14 ve D3-D4-TASARIM G2'nin metnini yaz. (b) BULGU-1: devirli dosyada carinin türünü değiştirme, carinin silinmesi, silinmiş carinin geri getirilmesi ve taksit kartı aktarımı — dört yolun her birinde bugün hangi ileti çıkıyor (AYNEN), denetimlerin sırası (dosya / satır); kilidi açma denemesinin reddi ('Kilit Devredilmiş Yılın Altına İnemez'); devirsiz dosyada aynı yolların iletisi (değişmeyecek). (c) S-SUR7-2: Excel / Sheets'ten yüklenmiş, 'Excel'de ödenmiş' kısmı olan bir taksit kartı (Kayıt Tarihi ≠ yükleme günü) — bugün Cari Ekstre / Cari Mizanı / tarihli bakiye / Vade Takip / Cari Bazında Tahsilat / Taksit Tahsilatları / Cari ekranının Tahsilat'ı bu kısmı HANGİ tarihte gösteriyor; karar A'dan sonra hangisi değişecek (tablo); BKT-3'ün (`t252-bkt3-sinama1`) Cari Listesi Tahsilat'ının bu kısmı hangi tarihte saydığı (yükleme günü olmalı — S-SUR7-2 = A ile aynı; ayrışıyorsa 'BAŞ MİMAR KARARI GEREKİYOR'). (d) nasıl bozulur listesi (sıra değiştir, ad / kod değiştir — cari adı / kodu / türü, sil + aynı adla yeniden aç, eski sürümden gelen veri (v2.5.1), yarıda kesilen devir, yedekten geri yükleme, Devri Geri Al → yeniden devir, devirli ↔ devirsiz, iki şirket, gece yarısı İstanbul ↔ UTC, K günü / K+1 günü kayıt, yeni yılda devirli cariye ilk hareket, net bakiyesi sıfır olan cari, bakiyesi şüpheliye ayrılmış cari).
1. KG-17 A + S-D4A2345-1 = A (BULGU-2 YÜKSEK — BM-D4A2345-EKRAN ve BM-SORU-3 / S-D4A2345-1 kararları AYNEN): yeni yıl defterinde (yevmiye, Ana Defter, Hesap Planı Mizanı) devir satırları cari başına NET TEK açılış maddesi; yeni yıl mizanında önceki yılın cirosu taşınmaz; cari ekstresi iki satır KALIR (G14 (3)); Cari Mizanı'nda devir cari başına NET Devir sütununda, Dönem Borç / Alacak yalnız yeni yılın hareketleri; başlangıcı 01.01'den sonra seçilen dönemde Devir sütunu devir + aradaki hareketler. KABUL (iki TZ): küçük senaryoda 120 / 320 / 336 cari başına net (borçlu cari borçta, alacaklı cari alacakta, sıfır bakiyeli cari hiç); Cari Mizanı ↔ Hesap Planı Mizanı aynı netlik; şüpheliye ayrılan kısım 128'de (bugünkü gibi); yeni yıl Mutabakat yeşil ve Gelir Tablosu'nda devirden gelen tutar 0 (değişmez); devirsiz dosyada BÜTÜN okumalar eski = yeni (bayt bayt, zaman alanları hariç); 100 bin devirli veride 120 borç / alacak sütunları ve borçlu müşteri sayısı (BM-D4A2345-EKRAN'daki ölçüm 165.539.711,57 / 1.060 müşteri ana oturumun kopyasından — senin kopyanda kendi sayını yaz, yöntemi aynı); kâhinle karşılaştırma İş 8'de (kâhin DEĞİŞMEZ — fark 'kâhinin sonraki bakımına girdi').
2. BULGU-1 (ORTA — BM-D4A2345-EKRAN AYNEN): devirli dosyada dört yolun hepsi (tür değiştirme, silme, geri getirme, taksit kartı aktarımı) DEVİR iletisini verir (ne oldu, neden, ne yapmalı, nereye gidilecek — 'Devirli Carinin Türü Değiştirilemez' ve eşleri); kilidi açmayı öneren eski ileti devirli carinin K öncesi hareketi için ÇIKMAZ; devirsiz dosyada iletiler AYNEN. TEK TABLO TESTİ: her yol × devirli / devirsiz × iki TZ (cümle AYNEN karşılaştırılır). Kilit iletisinin metni ve tek yer işlevi KİLİT 4b-2'nin — sen yalnız denetim SIRASINI (devirli dosyada devir denetimi önce) değiştirirsin; 4b-2'nin görev metnine girecek notu rapora yaz.
3. S-SUR7-2 = A (BM-SORU-3 (1) AYNEN): Excel / Sheets'ten yüklenen taksit kartının 'Excel'de ödenmiş' kısmı Cari Ekstre / Cari Mizanı / tarihli bakiye / Vade Takip'te kartın Kayıt Tarihi'nde; Tahsilat raporlarında (Cari Bazında Tahsilat, Taksit Tahsilatları, Cari ekranının Tahsilat'ı) bugünkü gibi YÜKLEME GÜNÜNDE; geçmişte alınmış Tahsilat raporlarının rakamı ve kilitli dönem DEĞİŞMEZ (kilitli dönemin içine düşen Kayıt Tarihi'nde ne olduğu — kilit kuralı — rapora; kararların söylemediği alt durum çıkarsa 'KULLANICIYA SORULMALI'); 03.10.2026 kararı aynen. KABUL: (c)'deki tablonun her satırı A'ya göre, iki TZ; eski kodda beklenen nedenle kırmızı; devirli dosyada (Kayıt Tarihi K öncesi, yükleme K sonrası) ne olduğu ayrıca (devirli = devirsiz).
4. KDV MAHSUBU İLETİSİ (BM-D4A8-3 (2) ve (3) AYNEN): gidilecek yer 'Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur' ('aralik-mahsubu' uyarısı dahil); uzun ay listesinde 'ne oldu' ilk üç ay + 've N ay daha', tam liste Devir Raporu'nun ayrıntısında; 'ne yapmalı' ilk ve son ayı söyler. KABUL: TUR 8'in testleri yeni cümlelerle; 1, 2, 3, 4 ve 49 aylık durumlar; 100 bin veride cümlenin uzunluğu (önce 4.775 karakter → sonra).
5. TUR 8 §18'in KÜÇÜK SENARYOSU (DOĞRULANMADI'dan): Ekim'e kadar mahsuplu, Kasım / Aralık'ta kendi KDV hareketi YOK ama önceki aydan devreden KDV var (mahsupsuz) → devir (bugünkü kural durdurmuyor) → devirli Ocak KDV Özeti = devirsiz mi (iki TZ)? EŞİTSE test olarak kilitle; DEĞİLSE KODLAMA — 'KULLANICIYA SORULMALI' (iki seçenek + öneri + her okumada sayılar; S-D4A8-2'nin yanıtıyla birlikte değerlendirilecek).
6. v2.5.1 ZİNCİRİ (TUR 7 / 8 İş 3 — AYNEN; KDV mahsubu yapılmış ve yapılmamış aylarla — S-D4A8-2 yanıtına kadar kural A): {IS3_V251}
7. POS TAŞIMA TASARIMI (BM-D4A8-1 = X — BM-D4A8-3 (1) AYNEN; KOD YOK, yalnız `{DEVAM}/d4a9-tasarim.md`'nin 'X' bölümü): K'de bankaya geçmemiş POS satışının hangi kayıtları (satış, kalemler, kaynak cari olayı, komisyon) yeni yıl dosyasına nasıl taşınır; cari tarafı (taşınan kaynak olayın carinin açılışıyla çift sayılmaması — KG-17 A'nın net maddesiyle ilişkisi); açılış onarımının (`server/lib/bank/repair.mjs`) budanmış olayı 'void' saymaması için gereken değişiklik (TUR 8'in `repair-oneri.patch`'i); POS modülü ve Mutabakat'ın neden değişmediği (TUR 8 §8'deki ~15 sorgunun her biri taşınan olayla ne döndürür); Devri Geri Al / Yenile'de taşınan kayıtlar; S-D4A8-1 (K'de satılıp Ocak'ta iade) ve TUR 8 §7'nin sekiz alt durumu için beklenen sayılar (devirsiz dosyadaki karşılıklarıyla — TUR 8'in deney kopyasından); nasıl bozulur listesi; kâhin girdisi (kâhinin sonraki bakımına — kodu görmeyen kâhin bu karar metninden çalışır); D4a TUR 10'un dosya sınırı önerisi (hangi dosya, kaç satır). Deney yapabilirsin (ayrı kopya, ürün koduna GİRMEZ, deney yaması kanıta).
Her iş için ÖNCE küçük senaryoda kırmızı test (tabanda BEKLENEN NEDENLE kırmızı — iletisi okunur), sonra düzeltme, sonra 100 bin veride ölçüm.
8. KÂHİN KARŞILAŞTIRMASI (kâhin DEĞİŞMEZ): `npm run test:kahin-cari`, `npm run test:kahin-defter` ve muhasebe sürücüsü (`test/bagimsiz/muhasebe-surucu/kos.mjs`, devirli senaryolar, iki TZ — TEST BÖLME) tabanda ve sende; fark satırları birebir mi (TUR 8 §6 / §16'nın yöntemi), değişen her satırın nedeni karar numarasıyla (KG-17 A'nın net maddesi ve Cari Mizanı Devir sütunu, S-SUR7-2'nin tarihi — 'kâhinin sonraki bakımına girdi' listesi ayrı).
9. HIZ (ders 47, 52, 53 (a)): değişen HER yol 100 bin veride eski ↔ yeni — ön izleme / kuru koşu / takaslı devir, yeni yılın Hesap Planı Mizanı / Ana Defter / yevmiye / Cari Mizanı (devirli ve devirsiz), Cari Ekstre, Mutabakat (devirsiz ve yeni yıl), Excel taksit yükleme, cari türü değiştirme / silme yanıtı; "olay döngüsü en çok" ayrıca. 100 bin veride devir KDV mahsubu yapılmamış aylar yüzünden DURUR (TUR 8 §6b) — TUR 8'in yöntemiyle kopyada ayları mahsup edip sürdür (durma cümlesini önce AYNEN yaz). Özel kilidi GÖRÜNÜR biçimde bekleyerek iste: `flock -x -w 3600 {SP}/olcum.lock <komut>` (bekleme süresini kanıta yaz; alamazsan ölçümü 'DOĞRULANMADI' yaz + betik yolu, ana oturum ölçer); ölçümden hemen önce `cat /proc/loadavg` — 1 dk yük 2'nin üstündeyse o ölçüm GEÇERSİZ; iki sıra — UTC'de eski önce, İstanbul'da yeni önce; TUR 8'in hız betikleri (`docs/kanit/2026-12-04/d4a8-*/`) başlangıç. Kötüleşen yol birleşmez — nedeni ve önerisi rapora.
10. MUTASYON: her düzeltilen kural için en az bir mutant (iki TZ; ayrı kopyada) — devir maddesi cari başına brüt kalırsa, net madde yanlış tarafa yazılırsa, Cari Mizanı Devir sütunu brüt kalırsa, devirli dosyada kilit iletisi önce gelirse, 'Excel'de ödenmiş' kısım yükleme gününe dönerse, Tahsilat raporu Kayıt Tarihi'ne kayarsa, KDV iletisi kısaltılmazsa testler yakalamalı; TUR 8'in M02'si yeniden; yaşayan mutant = eksik test → test eklenir, yeniden koşulur.
11. TAM `npm test` (ders 41 — defter türetmesi ortak katmandır): bitişte BİR KEZ, DÖRT PARÇA, UTC, `--test-concurrency=1`, package.json "test" ile AYNI küme, her parça ≤ ~30 dk. DİKKAT (TUR 8 §14b — ajanın kendi hatası): TAM test SEYREK kopyada KOŞULMAZ — bütün klasörleriyle (`bulut/`, `launcher/`, `packaging/`, `vendor/`, `.github/`, `.claude/` dahil) TAM çalışma ağacında ya da `git worktree add --detach /dev/shm/d4a9-tam <son commit'in>` TAM kopyasında (+ `ln -s {ANA}/node_modules /dev/shm/d4a9-tam/node_modules`); her kırmızının tabanda da olup olmadığı ve nedeni tabloda; kırmızıyı düzelttiysen o dosyalar SON kodda iki TZ yeniden koşulur.

## Kabul
Her iş: eski kodda (taban; ayrı SEYREK kopya — `git worktree add --detach --no-checkout <yer> {TABAN}` → `git -C <yer> sparse-checkout set server client test tools docs/kilavuz package.json package-lock.json` → `git -C <yer> checkout` → `ln -s {ANA}/node_modules <yer>/node_modules`; yer `/dev/shm/d4a9-<kısa>/…`; iş bitince `git worktree remove --force <yer>`) BEKLENEN NEDENLE kırmızı, sende yeşil, iki TZ. Devirsiz dosyada hiçbir gözlenebilir sayı değişmez: değişen her okuma yolunun yanıtı (Mutabakat, Ana Defter, Hesap Planı Mizanı, Cari Mizanı, Cari Ekstre, Vade Takip, Tahsilat raporları DAHİL) 100 bin veride eski ↔ yeni bayt bayt (zaman alanları hariç) — TUR 8 §15'in yöntemi. 100 bin veride takaslı devir KANCASIZ 'done', yeni yılın Mutabakat'ı yeşil, devirli-devirsiz satırları 0 (iki TZ) — KG-17 A'dan sonra da (yalnız devir maddelerinin borç / alacak sütunları netleşir; bakiyeler aynı).
KESİNTİYE DAYANIKLILIK: her koşu parçası ≤ ~10–15 dk; her bitmiş parçanın ham çıktısı ve her kod adımı HEMEN commit edilip yedek dalına gönderilir; rapor taslağı adım adım; 'SÜREN KOŞU' satırı her uzun koşudan önce.
BEKLEME (ders 50): arka plan koşusunu `sleep` / `while` döngüsüyle YOKLAMA; koşuyu arka planda başlat, bitiş bildirimini bekle ya da ön planda süre sınırıyla koş.

{KURALLAR_KULLANICI}
{kurallar('d4a9', taban=TABAN)}
{rapor()}
Rapora AYRICA: KG-17 TABLOSU (hesap · tabanda borç / alacak · bu turda borç / alacak · madde sayısı · küçük senaryo ve 100 bin · iki TZ); CARİ MİZANI TABLOSU (cari · Devir · Dönem Borç · Dönem Alacak · Bakiye · önce / sonra; 01.01 ve 01.01 sonrası başlangıçlı dönem); BULGU-1 TABLOSU (yol · devirli / devirsiz · önce cümle AYNEN · sonra cümle AYNEN · iki TZ); S-SUR7-2 TABLOSU ((c)'nin tablosu önce / sonra, devirli satırı dahil); KDV İLETİSİ (1 / 2 / 3 / 4 / 49 ay — cümleler AYNEN, uzunluk); TUR 8 §18 SENARYOSU (devirli = devirsiz mi; değilse soru); 100 BİN SINIF TABLOSU (değişmez / sınıf · taban · bu tur UTC · bu tur İstanbul · kök neden); devirsiz eşdeğerlik tablosu; GÖÇ (64 kullanıldıysa ayrıntısı; kullanılmadıysa 'kullanılmadı'); v2.5.1 ZİNCİRİ (yapıldıysa: şirket · ay · satır sayıları · devirli = devirsiz · tohum + komut; yapılmadıysa neden ve kalan adım); X TASARIMI (özet + `d4a9-tasarim.md` bölümü + D4a TUR 10 dosya sınırı önerisi); muhasebe sürücüsü red / ölçülemedi sayıları taban ↔ bu tur; TAM TEST parça tablosu (TAM ağaçta); DEVİR NEDEN DURDU (eklenen / değişen / kaldırılan her neden ve ret iletisi — programın cümlesiyle AYNEN); KURU BİRLEŞİM sonucu (dört hedef); KİLİT 4b-2'NİN GÖREV METNİNE GİRMESİ GEREKENLER (İş 2); 'SONRAKİ DEVİR TURUNA' listesi (yetişmeyen maddeler dahil); D4c TUR 2'nin ve D5'in görev metnine girmesi gerekenler (TUR 8 §23'e EK olanlar).
"""

if __name__ == '__main__':
    yol = ANA + '/' + DEVAM + '/d4a9-istem.txt'
    open(yol, 'w', encoding='utf-8').write(D4A9)
    print('yazıldı', yol, len(D4A9))
