"""İkinci bağımsız kontrol dalgasının metinleri: python3 -I metin.py <YENİ ağaç> <ESKİ ağaç (2.5.7)>  → dar3/<paket>.md
Sorular, kullanıcının gördüğü hâliyle AYNEN alınır (2.5.8-SORULAR.md, -2, -3, -4). Paketin kapsamı commit listesiyle verilir."""
import re
import sys
from pathlib import Path

KOK = Path(__file__).resolve().parents[5]
BELGE = "\n".join((KOK / f"docs/devir/2.5.8-SORULAR{ek}.md").read_text(encoding="utf8") for ek in ("", "-2", "-3", "-4"))
YENI, ESKI = sys.argv[1:3]

SATIR = {
    13: ["ET-58", "ET-02", "ET-03", "ET-01", "ET-05", "ET-06", "ET-56", "ET-47", "ET-07", "ET-27"],
    14: ["ET-59", "ET-60", "ET-57", "1-İ", "ET-14", "ET-28", "ET-64", "ET-10", "ET-44"],
    42: ["2-p3.184", "1-k1.92", "6-p5.5", "3-p2.8", "4-p1.7", "4-p1.11", "T1-23"],
    37: ["ET-63", "2-p3:186", "borcu silinmiş kart", "kalsın", "kalsın", "kalsın"],
}

PAKETLER = {
    "suphe-devir": dict(
        baslik="Şüpheli alacakta aynı gün kuralı, yeni yıl ekstresi, Devri Yenile, eskiyen KDV mahsubu",
        fark=["8b20a3b07", "2fbdc4dc0", "d55426f02", "be782e7d8", "882b3668a", "12e544348", "b56f3f6b4", "15535fad7", "bc6083f75", "326358136", "257a7a527", "554e5c49f", "547505ad0", "caf4c264d", "47a28dbcd"],
        sorular=[11, 57, 59, 60, 67], isler="57'nin 4., 12. ve 13. satırı (devirli müşterinin Kalan'ı, Mahsup Et listesi, mahsubun adı) · 67'nin 6. satırı (devreden KDV)",
        yorum=[
            "S-258-59, SK-55 = C'nin (27.11.2026, \"böyle kalsın\") ve S-M2-1 = B'nin yerine geçer; yalnız şüpheliden ÖNCE yazılmış aynı gün ödemesi için: şüpheliye alınan 3.000'in tamamı hangi tarihle olursa olsun Değersiz yazılabilir.",
            "Kısmen tutulan ödemede \"Normal Cari Hesaba İşle\" kutusu işaretli gelir; kaldırılınca ödemenin tamamı 2.5.7'deki gibi şüpheliden düşer. Tutar düzeltmesi normal borca sığmıyorsa kural kalkar, işlem reddedilmez.",
            "Önceki güne sonradan yazılan ödeme bakiyeyi şüphelinin altına indiriyorsa bugünkü gibi reddedilir. Ödeme silinmişken aynı gün şüpheliye alınıp geri yüklenirse hiç silinmemiş gibi olur; normal borca sığmıyorsa şüpheliden düşer. Geçmiş günle alınan şüpheli kayıt kuralın dışındadır.",
            "S-258-60: satırlar devir anında yazılır; önceden devredilmiş dosyada Devri Yenile ya da sonraki devirle düzelir.",
            "Devri Yenile: yeni yılda mahsup edilmiş ya da tahsilat / çek bağlanmış geçen yıl belgesi iptal edilirse ya da bağlı tutarın altına inerse, 31 Aralık'ta kapanmış belgede de DURUR (S-YEN-1 = A: \"kayıt bağı sessizce kopmaz\"). Toplamı doğru olan kart için uyarı yazmaz.",
            "S-258-67 (6): devreden KDV farkını sonraki bir ayın mahsubu kullandıysa yeni yıla yanlış sayı geçmez, devir durmaz.",
            "Mahsup Et'te geçen yılın fazla ödemesi de aday değildir. Fatura, açık şüphelinin altına düzeltilemez. Önce ödeme, aynı gün şüpheli, sonra fatura iptali reddedilir. Satış formundaki peşin de faturaya bağlı ödeme sayılır.",
            "S-258-61 = C (geçen yılın Cari Listesi'nin ilk açılışı böyle kalır) ve S-258-63 = A (güncellemeden önce yazılmış aynı gün kayıtları eski hâliyle kalır; kılavuzda anlatılır): bulgu değildir. Çekli Değersiz sınırındaki 123,55 / 150 farkı S-258-78 olarak SORULDU: bulgu değildir.",
        ],
        bak="aynı gün önce ödeme sonra şüpheli, önce şüpheli sonra ödeme; nakit, havale, karttan, faturaya bağlı, çekle; ödemeyi düzelt / sil / geri yükle / tarihini değiştir; şüpheliyi düzelt / sil / geri yükle / kısmen çıkar / tahsil et / Değersiz yaz · 1. devir, 2. devir, Devri Yenile, Devri Geri Al; devirli = devirsiz ikizi: ekstre, kart, liste, rapor, PDF, Excel, telefon · Aralık belgesi Ocak'ta değişince Devri Yenile'nin ölçüsü (iade, iade iptali, mahsup, çek, kart) · KDV mahsubu: yapılmamış, eskimiş, yenilenmiş, sonraki ay kullanmış; iki yıl arka arkaya devir · devri durduran iletinin söylediği çare gerçekten uygulanabiliyor mu"),
    "form-numara": dict(
        baslik="Fatura ve teklif formu, yurt dışı telefon numarası, Silinenler araması, siparişin alıcısı",
        fark=["f98876ec5", "10d3d2743", "f3d63790a", "634350422", "7e7e07136", "c601a16b1", "5623c8bb5"],
        sorular=[22, 57, 58, 67], isler="57'nin 4., 12. ve 13. satırı dışındakiler · 67'nin 1., 2. ve 3. satırı",
        yorum=[
            "500'ü aşan seçimde PDF / ZIP nedenini söyler (önceden sessizce ilk 500'ü alıyordu).",
            "Eski kayıtta duran, dokunulmamış tuhaf tarih Kaydet'i durdurmaz. Faturanın ödeme bölümü yeniden çizilirse geçersiz tarih Kaydet'te bir kez söylenir.",
            "0'sız Türk cebi ekiyle yazılmışsa (\"500 111 22 33-12\") yurt dışı sayılmaz; 0'lı yazılışındaki gibi \"Numara eksik ya da fazla haneli\" der.",
            "Yurt dışı numarada tire hem ek (\"- 12\") hem numaranın kendi ayracı olabilir. Tireden önceki rakamlar ülkesinin olağan numara boyundaysa sonrası ektir, kısaysa numaranın son parçasıdır.",
            "Enter önceki listeden seçmez: yazılan adla bire bir tutan tek ürün varsa o gelir, yoksa yeni liste açılır.",
            "İpucundan \"Uygula\"nan fiyat elle yazılmış sayılmaz: ürün değişince yeni ürünün fiyatı gelir. Siparişte Yetkili tekliftendir.",
            "Silinenler'de arama yalnız görünen metne bakar.",
        ],
        bak="insan hızında yazım, Tab, Enter, fare; iki satır arasında gidip gelme; satır sil + ekle; barkod; yavaş ve sırası karışan yanıt · 31.11, 29.02, 30.02, yarım tarih, boş tarih: fatura, teklif, sipariş, kabul penceresi, taksit, çek, tahsilat, görev, dönem kilidi (tarih kutusu olan HER form) · fiyat: elle yazılmış, ürün kartından, siparişten, teklif satırından, ipucundan; ürün değişimi, KDV dahil / hariç, iskonto · adı boş kalem: miktarı ya da fiyatı var, yalnız açıklaması var, son boş satır · numara: ülke kodlu ve kodsuz, \"dahili 12\", iki numara bir hücrede, İtalya'nın sıfırı; üç okuyucu (sunucu, Belge Paylaş, cari kartı) aynı sonucu vermeli; numarası düzelen kişide kime kaç kez ilkesi · kabulde kayıtlı cari: adı, adresi, vergi bilgisi kimin kalır; carinin kendi kartı değişir mi"),
    "kart-b": dict(
        baslik="Taksit kartı B: silinen kart ve borcun dönüşü, pazarlık indirimi, Borç Tarihi, eski kart listesi; ardından iki düzeltme",
        fark=["d9b022c66..0af4432ef", "8650c1dda", "ed63db0fe", "501f3957c"],
        sorular=[7, 8, 12, 49, 30, 14, 37, 66, 65, 69, 70], isler="14'ün ET-14, ET-28 ve ET-59 satırı · 37'nin ilk üç satırı",
        yorum=[
            "ET-59: kural, faturayı içine alan Mevcut Borç kartında da uygulanır; alışın kapattığı pay faturadan düşmez (Mahsup Et'in işi), devredilmiş dosyada Faturalar sayacı da böyle.",
            "İndirimden sonra ödeme silinirse indirim ilk taksitlerde kalır. Kapatılmış kart durup yerine yeni kart açılmışsa silinen eski kart dönmez. \"2.5.7'den önce\" ayrımı ilk silme izinden okunur.",
            "S-258-69 ve 70 = A: uç durum, böyle kalır; bulgu değildir. S-258-65'in altı satırı da böyle kalır.",
            "Mahsup Et'in hangi taksitten düştüğü (S-258-9) SONRAKİ pakettedir; bu pakette 2.5.7'deki gibi olması bulgu değildir.",
        ],
        bak="indirim: cari borcu, kart, fatura, KDV, rapor, ekstre ve defter birlikte; kısmen ödenmiş, karttan ödenmiş, çekle ödenmiş kart; indirimi geri alma, silme, geri yükleme, düzeltme; indirim + iade, iade + indirim · silinen kart: arada ödeme, iade, yeni kart, borcun değişmesi, borcun silinmesi; iki kez silip geri yükleme · silinen borç: iki kart, kısmen bölünmüş kart, arada iade · Borç Tarihi: kilitli dönem, geçen yıl, gelecek gün; ekstre, yaşlandırma, dönem raporları · Aralık'ta kapatılan kartı Ocak'ta açmak; ikinci devir; Devri Yenile · kartların Kalan toplamı = borç, her adımdan sonra; Gecikmiş = kartın tamamı taksitli ikizi"),
    "iade": dict(
        baslik="Taksitli müşteride iade: kendi işinin kartından düşer, para önce vadesi gelene; silinen iade hiç yazılmamış gibi",
        fark=["14c952281..ec27ff36d"],
        sorular=[62, 64, 68, 10, 12, 65, 71], isler="hepsi",
        yorum=[
            "Kartlar cari kartından açılmış Mevcut Borç kartlarıdır. İade ya da borç silme yalnız KENDİ işinin açık borcundan düşer (o işin kartında önce vadesi gelen taksitten). Bölünmemiş kısım, borcun kendi vadesinde duran bir taksit gibidir. Öbür işin kartına dokunmaz.",
            "O işte karşılığı kalmayan ödenmiş para serbest kalır ve müşterinin öbür açık borçlarına geçer; iş kısmen iade edilip kartın yeni tutarı alınandan küçük kaldıysa yalnız fazlası geçer. Paranın ödendiği gün hangi borca sayıldığı (kuyruk) DEĞİŞMEZ. Kartta olmayan eski işin iadesinde serbest kalan para, iade günü vadesi önce gelene geçer.",
            "Kural Borç Yaz'da ve fatura azaltmada / silmede de uygulanır. Karttan alınan para bölünmemiş kısma, alındığı günle yazılır.",
            "Faturasız mal iadesi 62 ve 64'ün dışındadır: S254 = C ve S162 = B AYNEN (yazıldığı andaki duruma göre kesilir). \"Hangi Taksite\" seçilmiş tahsilat AYNEN.",
            "S-258-68 düzeltmeyi, iptali ve geri yüklemeyi de kapsar. Kullanıcının sonradan elle değiştirdiği kartta ve karttan alınan paranın kartın yeni tutarına sığmadığı durumda paylaştırma bugünkü gibi kalır. Kilitli dönemin iadesi ve asıl faturası geçen yılda kalan iade değişmez. Değişiklik Geçmişi kart başına tek satır yazar.",
            "TEK borcu iki karta kısmen bölen müşteride hangi kartın önce düşeceğine kural yoktur (toplam doğru).",
            "SORULDU, bulgu değildir: ödenmiş eski borç silinince paranın hangi işe gittiği (75) · yıl devrinden ya da kilitten sonra yazılan iade hangi karttan düşer (76) · yanlış girilen ÖDEME silinince sonraki faturasız iadenin yeri (77) · karttan, kartın kalanından fazla alınan paranın artanı (79).",
        ],
        bak="ölçü 1: açık kartların Kalan toplamı = borç; ölçü 2: Alınan'ların toplamı alınan parayı aşmaz; ölçü 3: geri alınan işlem hiç yapılmamış gibi (ikiz); ölçü 4: devirli = devirsiz · fatura iadesi, stoktan iade, iade faturasının düzenlenmesi / iptali / silinmesi / geri yüklenmesi, fatura azaltma, fatura iptali, Borç Yaz silme ve düzeltme · kart önce / iade önce / ödeme önce sıraları; üç iş üç kart; kısmen bölünmüş, elle dağıtılmış, kapatılmış, silinmiş kart · peşin, çekli, karttan ve cariden ödeme karışık; avanslı müşteri · aynı gün içindeki yazım sırası · şüpheli, Değersiz, indirim ve Alacak Yaz ile birlikte · iadesi olan müşteride çok sayıda iade (hız saniye düzeyinde mi)"),
    "devir-fatura-rapor": dict(
        baslik="Devirden sonra fatura ekranları; Raporlar paketi",
        fark=["d9b022c66..040a72838", "d9b022c66..e5e6effe7"],
        sorular=[13, 14, 15, 16], isler="13'ün ET-02, ET-05, ET-06 satırı · 14, 15 ve 16'nın rapor satırları (Taksit Kartları, Gider Raporu, Büyük Defter, KDV Özeti, Birleşik Rapor, eskiyen devreden). Farkta olmayan satır başka pakettedir",
        yorum=[
            "Düzeltilen Ocak iadesinde kart olduğu gibi tutulmaz, yeniden kesilir.",
            "Rapor sütununun adı \"İade / Değersiz ile Kapanan\"; taksit indirimi ayrı \"İndirim\" sütununda.",
            "2.000 caride fatura kutusu 5 → 72 ms, arama 7 → 142 ms (yüklü makinede). Milisaniye farkı bulgu değildir.",
        ],
        bak="devirli dosyada geçen yılın faturası: listede, kutuda, pencerede, aramada, Açık Faturalar raporunda, PDF / Excel'de, telefonda aynı tutar mı; kısmen ödenmiş, taksitli, iadeli, mahsuplu, çekli, dövizli, şüpheli · Ocak'ta iade, iade düzeltme / iptal / silme, tahsilat, mahsup; ardından Devri Yenile ve ikinci devir · arşiv yılı ekranı · her raporda toplam = satırlar, her süzgeçte; boş dönem, tek kayıt, geçen yıl, bugünden sonraki kayıt, yetkisiz kişi; ekran = PDF = Excel · Birleşik Rapor'un sayısı tek tek raporların sayısıyla aynı mı · büyük defterde açılış ve devir satırları"),
    "telefon": dict(
        baslik="Telefonda bütün cariler ve stok, ofis kapalıyken liste, karttan dönüş, erken Kaydet",
        fark=["38c6996d0..aacaf0e7e", "69313fc7b", "a58bc36a6", "367890988", "c6bf3e141", "92f504552", "c7aeaeb1c", "69c66359a"],
        sorular=[17, 18, 67], isler="67'nin 4., 5. ve 7. satırı",
        ek=["Kullanıcı (30.12.2026, AYNEN): \"mobilde cari tıklanınca ekrana en fazla 50 cari yükleniyor, kalan cari gelmiyor. bunu düzeltelim 2.5.8 de\" ve \"Stok da düzeltilsin\"."],
        yorum=[
            "Telefonda kaydırırken ofiste bir cari silinip bir cari açılırsa yenisi ↻'ye kadar görünmez. Sayfa ortasında yetki alınırsa yüklenmiş satırlar durur.",
            "Telefonun ofis kapalıyken gösterdiği özet, kullanıcı başına ham 3 MB yerine yüklenecek paketin boyutuna (6 MB) göre kırpılır; sayı değişmez.",
            "Telefonda liste gelmeden Havale / POS seçilirse birden çok hesap varsa program sorar.",
            "Telefonun geri tuşunun programdan çıkarması ayrı istektir (2.6.0); bulgu değildir.",
        ],
        bak="liste: 0, 1, 50, 51, 5.000 kayıt; arama, süzgeç, sıralama ile sayfalama; aynı adlı iki cari; toplamlar satırlarla aynı mı · iki şirket arasında geçiş; yetkisi kısıtlı kullanıcı; oturumu düşen telefon · ofis kapanınca / açılınca yarıda kalan istek; eski özet ile canlı verinin karışması (bir satır iki kez, bakiye eski) · özet: tahsilat özet hazırlanırken girildi, şirket özette yok, özet kırpıldı, özet bozuk · karttan dönüş: arama, süzgeç, kaydırma yeri, kartta kayıt yazılınca satırın bakiyesi · Kaydet'e iki kez basma, yavaş hat, yanıt gelmeden pencereyi kapatma: tahsilat bir kez yazılmalı (kime kaç kez) · özet dosyasında başka kullanıcının göremeyeceği bilgi var mı"),
    "stok-banka": dict(
        baslik="Alış Fiyatı, Aralık'ta silinip Ocak'ta dönen giriş, planlı işlem, toplu fatura işlemi",
        fark=["38c6996d0..b9c9cc9d8", "0f60aca89", "4be1e7ec2", "2f0c4705c", "178b8f4ea", "d6ac9778b", "77ef1c887", "6dbd8391f"],
        sorular=[25, 26, 42, 14, 57], isler="42 ve 14'ün stok, banka ve toplu fatura satırları · 57'nin \"500 fatura\" satırı. Farkta olmayan satır başka pakettedir",
        yorum=[
            "Onaylanan Alış Fiyatı duran belgelerin fiyatıdır: dayandığı alış iptal edilirse kart ondan önceki fiyata döner, Dönem Kilidi onu 31 Aralık'a taşımaz (2.000). Aynı fiyat karttan elle yazılırsa eskisi gibi taşınır (3.000).",
            "Fiyat önerisine, kartı düzeltme yetkisi olmayanın girişi hiç girmez. Pencerede onaylanan Alış Fiyatı yüzünden Devri Yenile'de Bitir durmaz.",
            "Faturasız silinen ürünün stoku 0 olur, defterde tutarı durur; bilinçlidir, bulgu değildir.",
        ],
        bak="kart fiyatı: iki alış aynı fiyattan, eskisi düzeltilir / silinir / iptal edilir / geri yüklenir; alış iadesi; elle yazılmış fiyat; aynı gün iki alış; geçmiş günle alış; KDV dahil; dövizli · maliyet: Aralık'ta silinip Ocak'ta geri yüklenen giriş, 2.5.7 ile devredilmiş dosya, Devri Yenile, ikinci devir; stok raporu, kârlılık ve defter aynı sayıyı mı veriyor · kilitli dönem ve arşiv yılı · planlı işlem: gelen / giden, dövizli, birden çok hesap, bugün, geçmiş gün; hesap silinmiş · toplu işlem: 199, 200, 201, 500, 501 belge; yarıda kesilme, iki kişi aynı anda, süzgeç ve arama değişmesi; aynı belge iki kez işlenmemeli; ekranda yazan sayı = gerçekte işlenen"),
    "ekran": dict(
        baslik="Ekran Düzeltmeleri: Kayda Git, düzeltilen ad, dört uyarı, yanıltan yazılar ve davranışlar",
        fark=["6d0894820..088483648"],
        sorular=[48, 15, 16, 42], isler="42'nin T1-23 satırı · 16'nın bu farkta bulunan satırları; farkta olmayan satır başka pakettedir",
        yorum=[
            "S-258-15'in kart ödemesi satırında soru değil yazı çıkar (onaylanan şık). KDV mahsubu yapılmış ayda iptal penceresi, iptalin KDV'sinin iptal gününün ayına yazılacağını söyler.",
            "2.5.8'den önce belgeye ayrıca yazılmış alıcı adı işaretsizdir; Düzenle'de karttan gelir (ekranda böyle bir kutu yoktur).",
            "SORULDU, bulgu değildir: KDV Mahsup Fişi penceresinde ay kutusunun alttaki cümleye değmesi; 390 genişlikte fatura düzenlemede belge no'nun sağdan kesilmesi (80).",
        ],
        bak="Kayda Git: aynı numara iki sekmede / iki sayfada / iki kişide; kaydı taşınmış, silinmiş, adı değişmiş; cari kartı, taksit kartı, görev, zil, Hızlı Arama, raporlar (revealRecord'u çağıran HER yer) · düzeltilen ad ve adres: kesilmiş, taslak, numaralı, e-Belge'ye gönderilmiş, iadesi olan belge; vergi no'lu ve no'suz müşteri; Nihai Tüketici; toplu kaydetme; Devri Yenile · aynı çek no: hesabın adı değişmiş, hesap silinmiş, senet, alınan çek, ciro; geri yükleme · KDV mahsubu uyarısı: alış, satış, iade, tevkifat, dövizli, taslak; uyarı yazıp kaydı durdurmuyor mu, yersiz çıkıyor mu · Gider Ödemesi uyarısı: yersiz çıkma · alışta ciro çeki Düzenle: işaretini kaldır, ekle, değiştir; çekin sahibi ve bağı · çekin taksit kartı bağı: kapalı kart, Hayır · Görüşme Notu iki kişi aynı anda · boş Ülke: e-Belge'de alıcı ülkesi ne gider"),
}


def soru(no):
    m = re.search(rf"^### S-258-{no} · .*?(?=^### |^## |\Z)", BELGE, re.S | re.M)
    if not m:
        raise SystemExit(f"S-258-{no} bulunamadı")
    satirlar = m.group(0).split("\nDayanak:")[0].rstrip().split("\n")
    if no in SATIR:
        ilk = next(i for i, s in enumerate(satirlar) if s.startswith("|---")) + 1
        son = next((i for i in range(ilk, len(satirlar)) if not satirlar[i].startswith("|")), len(satirlar))
        if son - ilk != len(SATIR[no]):
            raise SystemExit(f"S-258-{no}: tabloda {son - ilk} satır var, listede {len(SATIR[no])}")
        for i, kod in zip(range(ilk, son), SATIR[no]):
            satirlar[i] = f"| [{kod}] " + satirlar[i][2:]
    return "\n".join(satirlar)


for paket, p in PAKETLER.items():
    fark = []
    for f in p["fark"]:
        fark.append(f"- `git -C {YENI} diff {f.replace('..', ' ')} -- server client bulut`" if ".." in f else f"- `git -C {YENI} show --format=%h {f} -- server client bulut`")
    b = [f"# BAĞIMSIZ KONTROL — {paket}: {p['baslik']}", "", "Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.", "",
         f"- YENİ ağaç: `{YENI}` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)",
         f"- ESKİ ağaç: `{ESKI}` (müşterideki 2.5.7)", "", "## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)", *fark, "",
         "## BU PAKETTEKİ SATIRLAR", "- " + p["isler"], "", "## BAKILACAK YERLER (yön verir, sınırlamaz)", "- " + p["bak"], ""]
    if p.get("ek"):
        b += ["## KULLANICININ İSTEĞİ", *[f"- {s}" for s in p["ek"]], ""]
    b += ["## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)", ""]
    for no in p["sorular"]:
        b += [soru(no), "", "**KULLANICININ YANITI: A**", ""]
    b += ["## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)", *[f"- {s}" for s in p["yorum"]], ""]
    yol = Path(__file__).with_name(f"{paket}.md")
    yol.write_text("\n".join(b), encoding="utf8")
    print(f"{paket}: {len(yol.read_text(encoding='utf8'))} karakter")
