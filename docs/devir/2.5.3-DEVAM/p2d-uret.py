# 2.5.3 P2d paketi (dk-p2c Y-1c gerilemesi + Y-1 kalıntısı E2: açılış artığının ölçüsü) — girdi + görev metni üreticisi (13.12.2026).
# Kaynak metinler AYNEN, çapayla alınır. dk-p2c raporu yedek dalının ucundan (bc07723e1) okunur.
# Kullanım (depo kökünden): python3 -I docs/devir/2.5.3-DEVAM/p2d-uret.py  → docs/devir/2.5.3-DEVAM/p2d-girdi.md, p2d-istem.txt
import os, subprocess
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ortak.py"), encoding="utf-8").read())

AD = "p2d"
TABAN_P2D = "t253-p2c"
TABAN_NE = "2.5.3 çalışma dalının kodu (t253-kucuk1) + P2 + P2b + P2c (KDV devir) — 2.5.3 sınama ağacı"
DKP2C_COMMIT = "bc07723e1"

def git_show(c, yol):
    return subprocess.run(["git", "show", f"{c}:{yol}"], capture_output=True, text=True, check=True).stdout

def bir_satir(yol, bas):
    L = open(yol, encoding="utf-8").read().split("\n")
    bul = [s for s in L if s.startswith(bas)]
    assert len(bul) == 1, (yol, bas, len(bul))
    return bul[0]

def bolum_metin(metin, bas, bitis_bas):
    L = metin.split("\n")
    i = [k for k, s in enumerate(L) if s.startswith(bas)]
    assert len(i) == 1, (bas, len(i))
    i = i[0]
    j = next(k for k in range(i + 1, len(L)) if L[k].startswith(bitis_bas))
    return "\n".join(L[i:j]).rstrip()

assert subprocess.run(["git", "rev-parse", "--short=9", TABAN_P2D], capture_output=True, text=True, check=True).stdout.strip() == "81a708429"

L253 = "docs/devir/2.5.3-IS-LISTESI.md"
L252 = "docs/2.5.2-IS-LISTESI.md"
KARAR = [bir_satir(L252, "- S-D4A8-2 (")] + [bir_satir(L253, b) for b in ("- S-P2-ESKI-B (", "- BM-253-SORU-6 (", "- BM-253-DKP2-R (", "- BM-253-P2C-R (", "- BM-253-DKP2C-R (")]
for k, im in zip(KARAR, ("B + C", "2.5.2'nin taşıması geçerli", "S-P2-ESKI-B = A", "YENİDEN ÜRETİLDİ", "ÖLÇÜ — BAŞ MİMAR KARARI", "Y-1c YÜKSEK, GERİLEME")):
    assert im in k, im

DK = git_show(DKP2C_COMMIT, f"{DEVAM}/dk-p2c-rapor.md")
Y1C = bolum_metin(DK, "### Y-1c (YÜKSEK", "### Y-1 KALINTISI")
E2 = bolum_metin(DK, "### Y-1 KALINTISI", "## NE ARA")
NEARA = bolum_metin(DK, "## NE ARA", "## BAŞ MİMAR YORUMLARI")

GIRDI = "\n".join([
    f"# P2d — açılış artığının ölçüsü (dk-p2c Y-1c gerilemesi + Y-1 kalıntısı) — GİRDİ (AYNEN; üretici {DEVAM}/p2d-uret.py)", "",
    f"## 1. Kullanıcı kararları ve ana oturumun kayıtları ({L252} S-D4A8-2; {L253} S-P2-ESKI-B, BM-253-SORU-6, BM-253-DKP2-R, BM-253-P2C-R, BM-253-DKP2C-R — AYNEN)", "",
    "\n\n".join(KARAR), "",
    f"## 2. Dar kontrol bulgusu Y-1c (dk-p2c raporu, commit {DKP2C_COMMIT}; AYNEN) — ana oturum C1'i iki saat diliminde YENİDEN ÜRETTİ (§1 son kayıt)", "", Y1C, "",
    "## 3. Y-1 kalıntısı E2 (aynı rapor; AYNEN)", "", E2, "",
    "## 4. Dar kontrolün NE ARA dökümü (aynı rapor; AYNEN — iyileşen ve değişmemesi gereken durumlar için gerileme bekçisi)", "", NEARA, "",
])

ONAY = ('Kullanıcı 2.5.3 planını 12.12.2026\'da onayladı (AYNEN: "2.5.3 planını onaylıyorum, tek isteğim mümkünse tüm ajanlarla önce düzeltme işlerini başlatman, '
        'bir birini bekleyen iş yoksa. ajan kapsamlarını özeleştirine uygun başlat"). P2, P2b, P2c (KDV devir) bitti; P2c\'nin dar kontrolü bir GERİLEME (Y-1c) ve bir kalıntı (E2) '
        'buldu, ana oturum Y-1c\'yi iki saat diliminde yeniden üretti. Bu tur YALNIZ açılış artığının ölçüsünü düzeltir. Kural sorusu yok: beklenen sayılar S-D4A8-2 = B ve '
        'S-P2-ESKI-B = A\'dan çıkıyor (girdi §1). Şu an başka kod ajanı ÇALIŞMIYOR; P1 (iade / taksit) ayrı dalda bekliyor — P1\'in dosyalarına (Alan) DOKUNMA.')

GOREV = f"""# Görev: P2d — açılış artığının ölçüsü (2.5.3; ajan adı: p2d; PARA / KDV ÇEKİRDEĞİ; DAR KAPSAM)
Sen DestekOfis'in 2.5.3 sürümünde P2d düzeltme turunu yapan ajansın. {ONAY}

## Amaç
Açılışın dönem etiketli 191 hücrelerinden 'açılış artığı' (yeni yılın ilk mahsubunda ayrı satırla düşülen, devredilen yılın mahsubundan SONRA girilmiş azalış — S4) okunur.
P2c'nin ölçüsü önceki yıl hücrelerini dönem sırasıyla eşliyor; önceki yılın MAHSUPSUZ ayındaki eksi hücre kendinden önceki mahsupsuz artıyla netleşmiyor ve artığa sayılıyor
(girdi §2: 2.5.3'ün kendi devrinde net SIFIR önceki yıl hareketinden 20 TL sahte KDV borcu; 2.5.2 verisinde ikinci devir haksız duruyor). İLKE (S-D4A8-2 = B): önceki yılların
mahsupsuz aylarının hareketi, işareti ne olursa olsun, artığa GİRMEZ ve 191'de yerinde kalır; artığa yalnız mahsuptan sonra girilen azalış girer (yıl aşan S4 çifti dahil).

## Maddeler (her biri raporun madde tablosunda)
1. ÇEKİRDEK: ölçü düzeltilir. Dar kontrolün önerisi (girdi §2 'En küçük düzeltme önerisi'): devredilen yılın artı hücreleri önce kendinden önceki EN YAKIN eksiyle eşleşir
   (yıl aşan S4 çiftinin ikinci yarısı; kısmi tutarda kalan taraf sürer); kalan daha eski yıl hücreleri sıradan bağımsız TEK blok olarak netleşir; blok net artıysa atılır.
   Başka bir ölçü seçersen raporda gerekçesiyle ve aşağıdaki BÜTÜN kabul satırlarını geçtiğini göstererek. Eşlemeden sonra NET EKSİ kalan eski yıl bloğu: önce bunun programın
   API'siyle (gerçek kayıt girerek) üretilip üretilemediğini dene. Üretilebiliyorsa ve 2.5.3'ün kendi devrinde devirli ≠ devirsiz çıkıyorsa o dalın davranışını KODLAMA — raporda
   'KULLANICIYA SORULMALI' (iki seçenek, sayılarla; ders 43); P2c'nin bugünkü davranışı o dalda kalır. Üretilemiyorsa nedenini yaz.
   Artığın BÜTÜN okuyucuları (mahsup listesi, ön izleme, yazım, KDV Özeti, yeniden mahsup, ikinci devrin ön denetimi / plan okuyucu) AYNI işlevi kullanır — tek hesap (`git grep` ile).
2. İKİNCİ DEVRİN CÜMLESİ: madde 1'den sonra E1 ve E2'de ikinci devir DURMAZ. 'Kayıt girildi' diyen cümle yalnız gerçekten kayıt girildiğinde çıkabilir — bu turun verilerinden
   herhangi birinde kayıt girilmeden bu cümle çıkıyorsa DUR, raporda yaz.

## KABUL TABLOSU (ana oturumun hesabı — kararlardan ve devirsiz eşten; programın kodundan TÜRETİLMEDİ)
2.5.3'ÜN KENDİ DEVRİ (veri bu kodun API'siyle; devir 05.02.2027, K 31.12.2026; ölçüt: devirli dosyada Ocak 2027 mahsubu ve mizan 191 / 360 = devirsiz eşin — KAYNAK dosyada Ocak 2027
mahsubu — sayısı; girdi §2'nin betiği uret-c.mjs):
- C0 (önceki yıl yok): Ocak ödenecek 40; 191 0; 360 −340. (Bugün de böyle — bekçi.)
- C1 (2.4.x'ten güncellenmiş dosya, kural geçiş günü 31.12.2025; 05.11.2025 alış 100 + KDV 20, 05.12.2025 o alışın eski yönlü iadesi; 2025 mahsupsuz): Ocak ödenecek 40 (İ 0);
  191 0; 360 −340; KDV Özeti'nde 'Önceki Dönem İndirilecek KDV Azalışı' satırı YOK. (Bugün 60 / 191 +20 — GERİLEME.)
- C2 (05.12.2025 alış 50 + KDV 10, 2025 mahsupsuz): Ocak ödenecek 40; 191 +10; 360 −340. (Bugün de böyle — bekçi.)
- C3 (ek veri — ders 59; sen kur): C1'in sırası TERS (önce eski yönlü iade doğuran ay, sonra artı) ve iki önceki yıl (2024 alış + 2025 eski yönlü iadesi) — devirli = devirsiz.
- Ayrıca kanıt betiği (kalıcı teste girmez; `docs/kanit/2026-12-13/p2d/`): en az 20 tohumlu rastgele önceki yıl dizisi (alış / eski yönlü iade / satış / mahsupsuz ve mahsuplu ay
  karışık; devredilen yılın bütün dolu ayları mahsuplu, ön denetim durmasın), her tohumda Ocak ödenecek ve mizan 191 / 360 devirli = devirsiz; duran devir sayılır ve nedeni yazılır.
2.5.2 İLE DEVREDİLMİŞ DOSYA (veri v2.5.2'nin GERÇEK koduyla; girdi §2 / §3'ün betikleri):
- V0, V1, V2, V3, V4 (bugünkü fikstür test/fixtures/p2c-v252/): bugünkü kalıcı testin bütün beklentileri DEĞİŞMEZ (Etkin, 100, −60 / 100, yeniden mahsup 100; V1 191 +10, V2 191 +80).
- E1 (girdi §2: açılış 191 @ 2025-11 +20 / @ 2025-12 −20 / @ 2026-12 −60): Ocak 2027 listede Etkin; KDV Özeti Ocak ödenecek 100; Geri Al → ön izleme İ −60 / ödenecek 100;
  yeniden mahsup 100; mizan 191 0 (+20 −20), 360 −340; ikinci devir (bugün 05.02.2028, K 31.12.2027) KDV yüzünden DURMAZ.
- E2 (girdi §3: açılış 2025-10 −10 / 2025-11 +10 / 2026-01 +10 / 2026-12 −60): Ocak Etkin; ödenecek 100; Geri Al → ön izleme 100; yeniden mahsup 100; 191 +10 yerinde
  (2025-11'in mahsupsuz artısı); ikinci devir DURMAZ.
- E3, E5 (girdi §4): dar kontrolün bulduğu bugünkü (iyileşmiş) sayılar DEĞİŞMEZ.
FİKSTÜR: E1 ve E2 v2.5.2'nin gerçek koduyla test/fixtures/p2c-v252/ yanına üretilir (üretici aynı klasördeki uret.mjs.txt'e eklenir); C1 / C3 kalıcı testte bu kodun API'siyle kurulur.
DERS 59 TABLOSU: her satırın hangi yanlış kodda FARKLI çıktığı — (i) P2c'nin bugünkü sıralı eşlemesi; (ii) bütün hücreleri netleştiren P2b ölçüsü; (iii) yalnız devredilen yılın
hücreleri; (iv) eski yıl bloğunu net eksideyse de atan; (v) yıl aşan eşlemeyi 'en yakın' değil 'ilk' eksiyle yapan. Aynı sayıyı veren iki yanlış yol varsa veri ekle.

## Beklenen (kâhin — ders 5 / 40)
Kullanıcı kararları (girdi §1), devirsiz eş (aynı kodun KAYNAK dosyası) ve KABUL TABLOSU. Birbirini tutmazsa KODLAMA, raporda 'KULLANICIYA SORULMALI'. v2.5.2'nin GERÇEK kodu:
`git worktree add --detach {SP}/{AD}/v252 v2.5.2` (DİSKTE; ders 23); veri üretimi için dar kontrolün betikleri yedek dalındadır: `git show {DKP2C_COMMIT}:docs/kanit/2026-12-13/dk-p2c/<ad>`
(ortak.mjs, ortak-dkp2.mjs, uret-v252.mjs, ac.mjs, ikinci-devir.mjs, uret-c.mjs) — kalıcı teste uyarlayarak kullanabilirsin. Kâhin ↔ program karşılaştırmasını ANA OTURUM koşar.

## Alan
`server/lib/vat-carry.mjs`, `server/routes/tax.mjs`, `server/lib/devir/plan-reader.mjs`, `server/lib/devir/preflight.mjs` (YALNIZ madde 1–2'nin gerektirdiği yerler), testler `test/**`
(`test/bagimsiz/**` HARİÇ — okuma da yazma da YOK) ve fikstür `test/fixtures/p2c-v252/` (v2.5.2'nin gerçek koduyla üretilir, elle yazılmaz). YASAK: P1'in dosyaları
(`server/routes/invoices.mjs`, `server/routes/plans.mjs`, `server/routes/accounts.mjs`, `server/lib/migrations.mjs`, `server/lib/obligation-queue.mjs`, `server/lib/obligation-input.mjs`,
`server/lib/held-replay.mjs`, `server/app.mjs`), `server/lib/general-ledger.mjs` (gerekiyorsa DUR — 'BAŞ MİMAR KARARI GEREKİYOR'), `apply.mjs`, `report.mjs`, göç, `.github/**`,
ileti METİNLERİ (P2c'nin cümleleri bu turda DEĞİŞMEZ; eksi tutar biçimi SONRAKİ SÜRÜME).

## Testler ve mutantlar
- KABUL TABLOSU'nun her satırı (C0–C3, V0–V4, E1, E2, E3, E5) kalıcı testte; iki saat dilimi.
- MUTANTLAR (5): ders 59 tablosunun (i)–(v) yolları. Ölmeyen mutant = eksik test. Tablo: mutant · öldüren test · ileti.
- DEĞİŞEN BEKLENTİ: P2c'nin kalıcı testindeki 'önceki yıl eksisi tek başına → artığa girer' beklentisi (dar kontrol: Y-1c'nin mekanizmasını sabitliyor) ve beklentisi değişen her
  eski test raporda test · önce → sonra · dayanak kararı; beklentisi değişmeyecek testi kırmızıya düşürüyorsan DUR.

## Kenar durumlar
Ocak mahsubu Geri Al edilmiş hâlde gelen 2.5.2 dosyası; Ocak'tan sonra Şubat da mahsuplu; aynı ayda hem artı hem eksi hücre (tek hücre net mi?); kısmi tutarlı yıl aşan çift
(−30 / +10); 01.01 / 31.12 tarihli belge (ders 13).

## Bölme ve süre
ANA YANIT ≤ 60 dk = madde 1 + C0 / C1 / C2 / E1 / E2 kabulü + V0–V4 bekçisi + eski kod (t253-p2c) kırmızısı + mutant (i) ve (ii). Sonra C3, rastgele kanıt betiği, madde 2,
kalan mutantlar. Toplam hedef 1,5–2 saat."""

ISTEM = "\n\n".join([
    GOREV,
    hazirlik(AD, kod=True, taban=TABAN_P2D, taban_ne=TABAN_NE),
    KURALLAR_KULLANICI,
    DEVIR_NEDEN,
    kurallar(AD, kod=True, taban=TABAN_P2D, ana_yanit_dk=60),
    rapor(kod=True),
])

YASAK_ADLAR = ("Opus", "Sonnet", "Haiku", "Fable", "claude-opus", "claude-sonnet")
for metin in (GIRDI, ISTEM):
    for y in YASAK_ADLAR:
        assert y not in metin, y
for y in ("IS-LISTESI-KAYIT", "p2c-istem", "p2b-istem", "p2-istem", "p1-istem", "BM-253-EFOR-P2", "dk-p2c-istem", "dk-p2-istem"):
    assert y not in ISTEM, y
assert "BM-253-EFOR-P2" not in GIRDI

open(f"{DEVAM}/{AD}-girdi.md", "w", encoding="utf-8").write(GIRDI)
open(f"{DEVAM}/{AD}-istem.txt", "w", encoding="utf-8").write(ISTEM)
print(f"{DEVAM}/{AD}-girdi.md", len(GIRDI))
print(f"{DEVAM}/{AD}-istem.txt", len(ISTEM))
