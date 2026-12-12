# 2.5.3 Dalga 0 — TEK DÜZELTME TURU (DZ1; P3a alanı) girdisi ve görev metni (ana oturum, 12.12.2026).
# Kaynak metinler iş listesinden (D BM-253-D0-R (2), BM-253-DKB-R, BM-253-DKA-R) AYNEN kesilir; ortak bölümler ortak.py'den.
# Kullanım (depo kökünden): python3 -I docs/devir/2.5.3-DEVAM/dz1-uret.py  → docs/devir/2.5.3-DEVAM/dz1-girdi.md ve dz1-istem.txt
import os

BURASI = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(BURASI, "ortak.py"), encoding="utf-8").read())

AD = "dz1"
TABAN_DZ = "t253-d3b"
TABAN_NE = "Dalga 0 birleşik sınama ağacı: t253-taban + P0 + P3a + P4b + P00; 42982336d"

L = open(os.path.join(ANA, "docs/devir/2.5.3-IS-LISTESI.md"), encoding="utf-8").read().split("\n")
def satir(on):
    s = [x for x in L if x.startswith(on)]
    assert len(s) == 1, on
    return s[0]
def kes(metin, bas, son=None):
    i = metin.find(bas)
    assert i >= 0, bas
    j = metin.find(son, i) if son else len(metin)
    assert j > i, son
    return metin[i:j].strip()

D0 = satir("- BM-253-D0-R")
DKB = satir("- BM-253-DKB-R")
DKA = satir("- BM-253-DKA-R")
M1 = kes(D0, "(2) P3A-YU-1", " (3) BAŞ MİMAR KARARLARI")
M2 = kes(DKB, "DÜŞÜK-1 (", "DÜŞÜK-2 (")
M3 = kes(DKB, "DÜŞÜK-2 (", "DÜŞÜK-3 (")
M4 = kes(DKB, "DÜŞÜK-3 (", "DÜŞÜK-4 (")
YU = kes(DKB, "YENİDEN ÜRETİLDİ (")
KARAR_DKA = kes(DKA, "KARAR: P0 ve P4b")

GIRDI = f"""# DZ1 — 2.5.3 Dalga 0 TEK DÜZELTME TURU (P3a alanı) — GİRDİ

Ana oturum yazdı (12.12.2026; üretici `{DEVAM}/dz1-uret.py` — metinler iş listesi D'den AYNEN kesildi).

## 1. Dayanak (AYNEN)

- KULLANICI KURALI — ÖZ ELEŞTİRİ (1) (10.12.2026, AYNEN: "önerini uygula, öz eleştirelerini bundan sonraki adımlarda göz önünde tut"): bulgu başına tur
  açılmaz — bulgular toplanır, bir turda düzeltilir.
- Dar kontrol A (P0 + P4b) kararı: "{KARAR_DKA}"

## 2. Maddeler — kaynak metinler (AYNEN)

### M1 — P3A-YU-1 (iş listesi D BM-253-D0-R)
{M1}

### M2 — dar kontrol B {M2}

### M3 — dar kontrol B {M3}

### M4 — dar kontrol B {M4}

### Ana oturumun yeniden üretimi (iş listesi D BM-253-DKB-R)
{YU}

## 3. BAŞ MİMAR KARARLARI (bu tur için; kullanıcıya gösterilir, değiştirebilir)

- K1 — SAKLI RAPOR: 2.5.2 ile yapılmış devirlerin saklı Devir Raporu OKUMA ANINDA çevrilir (ekran, PDF, Excel aynı); saklı veri DEĞİŞMEZ (yeniden yazılmaz).
  Çeviri yeni raporların kullandığı TEK eşleme tablosundan yapılır (iki ayrı liste YOK).
- K2 — M4 GÖSTERİMİ: Kod hücresinde iç kimlik HİÇBİR yerde görünmez. Programın öbür stok raporlarında (Stok Özeti, Stok Değerleme) Stok Kodu olmayan ürün
  için kullanılan gösterim neyse o kullanılır; öyle bir gösterim yoksa ürün adı. Saklı raporlarda aynı satırın açıklamasındaki ürün adından (açıklamanın
  ' — ' öncesi) alınır — veri tabanı araması YOK.
- K3 — M3: yedeği alan kişi sunucu yanıtının YAPILANDIRILMIŞ bir alanından gelir (yanıtta yoksa eklenir); başlık metni ayrıştırılmaz. Okunur ad ve saat
  P3a'nın B 223 biçiminde kalır; iki saat diliminde doğru saat korunur (B 225).
- K4 — TEST VERİSİ (test kuralı: test verisi programın kendisinin ürettiği veridir): M2 / M4'ün saklı rapor kanıtı GERÇEK 2.5.2 koduyla (t253-taban =
  yayındaki 2.5.2'nin kodu) üretilir — aşağıdaki betikle; kalıcı testin (CI'de koşan) saklı rapor biçimi bu koşunun ham çıktısından AYNEN alınır (32 iç
  tablo adı, stok satırı biçimi); biçim elle uydurulmaz.
- K5 — M1'in kırmızısı ZORLA üretilir (ders 20): ön izleme yanıtı TEST İÇİNDEN geciktirilir (istek yakalama); ürün koduna test kancası eklemek
  gerekiyorsa DUR — 'BAŞ MİMAR KARARI GEREKİYOR'. Süre uzatma / yeniden deneme YOK.
- K6 — CI LİSTESİ: `test/e2e/senaryo-p3a-devir-253.mjs` bu turdan SONRA ana oturumca ci.yml'ye eklenir (P3a CI LİSTESİ; dar kontrol B DÜŞÜK-4) — ajan
  EKLEMEZ.

## 4. Kaynaklar (okuması serbest)

- Dar kontrol B'nin iki yeniden üretim betiği ve ana oturumun ham çıktıları (ana yedek dalında):
  `git fetch origin claude/ajan-253-ana` → `git show FETCH_HEAD:yedek-ana/d3/dkb-yu/<dosya>` — dosyalar: `eski-rapor-tablo-adi.mjs`,
  `geri-al-yedek-adi.mjs`, `eski-rapor-tablo-adi-utc.out`, `geri-al-yedek-adi-UTC.out`, `geri-al-yedek-adi-Europe-Istanbul.out`. O dalın BAŞKA dosyası
  okunmaz. Kullanım: `node eski-rapor-tablo-adi.mjs <eski kök: t253-taban kopyası> <yeni kök> <iş klasörü (git DIŞINDA)>`; ardından
  `node geri-al-yedek-adi.mjs <yeni kök> <aynı iş klasörü>`.
- P3a paketinin girdisi `{DEVAM}/p3a-girdi.md` (B 211 (2), B 223, B 225 bağlamı).
"""

ozel = f"""# Görev: DZ1 — 2.5.3 Dalga 0 TEK DÜZELTME TURU (P3a alanı; ajan adı: {AD})
Sen DestekOfis'in 2.5.3 sürümünde Dalga 0'ın TEK DÜZELTME TURUNU yapan ajansın (görünüm turu — SAYI DEĞİŞMEZ; kabul = eşdeğerlik + ekran). Dalga 0'ın dört paketi
(P0, P3a, P4b, P00) birleşik sınama ağacında ({TABAN_DZ}); iki dar kontrol bitti: P0 + P4b'de bulgu yok; P3a + P00'da DÜŞÜK bulgular (üçü bu tura) ve ana
oturumun kendi yeniden koşusunda bir ekran yarışı (P3A-YU-1). Kullanıcının ÖZ ELEŞTİRİ (1) kuralı gereği bulgular TEK turda düzeltilir. Maddeler ve baş mimar
kararları girdi dosyanda AYNEN: `{DEVAM}/{AD}-girdi.md`.

## Maddeler (yalnız bunlar)
1. M1 — P3A-YU-1: denetim bitince ekran ESKİ ön izlemeyle çizilmez — 'Denetim Tamam' görünürken eski 'Devir Denetimi Tutmadı' nedeni bir an bile görünmez.
2. M2 — DÜŞÜK-1: 2.5.2 ile yapılmış devrin SAKLI Devir Raporu'nda 'Hareketler' Kod sütunu iç tablo adı yerine Türkçe adla (ekran, PDF, Excel) — K1.
3. M3 — DÜŞÜK-2: Geri Al penceresinin 'Dönülecek Yedek' satırında yedeği ALAN KİŞİ yeniden görünür (okunur ad ve iki saat dilimindeki doğru saat korunur) — K3.
4. M4 — DÜŞÜK-3: Devir Raporu 'Modüller'de Stok Kodu olmayan ürünün Kod hücresinde iç kimlik ('stock-…') görünmez (yeni ve saklı raporda) — K2.

## Alan
`client/assets/hof-devir.js` (denetim → ön izleme tazeleme sırası; Geri Al penceresi), `server/lib/devir/report.mjs` (Hareketler Kod eşlemesi; Modüller stok satırı),
`server/routes/devir.mjs` (saklı raporun okunduğu yer: /api/admin/devir/rapor, rapor.pdf, rapor.xlsx; Geri Al ön bilgisi), gerekiyorsa
`server/lib/devir/devir-backups.mjs` (ön bilginin kişi alanı). Testler: `test/devir-p3a-rapor-253.test.mjs` (ya da yeni test dosyası), `test/e2e/senaryo-p3a-devir-253.mjs`.
YASAK: P0 / P4b dosyaları (`server/routes/invoices.mjs`, `server/routes/ledger.mjs`, `server/app.mjs`, `server/routes/accounts.mjs`, `server/lib/devir/open-items.mjs`,
`server/lib/stock-valuation.mjs`, `server/routes/report-center.mjs`), `server/lib/devir/apply.mjs`, göçler, `package.json`, `tools/**`, `.github/**` (ci.yml dahil — K6).

## Hazırlık ek (eski kopyalar DİSKTE, `git worktree add --detach` — ders 23 / 25)
- Eski kod (düzeltmeden önceki hâl) = `{TABAN_DZ}`: `git worktree add --detach {SP}/{AD}/eski-d3b {TABAN_DZ}` + `ln -s {ANA}/node_modules {SP}/{AD}/eski-d3b/node_modules`.
- Saklı raporu üretecek 2.5.2 kodu = `t253-taban`: `git worktree add --detach {SP}/{AD}/v252 t253-taban` + aynı `node_modules` bağı.
- Betikler (girdi §4) `{SP}/{AD}/betik/`e çıkarılır; iş klasörleri `{SP}/{AD}/is-*` (git DIŞINDA; TMPDIR da `{SP}/{AD}/tmp`).
- İş bitince: önce iki kopyanın `node_modules` bağını tam yoluyla sil, sonra `git worktree remove --force <tam yol>`.

## Testler (yalnız bunlar; uçtan uca YIĞINI, tam test, komşu taraması ana oturumun)
1. M1: `test/e2e/senaryo-p3a-devir-253.mjs` — 'Denetim Tamam' anında eski nedenin GÖRÜNMEDİĞİ iddiası; ön izleme yanıtı test içinden geciktirilerek (K5) eski kodda
   ({TABAN_DZ}) BEKLENEN NEDENLE kırmızı (iletisi okunur — ders 38), yeni kodda aynı gecikmeyle yeşil; 'eski neden kalktı' adımı süre uzatarak değil KOŞULLA beklenir.
   İki TZ. Pencere seçicisi ders 39; 'bugün'ü okuyorsa ders 22.
2. M2 / M4 saklı rapor: girdi §4'teki betik ÖNCE (yeni kök = eski kopya {TABAN_DZ}) ve SONRA (yeni kök = senin ağacın) koşulur; iki ham çıktı kanıt olarak commit edilir
   (beklenen: önce 32 iç ad + PDF'te iç ad; sonra 0 + Türkçe adlar). Kalıcı test (CI'de koşan; K4): saklı raporun 2.5.2 biçimi o koşunun ham çıktısından AYNEN; okuma
   uçlarında (/rapor, rapor.pdf, rapor.xlsx) iç ad ve 'stock-' YOK, Türkçe adlar yeni raporla AYNI eşleme tablosundan; satır sayısı ve tutarlar aynı. Eski kodda kırmızı.
3. M3: Geri Al penceresinin metni iki TZ'de — okunur ad + doğru saat + alan kişi; eski kodda kırmızı (kişi yok). Girdi §4'teki ikinci betik ÖNCE / SONRA da koşulur
   (ham çıktı kanıt). Ekran görüntüsü + komşusuyla görünüm (ders 57).
4. M4 yeni rapor: kodlu ve kodsuz iki ürünle Devir Raporu (ekran / PDF / Excel) — kodsuzda iç kimlik yok, kodlu değişmez.
5. Eşdeğerlik: Devir Raporu'nun tutar alanları ve satır sayıları {TABAN_DZ} ile aynı veride BİREBİR (görünüm turu). Mutant: M1 için 'tazelemeyi beklemeden çiz' ve M2 için
   'çeviriyi yalnız yeni raporda yap' mutantları testlerinle ÖLMELİ (tablo: mutant · öldüren test · ileti).

{DEVIR_NEDEN}
"""

ISTEM = "\n\n".join([
    ozel,
    hazirlik(AD, kod=True, taban=TABAN_DZ, taban_ne=TABAN_NE),
    KURALLAR_KULLANICI,
    kurallar(AD, kod=True, taban=TABAN_DZ, ana_yanit_dk=60),
    rapor(kod=True),
])

open(os.path.join(BURASI, f"{AD}-girdi.md"), "w", encoding="utf-8").write(GIRDI)
open(os.path.join(BURASI, f"{AD}-istem.txt"), "w", encoding="utf-8").write(ISTEM + "\n")
print("yazildi", len(GIRDI), len(ISTEM))
