#!/usr/bin/env python3
# 2.5.2 — S7-B1 KÖK NEDEN İNCELEMESİ (kod yazmayan ajan; iş listesi D BM-S7-B1 + EK + BM-S7B1-0).
# 7. adımın birleşik sınamasında KTB'nin yeni Mutabakat denetimi ('party:accounts-at-lock') üç test dosyasında beş alt testi kırmızı yaptı;
# ana oturum yeniden üretti: KTB tabanında 15 / 15, KTB ucunda ve s7'de 10 / 15 (iki TZ) — kaynak yalnız KTB (b).
# Maddeler ve kararlar iş listelerinden / görev metinlerinden / raporlardan AYNEN çekilir (elle yazılmaz).
# Ana oturum. Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/s7b1-uret.py
import subprocess
ANA = '/home/user/ofis---y-netimi'
exec(open(ANA + '/docs/devir/2.5.2-DEVAM/ortak.py', encoding='utf-8').read())  # SP, DEVAM, hazirlik, kurallar, rapor, KURALLAR_KULLANICI


def _git(*a):
    r = subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True)
    assert r.returncode == 0, ('git', a, r.stderr)
    return r.stdout


def oku(yol):
    return open(ANA + '/' + yol, encoding='utf-8').read()


TABAN = 't252-s7-a'
TABAN_NE = ("7. adımın birleşik sınama ağacı: çalışma dalı 7d8bf76d5 + KTB 171c5ccf7 + KTA-2 bfa7d0816 + KTA-POS 8b792e41c + KTA-IADE b3f69c1e5'in "
            "yerel birleşimi (iş listesi D BM-KTAIADE-YK / BM-S7-B1)")
UC = _git('rev-parse', '--short=9', TABAN + '^{commit}').strip()
assert UC == 'a81f6f6e9', UC
KTB_TABAN, KTB_UC = 'a95d08a5f', '171c5ccf7'
assert _git('rev-parse', '--short=9', KTB_UC).strip() == KTB_UC


def tabandan(yol):
    return _git('show', TABAN + ':' + yol)


def var_mi(yol):
    return subprocess.run(['git', '-C', ANA, 'cat-file', '-e', TABAN + ':' + yol]).returncode == 0


def tek(bas, metin, basta=True):
    s = [l for l in metin.split('\n') if (l.startswith(bas) if basta else bas in l)]
    assert len(s) == 1, f'{bas!r}: {len(s)} satır'
    return s[0]


def bolum(baslik, metin, bitis='## '):
    t = metin.split('\n')
    b = [i for i, l in enumerate(t) if l.startswith(baslik)]
    assert len(b) == 1, baslik
    son = next(j for j in range(b[0] + 1, len(t)) if t[j].startswith(bitis))
    return '\n'.join(t[b[0]:son]).strip()


IS = oku('docs/2.5.2-IS-LISTESI.md')          # ana ağaç (BM-S7-B1 tabanda YOK — metne AYNEN girer)
IS250 = oku('docs/2.5.0-IS-LISTESI.md')
KTB_ISTEM = tabandan(DEVAM + '/ktb-istem.txt')
KTB_RAPOR = tabandan(DEVAM + '/ktb-rapor.md')

# --- iş listesi (AYNEN) ---
S7B1 = tek('- BAŞ MİMAR KARARI 10.12.2026 12:22 UTC — BM-S7-B1', IS)
S7B1_EK = tek('BM-S7-B1 EK:', IS, basta=False)
KTB_R = tek('- BAŞ MİMAR KARARI 10.12.2026 05:27 UTC — BM-KTB-R', IS)
S127 = tek('- KULLANICI KARARI 11.11 13:29 UTC (AYNEN: "ikiside a"', IS250)
S_DKA611_1 = tek('- S-DKA611-1 (SORULACAK', IS)
G1_0 = tek('BM-G1-0 (G1 ÖNE ALINDI', IS, basta=False)

# --- KTB görev metni ve raporundan (AYNEN) ---
def bolum_o1(metin):
    """(b) bölümü + içindeki '## O1 —' alt bölümü (bolum() '## O1' satırında keserdi); sonraki '## ' satırında biter. AYNEN."""
    t = metin.split('\n')
    b = [i for i, l in enumerate(t) if l.startswith('## (b) MUTABAKAT')]
    assert len(b) == 1
    son = next(j for j in range(b[0] + 1, len(t)) if t[j].startswith('## ') and not t[j].startswith('## O1'))
    return '\n'.join(t[b[0]:son]).strip()


KTB_B_ISTEM = bolum_o1(KTB_ISTEM)
assert '## O1 — MUTABAKAT DEĞERLENDİRMESİ' in KTB_B_ISTEM and 'Neden yakalamadı' in KTB_B_ISTEM
KTB_B_RAPOR = bolum('## (b) Mutabakat', KTB_RAPOR)

YOLLAR = """server/lib/integrity.mjs server/lib/integrity-scope.mjs server/lib/accounts.mjs server/lib/ledger-opening.mjs server/lib/account-lines.mjs
test/banka-210-onarim.test.mjs test/s127-tek-kez-250.test.mjs test/t3hiz-esdegerlik-250.test.mjs test/devir-ktb-kilit-cari.test.mjs
test/fixtures/ktb-kilit-cari-olcum.mjs docs/devir/2.5.2-DEVAM/ktb-rapor.md docs/devir/2.5.2-DEVAM/ktb-istem.txt""".split()
for y in YOLLAR:
    assert var_mi(y), ('tabanda yok', y)
assert 'party:accounts-at-lock' in tabandan('server/lib/integrity.mjs')

YENIDEN = "/root/destek-ortam/ana-yedek/yedek-ana/d2/s7b1"   # ana oturumun yeniden üretimi (ozet.txt + .tap)

S7B1_ISTEM = f"""Sen DestekOfis projesinde 2.5.2'nin S7-B1 KÖK NEDEN İNCELEME ajanısın (eforun high; KOD YAZMAZSIN — ürün kodu, test, fikstür, iş akışı DEĞİŞMEZ; yalnız inceleme, yeniden üretim, ölçüm, rapor ve ÖNERİ YAMASI (.txt)). Konu para çekirdeğinin bir Mutabakat denetimi: KTB'nin yeni 'Kilit Günündeki Cari Bakiyeleri (Ana Defter = Cari Ekstresi)' denetimi ('party:accounts-at-lock'), 7. adımın birleşik sınamasında daha önce yeşil olan beş alt testi kırmızı yaptı. Görevin: her kırmızı sınıfın KÖK NEDENİNİ kanıtla yazmak (ders 6: 'UYUŞMAZLIK ÖNCE HATADIR') ve her sınıf için doğru davranışın ne olduğunu kararlara dayanarak ayırmak — programın kodundan 'doğru budur' ÇIKARILMAZ (ders 5, 40).

{hazirlik(kod=False, taban=TABAN, taban_ne=TABAN_NE)} A tablosunda 7. adım satırı; D'deki kararlar aşağıda AYNEN.
3. Sonra oku: KTB'nin raporu `{DEVAM}/ktb-rapor.md` (BAŞTAN SONA — özellikle (b) bölümü, yanlış alarm ölçüm tablosu, SONRAKİ SÜRÜME / BİLİNEN SINIR maddeleri); KTB'nin görev metni `{DEVAM}/ktb-istem.txt` (b) bölümü (aşağıda AYNEN); ana oturumun yeniden üretimi `{YENIDEN}/ozet.txt` ve oradaki altı `.tap` dosyası (salt okunur — o klasöre YAZMA).

## KIRMIZILAR (iş listesi D, AYNEN)
{S7B1}
{S7B1_EK}
Ana oturumun yeniden üretimi (10.12.2026 14:03–14:05 UTC; `{YENIDEN}/ozet.txt`): üç dosya (test/banka-210-onarim.test.mjs, test/s127-tek-kez-250.test.mjs, test/t3hiz-esdegerlik-250.test.mjs) — KTB tabanı {KTB_TABAN}: 15 / 15 iki TZ; KTB ucu {KTB_UC}: 10 / 15 iki TZ; s7 ({UC}): 10 / 15 iki TZ — her kırmızıda yalnız 'party:accounts-at-lock'. Kaynak YALNIZ KTB (b) (commit 45beeecd2 + SQL toplamı 1470bd458); birleşimdeki öbür işlerle etkileşim YOK.

## DENETİMİN KARARI VE TASARIMI (AYNEN)
KTB görev metninin (b) bölümü:
{KTB_B_ISTEM}

KTB raporunun (b) bölümü:
{KTB_B_RAPOR}

{KTB_R}

## İLGİLİ KULLANICI KARARLARI (AYNEN)
{S127}
{S_DKA611_1}
{G1_0}

{KURALLAR_KULLANICI}

## SORULAR (her sınıf için AYRI yanıtla; tahmin YAZILMAZ, okunamayan 'DOĞRULANMADI')
Üç sınıf: (A) banka-210-onarim — eski sürüm (v2.0.25 / v2.0.26 GERÇEK kodu) kilitli döneme yazar, bu dal açılınca açılış onarımı (a–h); (B) s127-tek-kez-250 — v2.4.9 GERÇEK koduyla üretilmiş Excel kartlı veri: 'vi Kilidi Aç → Yeniden Kilitle' ve 'v kilit güncellemeden SONRA konur'; (C) t3hiz-esdegerlik-250 H3 '5 store dışı yazım' (bellekli ↔ belleksiz ↔ düzeltmeden önceki kodun hakemi).
1. FARK GERÇEK Mİ: her sınıfın verisinde kilit günündeki HER farklı cari için: Ana Defter (donmuş defter / karma yevmiye) bakiyesi, cari ekstresi (allLedgers satırları ≤ kilit) bakiyesi, ekranda Cari Mizanı (kilit günü, B / A / Bakiye), Hesap Mizanı 120 (kilit günü) — dördü yan yana; fark hangi satırdan / hangi kayıttan geliyor (kayıt kimliği, tutar, iki taraftaki GÜN). Denetimin kendi hesabı ekranın gösterdiğiyle aynı mı (denetim yanlış hesaplıyorsa YANLIŞ ALARM)?
2. AYNI OLAY BAŞKA DENETİMDE Mİ: aynı veride başarısız olan bütün denetimler (kod, ad, count, gateCount, severity / notice, tabanda mı 'yeni sapma' mı) — tablo. 'ledger:snapshot' (Donmuş Dönemin Kaynağı Değişti), 'period-lock', 'ledger:rule-diff' (Kural Değişikliği Farkı) aynı olayı bildiriyor mu, hangi AĞIRLIKLA (uyarı mı, kapıyı engelleyen sapma mı) ve bu ağırlığı hangi karar koydu (karar numarası / iş listesi satırı / kod yorumu — dosya:satır)?
3. 2.5.1 NE GÖSTERİYORDU: aynı veriyi v2.5.1'in GERÇEK koduyla aç (`git worktree add --detach {SP}/s7b1/v251 v2.5.1`, DİSKTE) — Mutabakat Testi listesi, Cari Mizanı ve Hesap 120 kilit gününde; 2.5.1'de aynı fark var mıydı (varsa yeni denetim eski bir gerçeği ilk kez gösteriyor; yoksa 2.5.2'de bir değişiklik farkı doğurdu — HANGİ commit, `git log` / ikiye bölme ile)?
4. KULLANICIYA ETKİSİ: bu veride 2.5.2'ye geçen kullanıcı ne görür — Mutabakat Testi'nde kırmızı satır mı, zil / Genel Bakış uyarısı mı, açılış günlüğü; yazımlar engellenir mi (kapının tabanı / 'yeni sapma' — lib/integrity.mjs kapı mantığı; KTB raporundaki 'familyOf all → her yazım tam kapıya düşer' notu), Dönem Kilidi koyma / kaldırma, yedek, DEVİR ön denetimi (devir bu kırmızı yüzünden DURUR mu — durursa DEVİR NEDEN DURDU cümlesi ne?). Her birini gerçek istekle dene (yanıt kodu + gövde + veri tabanındaki sayı — ders 3), iki TZ.
5. SINIF: her sınıf için TEK hüküm — (i) GERÇEK FARK, program hatası (hangi kod, hangi karar çiğneniyor); (ii) GERÇEK FARK, eski sürümün izi — başka denetim zaten bildiriyor (iki bildirim tutarlı mı); (iii) YANLIŞ ALARM — denetimin hesabı; (iv) TEST BEKLENTİSİ — denetim doğru, testin beklediği eski liste. (B) için ayrıca: G1'in yaması (yedek dalı `origin/claude/ajan-252-g1` — ajan çalışıyor olabilir; `git fetch origin claude/ajan-252-g1`, en son ucunu ayrı kopyada DİSKTE dene, DEĞİŞTİRME) farkı kapatıyor mu?
6. ÖNERİ: her sınıf için en küçük doğru düzeltme — denetim mi (ağırlık / gateCount / eski sürüm izinin uyarıya alınması / hesap), test beklentisi mi, ürün kodu mu — öneri yaması `.txt` olarak kanıta (UYGULANMAZ); her önerinin bu beş alt testi ve KTB'nin kendi testlerini (test/devir-ktb-kilit-cari.test.mjs, yanlış alarm ölçümü test/fixtures/ktb-kilit-cari-olcum.mjs) nasıl etkilediği — yamayı kendi DİSKTEKİ ayrı kopyanda uygulayıp iki TZ koşarak göster (ürün ağacına / yedek dalına yama commit'leme; yalnız kanıt). Para / defter / kapama kuralı seçimi gerekiyorsa 'KULLANICIYA SORULMALI' (iki seçenek + öneri + her okumada hangi sayı ne olur; uç durumsa üçüncü seçenek 'Uç durum böyle kalsın (BİLİNEN SINIR)'); denetimin ağırlığı / kapı tasarımı seçimi 'BAŞ MİMAR KARARI GEREKİYOR'.
7. KTB'NİN ÖLÇÜM AÇIĞI: KTB'nin yanlış alarm ölçümü bu üç veri türünü (eski sürümün kilitli döneme yazdığı dosya, v2.4.9 Excel kartlı kilitli veri, kapı dışı yazım) neden kapsamadı; KTB'nin komşu listesi bu üç test dosyasını neden içermedi (ders 10: komşu listesi `git grep` taramasıyla) — denetimin okuduğu / ürettiği adlarla (`party:accounts`, `failures`, `gateCount`, `ledger/integrity`, `accounts-at-lock`) `git grep` yaparak bu denetimden etkilenebilecek BÜTÜN test dosyalarını listele; listedeki her dosyayı s7'de iki TZ koş (TEST BÖLME) ve başka kırmızı var mı yaz (7. adımın tam testi UTC'de üç parçada koşuldu; beşi dışında kırmızı yoktu — İstanbul tarafını sen tamamla).

## ÇALIŞMA DÜZENİ
- Kopyalar DİSKTE, benzersiz klasörde: `{SP}/s7b1/` (ders 23, 25); taban kopyası `git worktree add --detach {SP}/s7b1/s7 {TABAN}`, KTB tabanı `{KTB_TABAN}`, KTB ucu `{KTB_UC}`, v2.5.1, G1 ucu — her biri ayrı; `ln -s {ANA}/node_modules <kopya>/node_modules`; iş bitince önce bağlantıyı sil, sonra `git worktree remove --force <tam yol>`.
- Ana oturumun `{YENIDEN}` klasörüne, `/root/destek-ortam/ana-yk/` altına ve başka ajanların klasörlerine (`{SP}/g1`, `{SP}/ktapos2`, `{SP}/kc38` …) DOKUNMA.
- Programı açan her koşu `HUKUK_LICENSE_URL=http://127.0.0.1:9`; test / sunucu koşuları `bash {SP}/yuk-kilit.sh <komut...>` sarıcısıyla; `TMPDIR={SP}/s7b1/tmp`.
- Bulguların kanıtı (ham çıktılar, tablolar, öneri yamaları .txt) `docs/kanit/2026-12-10/s7b1-*/` altında; rapor taslağı adım adım `{DEVAM}/s7b1-rapor.md`; ikisi DIŞINDA hiçbir dosya YAZILMAZ (`server/**`, `client/**`, `test/**`, `tools/**`, `.github/**`, `package.json`, göçler YASAK).

ORTAM: aynı makinede üç ajan (KTA-POS2 devir kodu, KC-38 kâhin bakımı, G1 devir kodu) ve ana oturumun 7. adım komşu sınaması çalışıyor — dört ajan yerinin dördüncüsü sensin; yük yüksek olabilir, bellek grubu ortak (~13,7 GB; `/dev/shm` KULLANMA). Tam `npm test` KOŞMA. Ölçüm kilidinde özel kilit bekleyen varsa sarıcı sana yol verdirir — bekle, döngü kurma.

{kurallar('s7b1', kod=False, taban=TABAN)}

## Rapor (son iletin; Türkçe)
EN BAŞTA üç sınıfın her biri için tek cümlelik hüküm (5. sorunun (i)–(iv)'ü) ve kullanıcıya etkisi (4. soru); sonra SINIF TABLOSU (sınıf · veri · TZ · kilit günü · farklı cari · Ana Defter · cari ekstresi · Cari Mizanı · Hesap 120 · 2.5.1'de · aynı olayı bildiren öbür denetim ve ağırlığı · hüküm · dayanak karar); KULLANICIYA ETKİSİ TABLOSU (sınıf · Mutabakat · zil / Genel Bakış · yazım · kilit · yedek · devir ön denetimi — yanıt kodu ve cümle); ÖNERİLER (sınıf başına; yama yolu; yamalı kopyada beş alt test + KTB testleri iki TZ sonucu); KOMŞU TARAMASI (7. soru: `git grep` komutu, dosya listesi, İstanbul koşusu sonucu); KULLANICIYA SORULMALI; BAŞ MİMAR KARARI GEREKİYOR; DOĞRULANMADI; commit listesi; yedek dalı ucu.
"""

if __name__ == '__main__':
    assert '[doldurulacak]' not in S7B1_ISTEM
    yol = ANA + '/' + DEVAM + '/s7b1-istem.txt'
    open(yol, 'w', encoding='utf-8').write(S7B1_ISTEM)
    print('yazıldı', yol, len(S7B1_ISTEM), 'satır', S7B1_ISTEM.count('\n') + 1, 'taban', UC)
