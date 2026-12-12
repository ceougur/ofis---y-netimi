# 2.5.3 H1 paketi (Banka 'Diğer İşlem' hesap kutusu — H-1 + F-7 = A ipucu; D BM-253-H1-0) — girdi + görev metni üreticisi (12.12.2026).
# Kaynak metinler AYNEN, çapayla (satır numarası kaymasına karşı) ve sayı denetimiyle alınır.
# Kullanım (depo kökünden): python3 -I docs/devir/2.5.3-DEVAM/h1-uret.py  → docs/devir/2.5.3-DEVAM/h1-girdi.md, h1-istem.txt
import os, re
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "ortak.py"), encoding="utf-8").read())

AD = "h1"
TABAN_H1 = "t253-d3c"
TABAN_NE = "2.5.2 + Dalga 0 (P0, P3a, P4b, P00) + DZ1 — 2.5.3 sınama ağacı; dar kontrolleri bitti"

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

def bolum(yol, bas, bitis_bas):
    L = satirlar(yol)
    i = [k for k, s in enumerate(L) if s.startswith(bas)]
    assert len(i) == 1, (yol, bas, len(i))
    i = i[0]
    j = next(k for k in range(i + 1, len(L)) if L[k].startswith(bitis_bas))
    return "\n".join(L[i:j]).rstrip()

PLAN_Y = PLAN
L253 = "docs/devir/2.5.3-IS-LISTESI.md"
L252 = "docs/2.5.2-IS-LISTESI.md"
MMI = "docs/devir/2.5.3-DEVAM/mmi-rapor.md"
KK = "docs/erp/MUHASEBELESTIRME-KURAL-KITABI.md"

C0 = aralik(PLAN_Y, 182, 190, "")
CAKISMA = aralik(PLAN_Y, 347, 360, "### Çakışma tablosu", "| kâhin dizinleri")
F7 = aralik(PLAN_Y, 486, 490, "**F-7 (ders 43; isteğe bağlı)", "- C: Böyle kalsın.")
B174 = bir_satir(PLAN_Y, "| 174 | Banka \"Diğer Gider\" varsayılanı 659")
SORU46 = bir_satir(L252, "- BM-SORU-46 (KULLANICI KARARI 11.12.2026 19:56 UTC")
MMI_R = bir_satir(L253, "- BM-253-MMI-R (")
H1_YU = bir_satir(L253, "- BM-253-H1-YU (")
H1_0 = bir_satir(L253, "- BM-253-H1-0 (")
SMMIH1 = bir_satir(L253, "- S-MMI-H1 (")
KONU6 = bolum(MMI, "## Konu 6 — Banka \"Diğer Gider\" 659 varsayılanı", "---")
H1_MM = bolum(MMI, "**H-1 — ORTA — Banka", "**H-2 — DÜŞÜK")
KK_BAS = aralik(KK, 171, 172, "| # | Olay |", "|---|")
K12 = bir_satir(KK, "| K-12 | Diğer Gelir / Diğer Gider (banka)")
KG22 = bir_satir(KK, "| KG-22 | Banka masrafı ve transfer ücreti")

GIRDI = "\n".join([
    f"# H1 — Banka 'Diğer İşlem' hesap kutusu (H-1) + F-7 ipucu — GİRDİ (AYNEN; üretici {DEVAM}/h1-uret.py)", "",
    f"## 1. Planın ortak kuralları (C.0) — {PLAN_Y} satır 182–190", "", C0, "",
    f"## 2. Planın F-7 sorusu (satır 486–490) ve B 174 satırı", "", F7, "", B174, "",
    f"## 3. Kullanıcı kararı — F soruları önerilerle yanıtlandı ({L252} D bölümü, AYNEN; F-7 = A senin dayanağın)", "", SORU46, "",
    f"## 4. Mali müşavir incelemesinin (MM-İ) ilgili bölümleri — {MMI} (AYNEN)", "", KONU6, "", H1_MM, "",
    f"## 5. Kural kitabı — {KK} (AYNEN; K-12 ve genel not KG-22)", "", KK_BAS, K12, "", KG22, "",
    f"## 6. Ana oturumun kayıtları — {L253} D / C bölümleri (AYNEN)", "",
    "### Mali müşavir incelemesinin okunması ve ilk karar", MMI_R, "",
    "### H-1'in ana oturumca yeniden üretimi ve kök nedeni", H1_YU, "",
    "### Paket kararı (senin kapsamın)", H1_0, "",
    "### Eski kayıtlar sorusu (SENİN İŞİN DEĞİL — yanıtı kullanıcıda)", SMMIH1, "",
    f"## 7. Çakışma tablosu — {PLAN_Y} satır 347–360 (bilgi için; başka paketin dosyasına dokunma)", "", CAKISMA, "",
])

ONAY_H1 = ('Kullanıcı 2.5.3 planını 12.12.2026\'da onayladı (AYNEN: "2.5.3 planını onaylıyorum, tek isteğim mümkünse tüm ajanlarla önce düzeltme '
           'işlerini başlatman, bir birini bekleyen iş yoksa. ajan kapsamlarını özeleştirine uygun başlat"). F-7 = A kullanıcı kararıdır (11.12.2026, '
           'BM-SORU-46, AYNEN: "önerilerinin hepsini uygun"). H1 paketi baş mimar kararıyla (D BM-253-H1-0) GK2\'den öne alındı; paketin dosyası 2.5.3\'te '
           'başka hiçbir paketin alanında değil.')

GOREV = f"""# Görev: H1 — Banka 'Diğer İşlem' formunda hesap kutusu (H-1) + F-7 ipucu (2.5.3; ajan adı: h1)
Sen DestekOfis'in 2.5.3 sürümünde H1 paketini yapan düzeltme ajanısın (deftere giden hesap — kural DEĞİŞMEZ, ekran yolu kurala uydurulur). {ONAY_H1}

## Hata (girdi §4 ve §6 — ana oturum yeniden üretti)
Banka → Hareketler → + Diğer İşlem: form 'Diğer Gelir' (hesap 649) ile açılıyor; İşlem Türü 'Diğer Gider'e geçince kapalı 'Gelişmiş Seçenekler' altındaki hesap
kutusu ilk seçeneğe (653 · Komisyon Giderleri) düşüyor ve kayıt 653'e yazılıyor. Kural (K-12, F-7 = A): Diğer Gider varsayılanı 659, Diğer Gelir 649 —
Banka Ayarları → Hesap Eşlemeleri'nde değiştirilmişse AYARDAKİ. Sunucu, hesap verilmeyen istekte ayardakini yazar (doğru); bozuk olan yalnız ekran yolu.
Kök neden (girdi §6 H1-YU): tür değişince liste kurulurken 'istenen' değer önceki türden kalan değerdir; yeni listede yoksa tarayıcı ilk seçeneği seçer ve
'değer listede mi' denetimi ayardaki varsayılana hiç dönmez.

## Maddeler (yalnız bunlar)
1. TÜR DEĞİŞİNCE HESAP: kullanıcı İşlem Türü'nü değiştirdiğinde hesap kutusu YENİ türün ayardaki varsayılanına kurulur — her yönde (Gelir → Gider, Gider → Gelir,
   Gider → Kart Borcu Ödemesi → Gider, Gelir → Kredi türü → Gider …) ve formun bütün açılış yollarında: '+ Diğer İşlem', '+ Planlı İşlem' (bütün türler tek formda),
   Planlı İşlem'in 'Gerçekleştir'i ve formu türü verili açan öteki yollar (`git grep` ile çıkar). Kullanıcı aynı tür içinde hesabı elle değiştirdiyse ve türe
   dokunmadıysa seçimi KORUNUR (Kaydet'e kadar).
2. DÜZELT VE KAYITLI DEĞER: 'İşlemi Düzelt' (türü değişmez) eski kaydın KENDİ hesabıyla açılır — eski bir 653 kaydı Düzelt'te 653 gelir, sessizce 659'a
   dönmez (eski kayıtlar S-MMI-H1'in konusu; sen DEĞİŞTİRMEZSİN). Planlı İşlem'in kayıtlı hesabı Gerçekleştir'de aynen gelir.
3. GÖRÜNÜRLÜK (girdi §4 Konu 6 (d) — F-7 = A'nın yeterlilik koşulu): 'Diğer Gelir' / 'Diğer Gider'de hesap kutusu ve F-7 ipucu 'Gelişmiş Seçenekler'in DIŞINDA,
   formun ana alanları arasında görünür. İpucu metni F-7 A'daki AYNEN: "Kira, elektrik gibi genel giderlerde 770 seçin" — yalnız Diğer Gider'de görünür (Diğer
   Gelir'de gösterilmez). Kutunun adı 'Gider Hesabı' / 'Gelir Hesabı' (bugünkü adlar; yazım düzeni). Öteki türlerde bu kutu ve ipucu görünmez. Gelişmiş
   Seçenekler'de başka alan kalmıyorsa bölmenin kendisi boş görünmemeli (boşsa gizle; dolu kalıyorsa olduğu gibi kalsın) — ekran görüntüsüyle göster.
4. KOMŞU — KASA (girdi §4: MM denemedi): Kasa'nın diğer gelir / gider girişinde benzer bir hesap kutusu var mı, koddan ve ekrandan oku. Aynı hata varsa AYNI
   düzeltme (aynı kural: tür değişince türün ayardaki varsayılanı); kutu yoksa ya da hata yoksa raporda gerekçesiyle 'yok' yaz (testle gösterebiliyorsan göster).

## YAPILMAZ (dar kapsam)
Sunucunun kuralı / varsayılanları, hesap listeleri, Banka Ayarları, eski kayıtlar (göç YOK), Mizan / Yevmiye görünümü, POS komisyonu türü (MM'nin öteki
maddeleri), Gelişmiş Seçenekler'in öbür alanlarının yeri. Bunlardan biri gerekirse DUR, raporda 'BAŞ MİMAR KARARI GEREKİYOR'.

## Alan
`client/assets/hof-bank.js` (ve gerekiyorsa aynı formun stil dosyası); madde 4 için Kasa formunun istemci dosyası. Değişen e2e / birim testleri ve yeni
testlerin. YASAK: `server/**` (madde 4 bir sunucu hatası gösterirse DUR — 'BAŞ MİMAR KARARI GEREKİYOR'), `test/bagimsiz/**`, `tools/**`, `.github/**`,
`package.json`, göçler.

## Kabul (kâhin — ders 5 / 40: beklenen kural metninden, programdan değil)
Her senaryoda deftere giden hesap VERİ TABANINDAN okunur (banka hareketinin gider / gelir satırı) ve kayıt isteğinin gövdesiyle birlikte rapora yazılır:
(a) açılış 'Diğer Gelir' → 'Diğer Gider' → Kaydet: 659 (ayar varsayılan); (b) Gider → Gelir → Kaydet: 649; (c) Gider → Kart Borcu Ödemesi (ya da kredi
türü) → Gider: 659; (d) Diğer Gider'de elle 770 seçilip Kaydet: 770; (e) ayarda Diğer Gider varsayılanı 770'e (ya da 656'ya) çevrilmiş şirkette Gelir →
Gider: AYARDAKİ (ders 59: '659'u sabit yazan' yanlış kod burada kırmızı olur); (f) Planlı İşlem formunda Gelir → Gider → Planla → Gerçekleştir: 659;
(g) eski 653 kaydının Düzelt'i: 653 açılır, Düzelt ve Kaydet sonrası yeni kayıt 653 (kullanıcı değiştirmedikçe); (h) ipucu ve kutu Gelişmiş Seçenekler
KAPALIYKEN görünür (öğenin görünürlüğü hesaplanmış stille okunur), Diğer Gelir'de ipucu yok, öteki türlerde kutu yok. Ders 59 TABLOSU: her satır için
'hangi yanlış kod bu testi geçerdi' (ilk seçenek, önceki türün değeri, sabit 659, Düzelt'te varsayılana dönme, yalnız fare / yalnız klavye ile tür
değiştirme) yazılı yanıtlanır; tür değişikliği hem klavyeyle hem fareyle (seçim + `change`) denenir (ders 12).
ESKİ KOD KIRMIZISI: aynı senaryolar eski kopyada ({TABAN_H1}; AYRI kopya) (a)'da 653 ile BEKLENEN NEDENLE kırmızı (iletisi okunur — ders 38).
GÖRÜNÜM (ders 57): taşınan kutu ve ipucu aynı satırdaki komşu alanla yazı ailesi / punto / yükseklik / çerçeve bakımından karşılaştırılır; masaüstü ve 390 px
ekran görüntüleri ÖNCE / SONRA alınır ve BAKILIR; e2e'de hesaplanmış stil denetimi.

## Etkilenen mevcut testler
`test/e2e/senaryo-banka-210.mjs` (23b: Diğer Gelir hesabını 'Gelişmiş Seçenekler'de seçiyor) ve banka formunu süren öteki e2e / birim testleri (`git grep`
ile çıkar): beklentisi değişen her senaryoyu güncelle ve KENDİN KOŞ (ders 28 — yalnız değişen senaryolar; uçtan uca yığını ana oturumun). Yeni e2e senaryosu
açabilirsin; ci.yml'ye EKLEME — raporda 'CI listesine eklenecek'.

## Kılavuz
Kılavuza DOKUNMA; Banka 'Diğer İşlem' için önerdiğin kısa 'nasıl yapılır' cümlesini (hesap kutusu ve ipucu) rapora yaz.
"""

def yaz():
    os.makedirs(DEVAM, exist_ok=True)
    g = os.path.join(DEVAM, f"{AD}-girdi.md")
    open(g, "w", encoding="utf-8").write(GIRDI + "\n")
    metin = "\n\n".join([GOREV.rstrip(), hazirlik(AD, kod=True, taban=TABAN_H1, taban_ne=TABAN_NE), KURALLAR_KULLANICI,
                         kurallar(AD, kod=True, taban=TABAN_H1, ana_yanit_dk=90), rapor(True)])
    i = os.path.join(DEVAM, f"{AD}-istem.txt")
    open(i, "w", encoding="utf-8").write(metin + "\n")
    # Yasak sözcük denetimi (model adı yazılmaz) ve kapsam dışı dosya adı denetimi
    for yol in (g, i):
        t = open(yol, encoding="utf-8").read()
        for y in ("Opus", "Sonnet", "Haiku", "Fable", "claude-opus", "claude-sonnet"):
            assert y not in t, (yol, y)
    t = open(i, encoding="utf-8").read()
    for y in ("mmi-istem", "mmi-girdi", "dz1-rapor", "kb1-rapor", "IS-LISTESI-KAYIT"):
        assert y not in t, (i, y)
    return (g, len(GIRDI)), (i, len(metin))

if __name__ == "__main__":
    for yol, boy in yaz():
        print(yol, boy)
