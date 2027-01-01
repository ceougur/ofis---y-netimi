"""Yedinci bağımsız kontrol dalgasının metinleri (S-258-122, 124 … 128, 130, 132; kurtarmanın eksikleri; altıncı dalganın düzeltmeleri): python3 -I metin.py <YENİ ağaç> <ÖNCEKİ ağaç> <ESKİ ağaç (2.5.7)>  → dar8/<paket>.md + ORTAK.md
Sorular, kullanıcının gördüğü hâliyle AYNEN alınır; ana oturumun altına yazdığı notlar (çelişki denetimi, çözüm, kaynak) verilmez."""
import re
import sys
from pathlib import Path

KOK = Path(__file__).resolve().parents[5]
BELGE = "\n".join((KOK / f"docs/devir/2.5.8-SORULAR{ek}.md").read_text(encoding="utf8") for ek in ("", *(f"-{n}" for n in range(2, 14))))
TARAMA = (KOK / "docs/devir/2.5.8-EKSIK-TARAMASI.md").read_text(encoding="utf8").split("\n")
YENI, ONCEKI, ESKI = sys.argv[1:4]
YANIT = {122: "A", 123: "C"}
NOT = re.compile(r"^(ÇELİŞKİ DENETİMİ|FREN:|HAZIR:|HAZIR ÇÖZÜM|ÇÖZÜM:|KAPSAMI|SONUCU|EK OLGU|DAHA SADE HÂLİ|UÇ DURUM, |DIŞINDA KALAN|Kaynak:|Dayanak:|S-D5-1|1'i kabul eden|Yayımlanmış ikiz|BAŞ MİMAR)")
SON_TUR = "KULLANICI bu aile için AYNEN şunu kabul etti: \"Son bir tur … Bundan sonra çıkan yeni uç durum düzeltilmez, yazılır.\" → yeni bir uç durum bulursanız yine yazın (sınıfı ve `ucDurum: true`); günlük işte çıkan yanlış sayı ya da 2.5.7'de doğru olanın bozulması ise uç durum değildir, açıkça söyleyin."
ORTAK_SINIR = "BİLİNEN SINIR ya da yanıtı verilmiş konu, bulgu değildir: 61, 69, 70, 75, 78, 79, 86, 90, 104, 105, 115 (aynı gün iki taksitli satış, iki kapora), 119 (kartla aynı gün Alacak Yaz + borcu büyütme), 121'in 4. ve 5. satırı · 123, 129, 131 · aynı caride Gider Ödemesi işaretleme sırası (S-258-35, ayrı iş) · "

PAKETLER = {
    "iki-yonlu": dict(
        baslik="Hem alınan hem satılan carinin ödenmiş faturası gecikmiş görünmez",
        fark=["940d6394a..9678dfb48", "c0201ca85"],
        sorular=[37, 122, 123], isler="37'nin birinci satırı ve 122",
        yorum=[
            "S95 = A (kullanıcı): karşı yönlü kalemler netleştikten sonra gelen bağsız ödeme önce KENDİ tarafının kalemini kapatır, netleşme kalanlar arasındadır. S102 = A: önceki günlerin netleşmesi en yenisinden başlayarak geri alınır. S97 = A: ödemenin kendi gününde yapılmış netleşme yerinde kalır. S105 = A: gelen alış önce açık alış iadesi alacağından, kalanı verilen avans dahil tek vade sırasıyla düşer.",
            "Satışı önce müşterinin kendi avansı kapatır (122'nin üçüncü örneği); alışta bu, yalnız iadesi olan iki yönlü caride uygulanır (S105 = A ile çelişmesin diye).",
            "Gider Ödemesi'nin borca giden payı yazılırken ölçülür ve saklanır; yeni sıraya göre yalnız güncellemeden sonra yazılanlar hesaplanır.",
            "Karşı yönlü iki fatura, fatura durumunda birbirini YALNIZ Mahsup Et ile kapatır.",
            "İkinci fark (c0201ca85): yıl kilitliyken gelen iadenin kapatacağı taksit ölçülürken, iadeden önce karşı tarafla (alış, Alacak Yaz) netleşmiş tutar kapanmış sayılır; açık yıldaki sonuçla aynı olmalıdır.",
            ORTAK_SINIR + "123 (uç durum) · S106, S107, S108 = C · borcu başka parayla kapanmış Mevcut Borç kartlı iki yönlü caride eski görünüm · takvimde ayrı satır olarak çıkmayan iade borcumuz.",
        ],
        bak="ölçü 1: fatura listesi = kart = takvim = Vade Takip = hatırlatma (kalem kalem); ölçü 2: kalemlerin toplamı = bakiye; ölçü 3: TEK YÖNLÜ caride ÖNCEKİ ağaçla hiçbir sayı ayrılmaz (gerileme araması: en önemli ölçü); ölçü 4: devirli = kilitli = açık yıl · iki satış + bir alış, üç belge, aynı gün, vadeli, Borç / Alacak Yaz, avans, kaporalı taksit, çek, kart, Mahsup Et, Gider Ödemesi, şüpheli alacak, iade (bir / iki yönde, stoktan), silme, düzeltme, geri yükleme, iptal · 5.000 hareketli caride süre",
    ),
    "kart-degersiz": dict(
        baslik="Kilitli yılda iki faturalı kartın iadesi; sonradan gelen ya da büyüyen borç; Değersiz'in üç hâli",
        fark=["3bd5328b6", "a14915376", "fc7846c5b", "c0201ca85"],
        sorular=[125, 126, 128, 113, 100, 76, 114, 120], isler="125, 126, 128 ve 113'ün sonradan bulunan eksiği (100, 76, 114 ve 120 dayandıkları onaylı kurallardır)",
        yorum=[
            SON_TUR,
            "125: kilitli yıldaki iade, iki borçlu kartın taksitlerinden en çok o faturanın taksitlere bölünmüş payı kadar düşer, artanı sıradaki borca gider. Kartın hangi borçlar için açıldığı belli değilse eski davranış.",
            "126: kart açılırken carinin olmayan borç karta girmez; borcu belli tek kartta eski davranış.",
            "113'ün eksiği: iade yeniden ölçülürken iadeden sonra büyümüş borç iadenin yazıldığı andaki tutarıyla, azalmış borç bugünkü tutarıyla sayılır.",
            "128 (1): ölçü kaydın TARİHİDİR, programa girildiği gün değil. 128 (2): değersiz yazılmış kısım geri dönmez. 128 (3): ek ölçü yalnız stoktan iadede; geçen yıl kapanmış satışın ölçüsü o yılın Değersiz satırlarıdır.",
            ORTAK_SINIR + "yıl AÇIKKEN iki faturası bir kartta olan müşterinin iadeden önce cariden ödeme yapması · iki faturalı kartta faturası kısmen önceden ödenmiş iade · yıl kilitliyken önce stoktan, sonra faturadan iade · yarısı ödenmiş ve değersiz yazılmış satışın malının art arda iki kısmi stok iadesiyle dönmesi · silinen Değersiz satırının arada iade girildikten sonra geri yüklenmesi · kayıt şüphelide BEKLERKEN Gecikmiş.",
        ],
        bak="ölçü 1: açık kartların Kalan toplamı + kart dışındaki borç = bakiye; ölçü 2: TEK FATURALI kart ikizi aynı sayıyı verir; ölçü 3: TEK KARTLI, kilitsiz ve Değersiz'i olmayan müşteride ÖNCEKİ ağaçla hiçbir sayı ayrılmaz; ölçü 4: devirli = kilitli · kart: iki, üç fatura; eşit, son taksit; kısmen bölünmüş; iki kartlı iş · iade: kısmi, tam, art arda iki, iptal, silme, geri yükleme · sonra tahsilat, Düzenle, kilidi kaldırma · Değersiz: geçmiş tarihli, bugün, kısmi + kısmi, sil + yeniden yaz; KDV payı; stoktan iadenin gereksiz yere durması (ödenmemiş satışta durmamalı)",
    ),
    "kurtarma-dugme-tekrar": dict(
        baslik="Silineni Kurtarma'nın altı eksiği; geri dönen bağlı tahsilat; Kalanın Tamamını düğmesi; tekrarlayan fatura; rapordaki ad",
        fark=["940d6394a", "3d07ce8c9", "86b9a910d..b3534cdf2", "4f8988101", "73337f98b", "86b9a910d"],
        sorular=[31, 32, 127, 124, 132, 92, 111, 130, 98, 106], isler="31 ve 32'nin altıncı kontrolde çıkan eksik yerleri, 127, 124, 132, 130, 106'nın eksiği (92, 111 ve 98 dayandıkları onaylı kurallardır)",
        yorum=[
            SON_TUR + " (Bu söz 130 ve 98 için.)",
            "Kurtarma: içine girdiği Mevcut Borç kartı eski hâline dönemeyen fatura kendiliğinden değil SORULARAK kartsız döner · iade belgesi için bu soru yoktur · iki faturası da silinmiş mahsup ikinci dönen faturayla kurulur · karşı belge arada bağlı çek / senetle ödendiyse mahsup kurulmaz ve söylenir · Hepsini Geri Yükle 200'lük parçalarla gider.",
            "127: bağ yalnız yeni yıla AÇIK geçen faturaya kurulur; kapanmışta kurulmaz ve nedeni yazar.",
            "124: borcunu kapatan para avans sayılmaz. Kabul edilmiş bedel: süren taksidi olan müşteri yeni işin kaporasını faturayla AYNI gün verirse düğme kaporayı düşmez.",
            "Avans ya da alacak kalanın tamamını karşılıyorsa düğme yol sormaz, \"Kalan tutar yok: … düşüldü.\" yazar.",
            "130: yeninin her kalemi bir eskiyi karşılar (birleşik faturada iki eski de durur); adı, açıklaması ve ürünü bire bir aynı olan önce eşlenir; süren tekrarın hazırladığı belgeye yeniden Tekrarla denmesi ikinci bir iş değildir; taslağı başka cariye çevrilen iş sürer; hangisi olduğu belli değilse hiçbiri durmaz.",
            "106: kişi sütunu tablonun kendi sütunlarından seçilir.",
            ORTAK_SINIR + "129 (indirimli taksitli satıştan kısmi iade) · 131 (\"5- 0532 …\" biçiminde telefon) · türü \"Diğer\" olan carinin alacağı düğmede düşülmez · geri yüklenen iade geri ödemesinin bağı · silinmişken devri yenilenen Ocak iadesi · kalemin adı değişmiş, aralığı farklı ya da iki faturaya bölünmüş tekrar.",
        ],
        bak="kurtarma ölçüsü: sil + geri yükle ikizi hiç silinmemişle aynı (bakiye, Gecikmiş, kart, kasa, mahsup, KDV); tek tek ve toplu; iki kez; yarıda ret; yetkisiz kullanıcı · düğme: müşteri, tedarikçi; aynı gün ödeyen, avanslı, alacaklı, Mahsup Et'li, taksitli; yeni, taslak, Düzenle, siparişten; yazılan tutarla belge kapanıyor mu, bakiye 0 mı · tekrar: iki ve üç iş, birleşik, aynı ad, boş açıklama, taslaktan kurulan, zincir, iptal; her ay tek taslak, öbür işin taslağı kaybolmuyor · rapor: banka sütunlu, yalnız Adı, Adı + Soyadı ayrı tablo",
    ),
}


def soru(no):
    m = re.search(rf"^### S-258-{no} · .*?(?=^#{{1,3}} |\Z)", BELGE, re.S | re.M)
    if not m:
        raise SystemExit(f"S-258-{no} bulunamadı")
    satirlar, atla = [], False
    for s in m.group(0).rstrip().split("\n"):
        if NOT.match(s):
            atla = True
        elif not s.strip() or s.startswith(("- ", "| ")) or re.match(r"\([a-d]\) ", s):
            atla = False
        if not atla:
            satirlar.append(re.sub(r" \(3[01]\.12\.2026[^)]*\)", "", s))
    return re.sub(r"\n{3,}", "\n\n", "\n".join(satirlar)).rstrip()


def satir(no):
    return next(s for s in TARAMA if s.startswith(f"- {no}:"))


for paket, p in PAKETLER.items():
    fark = [f"- `git -C {YENI} diff {f.replace('..', ' ')} -- server client bulut`" if ".." in f else f"- `git -C {YENI} show --format=%h {f} -- server client bulut`" for f in p["fark"]]
    b = [f"# BAĞIMSIZ KONTROL — {paket}: {p['baslik']}", "", "Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.", "",
         f"- YENİ ağaç: `{YENI}` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)",
         f"- ÖNCEKİ ağaç: `{ONCEKI}` (bu farklardan hemen önceki ortak ağaç: \"bugün\" yazan örnekler burada üretilir)",
         f"- ESKİ ağaç: `{ESKI}` (müşterideki 2.5.7)", "",
         "## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)", *fark, "",
         "## BU PAKETTEKİ SATIRLAR", "- " + p["isler"], *[satir(no) for no in p.get("satirlar", [])], "", "## BAKILACAK YERLER (yön verir, sınırlamaz)", "- " + p["bak"], ""]
    b += ["## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)", ""]
    for no in p["sorular"]:
        b += [soru(no), "", f"**KULLANICININ YANITI: {YANIT.get(no, 'A')}**", ""]
    b += ["## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)", *[f"- {s}" for s in p["yorum"]], ""]
    yol = Path(__file__).with_name(f"{paket}.md")
    yol.write_text("\n".join(b), encoding="utf8")
    print(f"{paket}: {len(yol.read_text(encoding='utf8'))} karakter")

ortak = (Path(__file__).parents[1] / "dar7/ORTAK.md").read_text(encoding="utf8")
for eski, yeni in (("altıncı dalga", "yedinci dalga"), ("kabul258/dar7/<paket>", "kabul258/dar8/<paket>"), ("ana-kabul/dar7/kos.sh", "ana-kabul/dar8/kos.sh")):
    assert ortak.count(eski) == 1, eski
    ortak = ortak.replace(eski, yeni)
Path(__file__).with_name("ORTAK.md").write_text(ortak, encoding="utf8")
kos = (Path(__file__).parents[1] / "dar7/kos.sh").read_text(encoding="utf8")
assert kos.count("kabul258/dar7;") == 1
Path(__file__).with_name("kos.sh").write_text(kos.replace("kabul258/dar7;", "kabul258/dar8;"), encoding="utf8")
