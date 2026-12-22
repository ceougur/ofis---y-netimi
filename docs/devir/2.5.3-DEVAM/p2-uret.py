# 2.5.3 P2 paketi (KDV devir ön denetimi ve iletileri) — girdi + görev metni üreticisi (12.12.2026).
# Kaynak metinler AYNEN, çapayla (satır numarası kaymasına karşı) ve sayı denetimiyle alınır. KB-2 raporu KB-2'nin son commit'inden (974436858) okunur.
# Kullanım (depo kökünden): python3 -I docs/devir/2.5.3-DEVAM/p2-uret.py  → docs/devir/2.5.3-DEVAM/p2-girdi.md, p2-istem.txt
# Ön koşul: docs/devir/2.5.3-DEVAM/p2-surucu.md (ana oturumun d3e muhasebe sürücüsü koşusundan P2'ye ayırdığı kâhin ↔ program farkları) var.
import os, re, subprocess
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ortak.py"), encoding="utf-8").read())

AD = "p2"
TABAN_P2 = "t253-d3e"
TABAN_NE = ("2.5.2 + Dalga 0 (P0, P3a, P4b, P00) + DZ1 + KB-1 + H1 + KB-2 muhasebe / devir kâhini (bakım 20) ve muhasebe sürücüsü bakımı 9 — "
            "2.5.3 sınama ağacı")
KB2_COMMIT = "974436858"
KUSKU_COMMIT = "9c7ccb1ff"

def satirlar(yol):
    return open(yol, encoding="utf-8").read().split("\n")

def bir_satir(yol, bas):
    L = satirlar(yol)
    bul = [s for s in L if s.startswith(bas)]
    assert len(bul) == 1, (yol, bas, len(bul))
    return bul[0]

def aralik(yol, a, b, ilk_bas, son_bas=None):
    L = satirlar(yol)
    assert L[a - 1].startswith(ilk_bas), (yol, a, L[a - 1][:80])
    if son_bas is not None:
        assert L[b - 1].startswith(son_bas), (yol, b, L[b - 1][:80])
    return "\n".join(L[a - 1:b])

def liste_satiri(L, n, bas="- "):
    s = L[n - 1]
    assert s.startswith(bas), (n, s[:60])
    return s

def bolum_metin(metin, bas, bitis_bas):
    L = metin.split("\n")
    i = [k for k, s in enumerate(L) if s.startswith(bas)]
    assert len(i) == 1, (bas, len(i))
    i = i[0]
    j = next(k for k in range(i + 1, len(L)) if L[k].startswith(bitis_bas))
    return "\n".join(L[i:j]).rstrip()

L253 = "docs/devir/2.5.3-IS-LISTESI.md"
L252 = "docs/2.5.2-IS-LISTESI.md"
C7B = "docs/devir/2.5.0-DEVAM/c7b-istem.txt"
SURUCU = f"{DEVAM}/p2-surucu.md"
assert os.path.exists(SURUCU), SURUCU

C0 = aralik(PLAN, 182, 190, "### C.0 Her pakette ortak kurallar", "  kodundan ya da kodu görmeyen kâhinden.")
P2B = aralik(PLAN, 266, 276, "**P2 — KDV devir ön denetimi ve iletileri**", "- Bağımlılık: KB-2.")
CAKISMA = aralik(PLAN, 347, 360, "### Çakışma tablosu", "| kâhin dizinleri")
PLAN_SATIR = "\n".join([
    aralik(PLAN, 46, 48, "### B.1 Para / defter / KDV (P)", "|---"),
    aralik(PLAN, 58, 61, "| 243 |", "| 251 |"), "",
    aralik(PLAN, 79, 81, "### B.3 Görünüm / UX (G)", "|---"),
    aralik(PLAN, 95, 95, "| 208 |"),
    aralik(PLAN, 104, 105, "| 241 |", "| 244 |"), "",
    aralik(PLAN, 124, 126, "### B.5 Test düzeni / iç iş (T)", "|---"),
    aralik(PLAN, 145, 146, "| 191 |", "| 192 |"),
    aralik(PLAN, 153, 155, "| 242 |", "| 246 |"),
])

L2 = satirlar(L252)
B_SIRA = [251, 249, 250, 243, 241, 244, 215, 242, 245, 246, 191, 192, 208]
CD_SIRA = [365, 368, 369, 370, 637, 652, 655, 656, 657, 658, 660, 869]
B_METIN = "\n\n".join(f"### B {n}\n{liste_satiri(L2, n)}" for n in B_SIRA)
CD_METIN = "\n\n".join(f"### Satır {n}\n{liste_satiri(L2, n)}" for n in CD_SIRA)
for n, im in ((365, "S-DKSON-1"), (368, "S-O1K-1"), (369, "S-DKDUZ-1"), (370, "S-KDVB-1"), (637, "BM-DKSON-R"), (652, "BM-SON-O1-R"),
              (655, "BM-DKDUZ-R"), (656, "BM-SORU-33"), (657, "BM-SORU-34"), (658, "BM-KDVB-YU"), (660, "BM-SORU-35"), (869, "BM-SORU-46")):
    assert im in liste_satiri(L2, n)[:120], (n, im)
assert "mahsup-ayirimi" in liste_satiri(L2, 191) and "S-KDVB-1" in liste_satiri(L2, 251) and "(D-2)" in liste_satiri(L2, 215)

S4 = "\n\n".join([aralik(C7B, 36, 36, "- [ATANMAMIŞ-S4 (EK-1 S4"), aralik(C7B, 47, 47, "6. **S4 = A ('Girildiği ayın mahsubunda'")])

KB2C = bir_satir(L253, "- KB2-1…6 (")
SORU1 = bir_satir(L253, "- BM-253-SORU-1 (")
KB2R = bir_satir(L253, "- BM-253-KB2-R (")
P2OKU = bir_satir(L253, "- BM-253-P2-OKU (")

KB2_RAPOR = subprocess.run(["git", "show", f"{KB2_COMMIT}:docs/devir/2.5.3-DEVAM/kb2-rapor.md"], capture_output=True, text=True, check=True).stdout
KB2_MADDE = bolum_metin(KB2_RAPOR, "## Madde madde yorum", "## SÜRÜCÜ İÇİN")
KB2_SURUCU = bolum_metin(KB2_RAPOR, "## SÜRÜCÜ İÇİN", "## SUS'tan ÇIKAN")
KB2_SORU = bolum_metin(KB2_RAPOR, "## KULLANICIYA SORULMALI", "## BAŞ MİMAR KARARI GEREKİYOR")
SURUCU_METIN = "\n".join(("##" + s) if s.startswith("#") else s for s in open(SURUCU, encoding="utf-8").read().strip().split("\n"))

TEMIZLIK = "\n".join([
    "- docs/devir/2.5.2-DEVAM/d4a5-rapor.md satır 157: " + aralik("docs/devir/2.5.2-DEVAM/d4a5-rapor.md", 157, 157, "8. `routes/devir.mjs` UNWRITTEN_MONEY"),
    "- docs/devir/2.5.2-DEVAM/d4a6-rapor.md satır 326 (§19): " + aralik("docs/devir/2.5.2-DEVAM/d4a6-rapor.md", 326, 326, "- `server/routes/devir.mjs` `UNWRITTEN_MONEY`"),
    "- docs/devir/2.5.2-DEVAM/ktapos2-rapor.md satır 338 (§23): " + aralik("docs/devir/2.5.2-DEVAM/ktapos2-rapor.md", 338, 338, "- `iletiler.mjs` kullanılmayan POS_KISMI_NEDEN"),
])

GIRDI = "\n".join([
    f"# P2 — KDV devir ön denetimi ve iletileri — GİRDİ (AYNEN; üretici {DEVAM}/p2-uret.py)", "",
    f"## 1. Planın ortak kuralları (C.0) — {PLAN} satır 182–190", "", C0, "",
    f"## 2. Planın P2 bölümü — {PLAN} satır 266–276", "", P2B, "",
    f"## 3. Planın B tablolarındaki P2 satırları (başlıklarıyla)", "", PLAN_SATIR, "",
    f"## 4. Maddelerin — {L252} B bölümü (satır numarasıyla, AYNEN)", "", B_METIN, "",
    f"## 5. İlgili soru / karar kayıtları — {L252} C ve D bölümleri (satır numarasıyla, AYNEN; KULLANICI KARARLARI senin dayanağın)", "", CD_METIN, "",
    f"## 6. S4 kararı (yıl içi taşıma; 2.5.0 — {C7B} satır 36 ve 47, AYNEN)", "", S4, "",
    f"## 7. 2.5.3 kararları — {L253} C ve D (AYNEN): KB2-1…6 soruları, yanıtları (BM-253-SORU-1), KB-2 doğrulaması ve BAŞ MİMAR OKUMASI (BM-253-P2-OKU)", "",
    KB2C, "", SORU1, "", KB2R, "", P2OKU, "",
    f"## 8. KB-2 raporundan (commit {KB2_COMMIT}, docs/devir/2.5.3-DEVAM/kb2-rapor.md; AYNEN) — kâhinin karar okuması (MODEL KODU DEĞİL)", "",
    KB2_MADDE, "", KB2_SURUCU, "", KB2_SORU, "",
    f"## 9. Kâhin ↔ program farkları — ana oturumun muhasebe sürücüsü özeti ({SURUCU}, AYNEN; başlık düzeyleri iki alta indirildi; P2'nin kabul hedefi)", "", SURUCU_METIN, "",
    "## 10. Temizlik maddelerinin kaynakları (AYNEN)", "", TEMIZLIK, "",
    f"## 11. Çakışma tablosu — {PLAN} satır 347–360 (bilgi için; başka paketin dosyasına dokunma)", "", CAKISMA, "",
])

ONAY_P2 = ('Kullanıcı 2.5.3 planını 12.12.2026\'da onayladı (AYNEN: "2.5.3 planını onaylıyorum, tek isteğim mümkünse tüm ajanlarla önce düzeltme '
           'işlerini başlatman, bir birini bekleyen iş yoksa. ajan kapsamlarını özeleştirine uygun başlat"). Plan soruları 11.12.2026\'da önerilerle '
           'yanıtlı (girdi §5 satır 869, BM-SORU-46); KDV / devir kural soruları KB2-1…6 12.12.2026 07:57 UTC\'de ÖNERİYLE yanıtlandı (girdi §7, '
           'BM-253-SORU-1, AYNEN: "hepsinde önerin"). P2\'nin ön koşulu KB-2 tabanında birleşik ' f'({TABAN_P2}). Aynı anda koşan P1 (iade / taksit: '
           'faturalar, göç, arşiv faturaları, taksit planları, mutabakat motoru) ve KB-2b (kâhin dizini) senin dosyalarına dokunmaz — başka paketin '
           'alanına (girdi §11) GİRME.')

GOREV = f"""# Görev: P2 — KDV devir ön denetimi ve iletileri (2.5.3 çekirdek; ajan adı: p2; PARA / KDV ÇEKİRDEĞİ)
Sen DestekOfis'in 2.5.3 sürümünde P2 paketini yapan düzeltme ajanısın. {ONAY_P2}

## Amaç (girdi §2, §4; kullanıcı kararları §5–§7; BAŞ MİMAR OKUMASI girdi §7 BM-253-P2-OKU — AYNEN uygula)
Devredilen yılın (K) mahsuptan sonra azalan İndirilecek KDV'si HER durumda devri durdurur — 'yeni yıl mahsubu karşıladı' istisnası kalkar
(S-KDVB-1 = A, B 251; B 249 / 250 / 243 aynı kökle kapanır). Yıl sınırında taşıma yok: K'nin azalışı K+1'in mahsubuna katılmaz (KB2-1 = A);
önceki yılın (K−1) düşülmemiş azalışını YALNIZ K'nin Aralık mahsubu AYRI satırla düşer (KB2-5 = A, S-O1K-1 = A). İleti azalışın ayını, TAM tutarını
ve geri alınan her ayın yeniden mahsubunu sırayla söyler; KDV Mahsup Fişi listesi ön denetimle AYNI hesabı gösterir (B 241); devirli = devirsiz.
YIL İÇİ taşıma (S4 = A — girdi §6) DEĞİŞMEZ. KDV Özeti aynı hesabı kullanıyorsa yıl sınırındaki değişiklik orada da görünür — raporda önce → sonra.

## Maddeler (her biri raporun madde tablosunda)
1. ÇEKİRDEK (ANA YANIT — B 251 / 249 / 250 / 243; KB2-1 = A, KB2-5 = A, S-O1K-1 = A): (a) ön denetimdeki karşılama terimi (K'den sonraki ayların
   mahsuptan sonraki artışını azalışı 'karşıladı' sayan) kalkar; (b) yıl aşan taşıma kalkar — K'nin artığı K+1'e, K−1'in artığı K'nin Aralık dışı
   aylarına geçmez (BM-253-P2-OKU (1)); (c) K'nin Aralık mahsubu K−1'in düşülmemiş artığını AYRI satırla düşer (dönem etiketi = azalışın ayı) — yeni yıl
   açılışında dönem etiketi başına 191 artığı kalmaz (girdi §9 s200 / s202e4); (d) ret: ay listesi = azalışın ayı (K−1'de de — s200 ["2025-12"]),
   tutar = azalışın TAM tutarı (B 243: 60,00 TL; 40 değil), adımlar BM-253-P2-OKU (2) ve B 215 D-2 gibi; K'nin Aralık mahsubu yoksa 'Aralık mahsubunu
   yapın' ve Aralık hareketi olmasa da Aralık mahsubu yapılabilir (KB2-5 = A; bugün yapılamıyorsa izin ver — DOĞRULANMADI, önce koddan bak).
2. B 241 — KDV Mahsup Fişi listesi: 'Mahsuptan Sonra Değişti' YENİDEN YAPILACAK mahsubun satırında (BM-253-P2-OKU (9)); ön denetimle TEK hesap (iki
   ayrı formül YOK — testle göster: aynı veride liste ↔ ret iletisi aynı ayları söyler). Ekran görüntüsü + ders 57.
3. B 215 D-2 — adımlar geri alınan her ayın yeniden mahsubunu sırayla söyler (adımlar uygulanınca ikinci bir durdurma çıkmaz — testle).
4. B 244 — Devri Yenile'de Bitir ön denetimde durunca her nedenin 'ne yapmalı' adımı Devri Yenile bağlamında ('Düzeltme oturumunda … sonra Bitir'e
   yeniden basın'); DEVİR NEDEN DURDU kuralı; değişen cümleler raporda önce → sonra.
5. TESTLER: B 242 (aynı ayda Hesaplanan değişimi + karşılanmamış azalış — tek satırda ikisi; kalıcı test), B 245 (sonraki ayın kendi mahsubundan sonra
   artışı azalışı KARŞILAMAZ — kabul testi; ders 59: koşulsuz karşılama sayan kodda kırmızı).
6. B 246 (i) — Devri Yenile'nin Bitir'inde ikinci istisna: koddan değerlendir; yalnız testle yeniden üretilirse düzelt, değilse DOĞRULANMADI.
7. TEMİZLİK (girdi §10): 191 (b) / 192 (a) — devir yolundaki yazılmayan para adları listesinde kullanılmayan "mahsup-ayirimi" anahtarı (`git grep` ile
   kullanılmadığını göster; ikisi aynı anahtarsa tek silme ikisini kapatır); 208 — `iletiler.mjs`'te kullanılmayan üç neden cümlesi (`git grep` ile
   göster). Başka temizlik YOK.
8. ESKİ VERİ (BM-253-P2-OKU (6)): (a) devirden önceki 2.5.2 dosyası — kalıcı test; (b) 2.5.2 ile ZATEN devredilmiş dosya — ÖLÇ (önce → sonra),
   raporun EN BAŞINA yaz; kural seçimi gerekiyorsa 'KULLANICIYA SORULMALI' (seçenekler (6)'daki gibi); (b)'ye özel kod YAZMA.
9. BEKÇİ (BM-253-P2-OKU (7)): K−1'de YIL İÇİNDE düşülmüş azalış sonraki devri DURDURMAZ — kalıcı test (devirli ve devirsiz).

## YANITI BEKLENEN DALLAR — KODLAMA
KB2-2 (K−2 ve öncesi — BM-253-P2-OKU (3)) ve 8 (b): bugünkü davranış AYNEN korunur. Rapora 'KB2-2 YANITI BEKLİYOR' ve 'ESKİ VERİ (b)' tabloları:
dal · bugünkü davranış (örnek sayıyla) · her okumada / seçenekte ne değişir · kodda nereye dokunulacağı (P2b). KB2-4 ve KB2-6 P2'de DEĞİL.
Çekirdeğin kalan kısmı bu dalları etkiliyorsa DUR ve raporda yaz.

## Beklenen (kâhin — ders 5 / 40; birbirini tutmazsa KODLAMA, raporda 'KULLANICIYA SORULMALI')
(a) Kullanıcı kararları (girdi §5–§7) ve S4 (§6); (b) kâhinin değerleri — girdi §9 (kâhin kodu görmeden yalnız kararlardan ELLE hesapladı; kâhin
MODELİNİ okuma): §9'un '2. Senaryolar' bölümündeki her 'Kâhin' satırı senin kabul hedefin (düzeltmeden sonra program değeri kâhin değerine eşit);
'3.' bölümündeki komşu sınıflar AYNI kalır; '4.' bölümü ana oturumun bakım 21 karşılaştırmasına (yine de kararla uyumlu yaz); (c) ana oturumun elle hesabı — aşağıdaki KABUL TABLOSU;
(d) v2.5.2'nin GERÇEK kodu (eski kod kırmızısı + ESKİ VERİ ölçümü): `git worktree add --detach {SP}/{AD}/v252 v2.5.2` (DİSKTE; ders 23).
Kâhin ↔ program karşılaştırmasını ve muhasebe sürücüsünü ANA OTURUM koşar.

KABUL TABLOSU (ana oturumun elle hesabı — kararlardan; programın kodundan TÜRETİLMEDİ). Ortak veri: Kasım 2026 satış 1.000 + KDV 200 ve Kasım mahsubu
(ödenecek 200); Aralık 2026 satış 500 + 100, alış A1 (gider) 300 + 60, Aralık mahsubu (ödenecek 40); Ocak 2027 satış 200 + 40; devir K = 31.12.2026,
devir günü 05.02.2027, 'Borç ve Alacakları Aktar'. 'Dört adım' = Ocak Geri Al → Aralık Geri Al → Aralık yeniden mahsup → Ocak yeniden mahsup → Ön İzleme.
- X = 80 (Ocak mahsubu (ödenecek 40) → SONRA A1 iptal + 20.01 alış 400 + 80): d1 RET, ay listesi ["2026-12"], ileti azalış 60,00 TL; dört adım
  (Aralık yeniden ödenecek 100; Ocak yeniden Hesaplanan 40, İndirilecek 80 → devreden 40, ödenecek 0) → d2 GEÇER; yeni yılda 360 −300, 190 +40, 191 0
  (devirli = devirsiz). [= girdi §9 s198a1; 2.5.2: d1 GEÇİYOR]
- X = 20 (alış 100 + 20): d1 RET ["2026-12"], ileti azalış 60,00 TL (2.5.2: '60,00 TL iken 20,00 TL oldu (40,00 TL azaldı)' — B 243); dört adımdan
  sonra Ocak ödenecek 20; 360 −320, 190 0, 191 0. [= s198a2]
- Y (A1 iptal Aralık mahsubundan SONRA, Ocak mahsubundan ÖNCE; sonra Ocak mahsubu): Ocak mahsubu ödenecek 40 (Aralık'ın 60'ını DÜŞMEZ — KB2-1 = A;
  2.5.2'de 100); d1 RET ["2026-12"]; d1 anında 191 −60 (dönem 2026-12), 360 −280; dört adım (Aralık 100, Ocak 40) → d2 GEÇER. Y = 0: 360 −340, 191 0.
  Y = 20 (devirden SONRA — devirsiz eşte aynı noktada — 20.01 alış 100 + 20, Ocak Geri Al + yeniden: Hesaplanan 40, İndirilecek 20 → ödenecek 20):
  360 −320, 191 0, 190 0. [Y = 0 = s199b1]
- ADIMSIZ DEVİRSİZ (KB2-1 = A; Y verisi, adımlar YAPILMADAN): Ocak 40 kalır, 191 −60 (dönem 2026-12) açık; KDV Mahsup Fişi listesinde Aralık 2026
  'Mahsuptan Sonra Değişti'.
Bu satırların verisi ve akışı için ana yedek dalındaki iki betik taban olabilir: `git show {KUSKU_COMMIT}:yedek-ana/d2/dkduz/p-kusku.test.mjs` ve
`git show {KUSKU_COMMIT}:yedek-ana/d2/dkduz/p-kusku-b.test.mjs` (2.5.2'nin kanıtı: aynı yoldaki `ozet.txt`, `ozet-b.txt`, `kanit/*.json`). DİKKAT:
betiklerin başındaki beklenen sayılar 2.5.2'nin yıl aşan taşımasıyla yazıldı (BM-253-P2-OKU (8)) — beklenen sayı YUKARIDAKİ tablodan ve girdi §9'dan.

DEĞİŞEN BEKLENTİ: `test/devir-son-o1-kdv-azalis-252.test.mjs`, `test/kta2-kdv-mahsup-sonrasi-252.test.mjs` ve `git grep` ile bulacağın öbürleri:
'Ocak mahsubu azalışı düştüyse devir geçer' → 'devir durur, adımları ister' (B 251); yıl aşan taşımayı iddia eden her test (KB2-1 = A). Değişen her
beklenti raporda test · önce → sonra · dayanak kararı. Beklentisi değişmeyecek bir testi kırmızıya düşürüyorsan DUR, nedenini raporda yaz.

## Alan
`server/lib/devir/preflight.mjs`, `server/lib/devir/iletiler.mjs`, `server/lib/devir/renew.mjs` (B 244, B 246 (i)), `server/routes/tax.mjs` (KDV taşıması,
Aralık'ın ayrı satırı, liste — B 241), `client/assets/hof-tax.js` (B 241 görünümü), `server/lib/general-ledger.mjs` (YALNIZ KDV mahsup fişinin satırları
— ayrı satır için gerekiyorsa), `server/routes/devir.mjs` (YALNIZ tek ölü anahtar), testler `test/**` (kâhin dizinleri `test/bagimsiz/**` HARİÇ — okuma
da yazma da YOK). Başka bir devir dosyası (ör. `server/lib/devir/plan.mjs`) gerekiyorsa yalnız KDV kısmı ve raporda gerekçesiyle; `apply.mjs`,
`report.mjs`, `archive-invoices.mjs` ve çalışan P1'in dosyaları (`server/routes/invoices.mjs`, `server/lib/migrations.mjs`, `server/routes/plans.mjs`,
mutabakat motoru) YASAK. Göç YASAK (gerekiyorsa DUR — 'BAŞ MİMAR KARARI GEREKİYOR'). Ortak ayar / yedek alanına yazıyorsan raporda söyle (ana
oturum şema kapısı + geri yükleme koşar — ders 10).

## Testler ve mutantlar
- Hücre testleri: KABUL TABLOSU'nun her satırı + girdi §9'un s200 ve s202e4'ü (devirli VE devirsiz; s200'de reddin ay listesi, ileti, Aralık 2026
  fişinin ayrı satırı ve yeni yıl açılışındaki dönem etiketli 191'ler) + B 241 + B 242 + B 245 + B 244 + B 215 D-2 + BEKÇİ + ESKİ VERİ (a). Veri
  programın API'siyle; 2.5.2 verisi v2.5.2'nin GERÇEK koduyla üretilir (test kuralı; elle yazılmış satır kanıt değil). Sayılar VERİ TABANINDAN /
  yanıttan (ders 3, 12); DERS 59 TABLOSU: her beklenen sayı karşılama / yıl aşan taşıma / Aralık dışı düşme / tek satır / yanlış ay listesi
  yanlışlarının her birinde FARKLI çıksın.
- MUTANTLAR (5): (a) karşılama terimi geri gelir; (b) yıl aşan taşıma geri gelir (Aralık azalışı Ocak mahsubuna katılır); (c) K−1 artığı Aralık dışı
  mahsupta düşülür; (d) K−1 artığı Aralık'ta TEK satırla düşülür (dönem etiketi mahsubun ayı); (e) reddin ay listesi = yeniden yapılacak ay (azalışın
  ayı yerine). Ölmeyen mutant = eksik test (test ekle). Tablo: mutant · öldüren test · ileti.

## Kenar durumlar ("nasıl bozulur?" — testler buradan; karar söylemiyorsa KODLAMA, sor)
aynı ayda iki azalış (biri mahsuptan önce, biri sonra); azalış + aynı ayda Hesaplanan değişimi (B 242); K−1'in Aralık DIŞI ayında azalış (etiket = o
ay); K−1 artığı var, K'nin Aralık'ında hareket yok; K'nin Aralık mahsubu yokken K−1 artığı; yıl içinde düşülmüş azalış (BEKÇİ); Devri Yenile ile
yinelenen devir; yarıda kesilen yeniden mahsup; 01.01 / 31.12 tarihli belge (ay / yıl dönümü — ders 13); iki kullanıcı aynı anda (biri Geri Al, öteki
Ön İzleme); 2.5.1'den gelen dosya (zincirleme — D BM-K4A-2 gibi).

## Bölme ve süre
ANA YANIT ≤ 90 dk = çekirdek (1. madde) + KABUL TABLOSU'nun X = 80 ve Y = 0 satırları + s200 + eski kod kırmızısı + 3 mutant (a, b, e). Sonra kalan
maddeler ve testler. Toplam hedef 4–7 saat; aşacaksa raporda P2a / P2b bölünmesini öner."""

ISTEM = "\n\n".join([
    GOREV,
    hazirlik(AD, kod=True, taban=TABAN_P2, taban_ne=TABAN_NE),
    KURALLAR_KULLANICI,
    DEVIR_NEDEN,
    kurallar(AD, kod=True, taban=TABAN_P2, ana_yanit_dk=90),
    rapor(kod=True),
])

YASAK_ADLAR = ("Opus", "Sonnet", "Haiku", "Fable", "claude-opus", "claude-sonnet")
for metin in (GIRDI, ISTEM):
    for y in YASAK_ADLAR:
        assert y not in metin, y
for y in ("IS-LISTESI-KAYIT", "kb2-istem", "kb2-kararlar", "kb2b-", "p1-istem", "h1-istem", "mmi-istem", "BM-253-EFOR-P2"):
    assert y not in ISTEM, y
assert "BM-253-EFOR-P2" not in GIRDI

open(f"{DEVAM}/{AD}-girdi.md", "w", encoding="utf-8").write(GIRDI)
open(f"{DEVAM}/{AD}-istem.txt", "w", encoding="utf-8").write(ISTEM)
print(f"{DEVAM}/{AD}-girdi.md", len(GIRDI))
print(f"{DEVAM}/{AD}-istem.txt", len(ISTEM))
