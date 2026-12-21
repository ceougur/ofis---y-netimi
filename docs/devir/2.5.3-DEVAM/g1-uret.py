# 2.5.3 G1 — Kart görünümü: girdi (AYNEN) + görev metni.
# Kullanım (depo kökünden): python3 -I docs/devir/2.5.3-DEVAM/g1-uret.py  → docs/devir/2.5.3-DEVAM/g1-girdi.md, g1-istem.txt
# Satır numaraları 21.12.2026'da doğrulandı (assert'ler aşağıda). Taban: P1 ailesi (P1 … P1f) birleşmiş çalışma dalı (etiket t253-g1-taban).
import os, json
D = os.path.dirname(os.path.abspath(__file__))
G = {"__name__": "girdi"}
exec(open(os.path.join(D, "girdi-uret.py"), encoding="utf-8").read(), G)
exec(open(os.path.join(D, "ortak.py"), encoding="utf-8").read())

TABAN_G1 = "t253-g1-taban"
TABAN_NE = "P1f birleşim adayı t253-p1f-brl = 0f07fcb3d: çalışma dalı (Dalga 0 + DZ1 + KB-1 / KB-2 + H1 / H1b + P2 ailesi + P345 ailesi) + P1 ailesi (P1 … P1f); kodu çalışma dalına birleşecek olanla birebir"
L, P = G["L"], G["P"]
# 2.5.2 iş listesi (kapanmış sürüm — satırlar sabit)
assert "G3 sınıfındaki bağ notu" in L[179 - 1] and "S-K4B3-1 = C" in L[203 - 1] and "BM-KALEM-KALAN" in L[212 - 1]
assert "Kapatanlar" in L[258 - 1] and "tahsilat seçicisi" in L[262 - 1]
assert L[333 - 1].startswith("- S-K4B3-1 ") and "BM-K4B3-1 (KİLİT 4b-3" in L[521 - 1] and "BM-SORU-17 (kullanıcı AYNEN" in L[525 - 1]
assert "BM-KALEM-KALAN (BAŞ MİMAR KARARI" in L[599 - 1] and "BM-S7D-EKRAN (7. ADIM EKRAN" in L[606 - 1] and "En çok null Adet" in L[619 - 1]
assert L[806 - 1].startswith("- BM-DKUD4586-R ") and L[828 - 1].startswith("- BM-UD4586E-B2 ")
# 2.5.3 planı
assert P[305 - 1].startswith("| **G1**") and "Küçük görünüm paketleri (G1" in P[379 - 1] and P[411 - 1].startswith("| 57 |")

p = {"baslik": "G1 — Kart görünümü", "plan": [(301, 305), (379, 380), (411, 411)], "B": [179, 203, 212, 258, 262],
     "CD": [333, 521, 525, 599, 606, 619, 806, 828],
     "ek": [(f"{DEVAM}/p3a-rapor.md", 70, 70, "P3a raporunda BM-P3A-4'ün tam metni — '(kalan)' eki"),
            (f"{DEVAM}/p4b-rapor.md", 13, 13, "P4b'nin arşivden özgün tutar okuması (B 214) — madde 3'te YENİDEN KULLANILIR")]}
yol, boy = G["uret"]("g1", p)

# 2.5.3 iş listesi D kayıtlarından G1'i ilgilendiren cümleler (AYNEN alıntı)
L253 = open(os.path.join(ANA, "docs/devir/2.5.3-IS-LISTESI.md"), encoding="utf-8").read().split("\n")
def satir(bas):
    s = [x for x in L253 if x.startswith(bas)]
    assert len(s) == 1, bas
    return s[0]
def alinti(bas, ilk, son):
    s = satir(bas)
    i = s.find(ilk); j = s.find(son, i)
    assert i >= 0 and j > i, (bas, ilk, son)
    return s[i:j + len(son)]
A1 = alinti("- BM-253-D0-R ", "BM-P3A-4 (B 212 (3)", "G1'de ağırsa SONRAKİ SÜRÜME)")
A2 = alinti("- BM-253-YAPIM-D3D ", "G1 2 (plan 212 (3)", "kâhin 10000)")
A3 = alinti("- BM-253-P1E-KAHIN ", "[DÜZELTME 08:54 UTC", "ilgisi yok (kos.mjs YAPIM_PAKETLER okunarak görüldü).")

# Kodu görmeyen cari kâhininin G1'e ayrılmış kayıtları + o senaryoların adımları (AYNEN)
Y = json.load(open(os.path.join(ANA, "test/bagimsiz/cari/YAPIM-ASAMASI.json"), encoding="utf-8"))
G1K = [k for k in Y["kayitlar"] if str(k.get("paket", "")).startswith("2.5.3 G1")]
assert len(G1K) == 2 and {k["senaryo"] for k in G1K} == {"d94-c5c-ks38-2-kilit-geri-sonra-ileri", "k41-07-c5c-ks39-1-kilit-geri-sonra-tahsilat-ile-iade-arasina"}, G1K
SEN = []
for k in G1K:
    s = json.load(open(os.path.join(ANA, "test/bagimsiz/cari/senaryolar", k["senaryo"] + ".json"), encoding="utf-8"))
    SEN.append((k["senaryo"], s["aciklama"], json.dumps(s["adimlar"], ensure_ascii=False), json.dumps(s["elleBeklenen"], ensure_ascii=False)))

ek = ["## 7. 2.5.3 iş listesi D kayıtlarından AYNEN alıntı (yalnız G1'i ilgilendiren cümleler)", "",
      "### BM-253-D0-R (Dalga 0 okuması — P3a'nın devrettiği madde)", A1, "",
      "### BM-253-YAPIM-D3D (yapım aşaması listesinde G1'in iki kaydı)", A2, "",
      "### BM-253-P1E-KAHIN (G1 paketinin ne olduğu — düzeltme cümlesi)", A3, "",
      "## 8. Kodu görmeyen cari kâhininin G1'e ayrılmış iki kaydı (test/bagimsiz/cari/YAPIM-ASAMASI.json, AYNEN; 'beklenen' kuruş: 10000 = 100,00 TL)", ""]
ek += ["```json"] + [json.dumps(k, ensure_ascii=False) for k in G1K] + ["```", ""]
ek += ["## 9. O iki senaryonun açıklaması, adımları ve elle yazılmış beklenenleri (kâhin senaryo dosyalarından AYNEN — senaryo dosyasını açman gerekmez)", ""]
for ad, aciklama, adimlar, elle in SEN:
    ek += [f"### {ad}", "Açıklama: " + aciklama, "", "Adımlar: `" + adimlar + "`", "", "Elle beklenen: `" + elle + "`", ""]
open(yol, "a", encoding="utf-8").write("\n" + "\n".join(ek))
print(yol, boy + sum(len(x) for x in ek))

GOREV = f"""# Görev: G1 — Kart görünümü (2.5.3; ajan adı: g1)
Sen DestekOfis'in 2.5.3 sürümünde G1 paketini yapan düzeltme ajanısın: cari kartı, taksit kartı ve iade formunda GÖRÜNÜM / İLETİ / API GÖSTERİM ALANI. PARA, BAKİYE, KART SAYILARI, BORÇ SIRASI, DEFTER DEĞİŞMEZ (plan C.3: "sayı değişmez; kabul = eşdeğerlik + ekran"). Kullanıcı 2.5.3 planını 12.12.2026'da onayladı; plan G1'i P1 ailesinden sonraya koydu (P1 ailesi 21.12.2026'da P1f ile kapandı; P1f kod olarak son). Aynı anda başka ajan çalışmıyor (kullanıcı kuralı: ajanlar tek tek). Taban, P1f'nin birleşim adayıdır; ana oturum o adayın son doğrulama koşularını (tam test, komşular, uçtan uca) sen çalışırken bitirir (kullanıcı kuralı DÖNGÜ FRENİ (3): doğrulama koşusu kod ajanını bekletmez) — adayda kırmızı çıkarsa ana oturum sana 'bitir ve raporla' der.
Girdi dosyan tabanda YOK (çalışma dalındaki belge): `{ANA}/{DEVAM}/g1-girdi.md` — oradan OKU; ana depoya hiçbir şey YAZMA (raporun kendi ağacında `{DEVAM}/g1-rapor.md`).

## Önce geçerlilik (kod yazmadan)
B satırları 2.5.2 koduyla yazıldı; P1 ailesi (2.5.3) kilitli iadenin kart kurgusunu (iadenin kestiği taksit, kapsayan kart) ve `server/routes/accounts.mjs` / `invoices.mjs` / `plans.mjs`'i değiştirdi. Her maddeyi tabanda ({TABAN_G1}) önce YENİDEN ÜRET (API yanıtı + ekran; sayılarla). Raporun ilk tablosu: madde · tabanda hâlâ var mı · nasıl üretildi (veri adımları + okunan alan + sayı). Tabanda kalkmış madde için kod yazılmaz, 'KONUSUZ' yazılır (kanıtıyla).

## Maddeler (girdi dosyasında AYNEN; yalnız bunlar)
1. B 212 (3) (a) — BM-KALEM-KALAN (girdi §5 satır 599, AYNEN uygulanır): cari kartında ayrı 'POS İadesi' kaleminin (kilitli döneme ait faturaya bağlı POS tahsilatının kilitten sonra yazılan iadesi → carinin ayrı borç kalemi) satırının altında 'Kalan <tutar>' notu, kalem kapanınca 'Kapandı'; API'de kalan alanı. Alan, vadeli (elle girilmiş) kayıtlarda bugün verilen `remaining` alanıyla AYNI ad ve birim (cari kartının satır notunu ve kâhin koşucusunu değiştirmeden okunsun). Değer YENİ FORMÜLLE hesaplanmaz: Tahsilat Takvimi / Vade Takip'in AYNI kalem için gösterdiği kalanla aynı kaynaktan (tek borç sırası — ders 10; cari kartının zaten kurduğu borç sırası durumu yeniden kullanılır, ikinci kez kurulmaz — ders 47). Satırın Vade / Beklenen Ödeme alanları BOŞ kalır (bugünkü hâliyle — alanın var / yok durumu değişmez), düzenleme formuna alan eklenmez; bakiye / gecikmiş / kalem sayıları DEĞİŞMEZ. Beklenen: kodu görmeyen kâhinin iki kaydı (girdi §8–§9): d94 ve k41-07'de i2 kaleminin kalanı 100,00 TL. Kendi testinde üç durum: açık (100), kısmen kapanmış (ör. sonra bağsız 40 tahsilat → 60; F2 kapalı olduğundan tahsilat kaleme gider — elle türet), kapanmış ('Kapandı', 0); her durumda cari kartı `remaining` = Tahsilat Takvimi kalanı (aynı veride okunarak).
2. B 212 (3) (b) — iade formunun 'En çok null Adet' iletisi (girdi satır 606 / 619 (ii)): asıl fatura seçilmeden boş satırda 'null' görünmez (sınır bilinmiyorsa 'En çok …' parçası hiç yazılmaz — öneri, uygula); asıl fatura seçilince ileti ve sayı AYNEN.
3. B 212 (3) (c) — '(kalan)' eki (BM-P3A-4; girdi §6 ve §7): devirli dosyada K'den önce kısmen ödenmiş faturanın devir kalemi Nakit Akış / Vade Takip / takvim adında, devirsiz dosyadaki gibi '(kalan)' ekini alır — fatura yetkisi olmayan gözde ('Faturasız' karşılığı) ve yönetici gözünde. Asıl tutar P4b'nin arşivden özgün tutar okumasından (yardımcıyı YENİDEN KULLAN; yeni arşiv okuyucu yazma); veri DEĞİŞMEZ, göç YOK. KOŞUL: istek başına en çok BİR salt okunur arşiv okuması, öğe başına okuma yok (ders 47); bu koşulla yapılamıyorsa KOD YAZMA → raporda 'SONRAKİ SÜRÜME' (BM-253-D0-R: 'G1'de ağırsa SONRAKİ SÜRÜME'). Beklenen: aynı veride devirli = devirsiz (devirsiz çıktı tabanda da aynı — eşdeğerlik kâhini); hiç ödenmemiş faturanın devir kalemi eksiz kalır.
4. B 203 — S-K4B3-1 = C (girdi satır 333 / 521 / 525 AYNEN): kilitten sonra, kilitli döneme ait taksitli faturaya yazılan iadenin kapattığı kısım kartta ayrı görünür: taksitte 'İade ile Kapandı', Hareketler'de iade satırı, 'Tahsil Edilen' yalnız para, ayrı 'İade ile Kapanan' göstergesi. Program iade ile kapanan kısmı genel durumda zaten 'İade ile Kapanan' (`returned`) olarak ayırıyor (Tahsil Edilen + Kalan + İade ile Kapanan = Toplam) — bu madde YALNIZ kilitli dönem + kilitten sonraki iade sınıfını o düzene getirir. Kalan, Gecikmiş, bakiye DEĞİŞMEZ; Tahsil Edilen'in değişebileceği tek yer bu maddedir (iade kısmı Tahsil Edilen'den İade ile Kapanan'a geçer) — testte açıkça. Önce tabanda P1 ailesinin bu sınıfta kartı nasıl kurduğunu üret (kesilen taksit, kapsayan kart) ve rapora sayılarla yaz; kart kesim / kapsayan kart KURALI DEĞİŞMEZ, yalnız gösterim.
5. B 262 — BM-UD4586E-B2 (girdi satır 828 AYNEN): iadenin kartın tamamını kapattığı kilitli kartta cari kartının taksit özeti kartın eski kendi kalanını taşıyor → Tahsilat seçicisi / 'Tahsil Et' kartı öneriyor, sunucu 409 'Bu kart ödendi' ile reddediyor. Düzeltme: seçicinin (ve 'Tahsil Et' düğmesinin) okuduğu kalan, sunucunun tahsilat sınırının okuduğu kalanla AYNI kaynaktan (tek formül; yeni hesap yok); ödenmiş kart önerilmez, kısmen kapanmış kartta önerilen tutar = sunucunun kabul ettiği en büyük tutar. Önce o alanın bütün okuyucularını `git grep` ile çıkar (rapor: alan · okuyan ekran / yol); başka bir ekranın gösterdiği SAYI değişecekse DUR → 'BAŞ MİMAR KARARI GEREKİYOR' (okuyucu listesiyle). 2.5.2 B 259 (planOwnRemaining ↔ planRemaining) P1'in maddesiydi — iki alanın tabandaki anlamını koddan oku, rapora yaz. Tahsilat sınırının KURALI (409 eşikleri) DEĞİŞMEZ.
6. B 258 — BM-DKUD4586-R B2 (girdi satır 806): iadenin Kapatanlar verisinde (API) adı ve kimliği boş taksit satırları üretilmez (ya da adı / kimliği doğru doldurulur — hangisi verinin anlamına uyuyorsa; gerekçesini yaz). Tutarlar, Kapatanlar toplamı ve ekran çizimi eski = yeni.
7. B 179 — YALNIZ bağ notu (G3 sınıfı): 'bağlı olduğu fatura kilitli dönemde kapandığı için…' cümlesi, faturanın yalnız kart dışı kısmı kapanmışsa bunu doğru söyler (ör. '…bağlı olduğu faturanın kart dışı kısmı kilitli dönemde kapandığı için…'); faturanın tamamı kapanmışsa cümle AYNEN. Aynı cümlenin fatura penceresindeki kardeşi de (istemcide iki yer — `git grep` ile çıkar). Tutar ve 'vadesi en önce gelen açık borca gitti' kısmı aynı. Bu ayrım için gereken bilgi sunucunun verdiği veriden okunur (istemcide tahmin yok). B 179'un ikinci cümlesi (Dönem Kilidi izninin API testi) SENİN DEĞİL — SONRAKİ SÜRÜME.
ANA YANIT: geçerlilik tablosu + madde 1, 2, 6, 7 (kod + testleri + eski kod kırmızısı). Kalan maddeler (5, 4, 3) bu sırayla, süre hedefiyle.

## Alan
`client/assets/hof-accounts.js` (cari kartı satır notu, taksit özeti, Tahsilat seçicisi, bağ notu), `client/assets/hof-invoices.js` (iade formu iletisi, fatura penceresinin bağ notu), `client/assets/hof-promises.js` (kart penceresi — DOĞRULANMADI, koddan bul), `server/routes/accounts.mjs` (hareketin `remaining` alanı, taksit özetinin gösterim alanı), `server/routes/invoices.mjs` (YALNIZ Kapatanlar ucu ve bağ notunun verisi), `server/routes/plans.mjs` / `server/lib/plans.mjs` (YALNIZ gösterim alanı), `server/routes/overview.mjs` ve kalem adını yazan öbür yer (YALNIZ '(kalan)' eki), P4b'nin arşiv okuma yardımcısı (YALNIZ çağrı). YASAK: `server/lib/obligation-queue.mjs` ve `server/lib/obligation-input.mjs`'in dağıtım / kuyruk kuralı (okuma serbest, değişiklik yok), `server/lib/held-replay.mjs`, `server/lib/migrations.mjs` (göç YOK), `server/lib/devir/**`, `server/lib/vat-carry.mjs`, `server/routes/ledger.mjs`, `tools/**`, `.github/**`, `test/bagimsiz/**`, `package.json`. Para / kapama / borç sırası kuralı, kart kesimi, kapsayan kart, kilit kuralı ve tahsilat sınırının kuralı DEĞİŞMEZ.

## Kabul (ders 5 / 40 / 57 / 59)
- Beklenen: girdi dosyasındaki kararlar (kodu görmeden yazılmış) + kâhinin iki kaydı (madde 1) + elle türetilmiş sayılar (madde 1 kısmen kapanmış durum) + aynı verinin devirsiz çıktısı (madde 3) + sunucunun kendi sınırı (madde 5: 409 eşiği aynı veride sınanır — önerilen tutar kabul edilir, bir kuruş fazlası 409).
- EŞDEĞERLİK (her madde): aynı veride eski kod (taban, AYRI kopya) ile yeni kodda bakiye, Kalan, Gecikmiş, kart toplamları, Tahsilat Takvimi / Vade Takip tutarları, Kapatanlar tutarları ve Mizan AYNI (madde 4'ün Tahsil Edilen / İade ile Kapanan ayrımı dışında) — testle.
- Ders 59: madde 1'in verisinde kalemin kalanı, kalemin tutarından ve carinin bakiyesinden FARKLI (kısmen kapanmış durum) — tutarı ya da bakiyeyi yazan kod geçmesin; madde 5'te kartın eski kendi kalanı ≠ sunucu sınırı; madde 7'de iki veri (fatura tamamen kapanmış / yalnız kart dışı kısmı kapanmış); madde 3'te kısmen ödenmiş VE hiç ödenmemiş iki devir kalemi (yalnız birine ek).
- Madde 1 ve 5'te 2–3 mutant (ör. `remaining` yerine kalem tutarı; seçicide kartın eski kendi kalanı) — testlerin yakaladığı rapora (mutant tablosu).
- Ders 57: yeni not / gösterge komşusuyla aynı görünüm (yazı ailesi, punto, renk sınıfı); yeni uçtan uca senaryonda hesaplanmış stil denetimi; önce / sonra ekran görüntüleri (cari kartı Hareketler, taksit kartı penceresi, iade formu, Nakit Akış / Vade Takip), BAKILIR.
- Yazım düzeni: adlar 'İade ile Kapandı', 'İade ile Kapanan', 'Kalan', 'Kapandı' (her sözcüğün ilk harfi büyük, 'ile' küçük); cümleler cümle düzeninde; kullanıcıya iç kod / İngilizce ileti yok.

{DEVIR_NEDEN}
"""

metin = "\n\n".join([GOREV.rstrip(), hazirlik("g1", taban=TABAN_G1, taban_ne=TABAN_NE), KURALLAR_KULLANICI,
                      kurallar("g1", taban=TABAN_G1, ana_yanit_dk=90), rapor(True)])
yol2 = os.path.join(DEVAM, "g1-istem.txt")
open(yol2, "w", encoding="utf-8").write(metin + "\n")
print(yol2, len(metin))
