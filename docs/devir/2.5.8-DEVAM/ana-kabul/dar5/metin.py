"""Dördüncü bağımsız kontrol dalgasının metinleri (S-258-76 … 97'nin düzeltmeleri + teklif ve siparişin yıl sonu devri): python3 -I metin.py <YENİ ağaç> <ÖNCEKİ ağaç> <ESKİ ağaç (2.5.7)>  → dar5/<paket>.md
Sorular, kullanıcının gördüğü hâliyle AYNEN alınır; ana oturumun altına yazdığı notlar (çelişki denetimi, çözüm, kaynak) verilmez."""
import re
import sys
from pathlib import Path

KOK = Path(__file__).resolve().parents[5]
BELGE = "\n".join((KOK / f"docs/devir/2.5.8-SORULAR{ek}.md").read_text(encoding="utf8") for ek in ("", "-2", "-3", "-4", "-5", "-6", "-7"))
YENI, ONCEKI, ESKI = sys.argv[1:4]
PLAN = (KOK / "docs/devir/2.5.8-TEKLIF-PLANI.md").read_text(encoding="utf8")
NOT = re.compile(r"^(ÇELİŞKİ DENETİMİ|HAZIR ÇÖZÜM|ÇÖZÜM:|KAPSAMI|SONUCU|EK OLGU|DAHA SADE HÂLİ|UÇ DURUM, |DIŞINDA KALAN|Kaynak:|Dayanak:|S-D5-1|1'i kabul eden|Yayımlanmış ikiz|BAŞ MİMAR)")
ORTAK_SINIR = "BİLİNEN SINIR ya da yanıtı verilmiş konu, bulgu değildir: 75 (karttan kalanından fazla para) · 78 · 79 (çok işli dizide serbest kalan paranın hangi öbür karta yazıldığı) · 86 (dört satır) · 90 · "

PAKETLER = {
    "iade-sirasi": dict(
        baslik="Yıl kapandıktan sonra gelen iade ve geri alınan kayıttan sonraki iade",
        fark=["c9bc1355e", "5d2925bf7", "44d598d6f", "03736ba46", "6effbd3ab", "30bd182f2", "b9dfcbdde", "7b3f3a5c9"],
        sorular=[76, 77, 62, 68], isler="76 ve 77'nin tamamı (62 ve 68, aynı kuralın önceden onaylanmış hâlleridir)",
        yorum=[
            "76: yıl kapandıktan (Dönem Kilidi ya da yıl sonu devri) sonra yazılan iade, kendi işinin kartının açık taksitlerinden, vadesi önce gelenden düşer; kartın ödenmiş kısmına gelirse serbest kalan para müşterinin öbür açık borçlarına, vadesi önce gelene geçer. Kartın Tutar'ı kilitliyken küçülmez (S-KLDK-2 = A, KS41-2 = B); kilit kalkınca iade hiç kilitli yazılmamış gibi küçülür (KS42-4 = A), kilit yeniden konunca eski hâline döner. Kilit açılmadan önce ve sonra borç aynıdır.",
            "76 yalnız iade edilen işin kendi taksit kartı varken geçerlidir; kartı olmayan işin iadesi S-KLDK-2 = A'daki gibi en eski borçtan başlar.",
            "76 iade belgesine yazılan bir işaret değildir, her hesapta yeniden uygulanır: 2.5.7 ile Ocak'ta yazılmış iadeler de 2.5.8'de bu kurala göre görünür; borç değişmez.",
            "Bir kısmı taksitlere bölünmemiş kartta, karttaki ön ödeme iade yokken ölçülür: iade, taksitlerin Ödenen'ini yerinden oynatmaz. Aynı para Ödenen'de iki kez sayılmaz.",
            "77: kural, geri alınan (silinen, iptal edilen, tutarı / günü / carisi düzeltilen) ve geri yüklenen HER para ya da borç kaydına uygulanır: tahsilat, çek, Borç Yaz, Mahsup Et, açık fatura, veresiye stok satışı. Düzeltilen ve geri yüklenen kayıt eski sırasını korur. Borcun karttaki payı, sonraki iadeler yokken ölçülür; sonra iadeler yeniden kesilir.",
            "77: iadeden sonra taksitleri elle yeniden bölünmüş karta dokunulmaz. Kilitli ya da devredilmiş yılın kartı yeniden kesilmez.",
            ORTAK_SINIR + "yıl kilitliyken serbest kalan paranın birinci karta yazılması (borç ve 20 Şubat gecikmişi aynı, kilit kalkınca düzelir) · aynı müşteride üç iş ve iki iade olan dizide yalnız kartların kalan dağılımının ya da kart Toplam'ının farklı kalması · parası önceden ödenmiş işin yıl kapandıktan sonraki iadesinde kartın Toplam ve Ödenen'inin eski hâliyle durması (KS41-2 = B) · faturasız stok iadesinin yazıldığı andaki duruma göre kesilmesi (S162 = B, S166 = B).",
        ],
        bak="ölçü 1: açık kartların Kalan toplamı = borç; ölçü 2: Ödenen'lerin toplamı alınan parayı aşmaz; ölçü 3: geri alınan işlem hiç yapılmamış gibi (ikiz); ölçü 4: devirli = kilitli = (kilit kalkınca) açık yıl · iade: kısmi, tam, iki iade, nakit geri ödemeli, faturasız stok iadesi; düzelt, iptal, sil + geri yükle · kart: tek, iki, aynı borç iki karta, kısmen bölünmüş, faturanın kendi kartı, kaporalı, indirimli, kapatılmış · kilit: iadeden önce / sonra, kalkma, yeniden konma, başka güne alma; devir, Devri Yenile, ikinci devir · geri alınan kayıt: cariden, karttan, çekle, POS'la tahsilat; tutar, gün, cari düzeltme; iade aynı gün; iki kişi aynı anda; banka yetkisi olmayan kullanıcı · İşlem Geçmişi ve Değişiklik Geçmişi satırları · yarıda kesilme (yazım hatası): her şey geri alınıyor mu"),
    "kart-uclari": dict(
        baslik="Eşit tutarlı kart, öbür işin kartına dokunmama, taksit indiriminin uçları",
        fark=["cee203377", "cfcc763b8", "cdfa56788", "aa17ad483", "c6c7c6841"],
        sorular=[81, 87, 91, 62, 7], isler="81, 87 (a–d) ve 91 (1–5) (62 ve 7 dayandıkları onaylı kurallardır)",
        yorum=[
            "81: kartın tutarı, kart açılırken açık olan borçlardan yalnız BİRİNE eşitse kart o borcun kartıdır (fatura, stoktan veresiye satış ve karşılıksız çek borcu dahil); öbür borçlar kendi vadesiyle durur. Eşit borç birden çoksa ya da hiç yoksa önceki kural (S123 = C) geçer. Kural canlı hesaplanır: eskiden açılmış kartlarda da Gecikmiş Borç buna göre değişir, borç değişmez.",
            "87: bir işin iptali, iadesi ya da Mahsup Et'i yalnız o işin kartını değiştirir; taksitleri daha yazılmamış, Mahsup Et'le kapatılmış ya da borcu iki karta bölünmüş işte de. Borcu iki karta bölünmüş işten gelen iade, iki kartın taksitlerinden tek listeymiş gibi vade sırasıyla düşer.",
            "91 / 1: taksitleri yazılmamış kartta İndirim yapılamaz, program \"Önce kartı taksitlendirin\" der. 91 / 2 ve 3: indirim taksitlere kendi türüyle (eşit ya da son taksitten) yeniden bölünür; kural, indirimden ÖNCE yazılmış bütün kayıtların silinmesine ve düzeltilmesine uygulanır. 91 / 4 ve 5: indirim satırının günü kartın açılışından öncesine alınamaz, tutarı kartın kalanını aşamaz; nedeni yazar.",
            "91'in sınırı: indirimle silme arasında başka tahsilat varsa paylar o günkü açık taksitlere göre bölünür.",
            ORTAK_SINIR + "indirimi duran kart silinemez, faturası iptal edilemez ya da indirimin altına düzeltilemez (önce indirim silinir) · iki indirimden biri silinince kuruş farkının başka taksite geçmesi.",
        ],
        bak="ölçü 1: açık kartların Kalan toplamı = borç; ölçü 2: Ödenen'lerin toplamı alınan parayı aşmaz; ölçü 3: geri alınan işlem hiç yapılmamış gibi; ölçü 4: devirli = devirsiz · 81: eşit iki borç, kısmen ödenmiş borç, dövizli ve KDV'li fatura, alış kartı, aynı gün, kart açıldıktan sonra faturası düzeltilen / iptal edilen / iade edilen müşteri, kilitli yıl, devir ve Devri Yenile, 2.5.7'de açılmış kart · 87: iptal + geri yükle, iade + Mahsup Et sıraları, iki kart + indirim, kapatılmış kart · 91: indirim yaz / sil / geri yükle / düzelt, indirimden önceki kaydı sil / düzelt / geri yükle, faturayı Açık yap + yeniden taksitle, cari kartından düzenleme, dönem kilidi, kartı görmeyen kullanıcı, mobil"),
    "kapora-form": dict(
        baslik="Kaporalı faturanın üç ucu, Kalanın Tamamını Tahsil Et, ürün değişince KDV",
        fark=["ef17224f7", "880f04120", "3563fc439", "12177da46"],
        sorular=[97, 92, 83, 51, 55, 44], isler="97 (a–c), 92, 83 (51, 55 ve 44 dayandıkları onaylı kurallardır)",
        yorum=[
            "97: kapora sayılan para, fatura tarihine kadar (o gün dahil) alınmış paradır; Otomatik Dağıt sonradan ödenen taksiti avans saymaz. İki iadeden biri iptal edilince ya da küçültülünce kart, o iade hiç yazılmamış gibi olur. Kaporası silinmiş faturanın kartı kaporasız fatura gibi bölünür.",
            "Taksitleri silinmiş faturalı kart, cari tahsilatıyla kapanınca 2.5.7'deki gibi Aktif kalır (\"Bitti\" yazmaz).",
            "92: düğme, bu belgeye kaydedilince GERÇEKTEN düşecek avansı çıkarır: eski borcu olan müşteride avansın önce eski borca giden kısmı çıkmaz. Serbest meslek makbuzunda ve alışta tedarikçiye verilmiş avansta da aynı. Yalnız düğmenin yazdığı tutar ve yanındaki cümle değişir; kapama kuralı değişmez.",
            "83: ürün değişince KDV oranı da ürünle gelir; yeni ürünün kartında oran boşsa formun oranı gelir; kullanıcının elle seçtiği oran kalır. Yeni eklenen kalem önceki kalemin ürününden gelen oranı almaz. Fatura, teklif ve sipariş formunda aynı.",
            ORTAK_SINIR + "siparişten gelen faturada kutu işaretli, siparişsizde işaretsiz gelir · \"… eski borçlara sayıldı\" yazısı bilgidir (56 = A) · parça parça faturada kuruş farkı (54 = A).",
        ],
        bak="ölçü 1–3 (Kalan toplamı = borç · Ödenen ≤ alınan para · geri alınan işlem hiç yapılmamış gibi) · 97: taksit sil + öde + Otomatik Dağıt sıraları; iki iade, birincisi / ikincisi iptal, küçült, sil + geri yükle; kapora sil, azalt, geri yükle, günü değiştir; fatura artır / azalt; kilit ve devir · 92: avanslı, eski borçlu, avansı faturadan büyük, çekli / POS'lu / kredi kartlı, kısmen yazılmış ödeme satırı, siparişten ve siparişsiz, düzenleme, taslak, iade belgesi, makbuz, tedarikçi, ileri / geri tarihli fatura; avansı görmeye yetkisi olmayan kullanıcı · 83: insan hızında yazım, barkod, satır sil + ekle, Kopyala, taslağı açma, KDV dahil / hariç, tevkifat ya da istisna, iade faturası, teklif → sipariş → fatura"),
    "yil-sonu": dict(
        baslik="Teklif ve siparişin yıl sonu devri, tekrarlayan fatura, 1 Ocak tarihli çek, okunamayan arşiv",
        fark=["23d041078..853076e4a", "b8eef1f32", "1d0498f48", "d80854601"],
        sorular=[94, 95, 96], isler="94, 95, 96 ve teklif / sipariş devri (aşağıdaki 3, 13 ve 14. kurallar)",
        kurallar=["3", "3b", "4", "6", "13", "14"],
        yorum=[
            "Teklif / sipariş: yıl sonunda bütün teklif ve siparişler iki dosyada da durur; açık siparişin kalanı, geçen yıl kesilen faturalar düşülmüş gelir. Arşiv okunamıyorsa kalan yazılmaz, \"hesaplanamıyor\" der ve siparişten fatura kesilmez. Devri Yenile oturumunda teklif / sipariş yazılmaz, siparişten fatura kesilmez, Silinenler'den geri yüklenmez; nedeni ve yolu yazar.",
            "94: geçen yıl kurulmuş tekrar yeni yılda da sürer; şablon yeni yıla kopyalanmaz, geçen yılın arşivinden okunur. 2.5.5–2.5.7 ile devredilmiş programlarda da kaçan ayların taslakları güncellemeden sonra kendiliğinden gelir, her ay bir kez. Ön denetimden önce günü gelmiş taslak hazırlanır. Tekrar yeni yılda durdurulabilir.",
            "94'ün sınırı: son taslak silinirse sıradaki taslak gelene kadar tekrar yeni yılda durdurulamaz.",
            "95: devrin yazdığı çek satırı o günün İLK olayı sayılır; eski kayıtlarda da. Yalnız sıradır, çekin durumu ve tutarı değişmez.",
            "96: arşiv silinmiş, değişmiş ya da okunamıyorsa bütün yollar aynı cümleyi yazar: \"Destek ekibini arayın; arşiv devir yedeğinde duruyor.\" Silinmiş arşivde geçen yılın faturasına iade \"fatura bulunamadı\" demez.",
            "PROGRAM KURALI (kullanıcı, AYNEN): \"devir yapılırken bir sebeple duruyorya, nedenini kullanıcıya açıkça türkçe yazsın program\" — devri durduran her neden: ne oldu, neden duruyor, ne yapmalı.",
            ORTAK_SINIR + "2.5.4 ve öncesiyle devredilmiş dosya · siparişli devirde oturum sınırı (Devri Yenile sürerken teklif / sipariş kapalı).",
        ],
        bak="aynı sayı iki yoldan: devirli = devirsiz · sipariş: hiç / kısmen / tamamen faturalı, taslaklı, iadeli, iptalli, kapatılmış, silinmiş; yeni yılda iade, iptal, yeni fatura; ikinci devir; Devri Geri Al; Devri Yenile; iki şirket; yedekten geri yükleme; arşiv silinmiş / bozuk · tekrar: aylık, birkaç ayı kaçmış, bitiş tarihli, durdurulmuş, şablonu silinmiş / iptal edilmiş, iki tekrar, e-Belge taslağı, aynı ay iki kez gelme, program kapalıyken geçen ay, devir ile aynı gün, Devri Yenile ve ikinci devir, iki bilgisayar aynı anda · çek: 1 Ocak'ta tahsil / karşılıksız / ciro / geri alma, devirden önce ve sonra, borç çeki, senet · neden cümleleri: Türkçe mi, yapılacak işi söylüyor mu"),
    "liste-ekran": dict(
        baslik="Belgenin kişisi, rapordaki kişi, numara okuma, altı küçük düzeltme",
        fark=["adfa3da38", "b35c8591e", "1df13d86c", "d9220b9dd", "727753ffa", "5553391e7", "c6d598427", "fba7e691c", "62bdc5a6c"],
        sorular=[82, 84, 85, 88, 21, 48, 22], isler="82, 84, 85 (1–6), 88 (21, 48 ve 22 dayandıkları onaylı kurallardır)",
        yorum=[
            "82: yeni yüklenen belge yalnız yüklendiği sayfadaki kişinin kartında görünür; sayfası bilinmeyen eski belge ikisinde de, \"kime ait olduğu belli değil\" yazısıyla görünür. Aynı adlı kişi iki sayfadaysa aynı kişi sayılır. Liste, arama, indirme, WhatsApp'la gönderme, silme ve Silinenler aynı kurala uyar.",
            "84: tire, kısa / uzun çizgi ve web sayfalarının özel tireleri olağan tire sayılır; numaranın sonundaki \"+ 2 kişi\", \"(Ali)\", \"dahili 12\" gibi not numaraya katılmaz. Okunamayan numaraya ileti gitmez.",
            "85 / 2: Yeniden Gönder yalnız işlemi giren kişide çalışır; başkasında işlemin kime ait olduğu yazar, işlem silinmez. 85 / 3: program ertesi açılışta telefon özetini bir kez yeniden yükler (program birden kapanırsa işaret yazılmaz, bilinen sınır). 85 / 4: hangi kişi olduğu belli değilse sorar, belliyse sormaz. 85 / 6: kart geri gelmez, nedeni yazar; borcu duran ya da parası sonradan alınmış kart döner (S-258-12 = A).",
            "88: rapor satırında, notun / görevin yazıldığı sayfadaki kişinin adı; bilinmeyende numara ve \"kime ait olduğu belli değil\".",
            ORTAK_SINIR + "sayfayı silip aynı listeyi yeni sayfa olarak yükleyen ofiste eski notların \"belli değil\" yazması · aynı sayfanın iki sekmesinde aynı numaranın ayrılamaması.",
        ],
        bak="82 / 88: aynı numaralı iki kişi, aynı adlı iki kişi, sayfa adı değişmiş, sayfa silinmiş, tablo yeniden yüklenmiş, sekmeler, yetkisiz kullanıcı, iki şirket, eski veriden gelen belge, geri yükleme, PDF / Excel · 84: Türkiye cep ve sabit hat, +90 / 0090 / 0 ile, parantez, nokta, eğik çizgi, iki numara aynı hücrede, yurt dışı; kart, toplu gönderim, Ödeme Hatırlatma ve telefon AYNI numarayı mı okuyor; yanlış numaraya gidebilecek her yazım YÜKSEK'tir · 85: telefon çevrimdışı / çevrimiçi geçişleri, kullanıcı değişimi, yanıtı gelmeyen istek, iki kez yazma; zil, sohbet, Hızlı Arama, Görevler ve rapor satırından Kayda Git; alış, satış, gider, iade belgelerinin silme penceresi; kartı sil + borcu sil / azalt / yeniden yaz + geri yükle"),
}


def soru(no):
    m = re.search(rf"^### S-258-{no} · .*?(?=^### |^## |\Z)", BELGE, re.S | re.M)
    if not m:
        raise SystemExit(f"S-258-{no} bulunamadı")
    satirlar, atla = [], False
    for s in m.group(0).rstrip().split("\n"):
        if NOT.match(s):
            atla = True
        elif not s.strip() or s.startswith(("- ", "| ", "(")):
            atla = False
        if not atla:
            satirlar.append(re.sub(r" \(3[01]\.12\.2026[^)]*\)", "", s))
    return re.sub(r"\n{3,}", "\n\n", "\n".join(satirlar)).rstrip()


for paket, p in PAKETLER.items():
    fark = [f"- `git -C {YENI} diff {f.replace('..', ' ')} -- server client bulut`" if ".." in f else f"- `git -C {YENI} show --format=%h {f} -- server client bulut`" for f in p["fark"]]
    b = [f"# BAĞIMSIZ KONTROL — {paket}: {p['baslik']}", "", "Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.", "",
         f"- YENİ ağaç: `{YENI}` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)",
         f"- ÖNCEKİ ağaç: `{ONCEKI}` (bu farktan hemen önceki ortak ağaç: \"bugün\" yazan örnekler burada üretilir)",
         f"- ESKİ ağaç: `{ESKI}` (müşterideki 2.5.7)", "",
         "## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)", *fark, "",
         "## BU PAKETTEKİ SATIRLAR", "- " + p["isler"], "", "## BAKILACAK YERLER (yön verir, sınırlamaz)", "- " + p["bak"], ""]
    if p.get("kurallar"):
        satirlar = {s.split("|")[1].strip(): s for s in PLAN[PLAN.index("## 3. Kurallar"):PLAN.index("## 4. ")].split("\n") if s.startswith("| ")}
        b += ["## KULLANICIYA GÖSTERİLMİŞ KURALLAR (AYNEN)", "", "| No | Kural | Dayanak |", "|---|---|---|", *[satirlar[no] for no in p["kurallar"]], ""]
    b += ["## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)", ""]
    for no in p["sorular"]:
        b += [soru(no), "", "**KULLANICININ YANITI: A**", ""]
    b += ["## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)", *[f"- {s}" for s in p["yorum"]], ""]
    yol = Path(__file__).with_name(f"{paket}.md")
    yol.write_text("\n".join(b), encoding="utf8")
    print(f"{paket}: {len(yol.read_text(encoding='utf8'))} karakter")
