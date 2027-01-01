"""Beşinci bağımsız kontrol dalgasının metinleri (S-258-98 … 107, Değersiz paketi, dördüncü dalganın düzeltmeleri, rapor teslimi): python3 -I metin.py <YENİ ağaç> <ÖNCEKİ ağaç> <ESKİ ağaç (2.5.7)>  → dar6/<paket>.md + ORTAK.md
Sorular, kullanıcının gördüğü hâliyle AYNEN alınır; ana oturumun altına yazdığı notlar (çelişki denetimi, çözüm, kaynak) verilmez."""
import re
import sys
from pathlib import Path

KOK = Path(__file__).resolve().parents[5]
BELGE = "\n".join((KOK / f"docs/devir/2.5.8-SORULAR{ek}.md").read_text(encoding="utf8") for ek in ("", "-2", "-3", "-4", "-5", "-6", "-7", "-8"))
TARAMA = (KOK / "docs/devir/2.5.8-EKSIK-TARAMASI.md").read_text(encoding="utf8").split("\n")
YENI, ONCEKI, ESKI = sys.argv[1:4]
NOT = re.compile(r"^(ÇELİŞKİ DENETİMİ|HAZIR ÇÖZÜM|ÇÖZÜM:|KAPSAMI|SONUCU|EK OLGU|DAHA SADE HÂLİ|UÇ DURUM, |DIŞINDA KALAN|Kaynak:|Dayanak:|S-D5-1|1'i kabul eden|Yayımlanmış ikiz|BAŞ MİMAR)")
SON_TUR = "KULLANICI bu aile için AYNEN şunu kabul etti: \"Son bir tur … Bundan sonra çıkan yeni uç durum düzeltilmez, yazılır.\" → yeni bir uç durum bulursanız yine yazın (sınıfı ve `ucDurum: true`); günlük işte çıkan yanlış sayı ya da 2.5.7'de doğru olanın bozulması ise uç durum değildir, açıkça söyleyin."
ORTAK_SINIR = "BİLİNEN SINIR ya da yanıtı verilmiş konu, bulgu değildir: 75 (karttan kalanından fazla para) · 78 · 79 (çok işli dizide serbest kalan paranın hangi öbür karta yazıldığı) · 86 (dört satır) · 90 · 104 · 105 · "

PAKETLER = {
    "iki-kart": dict(
        baslik="Bir işin iki taksit kartı tek kart gibi; kilit kalkınca iadenin baştan paylaştırılması",
        fark=["0cc1838cb", "7725f8ccf", "1b3c3ab6d", "99f7cd836", "314e96602"],
        sorular=[100, 76, 87, 62], isler="100'ün altı satırı (76, 87 ve 62, aynı kuralın önceden onaylanmış hâlleridir)",
        yorum=[
            SON_TUR,
            "100: bir işin borcu iki karta bölünmüşse iade, Mahsup Et ve kart seçilmeden alınan para iki kartın taksitlerine TEK LİSTEYMİŞ gibi vade sırasıyla yazılır; ölçü: aynı işlemler tek kartta yapılsaydı taksit taksit kalan, kartların Kalan toplamı ve her günün Gecikmiş'i aynı çıkar. Kartların açılış sırası sonucu değiştirmez.",
            "İki kartın aynı işin kartı sayılması, kart açılırken borcu belliyse olur; hangi borcun kartı olduğu belli olmayan kartlarda 2.5.7'deki davranış kalır (S-258-66 = A).",
            "Kilit (Dönem Kilidi ya da yıl sonu devri) DURURKEN kartın Tutar'ı küçülmez (KS41-2 = B), yalnız Kalan'ı kendi işinden düşer. Kilit kalkınca işin bütün kartları, iade hiç kilitli yazılmamış gibi baştan paylaştırılır (KS42-4 = A); kilit yeniden konunca eski hâline döner. Kilitliyken yazılan iadede işin bütün kartları nota alınır.",
            "İadeden sonra taksitleri elle yeniden bölünmüş karta dokunulmaz. Silinen ödemenin geri yüklenmesinde sonraki iadeler yok sayılarak ölçülür, sonra yeniden kesilir.",
            ORTAK_SINIR + "kilit dururken aynı işte Mahsup Et ve iade varsa Ödenen / İade sütunlarının bölünüşü (kalanlar doğru) · kilitliyken önce stoktan, sonra faturadan yazılan iki iade · silinen \"Mevcut Borç\" kartından sonraki iadenin yeri (2.5.7'de de böyle) · güncellemeden önce kilidi kalkmış kartın kendiliğinden değişmemesi · kilit kalkınca iki karttan hangisinin küçüldüğünün açılış sırasına bağlı olması (toplam aynı).",
        ],
        bak="ölçü 1: açık kartların Kalan toplamı = borç; ölçü 2: Ödenen'lerin toplamı alınan parayı aşmaz; ölçü 3: iki kart = tek kart; ölçü 4: devirli = kilitli = (kilit kalkınca) açık yıl; ölçü 5: TEK KARTLI müşteride hiçbir sayı ÖNCEKİ ağaçtan farklı çıkmaz (gerileme araması: en önemli ölçü) · tek kartlı iade, Mahsup Et, kısmen bölünmüş kart, faturanın kendi kartı, kaporalı, indirimli, kapatılmış kart, üç kart, iki iş × iki kart, alış kartı (tedarikçi) · iade: kısmi, tam, iki iade, nakit geri ödemeli, faturasız stok iadesi; iptal, küçült, sil + geri yükle · Mahsup Et: fatura, çek, tedarikçi faturası; geri al; kartlardan önce / sonra, iki kartın arasında; alış kartlardan önce kesilmiş · kilit: konma, kalkma, yeniden konma, başka güne alma; devir, Devri Yenile, ikinci devir · çok iadeli müşteride kilidi kaldırmanın süresi",
    ),
    "kart-borcu": dict(
        baslik="Kartın hangi borcun kartı olduğu; geri alınan kayıttan sonraki iadenin eksik yolları",
        fark=["ea08c8925", "d3552367d", "9321946c2"],
        sorular=[81, 107, 77, 62], isler="81 ve 77'nin eksik kalan yolları, 107 (62 dayandıkları onaylı kuraldır)",
        yorum=[
            "81: kartın borcu, kart AÇILIRKEN belliyse o anda bir kez yazılır; borcun ya da kartın tutarı sonradan değişse de kart o borcun kartı kalır. 2.5.8'den önce açılmış kartlar güncellemeden sonraki ilk açılışta bir kez doldurulur (2.5.8'den ÖNCE yapılmış fatura değişikliği bilinemez: bilinen sınır). Borç değişmez, yalnız Gecikmiş ve dağılım değişir.",
            "81'in yazılmadığı yerler (bilinen sınır): tek borçtan küçük kart ve iki kartlı işin ilk kartı açılırken borcu belli değilse.",
            "107: eski borç Borç Yaz ile girilmiş olsa da kartın tutarı tek bir açık faturaya eşitse kart o faturanındır (S120 = A'nın yalnız (b) örneği değişti; kartın tutarı hiçbir borca eşit değilse S120 ve S123 = C aynen).",
            "77'nin eksik yolları: geri alınan POS tahsilatı, Değersiz Alacak satırı, Yeni Borç kartı, karttaki tutar / dağıtım / taşıma değişikliği ve faturanın çekinin çıkarılması; bunlardan sonra yazılmış mal iadesi yeniden paylaştırılır. Kilitli ya da devredilmiş yılın kartı yeniden kesilmez; elle yeniden bölünmüş karta dokunulmaz.",
            ORTAK_SINIR + "Son Aktarımlar › Geri Al bu kurala bağlanmadı (yazıldı) · faturasız stok iadesinin yazıldığı andaki duruma göre kesilmesi (S162 = B, S166 = B) · karttaki faturaya sonradan BAĞLI tahsilatın fazlasının eski borca gitmesi (S255 = A, S230 = A).",
        ],
        bak="ölçü 1–3 (Kalan toplamı = borç · Ödenen ≤ alınan para · geri alınan işlem hiç yapılmamış gibi) ve ölçü 4 (devirli = devirsiz) · 81: kart açıldıktan sonra faturayı büyüt / küçült / vadesini, carisini, günü değiştir / iptal + yeniden; kartı büyüt / küçült / kapat / aç / sil + geri yükle / yedekten dön; eşit iki borç; dövizli, KDV'li, alış; 2.5.7'de açılmış kart ve 2.5.7 ile devredilmiş dosya (gerçek kodla üretin); ilk açılışta iki şirket; doldurma yarıda kesilirse; ikinci açılışta yeniden yazmıyor mu · 77: her yeni yol için yaz + sil, yaz + düzelt, sil + geri yükle; POS iptali komisyonlu / taksitli; iki iade; iade aynı gün; kilitten önce / sonra · yavaşlama: yüzlerce iadesi olan müşteride bir kaydı silmek",
    ),
    "degersiz": dict(
        baslik="Değersiz Alacak: kendi borcundan düşer; yazılmış borç silinmez, azaltılmaz",
        fark=["23d041078..1b09d2169", "2ecba37d9"],
        sorular=[50, 27, 28, 59, 99, 104], isler="50, 27, 28, 99 (59 ve 104 dayandıkları onaylı kurallardır) + göç 72",
        yorum=[
            "50: program, Değersiz yazılan tutarın hangi borca yazıldığını kayıt anında saklar (göç 72); güncellemeden SONRA yazılanlarda geçerlidir, eski satırlarda hiçbir sayı değişmez. Hangi fatura olduğu bilinmeyen satırda döküm boş kalır, borç eski sırayla kapanır.",
            "27: Değersiz yazılmış faturada iade, iptal, silme, tutar düşürme, cariyi değiştirme ve taksitli iade, kalan yetmiyorsa durur ve yolu (üç adım) yazar. Değersiz yazılan kısma dokunmayan iade serbesttir.",
            "28: program doğru payı bilmiyorsa tutar önermez, nedenini yazar; payın hangi faturadan geldiğini pencerede yazar.",
            "99: aynı koruma Borç Yaz satırında, stoktan açık hesap satışta, Yeni Borç kartında ve borcu Mevcut Borç kartıyla taksitlendirilmiş borçta da geçerlidir. Borcu belli olmayan (birden çok borçlu) kartta, 2.5.7'de yazılmış dökümsüz satırda ve son devirden eski yılın satırında koruma yoktur (bilinen sınır).",
            ORTAK_SINIR + "104: Değersizden önceki tahsilat silinince değersiz tutar yazıldığı borçta durur · şüpheli alacağın yıl kilitlenince geri gelmesi (S-258-29 = A).",
        ],
        bak="müşteri: tek fatura, iki fatura, fatura + Borç Yaz, taksitli, avanslı, karşı carisi olan, Mahsup Et'li, şüphelisi iki kayıtlı · Değersiz: kısmi, tam, iki kez, KDV'li / KDV'siz, aynı gün tahsilatla, sil + geri yükle, düzelt · sonra: iade (kısmi, tam, nakit geri ödemeli, faturasız), iptal, Düzenle (tutar, kalem, vade, cari, tür), sil + geri yükle, taksite çevirme, çek, Mahsup Et, stok satışının silinmesi · durduran cümlenin verdiği yol gerçekten yürüyor mu (ÇIKMAZ var mı) · defter: 689, 128, 129, 191 fişleri ve Mutabakat Testi · kilit, devir, 2.5.5–2.5.7 ile devredilmiş dosya, 2.5.7'nin Değersiz satırları, yedekten dönüş, ikinci şirket, göç 72 iki kez · Gecikmiş, hatırlatma, Yaşlandırma, Vade Takip aynı sayıyı mı veriyor",
    ),
    "indirim-kapora": dict(
        baslik="İndirimden sonra alacaklı müşteri; silinen kapora; yetkisize görünen indirim cümlesi; Kalanın Tamamını Öde",
        fark=["b22505f51", "f48cd3026", "d75e59607", "6fd944bb9"],
        sorular=[101, 102, 91, 92, 97], isler="101 (üç satır), 102 (iki satır), 91 ve 92'nin eksik kalan yerleri (97 dayandıkları onaylı kuraldır)",
        yorum=[
            SON_TUR,
            "101: indirimi duran kartın borcunu kaldıran ya da indirimin altına indiren her yol durur ve \"önce indirimi silin\" der (iptal, peşine çevirme, silinmiş / kapatılmış Mevcut Borç kartı, stoktan satışın silinmesi dahil); indirim geri yüklenirken kartın kalanını aşıyorsa geri gelmez, nedeni yazar; bölünmemiş kartta karttan en çok indirimden sonraki kalan alınır.",
            "101'in sınırları: birden çok borcu kapsayan Mevcut Borç kartı silinmiş / kapatılmışken o borçlardan biri iptal edilirse durmaz; indirim satırını başka cariye taşıma ya da Borç'a çevirme serbest; taksitleri tamamen silinmiş kartta Kalan indirim kadar fazla görünür.",
            "102: kapora, kartın gününe kadar (o gün dahil) alınmış ve BUGÜN duran paradır, en çok faturada yazılı kapora kadar; silinen, azalan, günü ilerleyen, başka cariye taşınan ya da karşılıksız çıkan kapora taksitlerden düşülmez; taksitlerin toplamı faturayı aşmaz. Sınır: araya başka açık fatura girerse kartın kalanı o kadar artar.",
            "91 (S-258-19 = A ile): taksit kartlarını görmeye yetkisi olmayan kişiye çıkan cümlede kartın günü ve kalanı yazmaz.",
            "92: düğmenin düştüğü avans yalnız belgenin kendi yönündeki, belgeye gerçekten ulaşan paradır; karşı yönün borcu avans sayılmaz.",
            ORTAK_SINIR + "indirimli satışın tam iadesinde indirim kadar eksi bakiye (bilinen sınır) · parça parça faturada kuruş farkı (54 = A) · siparişten gelen faturada kutu işaretli gelir.",
        ],
        bak="ölçü 1–3 (Kalan toplamı = borç · Ödenen ≤ alınan para · geri alınan işlem hiç yapılmamış gibi) · 101: indirim yaz / sil / geri yükle / düzelt × faturayı iptal, Düzenle (azalt, peşin, açık, cari), iade, borcu sil, kartı kapat / sil / aç, taksit sil / ekle, karttan ve cariden tahsilat; iki indirim; iki kart; tedarikçi kartı; kilit ve devir · durduran cümlenin verdiği yol yürüyor mu (ÇIKMAZ var mı), olağan işleri gereksiz durduruyor mu · 102: kapora sil, azalt, günü değiştir, carisini değiştir, çek / POS kaporası karşılıksız / iptal, geri yükle; sonra Otomatik Dağıt, faturayı büyüt / küçült, taksit ekle / sil; siparişten parça parça fatura; kilit ve devir · 92: hem müşteri hem tedarikçi olan cari, çek / POS, kısmi yazılmış ödeme satırı, düzenleme, taslak, iade belgesi, makbuz, avansı görmeye yetkisi olmayan kullanıcı",
    ),
    "tekrar": dict(
        baslik="Devirden sonra iki kez gelen tekrar taslağı; tekrar ve arşiv aramasının eksik yerleri",
        fark=["0f5ff7d66", "4c3ecdb1a"],
        sorular=[98, 94, 96], isler="98, 94 ve 96'nın eksik kalan yerleri + göç 73",
        yorum=[
            "98 yalnız devri 2.5.7 ve öncesiyle yapılmış dosyada, güncellemeden sonraki ilk açılışta BİR KEZ işler (2.5.8 ile devredilende tekrar hiç durmaz). Kalemin adından ay ve yıl atılır (\"Aralık 2026 Kira\" = \"Ocak 2027 Kira\"), fiyata bakılmaz; yeniden kurulup sonra durdurulmuş tekrar da eskisini durdurur; hangisi olduğu belli değilse hiçbiri durmaz. Program bir kez, Faturalar'ın üstünde söyler.",
            "98'in sınırları: kalemin adı gerçekten değişmiş, aralığı farklı ya da tek belgedeki işler iki faturaya bölünmüşse eskisi durmaz; aynı adla yeni kurulmuş ikinci iş eskisini durdurabilir (faturadan yeniden başlatılır); ofis Ocak'ı hiç kesmemişse Ocak taslağı da gelmez.",
            "94: liste, ön denetim ve sayfanın açılışındaki okuma tekrarı kapatmaz; yalnız bunu açıkça söyleyen istek kapatır. Devri Yenile oturumunda tekrar taslağı yazılmaz. Ön denetimden önce günü gelmiş taslak hazırlanır.",
            "94'ün sınırı: devirden sonra İLK taslak gelene kadar ve son taslak silinirse sıradaki taslak gelene kadar tekrar yeni yılda durdurulamaz.",
            "96: arşiv silinmiş, değişmiş ya da okunamıyorsa bütün yollar aynı cümleyi yazar: \"Destek ekibini arayın; arşiv devir yedeğinde duruyor.\" Hiç arşivi olmayan (devredilmemiş) programda bu cümle çıkmaz.",
            "PROGRAM KURALI (kullanıcı, AYNEN): \"devir yapılırken bir sebeple duruyorya, nedenini kullanıcıya açıkça türkçe yazsın program\" — devri durduran her neden: ne oldu, neden duruyor, ne yapmalı.",
            ORTAK_SINIR + "2.5.4 ve öncesiyle devredilmiş dosya.",
        ],
        bak="2.5.7'nin gerçek koduyla devredilmiş dosya: eski tekrar + yenisi elle kurulmuş / kurulmamış; iki eski tekrar; aynı müşteride iki ayrı iş (kira + aidat); aynı adlı iki müşteri; alış, hizmet, makbuz, iade şablonu; aylık / üç aylık / yıllık; bitiş günlü; şablonu silinmiş / iptal; iki şirket · ilk açılış yarıda kesilirse, iki kez açılırsa, iki bilgisayar aynı anda; ay başı, ay sonu (31'i), yılbaşı, İstanbul saati · durdurulan tekrarın faturadan yeniden başlatılması · aynı ay iki taslak ya da hiç taslak · Devri Yenile (sür ve vazgeç), Devri Geri Al, ikinci devir, yedekten geri yükleme, sıfırlama, silinmiş şirket · yetkisi az kullanıcıda şerit ve liste · arşiv: silinmiş / bozuk / hiç yok iken iade araması, tekrar listesi, ön denetim · eski sürümden (2.5.5, 2.5.6) göç 73",
    ),
    "telefon": dict(
        baslik="Yurt dışı telefon; raporda düzeltilmiş ad; Kayda Git ve Kayıt Notları'nın eksik yerleri",
        fark=["eab9812a0", "b7e2b7e6c", "9353b6d65", "6cf67d5a8"],
        sorular=[103, 106, 84, 85, 88, 48], isler="103, 106, 85 (4. satır) ve 88'in eksik kalan yerleri (84 ve 48 dayandıkları onaylı kurallardır)",
        yorum=[
            SON_TUR,
            "103: telefon TEK okuyucuyla okunur (kart, toplu gönderim, Ödeme Hatırlatma, teklif, telefon uygulaması aynı sonucu verir). Nerede bittiği belli olmayan yurt dışı numarada WhatsApp düğmesi çıkmaz. Türk numaralarında 2.5.7'ye göre hiçbir fark olmaz. Karta elle eklenen \"0049…\" + olarak saklanır; \"+\"sız yazılmış yurt dışı numara ve tabloda \"0049…\" 2.5.7'deki gibidir (2.5.4 kararı).",
            "103'ün sınırları: \"+41 79 123 45 67 2 kişi\", \"+49 170 1234567 2 kişi\", \"+43 664 123456-12\", \"+376 312 345 · 2\" yazımlarında düğme çıkmaz; kısa numaranın arkasındaki \"-12\" numaraya katılır; karta önceden eklenmiş notlu numaralar düzelmez; aynı hücrede ilk numara belli değilse ikinciye açılır; fazla haneli (15'i aşan) numara belli değildir.",
            "106: raporda kişinin programda düzeltilmiş (ekranda görünen) adı yazar. Belgeler ve Kayıt Tahsilatları raporu o gün saklanmış adı basar (kapsam dışı).",
            "85 / 4: sohbet iletisi 2.5.8'den başlayarak gönderenin açık sayfasını saklar, Kayda Git o sayfayı açar; eski iletide birden çok sayfa varsa sorar; aynı kişinin iki satırından ilki açılır, sormaz. 88: silinmiş kaydın sayfası yalnız sayfası bilinmeyen satırda sayılmaz.",
            ORTAK_SINIR + "sayfayı silip aynı listeyi yeni sayfa olarak yükleyen ofiste eski notların \"belli değil\" yazması.",
        ],
        bak="103: yanlış kişiye ileti gidebilecek her yazım YÜKSEK'tir. Türk cep / sabit hat (+90, 0090, 90, 0, boşluk, parantez, nokta, tire çeşitleri, eğik çizgi, iki numara aynı hücrede, sonda not, dahili), KKTC, yurt dışı (Almanya, Avusturya, Hollanda, İngiltere, ABD, Azerbaycan, Suudi Arabistan …), özel boşluk ve tireler; iki ağaçta aynı yazı listesini koşup farkları okuyun · karttaki düğme, cari kartı, taksit, fatura, teklif, Kime?, toplu gönderim, Ödeme Hatırlatma, telefon uygulaması · 106: ad düzeltme, birleştirilmiş ad, gizli sütun, sayfa adı değişmiş, aynı numaralı iki kişi, geri alma, PDF / Excel, çok kayıtlı raporun süresi · Kayda Git: zil, sohbet, Vade Takip, Hızlı Arama, Görevler, rapor; aynı numaralı iki kişi, aynı adlı iki kişi, silinmiş sayfa, yetkisiz kullanıcı, iki şirket",
    ),
    "rapor": dict(
        baslik="Üç raporun ikinci açılışta hazır gelmesi; raporların küçük görünüm satırları",
        fark=["b7e2b7e6c..47a69b430"],
        sorular=[39, 38], isler="39 (Defter Mutabakatı, Hesap Planı Mizanı, Alacak Yaşlandırma) ve 38'in aşağıdaki satırları",
        satirlar=["T1-34", "T2-29", "T2-38", "T2-39", "T2-40", "T2-42", "T2-43", "T2-44", "T2-45", "T2-48", "T2-49", "T2-61", "T2-62", "T2-77", "T4-27"],
        yorum=[
            "39: saklanan sonuç yalnız hiçbir şey değişmemişse verilir: arada tek bir kayıt yazıldıysa, gün döndüyse, kilit, şirket, yetki, süzgeç ya da arşiv değiştiyse yeniden hesaplanır. ESKİ RAKAM GÖSTERMEK YASAK. Yetkisi az olanın sonucu yetkisi çok olana (ve tersi) verilmez. Ekran, PDF ve Excel aynı sonuçtan çıkar.",
            "39'un sınırı: PDF / Excel indirince sonraki açılış yeniden hesaplayabilir (yalnız süre).",
            "38: hiçbir raporda tutar değişmez; yalnız görünüm, sıra, cümle ve düğme. Satırların üretilemeyen ya da işi büyüten kısmı bırakıldı (bulgu değildir). Aynı günlü kalemlerin sırası sabit olur.",
            ORTAK_SINIR + "Mizan'dan Büyük Defter'e geçen düğme yeni eklenmiştir (onaylı).",
        ],
        bak="39 (en önemlisi): her yazma yolundan sonra üç raporun yanıtı baştan hesapla bayt bayt aynı mı: cari, fatura (kes, düzenle, iptal, sil, geri yükle), banka, çek, stok, fiş, KDV mahsubu, şüpheli, personel, ayar (KDV, hesap planı, rapor ayarı, firma adı), kilit, kullanıcı yetkisi ve şirket izni, yedekten geri yükleme, devir, Devri Yenile, Devri Geri Al, arşiv silme, başka bağlantıdan / arka plan işçisinden yazım, program yeniden açılınca; gece yarısı ve İstanbul saati; iki kullanıcı aynı anda; büyük sonuçta bellek · 38: her satırın ekran, PDF ve Excel'deki hâli; yeni cümlelerin gönderdiği menü yolu programda var mı; düğme yetkisiz kullanıcıda; aynı günlü satır sırası değişince toplam ve sayfa bölünmesi; telefonda görünüm",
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
        b += [soru(no), "", "**KULLANICININ YANITI: A**", ""]
    b += ["## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)", *[f"- {s}" for s in p["yorum"]], ""]
    yol = Path(__file__).with_name(f"{paket}.md")
    yol.write_text("\n".join(b), encoding="utf8")
    print(f"{paket}: {len(yol.read_text(encoding='utf8'))} karakter")

ortak = (Path(__file__).parents[1] / "dar5/ORTAK.md").read_text(encoding="utf8")
for eski, yeni in (("dördüncü dalga", "beşinci dalga"), ("kabul258/dar5/<paket>", "kabul258/dar6/<paket>"), ("ana-kabul/dar5/kos.sh", "ana-kabul/dar6/kos.sh")):
    assert ortak.count(eski) == 1, eski
    ortak = ortak.replace(eski, yeni)
Path(__file__).with_name("ORTAK.md").write_text(ortak, encoding="utf8")
kos = (Path(__file__).parents[1] / "dar5/kos.sh").read_text(encoding="utf8")
assert kos.count("kabul258/dar5;") == 1
Path(__file__).with_name("kos.sh").write_text(kos.replace("kabul258/dar5;", "kabul258/dar6;"), encoding="utf8")
