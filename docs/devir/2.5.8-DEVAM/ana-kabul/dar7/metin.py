"""Altıncı bağımsız kontrol dalgasının metinleri (S-258-109 … 122, Silineni Kurtarma, iki yönlü müşteri, ekran teslimleri, beşinci dalganın düzeltmeleri): python3 -I metin.py <YENİ ağaç> <ÖNCEKİ ağaç> <ESKİ ağaç (2.5.7)>  → dar7/<paket>.md + ORTAK.md
Sorular, kullanıcının gördüğü hâliyle AYNEN alınır; ana oturumun altına yazdığı notlar (çelişki denetimi, çözüm, kaynak) verilmez."""
import re
import sys
from pathlib import Path

KOK = Path(__file__).resolve().parents[5]
BELGE = "\n".join((KOK / f"docs/devir/2.5.8-SORULAR{ek}.md").read_text(encoding="utf8") for ek in ("", *(f"-{n}" for n in range(2, 13))))
TARAMA = (KOK / "docs/devir/2.5.8-EKSIK-TARAMASI.md").read_text(encoding="utf8").split("\n")
YENI, ONCEKI, ESKI = sys.argv[1:4]
IKI_YONLU = sys.argv[4] if len(sys.argv) > 4 else ""  # iki yönlü müşterinin farkı (S-258-122'nin yanıtından sonra): "<a>..<b>"
YANIT = {122: "", 123: ""}
NOT = re.compile(r"^(ÇELİŞKİ DENETİMİ|HAZIR ÇÖZÜM|ÇÖZÜM:|KAPSAMI|SONUCU|EK OLGU|DAHA SADE HÂLİ|UÇ DURUM, |DIŞINDA KALAN|Kaynak:|Dayanak:|S-D5-1|1'i kabul eden|Yayımlanmış ikiz|BAŞ MİMAR)")
SON_TUR = "KULLANICI bu aile için AYNEN şunu kabul etti: \"Son bir tur … Bundan sonra çıkan yeni uç durum düzeltilmez, yazılır.\" → yeni bir uç durum bulursanız yine yazın (sınıfı ve `ucDurum: true`); günlük işte çıkan yanlış sayı ya da 2.5.7'de doğru olanın bozulması ise uç durum değildir, açıkça söyleyin."
ORTAK_SINIR = "BİLİNEN SINIR ya da yanıtı verilmiş konu, bulgu değildir: 61, 69, 70, 75, 78, 79, 86, 90, 104, 105, 115 (aynı gün iki taksitli satış, iki kapora), 119 (kartla aynı gün Alacak Yaz + borcu büyütme), 121'in 4. ve 5. satırı · 122 ve 123 (hem mal alınan hem mal satılan carinin ödenmiş faturasının gecikmiş görünmesi: kullanıcıya soruldu, düzeltmesi ayrıca incelenecek) · aynı caride Gider Ödemesi işaretleme sırası (S-258-35, ayrı iş) · "

PAKETLER = {
    "degersiz": dict(
        baslik="Şüpheli alacaktan çıkarılan, tutarı faturaya eşit olan ve stoktan iade edilen Değersiz",
        fark=["02f877f51", "12a3b5a9e", "a0ab91c04", "8cf2542c4", "fb5f6ae1d", "0d596b517", "96e2d61ef"],
        sorular=[112, 116, 120, 50, 27, 28, 99], isler="112, 116, 120 (50, 27, 28 ve 99 dayandıkları onaylı kurallardır; 28'in iki örneği 120 ile değişti)",
        yorum=[
            "112: şüpheliye hangi borcun alındığı, kayıt alınırken saklanır (göç 72'nin ikinci alanı). 2.5.8'den önce alınmış kayıtta başka kayıt alınırken ya da çıkarılırken yazılır. Çıkarılan borcu açık kalan kayıt tutamaz; kayıttan sonra kartlanan borç da o kaydındır.",
            "120: şüpheliye alınan tutar bir faturanın açığına kuruşu kuruşuna eşitse o fatura kaydın kendi borcudur; birkaç faturanın toplamına eşitse de belli sayılır. Tutar hem tek faturaya hem en eski borçların toplamına eşitse tek fatura seçilir. Kayıttan SONRA kesilen eşit tutarlı fatura kaydın sayılmaz. Çıkarılmış kayıt borcunu sonra alınan kayda karşı tutmaz. Güncellemeden sonra yazılanlarda geçerlidir; 2.5.7'de yazılmış satırda hiçbir sayı değişmez.",
            "28'in değişen örnekleri: 583 yerine 1.000, 917 yerine 500; sonradan eski tarihli borç girilince susmak yerine 1.500.",
            "116: değersiz yazılmış stok satışında stoktan Müşteri İadesi de durur ve aynı üç adımı yazar. İade önce değersiz yazılmamış satıştan sayılır; faturası değersiz yazılmış malın stoktan iadesi de durur.",
            "\"Kısmî\" ve \"Çıkarılan Aynı Oran\" yazımlarında KDV payı artık yazılır.",
            ORTAK_SINIR + "tutarı hiçbir faturaya eşit olmayan iki kayıt (bugünkü gibi) · 2.5.7'nin dökümsüz satırı (koruma ve döküm yok) · kayıt şüphelide BEKLERKEN Gecikmiş (bugünkü gibi) · iki kayıt şüphelideyken girilen iadenin kaydın tutarını düşürmemesi · iadeyle aynı gün şüpheliye alınan borcun o gün değersiz yazılamaması · değersiz olmayan ikinci satışın iadeden sonra silinmesi · peşin satılmış malın açık hesaba iadesi.",
        ],
        bak="müşteri: tek fatura, iki eşit fatura, üç fatura, fatura + Borç Yaz, taksitli, avanslı, iki kayıtlı, biri çıkarılmış · sıra: Al → Çıkar → Al; Al → yeni fatura → Değersiz; Değersiz → sil → geri yükle → yeniden yaz; kısmi + kısmi · KDV payının tutarı ve nedeni (pencere, satır, mizan 191) · stoktan satış + Değersiz + stoktan iade (kısmi, tam, iki satış, başka ürün, silme, geri yükleme) · devredilmiş yıl, kilitli dönem, Devri Yenile, yedekten dönüş · Yaşlandırma ve Gecikmiş aynı borcu mu söylüyor",
    ),
    "kart-iade": dict(
        baslik="Sonradan büyüyen borcun taksit kartı; kilitli yılda iade; geri yüklenen kart",
        fark=["c1d3d2fd2", "a67e00f84", "2aea7eae2", "c248487ed", "41a4dedc3", "b7ebe93da", "c1da172b1", "94f4ece08"],
        sorular=[113, 114, 100, 81, 77], isler="113 (iki satır), 114'ün birinci örneği, 100 ve 81'in beşinci kontrolde çıkan eksik yolları (77 dayandıkları onaylı kuraldır)",
        yorum=[
            SON_TUR,
            "113: karttaki borç sonradan büyürse artan kısım karta girmez, faturanın kendi vadesiyle ayrı durur; artış geri alınınca kart eski hâline döner. Kartı açarken var olan borcun tutarı kartla birlikte saklanır; 2.5.8'den önceki büyümeler bilinmez. Yalnız BÜYÜYEN borçta sonraki iadeler yeniden paylaştırılmaz (77 geri alınan kayıt içindir).",
            "114: yalnız BİRİNCİ örnek düzeltildi (yıl kilitliyken yazılan iade, iadeden ÖNCE kaydedilmiş bağsız paranın kapattığı taksiti başka işe kaydırmaz; ölçü kayıt anıdır). İkinci ve üçüncü örnek uç durumdur, böyle kalır. Para, Alacak Yaz, stoktan iade ve başka iadenin artanı aynı sayılır.",
            "Kilit DURURKEN kartın Tutar'ı küçülmez (KS41-2 = B), yalnız Kalan'ı kendi işinden düşer.",
            ORTAK_SINIR + "aynı faturada art arda Düzenle ya da artırılmış faturaya iade (S245 = C) · karttan önce yazılmış Mahsup Et'in artıştan sonra önce kart dışındaki kısmı kapatması · iki kartından biri stoktan iadeyle sıfırlanmış iş · iade + iki ayrı borcun büyümesi + birinin geri alınması.",
        ],
        bak="ölçü 1: açık kartların Kalan toplamı + kart dışındaki borç = bakiye; ölçü 2: büyüt → geri al ikizi hiç yapılmamışla aynı; ölçü 3: TEK KARTLI ve kilitsiz müşteride ÖNCEKİ ağaçla hiçbir sayı ayrılmaz · büyütme yolları: fatura Düzenle, Borç Yaz düzeltme, stok satışı düzeltme, kartın kendi Toplam'ı, Mevcut Borç kartı, kısmen taksitli kart · sonra iade, tahsilat (karttan / cariden), Mahsup Et, indirim, çek, silme, geri yükleme · kilit 31.12, yıl devri, Devri Yenile, kilidin kalkması",
    ),
    "alacak-indirim": dict(
        baslik="Kalanın Tamamını düğmesi carinin alacağını istemez; taksit indirimi faturada da düşer",
        fark=["3560605fe", "04c112e1e", "bcfc700cc", "26a5707d9"],
        sorular=[111, 118, 92, 91, 7, 14, 101], isler="111, 118, 91 ve 101'in beşinci kontrolde çıkan eksik yolları (7, 14 ve 92 dayandıkları onaylı kurallardır)",
        yorum=[
            "111: düğmenin düştüğü alacak, belgenin kendi yönündeki ve belgeye gerçekten ulaşan paradır; müşteride alacak, tedarikçide borç düşer. Hem alıp hem satan caride not düşülmez; taksitli belgede cümle kısalır; müşteriye geri verilen para avans sayılmaz.",
            "118: taksit indirimi fatura durumunda da kendi taksitlerinden düşer; faturada \"Ödenen\" sayılmaz, ayrı satırda yazar (S-258-14 = A).",
            SON_TUR,
            ORTAK_SINIR + "indirimli satışın tam iadesi (müşteri indirim kadar alacaklı kalır) · iki indirimden biri silinince kuruş farkı · taksitleri tamamen silinmiş kartta Kalan'ın indirim kadar fazla görünmesi · araya tahsilat girerse indirimin yeniden bölünmesi.",
        ],
        bak="müşteri ve tedarikçi; avansı, elle Alacak'ı, iade alacağı, kısmi ödemesi olan; ikisi birden · fatura formu (yeni, taslak, Düzenle, Kopyala, siparişten), peşin / kısmi / taksitli · düğmenin tutarı, yanındaki cümle, kaydedilen ödeme, sonra faturanın durumu ve bakiye · indirim: eşit / son taksit, tamamı, ödenmiş taksit, iki indirim, silme, düzeltme, geri yükleme, kart kapama, iade, Mahsup Et, devir; faturanın Ödenen / Kalan / Durum'u, Açık Faturalar, takvim, Vade Takip, kart aynı sayıyı mı söylüyor",
    ),
    "iki-yonlu": dict(
        baslik="Hem alınan hem satılan carinin ödenmiş faturası gecikmiş görünmez",
        fark=["IKI_YONLU"],
        sorular=[37, 122, 123], isler="37'nin birinci satırı ve 122",
        yorum=[
            "S95 = A (kullanıcı): karşı yönlü kalemler netleştikten sonra gelen bağsız ödeme önce KENDİ tarafının kalemini kapatır, netleşme kalanlar arasındadır. S102 = A: önceki günlerin netleşmesi en yenisinden başlayarak geri alınır. S97 = A: ödemenin kendi gününde yapılmış netleşme yerinde kalır. S105 = A: gelen alış önce açık alış iadesi alacağından, kalanı verilen avans dahil tek vade sırasıyla düşer.",
            "Satışı önce müşterinin kendi avansı kapatır (122'nin üçüncü örneği); alışta bu, yalnız iadesi olan iki yönlü caride uygulanır (S105 = A ile çelişmesin diye).",
            "Gider Ödemesi'nin borca giden payı yazılırken ölçülür ve saklanır; yeni sıraya göre yalnız güncellemeden sonra yazılanlar hesaplanır.",
            "Karşı yönlü iki fatura, fatura durumunda birbirini YALNIZ Mahsup Et ile kapatır.",
            ORTAK_SINIR + "123 (uç durum) · S106, S107, S108 = C · borcu başka parayla kapanmış Mevcut Borç kartlı iki yönlü caride eski görünüm · takvimde ayrı satır olarak çıkmayan iade borcumuz.",
        ],
        bak="ölçü 1: fatura listesi = kart = takvim = Vade Takip = hatırlatma (kalem kalem); ölçü 2: kalemlerin toplamı = bakiye; ölçü 3: TEK YÖNLÜ caride ÖNCEKİ ağaçla hiçbir sayı ayrılmaz (gerileme araması: en önemli ölçü); ölçü 4: devirli = kilitli = açık yıl · iki satış + bir alış, üç belge, aynı gün, vadeli, Borç / Alacak Yaz, avans, kaporalı taksit, çek, kart, Mahsup Et, Gider Ödemesi, şüpheli alacak, iade (bir / iki yönde, stoktan), silme, düzeltme, geri yükleme, iptal · 5.000 hareketli caride süre",
    ),
    "kurtarma": dict(
        baslik="Silineni Kurtarma: fatura, taksit, mahsup, banka hesabı, POS ve personel kartı geri döner",
        fark=["5a85ac082^1..5a85ac082"],
        sorular=[31, 32, 33, 34, 12], isler="31 … 34 (12 dayandıkları onaylı kuraldır)",
        yorum=[
            "Silinen fatura bütün etkileriyle (stok, cari, kasa, mahsup, taksit kartı, tekrar) döner; birlikte silinenler Silinenler'de tek satırdır ve tek tuşla döner. Dönüşte yapılamayan parça, kullanıcıya adıyla yazılır.",
            "Kilitli döneme ya da devredilmiş yıla dönüş durur ve nedeni Türkçe yazılır.",
            ORTAK_SINIR + "arada mahsubun yerini başka tahsilat aldıysa ya da kart yeniden kurulduysa mahsup / taksit dönmez · silinmişken devri yenilenen Ocak iadesi dönmez · silinen personel kartı eski yedeklerde durur · açılış kaydı bulunmayan banka hesabı açılışsız döner · carisiyle silinen stok hareketinin satırı yeni kimlikle döner · silinmişken aynı iş için yeni tekrar kurulduysa iki tekrar çalışır.",
        ],
        bak="ölçü: sil + geri yükle ikizi hiç silinmemişle aynı (bakiye, Gecikmiş, kart, kasa, banka, stok adedi ve maliyeti, Alış Fiyatı, KDV, mizan, Değişiklik Geçmişi) · sıra: arada tahsilat, iade, Düzenle, aynı numara, cari silme, ürün silme, kilit, devir, Devri Yenile, yedekten dönüş · iki kez geri yükleme, iki kişi aynı anda, yetkisiz kullanıcı, öbür şirket · 200'den çok satırlı toplu silme · taslak, iptal edilmiş, e-Belge'li, iadeli, çekli, taksitli, dövizli belge · red iletileri: ne oldu, neden, ne yapmalı",
    ),
    "ekran": dict(
        baslik="Ekranların küçükleri, telefonun ikinci sekmesi, dar pencere",
        fark=["461429d91^1..461429d91", "be60a8e70..941037221", "71aa37856", "fb2bbf52d^1..fb2bbf52d", "48f40f42b", "03809d453", "18372c489"],
        sorular=[121, 117, 38], isler="121'in ilk üç satırı, 117, 38'in aşağıda yazılı satırları ve müşteri istekleri: üst satırdaki \"canlı\" yazısı ile duran saat kalktı; dar pencerede fatura formunun ve kartının kalemleri kesilmez",
        satirlar=["T1-21", "T1-22", "T1-25", "T1-27", "T1-29", "T1-32", "T1-33", "T1-36", "T1-37", "T1-59", "T1-63", "T1-66", "T2-41", "T2-50", "T2-56", "T2-62", "T2-65", "T2-78", "T2-80", "T3-22", "T3-36", "T3-50", "T3-51", "T3-64", "T4-22", "T4-25", "T4-28", "T4-29", "T4-31", "T4-35"],
        yorum=[
            "Olağan genişlikte (1366 ve üstü) hiçbir ekranın görünümü değişmez; 760 piksel ve altında fatura formunun ve kartının kalemleri Teklif formundaki gibi alt alta dizilir.",
            "Dokunulmamış Düzenle'den Vazgeç sormaz; dokunulmuşsa sorar. Kaydedilmiş taslakta Vazgeç önceden de sormuyordu, öyle kaldı.",
            "WhatsApp'ta eleme nedeninin adı \"Telefon Yok\" yazılır; eski gönderimlerde eski yazım durur.",
            "Tarayıcıyla bakılmaz (ana oturum görüntülerine baktı); siz kodu okuyun, sunucu yanıtını ve istemci işlevlerini node'da deneyin.",
            ORTAK_SINIR + "çok dar pencerede öbür büyük tablolar yana kayar · çok uzun tek resimde bilgi yazısının küçüklüğü · serbest sayfada önceki kaydın düğmeleri · üst üste pencerede çift tıklama yalnız üsttekini kapatır · aynı numara iki satırdaysa ad yazılmaz · bağlantı kopukken arama kutusunun daralması.",
        ],
        bak="yetkisi kısıtlı kullanıcıya görünmemesi gereken ad, tutar ya da telefon bu ekranlarda görünüyor mu (Kaydım Nerede, Hızlı Arama, ipuçları, bildirimler) · öbür şirketin verisi · iki sekme ve iki kullanıcı: eski yanıtın yeninin üstüne yazması, açık formun silinmesi · çift tıklama ve Enter'ın iki kayıt açması · boş veri, tek kayıt, 10.000 satır · HTML kaçışı (ad içinde < > \" ') · eski tarayıcı önbelleğiyle açılan ekran",
    ),
    "duzeltmeler": dict(
        baslik="Beşinci kontrolün düzeltmeleri: tekrarlayan fatura, rapordaki ad, yurt dışı numara, Mizan düğmesi, kart satır no, yüksek karşıtlık",
        fark=["adbfd172c", "86b921c28", "fa6749338", "cfc4816d9", "36d136a4a", "00c938dcc", "bb7d5bcf4"],
        sorular=[98, 94, 106, 103, 109, 110], isler="98, 94, 106, 103'ün beşinci kontrolde çıkan eksik yolları; 109 ve 110",
        yorum=[
            "98: devredilmiş dosyada elle yeniden kurulan tekrar eskisiyle bire bir eşleştirilir: önce eskinin son belgesinden kurulan, sonra kalemleri aynı olan, sonra bütün kalemlerini taşıyan; hangisi olduğu belli değilse hiçbiri durmaz. Kalemin adından ay ve yıl atılır. Durdurulup ya da faturası iptal edilip yeniden kurulan aynı iş tek iştir.",
            "106: kişinin adı, ekranda o satırda görünen addır; kişi ilk iki hücrede değilse \"kimlik · kişi\" yazılır.",
            "103: nerede bittiği belli olmayan yurt dışı numarada WhatsApp düğmesi çıkmaz; Türk cep numarası her yazımda tanınır (önünde sabit hat, T.C. no ya da sıra no olsa da). Programın müşterilerinin yurt dışı numarayla işi azdır (kullanıcı): bu konuda yalnız YANLIŞ kişiye giden düğme ya da kaybolan Türk numarası bulgudur.",
            "109: tutarı boş açılış satırı kartta ve raporda görünmez, toplam ve bakiye değişmez. 110: yalnız Windows Yüksek Karşıtlık açıkken.",
            ORTAK_SINIR + "kalemin adı değişmiş, aralığı farklı ya da iki faturaya bölünmüş tekrarın eskisi durmaz · ofis Ocak'ı hiç kesmemişse Ocak taslağı da gelmez · Belgeler ve Kayıt Tahsilatları raporunun saklanmış adı · \"+\"sız yurt dışı numara · karta önceden eklenmiş notlu numara.",
        ],
        bak="aynı carinin iki farklı aylık işi, aynı adlı iki kalem, üç tekrar, tekrar + elle fatura, durdur / sürdür, iptal, devir + Devri Yenile, iki kez açılış (çift taslak çıkmamalı) · rapor: gizli sütun, adı değişen sütun, yinelenen numara, silinmiş satır, 2.000 notlu dosyanın süresi · bilinen Türk cep yazımlarının tümü (0532, +90 532, 90532, boşluk, tire, parantez, iki numara aynı hücrede) · kart satır numarası: silinen, eklenen, devreden taksit",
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
    if p["fark"] == ["IKI_YONLU"]:
        if not IKI_YONLU:
            continue
        p["fark"] = [IKI_YONLU]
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

ortak = (Path(__file__).parents[1] / "dar6/ORTAK.md").read_text(encoding="utf8")
for eski, yeni in (("beşinci dalga", "altıncı dalga"), ("kabul258/dar6/<paket>", "kabul258/dar7/<paket>"), ("ana-kabul/dar6/kos.sh", "ana-kabul/dar7/kos.sh")):
    assert ortak.count(eski) == 1, eski
    ortak = ortak.replace(eski, yeni)
Path(__file__).with_name("ORTAK.md").write_text(ortak, encoding="utf8")
kos = (Path(__file__).parents[1] / "dar6/kos.sh").read_text(encoding="utf8")
assert kos.count("kabul258/dar6;") == 1
Path(__file__).with_name("kos.sh").write_text(kos.replace("kabul258/dar6;", "kabul258/dar7;"), encoding="utf8")
