#!/usr/bin/env python3
# 2.5.2 D4a TUR 10 görev metni — DEVİR YERİ: D4a TUR 9'un rapor taslağı geldi (04.12 ~07:03 UTC; ajan kâhin + hız ek ölçümünü bekliyor) → D4a TUR 10
# (BM-D4A9-4: S-SUR7-2 = A'nın defter yarısı + YENİ BULGU 7a (YÜKSEK) + DK B1 (YÜKSEK) + Cari Mizanı'nın Devir sütunu + S-D4A8-2'nin (B) kuralı + v2.5.1 ZİNCİRİ
# + DK B2 / B7 / D1 / D2). Kararlar iş listesinden AYNEN (d4a9-uret.py'nin çekim bölümü AYNEN + BM-D4A9-4 + BM-DKD4A2345 + BM-SORU-4) + D4a TUR 9 rapor taslağının
# §1 / §5 / §6 / §7 / §10 / §12 / §15 / §16 / §17'si + DK-D4a2345 raporunun B1 / B2 / B3 / B4 / B7 / DÜŞÜK bölümleri. Ana oturum, 04.12.2026.
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/d4a10-uret.py   (ÖNCE: etiket t252-d4a10-taban = e8d6fbd84; iş listesi D'de BM-D4A9-4)
import subprocess
ANA = '/home/user/ofis---y-netimi'
_d4a9 = open(ANA + '/docs/devir/2.5.2-DEVAM/d4a9-uret.py', encoding='utf-8').read()
_son = 'D4A9 = f"""'
assert _d4a9.count(_son) == 1, 'd4a9 çekim bölümü bulunamadı'
exec(_d4a9[:_d4a9.index(_son)])  # d4a8 / d4a7 / … çekimleri + BM_D4A8_3, BM_EKRAN, BM_SORU3, S_D4A2345_1, S_D4A8_2, BM_D4A2345_BIR, IS3_V251 …

BM_D4A9_4 = satir('BM-D4A9-4 (D4a TUR 9 raporu', IS2)
BM_DKD4A2345 = satir('BM-DKD4A2345 (D4a TUR 2 + 3 + 4 + 5', IS2)
BM_SORU4 = satir('BM-SORU-4 (kullanıcı AYNEN', IS2)
assert 'TUR 10' in BM_D4A9_4 and 'YENİDEN ÜRETİM (06:13 UTC' in BM_DKD4A2345 and 'S-D4A8-2 = B + C' in BM_SORU4, 'karar satırı beklenmedik'

TABAN = 't252-d4a10-taban'
_uc = subprocess.run(['git', '-C', ANA, 'rev-parse', '--short=9', TABAN], capture_output=True, text=True)
assert _uc.returncode == 0, 'etiket yok: ' + TABAN
UC = _uc.stdout.strip()
assert UC == 'e8d6fbd84', 't252-d4a10-taban beklenen commit değil: ' + UC

_rap9 = _git_show(TABAN + ':docs/devir/2.5.2-DEVAM/d4a9-rapor.md')
def _bolum9(bas, son=None):
    assert _rap9.count(bas) == 1, 'tekil değil: ' + bas
    a = _rap9.index(bas)
    b = _rap9.index(son, a) if son else len(_rap9)
    return _rap9[a:b].strip()
R9_1 = _bolum9('## 1. ÖNCE → SONRA DAVRANIŞLAR', '## 2. ')
R9_5 = _bolum9('## 5. CARİ MİZANI TABLOSU', '## 6. ')
R9_6 = _bolum9('## 6. BULGU-1 TABLOSU', '## 7. ')
R9_7 = _bolum9('## 7. S-SUR7-2 TABLOSU', '## 10. ')
R9_10 = _bolum9('## 10. KDV İLETİSİ', '## 10a. ')
R9_12 = _bolum9('## 12. BAŞ MİMAR KARARI GEREKİYOR', '## 13. ')
R9_15 = _bolum9('## 15. DOĞRULANMADI', '## 16. ')
R9_16 = _bolum9('## 16. SONRAKİ DEVİR TURUNA', '## 17. ')
R9_17 = _bolum9('## 17. CI LİSTESİ')

_dk = open(ANA + '/docs/devir/2.5.2-DEVAM/dk-d4a2345-rapor.md', encoding='utf-8').read()
def _bolumdk(bas, son):
    assert _dk.count(bas) == 1, 'tekil değil: ' + bas
    a = _dk.index(bas)
    return _dk[a:_dk.index(son, a)].strip()
DK_B1 = _bolumdk('### B1 — YÜKSEK', '### B2 ')
DK_B2 = _bolumdk('### B2 — ORTA', '### B3 ')
DK_B3 = _bolumdk('### B3 — ORTA', '### B4 ')
DK_B4 = _bolumdk('### B4 — ORTA', '### B5 ')
DK_B7 = _bolumdk('### B7 — ORTA', '### B8 ')
DK_DUSUK = _bolumdk('### DÜŞÜK', '## BAŞ MİMAR YORUMLARINA YANIT')

D4A10 = f"""Sen DestekOfis projesinde 2.5.2'nin D4a TUR 10 kod ajanısın (DEVİR YERİ — kullanıcı 02.12.2026: "devir işine hep bir ajan çalışacak şekilde yapalım"; EXCEL'DE ÖDENMİŞ KISMIN TARİHİ (S-SUR7-2 = A'nın defter yarısı) + K'DEN SONRA YÜKLENEN EXCEL KARTININ DEVRİ DURDURMASI (YÜKSEK) + DEVİR EVRAKININ KAPI SÜZGECİ (YÜKSEK, hız) + CARİ MİZANI'NIN DEVİR SÜTUNU + KDV MAHSUBU DURDURMASININ YIL KAPSAMI (S-D4A8-2 = B) + v2.5.1 ZİNCİRİ + ŞİRKET VERİSİNİ SIFIRLA + DEVİRLİ DOSYADA 'KİLİDİ AÇIN' ÇIKMAZI + iki küçük madde; PARA / DEFTER ÇEKİRDEĞİ; eforun high). Senin TABANIN = D4a TUR 9'un ürün kodunun son hâli (TUR 9'un tabanı = TUR 8'in ucu = … = çalışma dalı (KİLİT TUR 4a DAHİL) + D4a TUR 2–9). TUR 9'un ajanı kendi kâhin ve hız ölçümlerini bitirmek üzere AYRI çalışıyor (yalnız rapor / kanıt commit'i ekleyecek — sana GÖNDERİLMEZ, ders 46); ana oturum TUR 6 + 7 + 8'in ve TUR 9'un AKIŞ'ını ayrı ağaçlarda yapıyor — bulguları sonraki tura girer. SENİN TURUN AYRI birleşir (TUR 9'dan sonra).

{hazirlik(taban=TABAN, taban_ne=f"e8d6fbd84 (D4a TUR 9'un yedek dalındaki ürün kodunun son hâli; sonrası yalnız kanıt / rapor; KİLİT TUR 4b-1, BKT-2 ve D4a TUR 2–5 birleşimi çalışma dalında ama senin tabanında YOK; D4a TUR 6–9, BKT-3, KC-35 + SE2 ve Ç6-ÖN ana oturumda birleşmeyi bekliyor)")}
3. Sonra oku: `{DEVAM}/d4a9-rapor.md` (TAMAMI — TASLAK; §7a, §12, §15, §16 özellikle) ve `{DEVAM}/d4a9-tasarim.md` (§1, §3, §4; §X yalnız bilgi — X kodu TUR 11'in); TUR 9'un öneri yamaları ve öneri testleri `docs/kanit/2026-12-04/d4a9-is1/` (`cari-mizani-oneri.patch`, `devir-d4a9-cari-mizani-oneri.test.mjs.txt`) ve `docs/kanit/2026-12-04/d4a9-is3/` (`sur7-oneri.patch`, `devir-d4a9-sur7-oneri.test.mjs.txt`) — başlangıçtır, körü körüne uygulanmaz; TUR 9'un hız / mutasyon / kâhin betikleri `docs/kanit/2026-12-04/d4a9-*/`; DAR KONTROL RAPORU (senin tabanında YOK — çalışma dalından oku): `git show claude/epic-thompson-w0lc2l:docs/devir/2.5.2-DEVAM/dk-d4a2345-rapor.md` ve ana oturumun yeniden üretimi `git show claude/epic-thompson-w0lc2l:docs/devir/2.5.2-DEVAM/kanit-ana-dkd4a2345/<dosya>` (liste: `git ls-tree --name-only claude/epic-thompson-w0lc2l docs/devir/2.5.2-DEVAM/kanit-ana-dkd4a2345/`); dar kontrolün betikleri `{SP}/dk-d4a2345/` (e2 devirli dosya, e6 evrak kapı yolu, e7 100 binde kapı süresi, e8 sıfırlama, e9 yaşlandırma) ve ana oturumun Aralık KDV mahsubu eklenmiş kopyaları `{SP}/k252-b347/e2b-devirli.mjs`, `{SP}/k252-b347/e9b-yaslandirma.mjs` (TUR 8'in S-D4A2-1 = A kuralı olmadan durdururdu — e2 / e9'un ASILLARI senin kodunda devirden önce DURUR) — hepsi YALNIZ OKU, kendi klasörüne kopyalayıp öyle çalıştır; v2.5.1 zincir fikstürü `test/fixtures/d4a6-v251/` (`uret.mjs.txt` + `v251.json` — TUR 6). KOD: `server/lib/devir/*.mjs`, `server/routes/devir.mjs`, Excel / Sheets taksit yükleme yolu (`server/lib/obligation-input.mjs`, `server/lib/accounts.mjs`), Cari Bazında Tahsilat (`server/routes/report-center.mjs` — yalnız OKU, aşağıdaki iki satır hariç), Cari Mizanı (`server/lib/finance-report.mjs` trialBalance), kapı süzgeci (`server/lib/integrity.mjs` chequeDriftOf ~471, `server/routes/ledger.mjs` ~337 devir evrakının defter satırı kimliği), Şirket Verisini Sıfırla (`server/app.mjs` ~1281 silinen tablo listesi), cari türü / evrak kartı notu (`server/routes/accounts.mjs`, `server/routes/cheques.mjs` ~163), devir test yardımcısı `test/fixtures/devir-d4a-yeni-yil.mjs` (programın KENDİ devrini çağırır).

## DOSYA SINIRI
YAZAR: `server/lib/devir/*.mjs` ve `server/routes/devir.mjs` (Devri Geri Al / Devri Yenile'nin MANTIĞI HARİÇ — D4c TUR 2'nin); `server/lib/accounts.mjs`, `server/lib/obligation-input.mjs` ve Excel / Sheets taksit yükleme yolunun sunucu dosyaları (YALNIZ İş 1); `server/routes/report-center.mjs` (YALNIZ İş 1: Cari Bazında Tahsilat'ın satır TARİHİ okuması — yükleme günü varsa o; en çok birkaç satır; BKT-2 / BKT-3'ün satırlarına DOKUNMA); `server/lib/integrity.mjs` (YALNIZ İş 2: devir evrakı satır kimliğinin kapı süzgecine tanıtılması — devirsiz dosyada sonuç aynen); `server/lib/finance-report.mjs` (YALNIZ İş 3: trialBalance'ta yıl sonu devrinin yazdığı satırın Devir sütununa alınması — devirsiz dosyada Cari Mizanı bayt bayt aynı); `server/app.mjs` (YALNIZ İş 6: Şirket Verisini Sıfırla'nın sildiği tablo listesi ve devir yılı kaydı); `server/routes/accounts.mjs` ve `server/routes/cheques.mjs` (YALNIZ İş 7: devirli dosyada denetim sırası / devir tabanını bilen dal — BKT-2 / BKT-3 satırlarına DOKUNMA; kilit iletisinin METNİNE dokunma); İş 8 için devir satırlarının cari detayındaki düzenlenebilir bayrağı (sunucu yanıtı) ve `server/lib/bank/money-lines.mjs`'in YALNIZ kasa 'Bu ay giriş' toplamı (devir açılışını saymaması); `server/lib/general-ledger.mjs` (YALNIZ İş 1 gerektirirse — devirsiz okumalar bayt bayt aynı kalmak şartıyla); `server/lib/migrations.mjs` (YALNIZ göç 64, gerekirse; dosyanın sonuna — 65 ve sonrası Gider Ödemesi'nin); testler (`test/**`, `test/bagimsiz/**` HARİÇ).
YAZILMAZ (yalnız OKU): `client/**` (İş 8'in D2'si istemci değişikliği gerektiriyorsa DUR — 'BAŞ MİMAR KARARI GEREKİYOR'; KDV Mahsup Fişi ekranı ve 'Sırayla Mahsup Et' düğmesi TUR 11'in); `server/routes/tax.mjs` (KDV Mahsup Fişi ucu — TUR 11); POS modülü ve banka (`server/lib/bank/**` — money-lines'ın İş 8 satırı HARİÇ; `pos.mjs`, `pos-commission.mjs`, `repair.mjs`, `collections.mjs` — X ve DK B6 TUR 11'in); `server/lib/financial-statements.mjs` (Ç6-ÖN); Dönem Kilidi'nin kilit uçları, kilit kartı ve kilit iletisinin TEK YER işlevi (`server/routes/ledger.mjs` — İş 2'nin satır kimliğini OKU, değiştirme; `server/lib/ledger-snapshots.mjs` — KİLİT 4b-2'nin işi, S-DKK4A-1 = A); `server/lib/account-collections.mjs` (BKT-2 / BKT-3); kâhin ve sürücü (`test/bagimsiz/**`); `.github/**`, `package.json`, `tools/**`.
DOSYA SINIRI DIŞINDA KALIRSA KODLAMA: bir iş yukarıdaki YAZILMAZ dosyalarından birine dokunmadan yapılamıyorsa DUR — 'BAŞ MİMAR KARARI GEREKİYOR' (neden, hangi satır, en küçük değişiklik önerisi + öneri yaması ve öneri testi kanıta — TUR 9'un yöntemi); öbür işlere geç.
GÖÇ NUMARASI: YALNIZ 64. Kullanmazsan raporda yaz; birden fazla göç gerekirse KODLAMA — 'BAŞ MİMAR KARARI GEREKİYOR'. Göç yazarsan: boş veride, TUR 9'un ucunun ürettiği veride ve v2.5.1'in gerçek kodunun ürettiği veride koşar; yarıda kesilince yeniden koşulabilir; yedekten geri yüklemede uygulanır — şema kapısı (`sema-kapisi-bs7`) ve geri yükleme testleri KOMŞUDUR (ders 10).
BİTİŞTE KURU BİRLEŞİM (ZORUNLU, rapora): `git merge-tree --write-tree HEAD <hedef>` — `claude/epic-thompson-w0lc2l` (çalışma dalının uzak ucu: `git fetch origin claude/epic-thompson-w0lc2l` → `FETCH_HEAD`), `t252-bkt3-sinama2` (BKT-3 — `server/routes/accounts.mjs` ve Rapor Merkezi'nde aynı dosyalar!), `t252-se2-sinama1` (KC-35 + SE2), `t252-c6on-uc` ve TUR 9'un son ucu (`git fetch origin claude/ajan-252-d4a9` → `FETCH_HEAD`) için ÇAKIŞMASIZ; çakışma varsa senin tarafını daralt (onların satırlarına dokunmadan) ve rapora yaz.
TEK BORÇ SIRASI ZİNCİRİ (KULLANICI KARARIYLA KURULDU, AYNEN): {ZINCIR}
ZİNCİRİN SONRAKİ HALKASI: Ödeme Hatırlatma kod turu, KİLİT TUR 4b-2 ve Gider Ödemesi kod turu D4a'nın ANA DALA girmiş hâlinden başlar — değişikliklerin DAR ve gerekçeli olsun; devirsiz dosyada hiçbir sayı değişmez, İş 1'in BİLEREK değiştirdiği okumalar (S-SUR7-2 = A — Cari Ekstre / Cari Mizanı / tarihli bakiye / Vade Takip'te Excel'de ödenmiş kısmın tarihi) DIŞINDA (eşdeğerlik testiyle gösterilir — Mutabakat, Ana Defter, Hesap Planı Mizanı, Cari Mizanı, Cari Ekstre, Tahsilat raporları dahil; değişen her okuma ayrı sınıf, sayısıyla).
ÇALIŞAN ÖBÜR İŞLER (dokunma): TUR 9'un ajanı (`/dev/shm/d4a9-*`, not defterinde `{SP}/d4a9/`, ağacı `.claude/worktrees/agent-a74ff2fd90565c298`); doğrulama yardımcısı DY1 (`/dev/shm/dy1-*`, not defterinde `{SP}/dy1/`); ana oturumun kopyaları (`/dev/shm/bkt3-*`, `/dev/shm/k252-*`, `/dev/shm/d4a2345-*`, `/dev/shm/ana-*`, not defterinde `k252-*`, `ana-*`, `dk-d4a2345/` — betiklerini YALNIZ OKU). Kendi kopyaların `/dev/shm/d4a10-*` ve not defterinde `{SP}/d4a10/`. Ölçüm kilidi ortak: `{SP}/olcum.lock` (ana oturum ve TUR 9 hız ölçümlerini bu kilitle yapıyor — sıra beklenir, kilit zorlanmaz). DİSK: `df -h /` boş alan 5 GB'ın altına düşürülmez (şu an ~6,8 GB — SINIRDA) — büyük veriyi DİSKE AÇMA, `/dev/shm` kullan (bellektir: kopma ve yenilemede silinir — sonucu hemen commit'le); bitmiş kopyayı TAM yolla sil. BELLEK: `free -g` boş < 2 GB iken yeni 100 bin kopyası açma; aynı anda en çok BİR 100 bin kopyası.

## Kararlar (AYNEN)
D4a TUR 9 RAPORUNUN BAŞ MİMAR KARARLARI VE TUR 10'UN KAPSAMI (2.5.2 iş listesi D, AYNEN — bu turun kapsamı ve sırası (4)'te; (1) / (2) / (3) dosya sınırı ve kabul; (5) DK B3 / B4 / B7'nin durumu; X, 'Sırayla Mahsup Et' düğmesi ve DK B6 TUR 11'in): {BM_D4A9_4}
DK-D4a2345 TEK DAR KONTROLÜNÜN SINIFLAMASI VE ANA OTURUMUN YENİDEN ÜRETİMİ (2.5.2 iş listesi D, AYNEN — B1, B2, B7, D1, D2 + B2 eki bu turun; B3 / B4 bilgi; B5 / B8 D4c TUR 2 / D5'in; D3 / D4 SONRAKİ SÜRÜM): {BM_DKD4A2345}
S-D4A8-2 = B + C — KULLANICI KARARI (2.5.2 BM-SORU-4, AYNEN — bu turda YALNIZ (B) kuralı; (C) düğmesi ve 'ne yapmalı' adımının düğmeyi göstermesi TUR 11'in): {BM_SORU4}
S-D4A8-2 — SORUNUN TAM METNİ (2.5.2 iş listesi C, AYNEN): {S_D4A8_2}
YANITLANAN DÖRT SORU — KULLANICI KARARI (2.5.2 BM-SORU-3, AYNEN — (1) S-SUR7-2 = A bu turun İş 1'i; Cari Mizanı'nın Devir sütunu (S-D4A2345-1 = A) bu turun İş 3'ü): {BM_SORU3}
S-D4A2345-1 — SORUNUN TAM METNİ (2.5.2 iş listesi C, AYNEN — yanıt A, kod İş 3'te): {S_D4A2345_1}
S-SUR7-2 — SORUNUN TAM METNİ (2.5.2 iş listesi C, AYNEN — yanıt A, defter yarısının kodu İş 1'de): {S_SUR7_2}
D4a TUR 8 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2 iş listesi D, AYNEN — bilgi; (1) X'in kodu TUR 11'de): {BM_D4A8_3}
D4a TUR 2 + 3 + 4 + 5 EKRAN YÜRÜYÜŞÜ — BULGU-1 / BULGU-2 (2.5.2 iş listesi D, AYNEN — TUR 9'da kodlandı; bilgi ve gerileme koruması): {BM_EKRAN}
D4a TUR 2 + 3 + 4 + 5 BİRLEŞİMİ (2.5.2 iş listesi D, AYNEN — bilgi): {BM_D4A2345_BIR}
D4a TUR 7 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2 iş listesi D, AYNEN — bilgi): {BM_D4A7_2}
S-D4A2-1 — KULLANICI KARARI (2.5.2 iş listesi D, AYNEN — TUR 8'de kodlandı; İş 4 bunun KAPSAMINI devredilen yılla sınırlar): {S_D4A2_1_K}
KİLİT TUR 4a — DEVİR ÖN DENETİMİ BULGUSU (2.5.2 iş listesi D, AYNEN — bilgi; kod YOK, KİLİT 4b-2'den sonra): {BM_K4A_1}
KİLİT FREN SORUSU — KULLANICI KARARI (2.5.2 iş listesi D, AYNEN — kilit ileti / ipucunun tek yer işlevi KİLİT 4b-2'nin; sen DOKUNMAZSIN — İş 7 yalnız devirli dosyada devir tabanını bilen dal ve denetim sırası): {S_DKK4A_1_K}
D4a TUR 6 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2 iş listesi D, AYNEN — bilgi; (4) (i) v2.5.1 zinciri bu turun İş 5'i, (9) göç numarası): {BM_D4A6_1}
D4a TUR 5 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2 iş listesi D, AYNEN — bilgi): {BM_D4A5_1}
STOK DEĞERİ — KULLANICI KARARI (2.5.2 iş listesi D, AYNEN — bilgi): {S_D4A4_K}
D4a TUR 4 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2 iş listesi D, AYNEN): {BM_D4A4_1}
D4a TUR 3 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2 iş listesi D, AYNEN): {BM_D4A3_1}
YANITLANAN DÖRT SORU — KULLANICI KARARI (2.5.2 BM-SORU-1, AYNEN): {BM_SORU1}
S-SUR7-1 — D4a TUR 3 GÖREV METNİNDEKİ DİKKAT (AYNEN; bilgi — İş 1'in komşusu): {SUR7_DIKKAT}
2.5.1'DEN GELEN VERİ (2.5.2 iş listesi D, AYNEN — İş 5'in dayanağı): {BM_K4A_2}
D4a TUR 2'NİN KARAR BLOĞU (D4a TUR 2–9'un görev metinlerinde de AYNEN; tek borç sırası / defter rotası / 519 / şüpheli kuralları buradan):
{KARARLAR_D4A2}
D4a TUR 2 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2, AYNEN): {BM_D4A2_1}
D4a TUR 2'NİN ANA OTURUM TAM TESTİ (2.5.2 iş listesi D, AYNEN — bilgi ve gerileme koruması için): {BM_D4A2_AK2}
DEVİR NEDEN DURDU: yukarıdaki karar bloğundaki kullanıcı kararı bu turda eklediğin / değiştirdiğin / kaldırdığın HER durma nedeni, uyarı ve devirli dosyada gösterilen HER ret iletisi için geçerli (açık Türkçe cümle: ne oldu — kayıt / cari / hesap / tutar / tarih, neden duruyor, ne yapmalı, nereye gidilecek; iç kod / iç iş adı / İngilizce yok; birden çok neden birlikte listelenir; Devir Raporu'nda da yer alır). İş 1'in kalkan durması, İş 4'ün yeni 'önceki yıllar' UYARISI (kural kitabının 'Önceki Yıl KDV Mahsubu Yapılmamış' adıyla aynı dil; hangi yıllar, Hesaplanan / İndirilecek KDV tutarları, ne olur) ve İş 7'nin devir iletileri bu kurala AYNEN uyar; değişen her cümle rapora AYNEN.

D4a TUR 9 RAPOR TASLAĞI — SEÇİLMİŞ BÖLÜMLER (AYNEN; senin tabanın bu; taslağın tamamı `{DEVAM}/d4a9-rapor.md`):
{R9_1}

{R9_5}

{R9_6}

{R9_7}

{R9_10}

{R9_12}

{R9_15}

{R9_16}

{R9_17}

DK-D4a2345 RAPORU — BU TURUN BULGULARI (AYNEN; dar kontrol 'TUR 2–5 birleşimi' kodunda buldu, ana oturum yeniden üretti; satır numaraları o koda göre — senin tabanında kayabilir):
{DK_B1}

{DK_B2}

{DK_B3}

{DK_B4}

{DK_B7}

{DK_DUSUK}

## İşler (SIRA ÖNEMLİ: 0 → 1 → 2 → 3 → 4 → 5, sonra 6 → 7 → 8, sonra kanıt 9 → 12. ZAMAN YETMEZSE 6 / 7 / 8 sonraki devir turuna yazılır; 0–5 ve kanıtı (9–12) MUTLAKA biter — v2.5.1 zinciri iki turdur yetişmedi, bu tur yetişir)
0. İLK İŞ — YENİDEN ÜRET + NASIL BOZULUR + KISA TASARIM (koddan ÖNCE, commit; `{DEVAM}/d4a10-tasarim.md`): (a) TUR 9 §7a'nın senaryosu (Kayıt Tarihi 15.06.2026, 12.000, 3 taksit, Excel'de ödenmiş 4.000, yükleme 03.01.2027 — K'den SONRA) TABANINDA: kuru koşu ve takaslı devir ne diyor (cümle AYNEN), devirsiz dosyada K günü 120 / cari / 519 ve Cari Ekstre / Cari Mizanı / Tahsilat okumaları — devrin tarih bölmesinin Excel açılışını hangi tarihten sınıfladığı koddan (dosya / işlev / satır). (b) DK B1 (e6 betiği iki TZ: evrak vade değiştirme ve evrak tahsil yazımında kapı yolu + sayaç; e7 ile 100 bin devirli veride yazım başına süre), DK B2 (e8 iki sıfırlama kipinde kalan tablolar + Hesap Mizanı 2027 + devir yılı kaydı + kilit), DK B7 (e2b: kartlı, kapalı kartlı ve tedarikçi carinin türü, evrak kartı notu — TUR 9'dan SONRA hangi ileti; kapalı kartlı carinin 409'u neden — `assertUnlocked` / `lockedSince` hangi kaydı görüyor), D1 (devir satırı cari detayında düzenlenebilir mi), D2 (Genel Bakış kasa 'Bu ay giriş' devirli ↔ devirsiz) — her birini TABANINDA AYNEN yaz (e2 / e9'un asılları senin kodunda Aralık KDV'si yüzünden devirden önce durur: Aralık mahsubu eklenmiş kopyaları kullan). (c) v2.5.1 zincirinin planı (İş 5): veri hacmi, şirketler, ay aralığı, kayıt türleri, KDV mahsubu yapılmış / yapılmamış aylar (devredilen yıl ve önceki yıllar — İş 4'ün iki yanı), parça parça koşu planı (her parça ≤ ~30 dk) ve tohum + komut. (d) nasıl bozulur listesi (sıra değiştir: kart önce / yükleme sonra; ad / kod değiştir; sil + aynı adla yeniden aç; eski sürümden gelen veri (v2.5.1); yarıda kesilen devir; yedekten geri yükleme; Devri Geri Al → yeniden devir; devirli ↔ devirsiz; iki şirket; gece yarısı İstanbul ↔ UTC; K günü / K+1 günü kayıt; Kayıt Tarihi kilitli dönemde; aynı kartta Excel ödemesi + program içi tahsilat; aynı carinin iki Excel kartı (biri K öncesi, biri sonrası yüklenmiş); yalnız önceki yıllarda / yalnız devredilen yılda / ikisinde mahsupsuz ay).
1. S-SUR7-2 = A'NIN DEFTER YARISI + YENİ BULGU 7a (BM-D4A9-4 (2) ve (3) AYNEN; YÜKSEK): Excel / Sheets'ten yüklenen kartın 'Excel'de ödenmiş' kısmı Cari Ekstre / Cari Mizanı / tarihli bakiye / Vade Takip'te kartın Kayıt Tarihi'nde; Tahsilat raporlarında (Cari Bazında Tahsilat, Taksit Tahsilatları, Cari ekranının Tahsilat'ı) YÜKLEME GÜNÜNDE (bugünkü gibi); devrin tarih bölmesi Excel açılışını Kayıt Tarihi'yle sınıflar, yükleme günlü iz satırı yeni yılda yalnız Tahsilat okumaları için kalır (para toplamlarına girmez — devir açılışı gibi). KABUL (iki TZ): TUR 9 §7 tablosunun her satırı 'A'dan sonra' sütunu gibi; 7a senaryosu kuru ve takaslı devirde 'done', yeni yıl Mutabakat yeşil, devirli = devirsiz (Cari Ekstre, Cari Mizanı, tarihli bakiye, Vade Takip; Tahsilat raporlarında 4.000 yükleme ayında — Ocak 2027); olağan durum (yükleme de K'den önce) TUR 9'un ucuyla AYNI; Vade Takip'te araya başka borç giren carinin olay sırası (TUR 9 §15'in DENENMEDİ'si) denenir; kilitli Kayıt Tarihi'nde yükleme bugünkü gibi o satırı açmaz; eski kodda beklenen nedenle kırmızı (7a: devir 'Devir Denetimi Tutmadı' — cümle AYNEN; tablo: ekstre 03.12 ≠ 15.06, Cari Mizanı Alacak 0 ≠ 4.000). Kararların söylemediği alt durum (ör. kart K'den sonra yüklenmiş ve ödenmiş kısmı Kayıt Tarihi'nden SONRA ama K'den önce bir tarihte mi gösterilmeli; devirden SONRA yüklenen, Kayıt Tarihi devredilmiş yılda kalan kart) çıkarsa KODLAMA — 'KULLANICIYA SORULMALI'.
2. DK B1 (YÜKSEK, hız — BM-DKD4A2345 AYNEN): devir evrakının defter satırı kimliği kapı süzgecinde tanınır (devir evrakı 'evrak bazında eski sapma' kümesine düşmez); devirsiz dosyada kapı yolu ve sonucu AYNEN. KABUL: e6'nın iki yazımı iki TZ 'süzgeçli' yoldan, sayaç 'temiz'; KAPI YOLU TESTİ (evrak vade / tahsil / ciro / karşılıksız — devirli dosyada); 100 bin devirli veride yazım başına süre önce (DK: tam yol 7,8–8,2 sn) → sonra; mutant (süzgeç devir kimliğini tanımazsa test kırmızı).
3. CARİ MİZANI'NIN DEVİR SÜTUNU (S-D4A2345-1 = A; BM-D4A9-4 (1) AYNEN): yıl sonu devrinin yazdığı satır, seçilen dönemin başı ne olursa olsun (dönem içinde kalsa da) Devir sütununda; Dönem Borç / Alacak yalnız yeni yılın hareketleri; 01.01'den sonra başlayan dönemde Devir = devir + aradaki hareketler. KABUL: TUR 9 §5 tablosunun 'öneri yamasıyla' sütunu iki TZ; devirsiz dosyada Cari Mizanı 100 bin veride eski = yeni bayt bayt; Cari Mizanı ↔ Hesap Planı Mizanı aynı netlik (KG-17 A); Cari Mizanı'nın Excel / PDF çıktısı ekranla aynı.
4. KDV MAHSUBU DURDURMASININ YIL KAPSAMI (S-D4A8-2 = B — BM-SORU-4 (1) AYNEN; (C) düğmesi YOK): devredilen yılın (K'nin yılı, Ocak–Aralık) KDV hareketi olup mahsubu yapılmamış her ayı devri ön denetimde DURDURUR (TUR 8 / 9'un cümlesi ve kısaltma kuralı AYNEN, kapsamı devredilen yıl); ÖNCEKİ yılların mahsupsuz ayları DURDURMAZ — ön izleme UYARIR (açık Türkçe: hangi yıllar, Hesaplanan / İndirilecek KDV tutarları, ne olur: bugünkü gibi açılışla devreder; kural kitabının 'Önceki Yıl KDV Mahsubu Yapılmamış' adıyla aynı dil) ve 191 / 391 / 190 / 360 bakiyeleri dönem boyutlu açılışla devreder; BİLİNEN FARK (kullanıcı kabul etti): yeni yılın KDV Özeti'nde 'Önceki Dönemden Devreden' devirsizden farklı olabilir — hesap bakiyeleri aynı; fark Devir Raporu'nda uyarı cümlesiyle. KABUL (iki TZ): yalnız önceki yıllarda mahsupsuz ay → devir 'done', uyarı AYNEN, 191 / 391 / 190 / 360 devirli = devirsiz; yalnız devredilen yılda → durur (TUR 9'un cümlesi); ikisinde → durur, uyarı da listelenir; TUR 9'un 1 / 2 / 3 / 4 / 49 ay testleri yeni kapsama göre (49 aylık örnekte devredilen yılın ayları durdurur, öncekiler uyarır); 100 bin veride (Ekim 2022 – Ekim 2026 mahsupsuz) durma cümlesi ve uyarı AYNEN, uzunluk.
5. v2.5.1 ZİNCİRİ (MUTLAKA — TUR 7 / 8 İş 3 ve TUR 9 İş 6'nın metni AYNEN; İş 1 + 3 + 4'ün kuralıyla; S-D4A8-2 = B'nin iki yanı ve Excel kartının K'den önce / sonra yüklenmesi DAHİL): {IS3_V251}
6. DK B2 + B2 EKİ (ORTA — BM-DKD4A2345 AYNEN): Şirket Verisini Sıfırla'nın iki kipinde (Tüm Hareketleri Sil, Tümünü Sıfırla) devrin yazdığı KDV açılışı ve arşiv başvurusu da silinir; devir yılı kaydı kipin anlamına göre (sıfırlanmış dosyada devir tabanı kalmaz — kilit ile tutarlı); emsal 2.5.0 Ç7b 'SIFIRLA ↔ KDV MAHSUBU'. KABUL (iki TZ): e8'in iki kipinde kalan tablo yok; Hesap Mizanı 2027 191 / 391 / 519 = 0; Mutabakat yeşil; sıfırlamadan sonra yeni bir devir baştan yapılabilir; devirsiz dosyada sıfırlama AYNEN; şema kapısı ve geri yükleme testleri KOMŞU (ders 10).
7. DK B7'NİN DEVİR YANI (ORTA — BM-DKD4A2345 ve BM-D4A9-4 (5) AYNEN; S-DKK4A-1 = A'nın tek tablo testine bu iki yer de girer — sen testi YAZARSIN, kilit iletisinin METNİNİ değiştirmezsin): devirli dosyada K öncesi KALINTI (devirle gelen kartın Kayıt Tarihi, devir evrakının geçmişi) yüzünden kullanıcıya yapamayacağı 'yönetici dönem kilidini açmalı' önerisi ÇIKMAZ: kapalı kartlı (devir bakiyesi olmayan) carinin türü ve Ocak'ta işlem görmüş devir evrakının kart notu — devir iletisi (ne oldu, neden, ne yapmalı, nereye gidilecek) ya da işleme izin (yeni yıl dosyasında geçen yılın mizanı yok — hangisi doğruysa GEREKÇESİYLE; para / defter etkisi varsa 'KULLANICIYA SORULMALI'); devirsiz dosyada iletiler AYNEN. TEK TABLO TESTİ: yol (tür: kartlı / kapalı kartlı / tedarikçi; evrak kartı notu: işlem görmüş / görmemiş) × devirli / devirsiz × iki TZ, cümle AYNEN. KİLİT 4b-2'nin görev metnine girecek notu rapora yaz (TUR 9 §16'ya EK).
8. DK D1 + D2 (DÜŞÜK, küçük — BM-DKD4A2345 AYNEN): D1 devir satırı cari detayında düzenle / sil olarak görünmez (sunucu yanıtındaki düzenlenebilir bayrağı; tıklayınca açık iletili 409 bugün de var); D2 Genel Bakış kasa 'Bu ay giriş' devir açılışını saymaz (devirli = devirsiz 3.200). İstemci değişikliği gerekiyorsa DUR — 'BAŞ MİMAR KARARI GEREKİYOR'.
Her iş için ÖNCE küçük senaryoda kırmızı test (tabanda BEKLENEN NEDENLE kırmızı — iletisi okunur), sonra düzeltme, sonra 100 bin veride ölçüm.
9. KÂHİN KARŞILAŞTIRMASI (kâhin DEĞİŞMEZ): `npm run test:kahin-cari`, `npm run test:kahin-defter` ve muhasebe sürücüsü (`test/bagimsiz/muhasebe-surucu/kos.mjs`, devirli senaryolar, iki TZ — TEST BÖLME) tabanda ve sende; fark satırları birebir mi (TUR 8 / 9'un yöntemi — TUR 9'un `cmp-kahin` betiği), değişen her satırın nedeni karar numarasıyla (S-SUR7-2 = A'nın tarihi, Cari Mizanı Devir sütunu, S-D4A8-2 = B — 'kâhinin sonraki bakımına girdi' listesi ayrı; muhasebe sürücüsünde s04 / s130 beklentisi BM-SORU-4'e göre).
10. HIZ (ders 47, 52, 53 (a)): değişen HER yol 100 bin veride eski ↔ yeni — ön izleme / kuru koşu / takaslı devir, Excel taksit yükleme, Cari Ekstre, Cari Mizanı (devirli ve devirsiz), Cari Bazında Tahsilat, Vade Takip, Mutabakat (devirsiz ve yeni yıl), evrak yazımlarının kapı süresi (İş 2), Şirket Verisini Sıfırla, cari türü değiştirme yanıtı; "olay döngüsü en çok" ayrıca. 100 bin veride İş 4'ten sonra yalnız devredilen yılın mahsupsuz ayları durdurur — kopyada yalnız onları mahsup edip sürdür (durma cümlesini ve uyarıyı önce AYNEN yaz). Özel kilidi GÖRÜNÜR biçimde bekleyerek iste: `flock -x -w 3600 {SP}/olcum.lock <komut>` (bekleme süresini kanıta yaz; alamazsan ölçümü 'DOĞRULANMADI' yaz + betik yolu, ana oturum ölçer); ölçümden hemen önce `cat /proc/loadavg` — 1 dk yük 2'nin üstündeyse o ölçüm GEÇERSİZ; iki sıra — UTC'de eski önce, İstanbul'da yeni önce; TUR 9'un hız betikleri (`docs/kanit/2026-12-04/d4a9-hiz/`) başlangıç. Kötüleşen yol birleşmez — nedeni ve önerisi rapora.
11. MUTASYON: her düzeltilen kural için en az bir mutant (iki TZ; ayrı kopyada) — Excel'de ödenmiş kısım yükleme gününe dönerse, Tahsilat raporu Kayıt Tarihi'ne kayarsa, devrin bölmesi yükleme gününe dönerse (7a), kapı süzgeci devir evrakını tanımazsa, Cari Mizanı Devir sütunu devir satırını dönem içinde bırakırsa, önceki yılın mahsupsuz ayı da durdurursa / devredilen yılınki durdurmazsa, sıfırlama KDV açılışını bırakırsa, devirli dosyada 'kilidi açın' iletisi dönerse testler yakalamalı; yaşayan mutant = eksik test → test eklenir, yeniden koşulur.
12. TAM `npm test` (ders 41 — ortak katman; aşağıdaki ortak kurallardaki 'Tam `npm test` YOK (ana oturum koşar)' satırı BU TUR İÇİN GEÇERSİZ — bu madde onun yerine geçer): bitişte BİR KEZ, DÖRT PARÇA, UTC, `--test-concurrency=1`, package.json "test" ile AYNI küme, her parça ≤ ~30 dk. DİKKAT (TUR 8 §14b — bir ajanın kendi hatası): TAM test SEYREK kopyada KOŞULMAZ — bütün klasörleriyle (`bulut/`, `launcher/`, `packaging/`, `vendor/`, `.github/`, `.claude/` dahil) TAM çalışma ağacında ya da `git worktree add --detach /dev/shm/d4a10-tam <son commit'in>` TAM kopyasında (+ `ln -s {ANA}/node_modules /dev/shm/d4a10-tam/node_modules`); her kırmızının tabanda da olup olmadığı ve nedeni tabloda; kırmızıyı düzelttiysen o dosyalar SON kodda iki TZ yeniden koşulur.

## Kabul
Her iş: eski kodda (taban; ayrı SEYREK kopya — `git worktree add --detach --no-checkout <yer> {TABAN}` → `git -C <yer> sparse-checkout set server client test tools docs/kilavuz package.json package-lock.json` → `git -C <yer> checkout` → `ln -s {ANA}/node_modules <yer>/node_modules`; yer `/dev/shm/d4a10-<kısa>/…`; iş bitince `git worktree remove --force <yer>`) BEKLENEN NEDENLE kırmızı, sende yeşil, iki TZ. Devirsiz dosyada İş 1'in BİLEREK değiştirdiği okumalar dışında hiçbir gözlenebilir sayı değişmez: değişen her okuma yolunun yanıtı (Mutabakat, Ana Defter, Hesap Planı Mizanı, Cari Mizanı, Cari Ekstre, Vade Takip, Tahsilat raporları DAHİL) 100 bin veride eski ↔ yeni bayt bayt (zaman alanları hariç) — TUR 8 / 9'un yöntemi; İş 1'in değiştirdiği her okuma ayrı sınıf, satır sayısı ve örnekle (100 bin veride Excel'den yüklenmiş ödenmiş kısmı olan kart sayısı ve tarihi değişen satır sayısı). 100 bin veride takaslı devir KANCASIZ 'done', yeni yılın Mutabakat'ı yeşil, devirli-devirsiz satırları 0 (iki TZ).
KESİNTİYE DAYANIKLILIK: her koşu parçası ≤ ~10–15 dk; her bitmiş parçanın ham çıktısı ve her kod adımı HEMEN commit edilip yedek dalına gönderilir; rapor taslağı adım adım; 'SÜREN KOŞU' satırı her uzun koşudan önce.
BEKLEME (ders 50): arka plan koşusunu `sleep` / `while` döngüsüyle YOKLAMA; koşuyu arka planda başlat, bitiş bildirimini bekle ya da ön planda süre sınırıyla koş. Kendi arka plan işin sürerken turunu BİTİRME — TUR 9'un ajanı turunu 'Bekliyorum' diye bitirdi; uyanması garanti değildi.

{KURALLAR_KULLANICI}
{kurallar('d4a10', taban=TABAN)}
{rapor()}
Rapora AYRICA: 7a TABLOSU (senaryo · taban: kuru koşu cümlesi AYNEN · bu tur: kuru / takaslı 'done' · devirli ↔ devirsiz her okuma · iki TZ); S-SUR7-2 TABLOSU (TUR 9 §7'nin tablosu: taban · TUR 9 · bu tur — devirli satırı dahil); KAPI TABLOSU (yazım · taban yol + sayaç · bu tur yol + sayaç · 100 binde süre önce / sonra); CARİ MİZANI TABLOSU (cari · Devir · Dönem Borç · Dönem Alacak · Bakiye · önce / sonra; 01.01 ve 01.01 sonrası başlangıçlı dönem; devirsiz = devirli); KDV KAPSAM TABLOSU (durum: yalnız önceki yıl / yalnız devredilen yıl / ikisi · durdurur mu · cümle ve uyarı AYNEN · 191 / 391 / 190 / 360 devirli ↔ devirsiz · KDV Özeti 'Önceki Dönemden Devreden' devirli ↔ devirsiz); v2.5.1 ZİNCİRİ (şirket · ay · kayıt türü başına satır sayıları · devirli = devirsiz her okuma · bir şirketin devri öbürünü değiştirmez mi · tohum + komut; yapılamadıysa NEDEN ve kalan adım — 'zaman yetmedi' bu tur KABUL EDİLMEZ, önce 6 / 7 / 8 bırakılır); SIFIRLA TABLOSU (kip · kalan tablolar önce / sonra · Hesap Mizanı 2027 · devir yılı kaydı · kilit); B7 TABLOSU (yol · devirli / devirsiz · önce cümle AYNEN · sonra cümle AYNEN · iki TZ); D1 / D2; 100 BİN SINIF TABLOSU (değişmez / sınıf · taban · bu tur UTC · bu tur İstanbul · kök neden); devirsiz eşdeğerlik tablosu (İş 1'in bilerek değişen sınıfları AYRI); GÖÇ (64 kullanıldıysa ayrıntısı; kullanılmadıysa 'kullanılmadı'); muhasebe sürücüsü red / ölçülemedi sayıları taban ↔ bu tur; TAM TEST parça tablosu (TAM ağaçta); DEVİR NEDEN DURDU (eklenen / değişen / kaldırılan her neden, uyarı ve ret iletisi — programın cümlesiyle AYNEN); KURU BİRLEŞİM sonucu (beş hedef); KİLİT 4b-2'NİN GÖREV METNİNE GİRMESİ GEREKENLER (İş 7; TUR 9 §16'ya EK); 'SONRAKİ DEVİR TURUNA' listesi (TUR 11: X, 'Sırayla Mahsup Et' düğmesi, DK B6 + yetişmeyen maddeler); D4c TUR 2'nin ve D5'in görev metnine girmesi gerekenler (TUR 9 §16'ya EK); KILAVUZ önerisi (Excel'den yüklenen kartın ödenmiş kısmının tarihi; önceki yıl KDV uyarısı).
"""

if __name__ == '__main__':
    yol = ANA + '/' + DEVAM + '/d4a10-istem.txt'
    open(yol, 'w', encoding='utf-8').write(D4A10)
    print('yazıldı', yol, len(D4A10))
