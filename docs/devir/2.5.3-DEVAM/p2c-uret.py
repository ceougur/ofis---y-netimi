# 2.5.3 P2c paketi (dk-p2 Y-1: 2.5.2 ile devredilmiş dosyada açılış artığının sınırı + DÜŞÜK-3 ileti netliği) — girdi + görev metni üreticisi (13.12.2026).
# Kaynak metinler AYNEN, çapayla alınır. dk-p2 raporu yedek dalının ucundan (8a7212582) okunur.
# Kullanım (depo kökünden): python3 -I docs/devir/2.5.3-DEVAM/p2c-uret.py  → docs/devir/2.5.3-DEVAM/p2c-girdi.md, p2c-istem.txt
import os, subprocess
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ortak.py"), encoding="utf-8").read())

AD = "p2c"
TABAN_P2C = "t253-p2b"
TABAN_NE = "2.5.3 çalışma dalının kodu (t253-kucuk1) + P2 + P2b (KDV devir) — 2.5.3 sınama ağacı"
DKP2_COMMIT = "8a7212582"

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

assert subprocess.run(["git", "rev-parse", "--short=9", TABAN_P2C], capture_output=True, text=True, check=True).stdout.strip() == "5323a7d62"

L253 = "docs/devir/2.5.3-IS-LISTESI.md"
L252 = "docs/2.5.2-IS-LISTESI.md"
KARAR = [bir_satir(L252, "- S-D4A8-2 (")] + [bir_satir(L253, b) for b in ("- S-P2-ESKI-B (", "- BM-253-SORU-6 (", "- BM-253-DKP2-R (")]
for k, im in zip(KARAR, ("B + C", "2.5.2'nin taşıması geçerli", "S-P2-ESKI-B = A", "YENİDEN ÜRETİLDİ")):
    assert im in k, im

DK = git_show(DKP2_COMMIT, f"{DEVAM}/dk-p2-rapor.md")
Y1 = bolum_metin(DK, "### Y-1 (YÜKSEK)", "### DÜŞÜK-1")
D2 = bolum_metin(DK, "### DÜŞÜK-2", "### DÜŞÜK-3")
D3 = bolum_metin(DK, "### DÜŞÜK-3", "## DEVİR NEDEN DURDU")
ILETI = bolum_metin(DK, "## DEVİR NEDEN DURDU", "## NE ARA")

GIRDI = "\n".join([
    f"# P2c — 2.5.2 ile devredilmiş dosyada açılış artığının sınırı + devir iletisi netliği — GİRDİ (AYNEN; üretici {DEVAM}/p2c-uret.py)", "",
    f"## 1. Kullanıcı kararları ve ana oturumun kaydı ({L252} S-D4A8-2; {L253} S-P2-ESKI-B, BM-253-SORU-6, BM-253-DKP2-R — AYNEN)", "", "\n\n".join(KARAR), "",
    f"## 2. Dar kontrol bulgusu Y-1 (dk-p2 raporu, commit {DKP2_COMMIT}; AYNEN) — ana oturum sayıları iki saat diliminde YENİDEN ÜRETTİ (§1 son kayıt)", "", Y1, "",
    "## 3. DÜŞÜK-2 (SONRAKİ SÜRÜME — KODLAMA; yalnız Y-1 düzeltmesinin bu çiftleri BOZMAMASI için)", "", D2, "",
    "## 4. DÜŞÜK-3 (bu turda — DEVİR NEDEN DURDU kullanıcı kuralı)", "", D3, "",
    "## 5. Farkın KDV iletileri, gerçek programdan (dk-p2; AYNEN — değişmeyecek cümleler için gerileme bekçisi)", "", ILETI, "",
])

ONAY = ('Kullanıcı 2.5.3 planını 12.12.2026\'da onayladı (AYNEN: "2.5.3 planını onaylıyorum, tek isteğim mümkünse tüm ajanlarla önce düzeltme işlerini başlatman, '
        'bir birini bekleyen iş yoksa. ajan kapsamlarını özeleştirine uygun başlat"). P2 ve P2b (KDV devir) bitti ve ana oturumca doğrulandı; dar kontrolleri bir '
        'YÜKSEK bulgu (Y-1) verdi, ana oturum yeniden üretti. Bu tur YALNIZ onu ve bir ileti netliğini kapatır. Kural sorusu yok: beklenen sayılar S-P2-ESKI-B = A ve '
        'S-D4A8-2 = B\'den çıkıyor (girdi §1). Şu an başka kod ajanı ÇALIŞMIYOR; P1 (iade / taksit) ayrı dalda bekliyor — P1\'in dosyalarına (Alan) DOKUNMA.')

GOREV = f"""# Görev: P2c — 2.5.2 ile devredilmiş dosyada açılış artığının sınırı + devir iletisi netliği (2.5.3; ajan adı: p2c; PARA / KDV ÇEKİRDEĞİ; DAR KAPSAM)
Sen DestekOfis'in 2.5.3 sürümünde P2c düzeltme turunu yapan ajansın. {ONAY}

## Amaç
2.5.2 ile devredilmiş yeni yıl dosyasında, devirden önce yapılmış Ocak mahsubunun taşıdığı artık (S-P2-ESKI-B = A) bugün açılışın O YILA ait BÜTÜN dönem hücrelerinin
net toplamı olarak okunuyor; önceki yılın mahsupsuz ayının 191 hücresi (S-D4A8-2 = B ile açılışa dönem etiketiyle yazılan) artığı yiyor (girdi §2). Düzeltme sonrası
önceki yıl hücresi olan dosya (V1, V2) önceki yıl hücresi olmayanla (V0) AYNI davranır; önceki yılın mahsupsuz 191'i yerinde kalır.

## Maddeler (her biri raporun madde tablosunda)
1. ÇEKİRDEK (Y-1): açılış artığının ölçüsü düzeltilir. Dar kontrolün önerisi (girdi §2 'En küçük düzeltme önerisi'): artık, yılın ilk (devirden önce yazılmış) mahsup
   fişinde SAKLI taşıma ile sınırlanır (fişteki İndirilecek KDV − o ayın bugünkü İndirilecek KDV'si, eksiyse; açılışın eksi hücreleri üst sınır). UYARI: yalnız 'devredilen
   yılın hücreleri' ile kesmek YETMEZ — 2.5.2'nin yıl aşan S4 çifti (ör. 2025-12 −X / 2026-01 +X) iki yıla yayılır ve bozulur. Başka bir ölçü seçersen raporda gerekçesiyle
   ve aşağıdaki bütün kabul satırlarını geçtiğini göstererek. Artığın BÜTÜN okuyucuları (girdi §2'nin saydığı liste, KDV Özeti, mahsup listesi, ön izleme, yeniden mahsup,
   ikinci devrin ön denetimi) AYNI ölçüyü kullanır — tek hesap (bir yerde düzeltip ötekinde eski toplamı bırakma; `git grep` ile bütün çağıranlar).
2. İKİNCİ DEVİRİN CÜMLESİ (girdi §2 'İKİNCİ DEVİR HAKSIZ DURUR'): madde 1'den sonra V1'de ikinci devir DURMAZ. Ayrıca, İndirilecek KDV'nin ARTTIĞI ya da 'kayıt girilmeden'
   değiştiği bir ret hâlâ mümkünse iletisi gerçeği söylemeli (eksi tutar '-60,00 TL' biçiminde gösterilmez; 'kayıt girildi' yalnız kayıt girildiyse). Mümkün değilse raporda
   neden (hangi koşulda bu dal çalışır) yaz; uydurma veri kurma.
3. DÜŞÜK-3 (girdi §4; DEVİR NEDEN DURDU): K−1 artığının 'Neden' cümlesinde göreli yıl adı yerine yıl SAYISI ('2025 mahsubundan sonra girilen azalışı yalnız 2026 Aralık mahsubu
   ayrı satırla düşer' gibi); Aralık DIŞI kendi yıl azalışında cümle neden düşülmediğini söyler (mahsup azalıştan önce yapıldığı için). Değişen her cümle raporda önce → sonra.
   Öbür iletiler (girdi §5) DEĞİŞMEZ — testle bekçi.

## KABUL TABLOSU (ana oturumun hesabı — kararlardan; programın kodundan TÜRETİLMEDİ; veri girdi §2'nin S-KDVB-1 yolu, v2.5.2'nin GERÇEK koduyla devredilmiş)
- V0 (önceki yıl hücresi yok): Ocak 2027 listede Etkin; KDV Özeti Ocak Ödenecek 100,00; Geri Al → ön izleme İ −60 / ödenecek 100; yeniden mahsup 100; mizan 360 −340, 191 0.
  (Bugün de böyle — gerileme bekçisi.)
- V1 (05.12.2025 alış 50 + KDV 10, 2025'te mahsup yok): V0 ile AYNI (Etkin, 100, −60 / 100, 100, 360 −340) VE mizan 191 = +10,00 (2025'in bilinen farkı yerinde; S-D4A8-2 = B).
  İkinci devir (bugün 05.02.2028, K 31.12.2027, Ocak 2027'ye dokunmadan) KDV mahsubu yüzünden DURMAZ.
- V2 (aynı alış 400 + KDV 80): V0 ile AYNI; mizan 191 = +80,00.
- Yıl içi S4 çifti (girdi §3, s3 'ekim': açılış 191 @ 2026-10 −20 / @ 2026-12 +20, net 0): bugünkü sayılar DEĞİŞMEZ.
- Yıl aşan S4 çifti (2.5.2 ile; ör. 2025-12 −X / 2026-01 +X) olan dosya: bugünkü sayılar DEĞİŞMEZ (eksik verin varsa kur — v2.5.2'nin gerçek koduyla).
- 2.5.3'ün kendi devrinde aynı veri: ön denetim bugünkü gibi DURUR (P2'nin kuralı — değişmez).
DERS 59 TABLOSU: her satırın hangi yanlış kodda FARKLI çıktığı (bütün hücreleri netleştiren bugünkü kod; yalnız K yılı hücreleri; yalnız eksi hücreler; fiş taşımasını
sınırsız alan; artığı hiç saymayan). Aynı sayıyı veren iki yanlış yol varsa ikinci veri ekle. Bugünkü kalıcı testin 2.5.2 fikstüründe önceki yıl hücresi YOK — fikstüre V1 ve
V2 EKLENİR (ders 59).

## Beklenen (kâhin — ders 5 / 40)
Kullanıcı kararları (girdi §1) ve KABUL TABLOSU. Birbirini tutmazsa KODLAMA, raporda 'KULLANICIYA SORULMALI'. v2.5.2'nin GERÇEK kodu: `git worktree add --detach {SP}/{AD}/v252 v2.5.2`
(DİSKTE; ders 23); veri üretimi için dar kontrolün betikleri yedek dalındadır: `git show {DKP2_COMMIT}:docs/kanit/2026-12-13/dk-p2/<ad>` (ortak.mjs, s2-uret-v252.mjs, s2-ac.mjs,
s2b-ikinci-devir.mjs, s3-yil-siniri.mjs) — kalıcı teste uyarlayarak kullanabilirsin. Kâhin ↔ program karşılaştırmasını ANA OTURUM koşar.

## Alan
`server/lib/vat-carry.mjs`, `server/routes/tax.mjs`, `server/lib/devir/plan-reader.mjs`, `server/lib/devir/preflight.mjs`, `server/lib/devir/iletiler.mjs` (YALNIZ madde 1–3'ün
gerektirdiği yerler), testler `test/**` (`test/bagimsiz/**` HARİÇ — okuma da yazma da YOK) ve 2.5.2 fikstürleri (`test/fixtures/p2b-v252/` vb.; fikstür v2.5.2'nin gerçek koduyla
üretilir, elle yazılmaz). YASAK: P1'in dosyaları (`server/routes/invoices.mjs`, `server/routes/plans.mjs`, `server/routes/accounts.mjs`, `server/lib/migrations.mjs`,
`server/lib/obligation-queue.mjs`, `server/lib/obligation-input.mjs`, `server/lib/held-replay.mjs`, `server/app.mjs`), `server/lib/general-ledger.mjs` (gerekiyorsa DUR —
'BAŞ MİMAR KARARI GEREKİYOR'), `apply.mjs`, `report.mjs`, göç, `.github/**`. DÜŞÜK-1 ve DÜŞÜK-2 bu turda KODLANMAZ (SONRAKİ SÜRÜME).

## Testler ve mutantlar
- KABUL TABLOSU'nun her satırı kalıcı testte (devirli dosya v2.5.2 fikstüründen; iki saat dilimi). Değişen ileti cümleleri birebir metinle.
- MUTANTLAR (4): (a) bütün dönem hücrelerini netleştir (bugünkü kod); (b) yalnız K yılının hücreleri; (c) fiş taşımasını üst sınırsız al; (d) okuyuculardan birinde eski toplam
  (ör. yalnız ön denetimde). Ölmeyen mutant = eksik test. Tablo: mutant · öldüren test · ileti.
- DEĞİŞEN BEKLENTİ: beklentisi değişen her eski test raporda test · önce → sonra · dayanak kararı; beklentisi değişmeyecek testi kırmızıya düşürüyorsan DUR.

## Kenar durumlar
Ocak mahsubu Geri Al edilmiş hâlde gelen 2.5.2 dosyası; Ocak'tan sonra Şubat da mahsuplu; önceki yılda hem mahsupsuz ay hem yıl aşan S4 çifti; önceki yıl hücresi eksi (azalış)
olan dosya; iki önceki yıl (2024 ve 2025) hücresi; 01.01 / 31.12 tarihli belge (ders 13).

## Bölme ve süre
ANA YANIT ≤ 60 dk = madde 1 + V0 / V1 / V2 kabulü + eski kod kırmızısı + mutant (a) ve (b). Sonra madde 2, 3, kalan satırlar ve mutantlar. Toplam hedef 2–3 saat."""

ISTEM = "\n\n".join([
    GOREV,
    hazirlik(AD, kod=True, taban=TABAN_P2C, taban_ne=TABAN_NE),
    KURALLAR_KULLANICI,
    DEVIR_NEDEN,
    kurallar(AD, kod=True, taban=TABAN_P2C, ana_yanit_dk=60),
    rapor(kod=True),
])

YASAK_ADLAR = ("Opus", "Sonnet", "Haiku", "Fable", "claude-opus", "claude-sonnet")
for metin in (GIRDI, ISTEM):
    for y in YASAK_ADLAR:
        assert y not in metin, y
for y in ("IS-LISTESI-KAYIT", "p2b-istem", "p2-istem", "p1-istem", "BM-253-EFOR-P2", "dk-p2-istem"):
    assert y not in ISTEM, y
assert "BM-253-EFOR-P2" not in GIRDI

open(f"{DEVAM}/{AD}-girdi.md", "w", encoding="utf-8").write(GIRDI)
open(f"{DEVAM}/{AD}-istem.txt", "w", encoding="utf-8").write(ISTEM)
print(f"{DEVAM}/{AD}-girdi.md", len(GIRDI))
print(f"{DEVAM}/{AD}-istem.txt", len(ISTEM))
