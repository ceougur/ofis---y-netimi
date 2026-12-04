#!/usr/bin/env python3
# 2.5.2 D4a TUR 11 görev metni — DEVİR YERİ: D4a TUR 10'un raporundan sonra → D4a TUR 11 (BM-D4A9-4 (4)'teki TUR 11 kapsamı: DK B4 — devirden sonra Alacak
# Yaşlandırma (BM-D4A9-5 (2): kabul ölçütü hatası; ders 59 — BM-SORU-6) + X — K'de bankaya geçmemiş POS satışının taşınması (BM-D4A8-3 (1), TUR 9 tasarımı §X)
# + 'Sırayla Mahsup Et' düğmesi (S-D4A8-2 = C — BM-SORU-4) + DK B6 (Alt Hesap Mizanı) + TUR 10'un kalanları (BM-D4A10-1)).
# Kararlar iş listesinden AYNEN (d4a10-uret.py'nin çekim bölümü AYNEN + BM-D4A9-5 + BM-SORU-6 + BM-D4A10-1) + TUR 10 raporunun seçilmiş bölümleri + TUR 9 tasarımı §X
# + DK-D4a2345 raporunun B4 / B5 / B6 bölümleri. Ana oturum, 04.12.2026.
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/d4a11-uret.py   (ÖNCE: etiketler t252-d4a10-uc = TUR 10'un son ucu (rapor dahil) ve t252-d4a11-taban; iş listesi D'de BM-D4A10-1;
#           aşağıdaki BASLATMA_DURUMU sözlüğü başlatma anına göre doldurulur)
# TASLAK (TUR 10'un raporu gelmeden metni okumak için): D4A11_TASLAK=1 python3 -I … → not defterine yazar; TUR 10'a bağlı bölümler yer tutucu.
import os, subprocess
ANA = '/home/user/ofis---y-netimi'
_d4a10 = open(ANA + '/docs/devir/2.5.2-DEVAM/d4a10-uret.py', encoding='utf-8').read()
_son = 'D4A10 = f"""'
assert _d4a10.count(_son) == 1, 'd4a10 çekim bölümü bulunamadı'
exec(_d4a10[:_d4a10.index(_son)])  # d4a9 / d4a8 / … çekimleri + BM_D4A9_4, BM_DKD4A2345, BM_SORU4, S_D4A8_2, BM_D4A8_3, DK_B4, KARARLAR_D4A2, ZINCIR …

TASLAK = os.environ.get('D4A11_TASLAK') == '1'

BM_D4A9_5 = satir('BM-D4A9-5 (DK B3 / B4 / B7 YENİDEN DENEMESİNİN SONUÇLARI', IS2)
BM_SORU6 = satir('BM-SORU-6 (kullanıcı AYNEN', IS2)
assert 'TUR 11' in BM_D4A9_5 and '30.11.2026' in BM_D4A9_5 and 'S-DERS59-1 = A' in BM_SORU6, 'karar satırı beklenmedik'
DK_B5 = _bolumdk('### B5 — ORTA', '### B6 ')
DK_B6 = _bolumdk('### B6 — ORTA', '### B7 ')
_tas9 = _git_show('t252-d4a10-taban:docs/devir/2.5.2-DEVAM/d4a9-tasarim.md')
assert _tas9.count('## §X POS TAŞIMA TASARIMI') == 1, 'TUR 9 tasarımında §X yok'
X_TASARIM = _tas9[_tas9.index('## §X POS TAŞIMA TASARIMI'):].strip()
assert 'X.6 D4a TUR 10 DOSYA SINIRI' in X_TASARIM

# Başlatma anına göre doldurulur (TUR 10'un raporu ve o an çalışan işler okunduktan sonra) — TASLAK'ta yer tutucu.
BASLATMA_DURUMU = {
    'goc': None,          # örn. "YOK — 64 TUR 10'un; göç gerekirse KODLAMA, 'BAŞ MİMAR KARARI GEREKİYOR' (65 ve sonrası Gider Ödemesi'nin)"
    'kuru_hedefler': None,  # BİTİŞTE KURU BİRLEŞİM hedefleri (etiket / dal listesi)
    'calisan': None,      # ÇALIŞAN ÖBÜR İŞLER (yollar)
    'disk': None,         # o anki boş disk / bellek cümlesi
}

def _bolum_bas(metin, anahtar):
    s = metin.split('\n')
    bas = [i for i, x in enumerate(s) if x.startswith('## ') and anahtar in x]
    assert len(bas) == 1, f'TUR 10 raporunda bölüm tekil değil: {anahtar} ({len(bas)})'
    son = next((j for j in range(bas[0] + 1, len(s)) if s[j].startswith('## ')), len(s))
    return '\n'.join(s[bas[0]:son]).strip()

R10_ANAHTAR = ('ÖNCE → SONRA', 'BAŞ MİMAR KARARI GEREKİYOR', 'DOĞRULANMADI', 'SONRAKİ DEVİR TURUNA', 'KURU BİRLEŞİM', 'CI LİSTESİ')
if TASLAK:
    TABAN = 't252-d4a10-taban'
    UC = 'e8d6fbd84'
    BM_D4A10_1 = "[TASLAK — iş listesi D'deki BM-D4A10-1 (TUR 10 raporunun baş mimar kararları) buraya AYNEN girer]"
    R10 = {k: f'[TASLAK — TUR 10 raporunun "{k}" bölümü buraya AYNEN girer]' for k in R10_ANAHTAR}
    BASLATMA_DURUMU = {k: f'[TASLAK — başlatma anında: {k}]' for k in BASLATMA_DURUMU}
else:
    assert all(BASLATMA_DURUMU.values()), 'BASLATMA_DURUMU doldurulmadı'
    BM_D4A10_1 = satir('BM-D4A10-1 (', IS2)
    TABAN = 't252-d4a11-taban'
    _uc = subprocess.run(['git', '-C', ANA, 'rev-parse', '--short=9', TABAN], capture_output=True, text=True)
    assert _uc.returncode == 0, 'etiket yok: ' + TABAN
    UC = _uc.stdout.strip()
    _rap10 = _git_show('t252-d4a10-uc:docs/devir/2.5.2-DEVAM/d4a10-rapor.md')
    R10 = {k: _bolum_bas(_rap10, k) for k in R10_ANAHTAR}

D4A11 = f"""Sen DestekOfis projesinde 2.5.2'nin D4a TUR 11 kod ajanısın (DEVİR YERİ — kullanıcı 02.12.2026: "devir işine hep bir ajan çalışacak şekilde yapalım"; DEVİRDEN SONRA ALACAK YAŞLANDIRMA (DK B4 — kabul ölçütü hatası) + K'DE BANKAYA GEÇMEMİŞ POS SATIŞININ TAŞINMASI (X) + KDV MAHSUP FİŞİ'NDE 'SIRAYLA MAHSUP ET' + ALT HESAP MİZANI (DK B6) + TUR 10'UN KALANLARI). Programın kodunu yazarsın; kâhin dosyalarını okumazsın.

{hazirlik(taban=TABAN, taban_ne=f"{UC} (D4a TUR 10'un yedek dalındaki son hâli; KİLİT TUR 4b-1, BKT-2 / BKT-3 ve D4a TUR 2–5 birleşimi çalışma dalında ama senin tabanında YOK; D4a TUR 6–10, KC-35 + SE2 ve Ç6-ÖN ana oturumda birleşmeyi bekliyor)")}
3. Sonra oku: `{DEVAM}/d4a10-rapor.md` (TAMAMI) ve `{DEVAM}/d4a10-tasarim.md`; `{DEVAM}/d4a9-tasarim.md` §X (X.1–X.6 — İş 2'nin tasarımı; aşağıda AYNEN) ve `{DEVAM}/d4a9-rapor.md` §16; TUR 8'in POS deney kopyası ve yamaları `docs/kanit/2026-12-04/d4a8-is1-oneri/` (`pos-acilis.patch` — apply.mjs kısmı YAZILMAZ (X.2 (2): çift sayım), `pos-commission.mjs` devir tabanı başlangıçtır; `repair-oneri.patch` GEREKMEZ (X.2 (4))); DAR KONTROL RAPORU (senin tabanında YOK — çalışma dalından oku): `git show claude/epic-thompson-w0lc2l:docs/devir/2.5.2-DEVAM/dk-d4a2345-rapor.md` (B4, B5, B6) ve ana oturumun yeniden üretimi `git show claude/epic-thompson-w0lc2l:docs/devir/2.5.2-DEVAM/kanit-ana-dkd4a2345/<dosya>`; ana oturumun B3 / B4 / B7 yeniden denemesinin betikleri ve çıktıları `{SP}/k252-b347/` (`e9b-yaslandirma.mjs` — B4'ün örneği; `e2b-devirli.mjs` — devirli dosya; ikisi de Aralık KDV mahsubu eklenmiş; yedeği `git show origin/claude/ajan-252-ana:yedek-ana/k252-b347/<dosya>`) ve dar kontrolün betikleri `{SP}/dk-d4a2345/` (e2 devirli dosya — B6'nın örneği, e9 yaşlandırma) — hepsi YALNIZ OKU, kendi klasörüne kopyalayıp öyle çalıştır; v2.5.1 zincir fikstürü `test/fixtures/d4a6-v251/`. KOD: Alacak Yaşlandırma (`server/lib/receivable-aging.mjs`), devir (`server/lib/devir/*.mjs`, `server/routes/devir.mjs`; iletiler `server/lib/devir/iletiler.mjs`), POS (`server/lib/bank/pos.mjs`, `pos-commission.mjs`, `bank/repair.mjs`, `bank/event-copy.mjs`), KDV Mahsup Fişi (`server/routes/tax.mjs`, `client/assets/hof-tax.js`), alt mizan (`server/routes/report-center.mjs` → `server/lib/bank/accounts.mjs` → `server/lib/bank/collections.mjs`), devir test yardımcısı `test/fixtures/devir-d4a-yeni-yil.mjs` (programın KENDİ devrini çağırır).

## DOSYA SINIRI
YAZAR: `server/lib/devir/*.mjs` ve `server/routes/devir.mjs` (Devri Geri Al / Devri Yenile'nin MANTIĞI HARİÇ — D4c TUR 2'nin); İş 1: `server/lib/receivable-aging.mjs` (YALNIZ devir satırlarının yaşlandırmadaki sırası / sınıfı — devirsiz dosyada çıktı bayt bayt aynı); İş 2: TUR 9 tasarımı X.6'nın YAZAR listesi AYNEN (`server/lib/devir/apply.mjs`, `plan-reader.mjs` / `plan.mjs`, `preflight.mjs`; `server/lib/general-ledger.mjs` ve `server/routes/ledger.mjs` rows() YALNIZ devir izli POS kaynak satırının madde kuralı; `server/lib/accounts.mjs` YALNIZ cari iz; `server/lib/bank/pos-commission.mjs` YALNIZ devir tabanı); İş 3: `server/routes/tax.mjs` (YALNIZ sırayla mahsup ucu — tek ay mahsubunun işlevini ÇAĞIRIR, değiştirmez), `client/assets/hof-tax.js` (YALNIZ KDV Mahsup Fişi ekranındaki düğme, onay ve sonuç penceresi), `client/assets/hof-ui.css` (YALNIZ var olan sınıflar yetmezse — ders 57), `server/lib/permissions.mjs` (YALNIZ yeni ucun tek ay mahsubunun yetkisine eşlenmesi gerekiyorsa); İş 4: `server/lib/bank/collections.mjs` (YALNIZ alt mizanın devir olayını tanıması) ve gerekiyorsa `server/lib/bank/accounts.mjs`'in alt mizan yolu; İş 5: BM-D4A10-1'in verdiği sınır; testler (`test/**`, `test/bagimsiz/**` HARİÇ).
YAZILMAZ (yalnız OKU): X.6'nın YAZILMAZ'ı (`server/lib/bank/pos.mjs`, `server/lib/integrity.mjs`, `server/lib/bank/repair.mjs` — bekçi testiyle değişmediği gösterilir); `client/**` (İş 3'ün iki dosyası HARİÇ); `server/lib/financial-statements.mjs` (Ç6-ÖN); Dönem Kilidi'nin kilit uçları, kilit kartı ve kilit iletisinin TEK YER işlevi (`server/routes/ledger.mjs` — İş 2'nin rows() kuralı HARİÇ; `server/lib/ledger-snapshots.mjs` — KİLİT 4b-2'nin işi, S-DKK4A-1 = A); `server/lib/account-collections.mjs` ve `server/routes/report-center.mjs` (BKT-2 / BKT-3 — İş 4'ün yolunu yalnız OKU); Açık Faturalar / yaşlandırmanın 'Faturasız' etiketi (DK B5 — S-KD3-3 = a gereği D4c TUR 2 / D5'in); `server/lib/finance-report.mjs` (Cari Mizanı — TUR 10'un); kâhin ve sürücü (`test/bagimsiz/**`); `.github/**`, `package.json`, `tools/**`.
DOSYA SINIRI DIŞINDA KALIRSA KODLAMA: bir iş yukarıdaki YAZILMAZ dosyalarından birine dokunmadan yapılamıyorsa DUR — 'BAŞ MİMAR KARARI GEREKİYOR' (neden, hangi satır, en küçük değişiklik önerisi + öneri yaması ve öneri testi kanıta — TUR 9'un yöntemi); öbür işlere geç.
GÖÇ NUMARASI: {BASLATMA_DURUMU['goc']}. Göç yazarsan: boş veride, TUR 10'un ucunun ürettiği veride ve v2.5.1'in gerçek kodunun ürettiği veride koşar; yarıda kesilince yeniden koşulabilir; yedekten geri yüklemede uygulanır — şema kapısı (`sema-kapisi-bs7`) ve geri yükleme testleri KOMŞUDUR (ders 10).
BİTİŞTE KURU BİRLEŞİM (ZORUNLU, rapora): `git merge-tree --write-tree HEAD <hedef>` — {BASLATMA_DURUMU['kuru_hedefler']} için ÇAKIŞMASIZ; çakışma varsa senin tarafını daralt (onların satırlarına dokunmadan) ve rapora yaz.
TEK BORÇ SIRASI ZİNCİRİ (KULLANICI KARARIYLA KURULDU, AYNEN): {ZINCIR}
ZİNCİRİN SONRAKİ HALKASI: Ödeme Hatırlatma kod turu, KİLİT TUR 4b-2 ve Gider Ödemesi kod turu D4a'nın ANA DALA girmiş hâlinden başlar — değişikliklerin DAR ve gerekçeli olsun; devirsiz dosyada hiçbir sayı değişmez (eşdeğerlik testiyle — Alacak Yaşlandırma, Vade Takip, Açık Faturalar, Mutabakat, Ana Defter, Hesap Planı Mizanı, Alt Hesap Mizanı, Cari Mizanı, Cari Ekstre, KDV Özeti, KDV Mahsup Fişi ön izlemesi, POS / Banka ekranları dahil; zaman alanları hariç).
ÇALIŞAN ÖBÜR İŞLER (dokunma): {BASLATMA_DURUMU['calisan']} Kendi kopyaların `/dev/shm/d4a11-*` ve not defterinde `{SP}/d4a11/`. Ölçüm kilidi ortak: `{SP}/olcum.lock` (sıra beklenir, kilit zorlanmaz). {BASLATMA_DURUMU['disk']} Büyük veriyi DİSKE AÇMA, `/dev/shm` kullan (bellektir: kopma ve yenilemede silinir — sonucu hemen commit'le); bitmiş kopyayı TAM yolla sil. BELLEK: `free -g` boş < 2 GB iken yeni 100 bin kopyası açma; aynı anda en çok BİR 100 bin kopyası.

## Kararlar (AYNEN)
DK B3 / B4 / B7 YENİDEN DENEMESİNİN SONUÇLARI — B4 BU TURUN İş 1'İ (2.5.2 iş listesi D, AYNEN — (2) B4'ün kabulü ve (a)–(d); B3 KAPANDI; B7 TUR 10'un): {BM_D4A9_5}
DERS 59 — KULLANICI KARARI (2.5.2 iş listesi D, AYNEN — ders metni aşağıdaki ortak kurallarda; bu turun her kalıcı kabul testine uygulanır): {BM_SORU6}
D4a TUR 10 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2 iş listesi D, AYNEN — İş 5'in kapsamı ve sırası): {BM_D4A10_1}
D4a TUR 9 RAPORUNUN BAŞ MİMAR KARARLARI VE TUR 10 / TUR 11 BÖLÜŞÜMÜ (2.5.2 iş listesi D, AYNEN — bu turun kapsamı (4)'teki 'TUR 11' satırı): {BM_D4A9_4}
S-D4A8-2 = B + C — KULLANICI KARARI (2.5.2 BM-SORU-4, AYNEN — (B) kuralı TUR 10'da kodlandı; (C) 'Sırayla Mahsup Et' düğmesi ve devir iletisinin düğmeyi göstermesi bu turun İş 3'ü): {BM_SORU4}
S-D4A8-2 — SORUNUN TAM METNİ (2.5.2 iş listesi C, AYNEN): {S_D4A8_2}
D4a TUR 8 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2 iş listesi D, AYNEN — (1) X'in kodu bu turun İş 2'si): {BM_D4A8_3}
DK-D4a2345 TEK DAR KONTROLÜNÜN SINIFLAMASI VE ANA OTURUMUN YENİDEN ÜRETİMİ (2.5.2 iş listesi D, AYNEN — B4 ve B6 bu turun; B5 / B8 D4c TUR 2 / D5'in): {BM_DKD4A2345}
D4a TUR 7 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2 iş listesi D, AYNEN — bilgi; 'pos-bekleyen' durdurması): {BM_D4A7_2}
KİLİT FREN SORUSU — KULLANICI KARARI (2.5.2 iş listesi D, AYNEN — kilit ileti / ipucunun tek yer işlevi KİLİT 4b-2'nin; sen DOKUNMAZSIN): {S_DKK4A_1_K}
2.5.1'DEN GELEN VERİ (2.5.2 iş listesi D, AYNEN — X.4 (7) ve İş 1'in v2.5.1 verisindeki sınıfı): {BM_K4A_2}
D4a TUR 2'NİN KARAR BLOĞU (D4a TUR 2–10'un görev metinlerinde de AYNEN; tek borç sırası / defter rotası / 519 / şüpheli kuralları buradan):
{KARARLAR_D4A2}
D4a TUR 2 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2, AYNEN): {BM_D4A2_1}
DEVİR NEDEN DURDU: yukarıdaki karar bloğundaki kullanıcı kararı bu turda eklediğin / değiştirdiğin / kaldırdığın HER durma nedeni, uyarı ve devirli dosyada gösterilen HER ret iletisi için geçerli (açık Türkçe cümle: ne oldu — kayıt / cari / hesap / tutar / tarih, neden duruyor, ne yapmalı, nereye gidilecek; iç kod / iç iş adı / İngilizce yok; birden çok neden birlikte listelenir; Devir Raporu'nda da yer alır). İş 2'nin 'pos-bekleyen' durdurmasını kaldırması (X.2 (6)) ve mahsupsuz ay cümlesinin yeni 'ne yapmalı' adımı (İş 3 — düğmenin adı ve ekran yolu) bu kurala AYNEN uyar; değişen her cümle rapora AYNEN.

TUR 9 TASARIMI — §X POS TAŞIMA (AYNEN; İş 2'nin tasarımı ve kabulü — deney YAPILMADI, İş 0 (b) ile doğrulanır. Başlıktaki 'İş 7' ve 'KOD YOK' TUR 9'un kendi numarası ve kapsamıydı; X.6'daki 'D4a TUR 10' o günkü plandı — X'in KODU bu turun İş 2'si, dosya sınırı X.6 AYNEN; X.4'teki 'İş 6' / 'TUR 10' v2.5.1 zinciridir):
{X_TASARIM}

DK-D4a2345 RAPORU — BU TURUN BULGULARI (AYNEN; dar kontrol 'TUR 2–5 birleşimi' kodunda buldu, ana oturum yeniden üretti; satır numaraları o koda göre — senin tabanında kayabilir; B5 yalnız bilgi — 'Faturasız' etiketi D4c TUR 2 / D5'in):
{DK_B4}

{DK_B5}

{DK_B6}

D4a TUR 10 RAPORU — SEÇİLMİŞ BÖLÜMLER (AYNEN; senin tabanın bu; tamamı `{DEVAM}/d4a10-rapor.md`):
{R10['ÖNCE → SONRA']}

{R10['BAŞ MİMAR KARARI GEREKİYOR']}

{R10['DOĞRULANMADI']}

{R10['SONRAKİ DEVİR TURUNA']}

{R10['KURU BİRLEŞİM']}

{R10['CI LİSTESİ']}

## İşler (SIRA ÖNEMLİ: 0 → 1 → 2 → 3 → 4, sonra 5, sonra kanıt 6 → 9. İş 5'te YÜKSEK madde varsa İş 1'den ÖNCE yapılır. ZAMAN YETMEZSE İş 4 ve İş 5'in ORTA / DÜŞÜK maddeleri sonraki devir turuna yazılır; 0–3 ve kanıtı (6–9) MUTLAKA biter)
0. İLK İŞ — YENİDEN ÜRET + NASIL BOZULUR + KISA TASARIM (koddan ÖNCE, commit; `{DEVAM}/d4a11-tasarim.md`): (a) B4 — BM-D4A9-5 (2)'nin örneği TABANINDA (`e9b-yaslandirma.mjs`'in kopyası): iki devir seçeneği ('Borç ve Alacakları Aktar', 'Sadece Bakiyeyi Aktar') × iki TZ, Alacak Yaşlandırma dilimleri ve 'Faturasız' sütunu devirli ↔ devirsiz; devrin yazdığı cari satırlarının (Borç Toplamı, Alacak Toplamı, açık kalem, devir bakiyesi) tarih / vade / tür / devir izi alanları veri tabanından; yaşlandırmanın kalan bakiyeyi dağıtma sırası koddan (dosya / işlev / satır) — her satır hangi dilime NEDEN düşüyor. (b) X — TUR 8 §7 deney kopyasının sekiz alt durumu TABANINDA: devir ön denetiminin 'pos-bekleyen' cümlesi AYNEN; X.2 (2)'nin DOĞRULANMADI'sı (devirsiz dosyada komisyon aktarımda mı yazılıyor) ilk ölçümle; X.3 tablosunun devirsiz sütunu senin tabanında da aynı mı. (c) B6 — DK B6'nın örneği TABANINDA (2026 ve 2027): Alt Hesap Mizanı ↔ Hesap Mizanı satır satır; kökün yolu koddan. (d) KDV Mahsup Fişi TABANINDA: tek ay mahsubunun akışı (ön izleme → kaydet), engel ve uyarı cümleleri AYNEN (`server/routes/tax.mjs`), devir ön denetiminin mahsupsuz ay cümlesi ve 'ne yapmalı' adımı AYNEN (TUR 10'un (B) kuralıyla), 'devredilen yıl'ın ön denetimde nasıl belirlendiği koddan; ekranın ve komşu düğmelerin ekran görüntüsü (ders 57 karşılaştırması için). (e) NASIL BOZULUR listesi — B4: iki devir seçeneği; vade K'den önce / K günü / K'den sonra; kısmen ödenmiş fatura; aynı carinin iki açık faturası; faturasız açık borç (açılış, borç dekontu); alacaklı (karşı yönlü) cari; kartlı / evraklı cari; Devri Geri Al → yeniden devir; v2.5.1'den gelen veri; gece yarısı İstanbul ↔ UTC; ay / yıl sonu. 'Sırayla Mahsup Et': iki kez basma; iki kullanıcı aynı anda; yarıda engel (kapanmış dönem, sonraki ay zaten mahsuplu, ay bitmemiş); mahsupsuz ay yokken; yalnız önceki yılların mahsupsuz ayı varken; devredilen yılın 12 ayı; mahsuptan sonra o aya KDV'li kayıt gelmesi (bugünkü uyarı); yetkisiz kullanıcı; devirli dosyada (geçen yıl arşivde) düğme. X: X.4 AYNEN. B6: iki banka, çek alt hesapları, devirsiz dosya. (f) DERS 59: aşağıdaki her kalıcı kabul testi için 'hangi yanlış kod bu testi geçerdi?' yazılı yanıt + seçtiğin ayırt edici veri (tasarım notunda tablo).
1. DK B4 — DEVİRDEN SONRA ALACAK YAŞLANDIRMA (ORTA; kabul ölçütü hatası — BM-D4A9-5 (2) AYNEN; ders 59 — BM-SORU-6): devirli dosyada Alacak Yaşlandırma devirsizle AYNI dilimleri verir, iki devir seçeneğinde de — devrin Borç / Alacak Toplamı satırları yıl içinde kapanmış hareketlerin özeti sayılır; devrin açık kalemi kendi asıl vadesiyle yaşlanır (uzmanın ilk kabul testi, AYNEN: 'Yaşlandırma raporu da faturanın orijinal vadesini göstermeli.'); yıl içinde kapanmamış faturasız borç (açılış, borç dekontu vb.) devirsizdeki tarihiyle yaşlanır. DUR KOŞULU: çözüm cari ekstresinde görünen devir satırlarını (sayı, tarih, tutar, açıklama) ya da herhangi bir bakiyeyi DEĞİŞTİRECEKSE KODLAMA — 'KULLANICIYA SORULMALI' (iki seçenek + öneri + her okumada hangi sayı ne olur); öbür işlere geç. 'Faturasız' sütunu / etiketi B5 ile aynı kök — D4c TUR 2 / D5'in, DOKUNMA; düzeltmen o sütunun değerini değiştiriyorsa rapora AYRICA yaz. KABUL (iki TZ): (a) BM-D4A9-5 (2)'nin örneği iki seçenekte devirli = devirsiz (31–60 gün: 5.000,00); (b) KALICI uzman testine (2.5.1 kararı (1)) ayırt edici ikinci veri: vade 30.11.2026 — doğru dilim 31–60, yanlış (devir günü / en yeni satır önce) 1–30 — iki seçenekte; var olan vade 20.12.2026 verisi KALIR; testin başında DERS 59 yorumu; (c) SINIF TABLOSU kalıcı testte (ders 53 (b) gibi): tam açık fatura, kısmen ödenmiş fatura, faturasız açık borç (açılış / borç dekontu), alacaklı (karşı yönlü) cari, kartlı (taksitli) cari, evraklı (çek / senet) cari × iki devir seçeneği × iki TZ — her hücrede devirli dilimler = devirsiz dilimler (değişmeyen sınıf da yazılır); (d) eski kod kırmızısı (taban) BEKLENEN NEDENLE (yanlış dilim — iletisi okunur); (e) devirsiz dosyada Alacak Yaşlandırma 100 bin veride eski = yeni bayt bayt; (f) KOMŞULAR (ders 10 — `git grep` ile, tahminle değil): yaşlandırmanın kalan dağıtımını kullanan HER yol (Vade Takip, Açık Faturalar, Ödeme Hatırlatma, cari kartı, Rapor Merkezi …) — her biri devirli = devirsiz ya da 'değişmedi' kanıtıyla.
2. X — K'DE BANKAYA GEÇMEMİŞ POS SATIŞI DEVRİ DURDURMAZ (BM-D4A8-3 (1) ve TUR 9 tasarımı §X AYNEN; dosya sınırı X.6; X.6'nın ön koşulu — TUR 9'un KG-17 A'sı (cari başına net devir maddesi) — senin tabanında VAR): X.2'nin tasarımı başlangıçtır, deney YAPILMADI — İş 0 (b) ile doğrula; tasarım tutmazsa DUR — 'BAŞ MİMAR KARARI GEREKİYOR'. 'pos-bekleyen' durdurması X kodu girince kalkar (X.2 (6)). KABUL (iki TZ): X.3 tablosunun her alt durumu devirli = devirsiz sütun (Ocak POS aktarımı, 102.NN, 108.NN, Banka › POS bekleyen net, Mutabakat — 'Asıl POS İşlemi' listesinde 30.12 satışı dahil) + X.3'ün ek kabulü; X.4'ün her satırı testte (6 → D4c TUR 2'ye not; 7 → v2.5.1 verisinde); carinin bakiyesi ve Cari Ekstre devirli = devirsiz (çift sayım YOK — KG-17 A'nın net maddesi bir kez); Devri Geri Al'dan sonra eski yıl dosyası AYNEN (D4c TUR 1'in geri alma kuralı — mantığına DOKUNMADAN test); bekçi testi: `pos.mjs` / `integrity.mjs` / `bank/repair.mjs` değişmedi; 100 bin veride K'de bekleyen POS satışlı takaslı devir kancasız 'done', yeni yıl Mutabakat yeşil; eski kod kırmızısı (tabanda devir DURUYOR — cümle AYNEN).
3. 'SIRAYLA MAHSUP ET' DÜĞMESİ (S-D4A8-2 = C — BM-SORU-4 (1) AYNEN; ekran işi — istemci yazma izni YALNIZ bu iş için, dosya sınırındaki iki istemci dosyasında): KDV Mahsup Fişi ekranında 'Sırayla Mahsup Et' düğmesi devredilen yılın KDV hareketi olup mahsubu yapılmamış aylarını ilk mahsupsuz aydan başlayarak sırayla mahsup eder; her ay bugünkü tek ay mahsubunun AYNI işleviyle (ikinci formül YOK — ön izleme, engeller, uyarılar, devreden KDV zinciri aynen); önceki yılların mahsupsuz aylarına DOKUNMAZ; yarıda engel olursa o ana kadar yapılanlar KALIR ve ileti hangi ayda durduğunu ve nedenini söyler (bugünkü engel cümlesiyle, açık Türkçe); aynı ay iki kez mahsup EDİLMEZ (iki kez basma / iki kullanıcı aynı anda — sunucuda denetim). 'Devredilen yıl'ın tanımı devir ön denetimininkiyle AYNI (İş 0 (d)'de koddan yaz); ekranda başka yıl görünürken düğme o yılı mahsup ETMEZ — pasif ve nedeni görünür yazı. Tanım koddan tek anlamlı çıkmıyorsa KODLAMA — 'KULLANICIYA SORULMALI'. BAŞ MİMAR KARARI (görünüm; kullanıcıya gösterilir, değiştirebilir): basınca önce ONAY penceresi — mahsup edilecek aylar ve her ayın Hesaplanan / İndirilecek / sonuç tutarı (bugünkü tek ay ön izlemesinin sayıları), 'Vazgeç' ile hiçbir şey yazılmaz; bitince sonuç penceresi (yapılan aylar; durduysa durduğu ay ve nedeni). Devir ön denetiminin mahsupsuz ay cümlesinin 'ne yapmalı' adımı bu düğmeyi adıyla ve ekran yoluyla gösterir (iletinin 'nereye' alanı; ekran adı programdaki menü yolundan okunur). Yetki: tek ay mahsubunu kim yapabiliyorsa o (yetkisiz kullanıcıda düğme görünmez; uç bugünkü mahsup ucuyla aynı yetkiyle reddeder). YAZIM DÜZENİ; DERS 57 (aynı satırdaki komşu düğmeyle yazı ailesi / punto / yükseklik / çerçeve — ekran görüntüsü + e2e'de hesaplanmış stil denetimi). KABUL (iki TZ): üç mahsupsuz aylı (biri devreden KDV'li, biri iadeli) yıl → üçü sırayla; KDV Özeti ve 191 / 391 / 190 / 360 bakiyeleri üç ayı TEK TEK mahsup etmekle bayt bayt aynı (eşdeğerlik; ders 59 — aylar arası devreden KDV'yi yanlış taşıyan ya da sırayı karıştıran kod farklı sonuç vermeli); ortada engelli ay → öncekiler kalır, ileti o ayı söyler; ikinci basış → yeni fiş YOK; önceki yılın mahsupsuz ayı → dokunulmadı; düğmeden sonra devir ön denetimi mahsupsuz ay için durmaz; yeni uçtan uca senaryo (düğme, onay, sonuç, ders 57 stil denetimi — CI listesine ana oturum ekler, ders 58).
4. DK B6 — ALT HESAP MİZANI ↔ HESAP MİZANI DEVİRLİ DOSYADA (ORTA — BM-DKD4A2345 AYNEN): Alt Hesap Mizanı devirli dosyada Hesap Mizanı ile aynı (2026: 101.01 ↔ 101; 2027: Devir ↔ Hesap Mizanı Devir). KABUL (iki TZ): DK B6'nın örneği iki yılda alt hesapların toplamı = ana hesap (Devir / Borç / Alacak / Bakiye); devirsiz dosyada Alt Hesap Mizanı 100 bin veride eski = yeni bayt bayt; eski kod kırmızısı; Alt Hesap Mizanı'nın süresi 100 bin veride kötüleşmez (2.5.0'da hızı BİLİNEN SINIR'dı — önce / sonra).
5. TUR 10'UN KALANLARI (BM-D4A10-1'in sırası ve kabulüyle; yukarıdaki 'SONRAKİ DEVİR TURUNA' bölümü — YÜKSEK madde varsa İş 1'den ÖNCE).
Her iş için ÖNCE küçük senaryoda kırmızı test (tabanda BEKLENEN NEDENLE kırmızı — iletisi okunur), sonra düzeltme, sonra 100 bin veride ölçüm.
6. KÂHİN KARŞILAŞTIRMASI (kâhin DEĞİŞMEZ): `npm run test:kahin-cari`, `npm run test:kahin-defter` ve muhasebe sürücüsü (`test/bagimsiz/muhasebe-surucu/kos.mjs`, devirli senaryolar, iki TZ — TEST BÖLME) tabanda ve sende; fark satırları birebir mi (TUR 9 / 10'un yöntemi), değişen her satırın nedeni karar numarasıyla (B4 — BM-D4A9-5 (2); X — BM-D4A8-3 (1); S-D4A8-2 = C; B6) — 'kâhinin sonraki bakımına girdi' listesi ayrı (X.5 dahil).
7. HIZ (ders 47, 52, 53 (a)): değişen HER yol 100 bin veride eski ↔ yeni — Alacak Yaşlandırma (devirli ve devirsiz), Vade Takip, ön izleme / kuru koşu / takaslı devir (K'de bekleyen POS satışlı), Ocak POS aktarımı, Mutabakat (yeni yıl), KDV Mahsup Fişi ön izlemesi + 'Sırayla Mahsup Et' (12 ay), Alt Hesap Mizanı (devirli ve devirsiz), Hesap Planı Mizanı; "olay döngüsü en çok" ayrıca. Özel kilidi GÖRÜNÜR biçimde bekleyerek iste: `flock -x -w 3600 {SP}/olcum.lock <komut>` (bekleme süresini kanıta yaz; alamazsan ölçümü 'DOĞRULANMADI' yaz + betik yolu, ana oturum ölçer); ölçümden hemen önce `cat /proc/loadavg` — 1 dk yük 2'nin üstündeyse o ölçüm GEÇERSİZ; iki sıra — UTC'de eski önce, İstanbul'da yeni önce; TUR 9 / 10'un hız betikleri başlangıç. Kötüleşen yol birleşmez — nedeni ve önerisi rapora.
8. MUTASYON: her düzeltilen kural için en az bir mutant (iki TZ; ayrı kopyada) — devrin toplam satırları yine kalanı üstlenirse ya da açık kalem vade yerine devir gününü alırsa (B4); POS kaynak satırı yeni yılda budanırsa, 108.T net tutarla yazılırsa ya da carinin net maddesi POS'u ikinci kez sayarsa (X); 'Sırayla Mahsup Et' önceki yılın ayına dokunursa, bir ayı iki kez mahsup ederse ya da engelde önceki ayları geri alırsa; alt mizan devir olayını yine tanımazsa (B6) testler yakalamalı; yaşayan mutant = eksik test → test eklenir, yeniden koşulur.
9. TAM `npm test` (ders 41 — ortak katman; aşağıdaki ortak kurallardaki 'Tam `npm test` YOK (ana oturum koşar)' satırı BU TUR İÇİN GEÇERSİZ — bu madde onun yerine geçer): bitişte BİR KEZ, DÖRT PARÇA, UTC, `--test-concurrency=1`, package.json "test" ile AYNI küme, her parça ≤ ~30 dk. DİKKAT (TUR 8 §14b — bir ajanın kendi hatası): TAM test SEYREK kopyada KOŞULMAZ — bütün klasörleriyle (`bulut/`, `launcher/`, `packaging/`, `vendor/`, `.github/`, `.claude/` dahil) TAM çalışma ağacında ya da `git worktree add --detach /dev/shm/d4a11-tam <son commit'in>` TAM kopyasında (+ `ln -s {ANA}/node_modules /dev/shm/d4a11-tam/node_modules`); her kırmızının tabanda da olup olmadığı ve nedeni tabloda; kırmızıyı düzelttiysen o dosyalar SON kodda iki TZ yeniden koşulur.

## Kabul
Her iş: eski kodda (taban; ayrı SEYREK kopya — `git worktree add --detach --no-checkout <yer> {TABAN}` → `git -C <yer> sparse-checkout set server client test tools docs/kilavuz .claude package.json package-lock.json` → `git -C <yer> checkout` → `ln -s {ANA}/node_modules <yer>/node_modules`; yer `/dev/shm/d4a11-<kısa>/…`; iş bitince `git worktree remove --force <yer>`) BEKLENEN NEDENLE kırmızı, sende yeşil, iki TZ. Devirsiz dosyada hiçbir gözlenebilir sayı değişmez: değişen her okuma yolunun yanıtı (Alacak Yaşlandırma, Vade Takip, Açık Faturalar, Mutabakat, Ana Defter, Hesap Planı Mizanı, Alt Hesap Mizanı, Cari Mizanı, Cari Ekstre, KDV Özeti, KDV Mahsup Fişi ön izlemesi, POS / Banka ekranları DAHİL) 100 bin veride eski ↔ yeni bayt bayt (zaman alanları hariç); 'Sırayla Mahsup Et'in yazdığı fişler tek tek mahsupla bayt bayt aynı. 100 bin veride takaslı devir KANCASIZ 'done' (K'de bekleyen POS satışıyla), yeni yılın Mutabakat'ı yeşil, devirli-devirsiz satırları 0 (iki TZ). DERS 59 TABLOSU raporda.
KESİNTİYE DAYANIKLILIK: her koşu parçası ≤ ~10–15 dk; her bitmiş parçanın ham çıktısı ve her kod adımı HEMEN commit edilip yedek dalına gönderilir; rapor taslağı adım adım; 'SÜREN KOŞU' satırı her uzun koşudan önce.
BEKLEME (ders 50): arka plan koşusunu `sleep` / `while` döngüsüyle YOKLAMA; koşuyu arka planda başlat, bitiş bildirimini bekle ya da ön planda süre sınırıyla koş. Kendi arka plan işin sürerken turunu BİTİRME — TUR 9'un ajanı turunu 'Bekliyorum' diye bitirdi; uyanması garanti değildi.

{KURALLAR_KULLANICI}
{kurallar('d4a11', taban=TABAN)}
{rapor()}
Rapora AYRICA: B4 TABLOSU (sınıf · devir seçeneği · devirsiz dilimler · taban devirli · bu tur devirli · iki TZ; 'Faturasız' sütunu ayrı); DERS 59 TABLOSU (test · beklenen sayı · ayırt ettiği yanlış yollar); X TABLOSU (X.3'ün her alt durumu · taban: devir cümlesi AYNEN · bu tur devirli · devirsiz · iki TZ); MAHSUP TABLOSU (senaryo · tek tek · sırayla · fark · ileti AYNEN · onay / sonuç penceresinin ekran görüntüsü); B6 TABLOSU (hesap · yıl · Alt Hesap Mizanı · Hesap Mizanı · önce / sonra); 100 BİN SINIF TABLOSU (değişmez / sınıf · taban · bu tur UTC · bu tur İstanbul · kök neden); devirsiz eşdeğerlik tablosu; GÖÇ (kullanıldıysa ayrıntısı; kullanılmadıysa 'kullanılmadı'); muhasebe sürücüsü red / ölçülemedi sayıları taban ↔ bu tur; TAM TEST parça tablosu (TAM ağaçta); DEVİR NEDEN DURDU (eklenen / değişen / kaldırılan her neden, uyarı ve ret iletisi — programın cümlesiyle AYNEN; 'pos-bekleyen'in kalkışı ve mahsupsuz ay cümlesinin yeni 'ne yapmalı' adımı dahil); KURU BİRLEŞİM sonucu (bütün hedefler); CI LİSTESİ (yeni test / uçtan uca dosyaları — ana oturum ekler); 'SONRAKİ DEVİR TURUNA' listesi; D4c TUR 2'nin ve D5'in görev metnine girmesi gerekenler (X.4 (6), B5 ile 'Faturasız'); KİLİT 4b-2 / Gider Ödemesi / Ödeme Hatırlatma'nın görev metnine girmesi gerekenler (yaşlandırma değişikliğinin komşuları); KILAVUZ önerisi ('Sırayla Mahsup Et'; K'de bekleyen POS satışıyla devir; devirden sonra yaşlandırma).
"""

if __name__ == '__main__':
    if TASLAK:
        yol = SP + '/d4a11/d4a11-istem-TASLAK.txt'
        os.makedirs(SP + '/d4a11', exist_ok=True)
    else:
        yol = ANA + '/' + DEVAM + '/d4a11-istem.txt'
    open(yol, 'w', encoding='utf-8').write(D4A11)
    print('yazıldı', yol, len(D4A11))
