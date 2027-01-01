"""Üçüncü bağımsız kontrol dalgasının metinleri (ikinci dalganın düzeltmeleri + YETKİ + Mahsup Et): python3 -I metin.py <YENİ ağaç> <ESKİ ağaç (2.5.7)>  → dar4/<paket>.md
Sorular, kullanıcının gördüğü hâliyle AYNEN alınır (2.5.8-SORULAR.md, -2 … -6). Paketin kapsamı commit listesiyle verilir."""
import re
import sys
from pathlib import Path

KOK = Path(__file__).resolve().parents[5]
BELGE = "\n".join((KOK / f"docs/devir/2.5.8-SORULAR{ek}.md").read_text(encoding="utf8") for ek in ("", "-2", "-3", "-4", "-5", "-6"))
YENI, ESKI = sys.argv[1:3]
ONCEKI = sys.argv[3] if len(sys.argv) > 3 else ""  # düzeltmeden hemen önceki ağaç (yalnız "kapora")
KART_C = "b8af4acbc..44427feb4"
TEKLIF_FATURA = "14c952281..66d33a28d"
PLAN = (KOK / "docs/devir/2.5.8-TEKLIF-PLANI.md").read_text(encoding="utf8")

SATIR = {
    13: ["ET-58", "ET-02", "ET-03", "ET-01", "ET-05", "ET-06", "ET-56", "ET-47", "ET-07", "ET-27"],
    14: ["ET-59", "ET-60", "ET-57", "1-İ", "ET-14", "ET-28", "ET-64", "ET-10", "ET-44"],
    42: ["2-p3.184", "1-k1.92", "6-p5.5", "3-p2.8", "4-p1.7", "4-p1.11", "T1-23"],
    37: ["ET-63", "2-p3:186", "borcu silinmiş kart", "kalsın", "kalsın", "kalsın"],
}

PAKETLER = {
    "kart": dict(
        baslik="Taksitli müşteri, ikinci düzeltme: kartın kalanı, iade, pazarlık indirimi, Mahsup Et",
        fark=["ab85f0a1d", "4c5605ef2", "9c7342edb", "73f025ee7", KART_C, "f0dc94f72", "e2bbf7097", "5a41edb2b"],
        sorular=[7, 9, 10, 12, 59, 62, 64, 66, 68], isler="7'nin tamamı · 9 (Mahsup Et) · 62, 64, 66 ve 68'in bu farkta bulunan satırları · 59'un tutarı düzeltilen ödeme satırı",
        yorum=[
            "İndirimi duran kart silinemez; taksitli faturası iptal edilemez, silinemez ya da indirimin altına düzeltilemez; kart başka cariye bağlanamaz. Önce \"Taksit indirimi\" satırı silinir (Değersiz Alacak'taki onaylı kuralla aynı). Mal iadesinde ret yoktur.",
            "Fatura düzenlenince indirim yeni taksitlere kendi türüyle (eşit / son taksitten) yeniden bölünür. Kartın bölünmemiş kısmına düşen indirim de İndirim'dir; karttan alınabilecek en çok tutar indirimli kalandır.",
            "İade ya da borç silme yalnız KENDİ işinin açık borcundan düşer; o işte karşılığı kalmayan ödenmiş para müşterinin öbür açık borçlarına geçer. Bölünmemiş kısım, borcun kendi vadesinde duran bir taksit gibidir.",
            "Mahsup Et'te seçilen satışın kartında tutar ilk açık taksitten başlayarak düşer; borç ve kartın Kalan'ı değişmez. Mahsuptan önce yazılmış kapanışlar yerinde kalır.",
            "Kısmen bölünmüş kartta Mahsup Et'in bölünmemiş kısma düşen payı da kartın Kalan'ından düşer, \"Alış\" diye yazar (S-255-9 = A: alışla kapanan pay kartın Kalan'ından düşer). Yalnız gösterimdir; kapama sırası ve gecikmiş değişmez.",
            "\"Taksit indirimi\" satırı başka faturaya mahsup edilemez; kartları görmeyen kişiye Mahsup Et penceresi kart adını yazmaz.",
            "Tutarı ya da günü düzeltilen ödemede, düzeltme aynı gün kuralını bozmaz; faturaya ya da karta bağlı ödemede de.",
            "SORULDU, bulgu değildir: 75, 76, 77, 78, 79 · 81 (eski faturası açık müşterinin yeni kartı) · 85'in 6. satırı · 86'nın dört satırı · taksitleri yazılmamış ya da faturasına Mahsup Et yapılmış işin faturası iptal edilince öbür işin kartının küçülmesi / kapanması · Mahsup Et'li karta iade yazılınca mahsubun \"Tahsil Edilen\" görünmesi · faturanın yalnız bir kısmı karttayken ya da faturanın iki kartı varken Mahsup Et'in hangi kısımdan düştüğü.",
        ],
        bak="ölçü 1: açık kartların Kalan toplamı = borç; ölçü 2: Alınan'ların toplamı alınan parayı aşmaz; ölçü 3: geri alınan işlem hiç yapılmamış gibi (ikiz); ölçü 4: devirli = devirsiz · indirim: yaz, sil, geri yükle, düzelt; bölünmüş / kısmen bölünmüş kart; indirim + iade, iade + indirim; faturayı düzelt, iptal et, sil; kartı sil, başka cariye bağla · Mahsup Et: ikizi Alacak Yaz ve tahsilat; geri alma; iki mahsup; kısmî kart; iadeli, indirimli, avanslı kart; devirden sonra · tek borcu iki karta bölen müşteri; karttan fazla para (Fazlasını Avans Yaz)"),
    "stok-kdv": dict(
        baslik="Alış Fiyatı, KDV mahsubu, aynı gün kuralı, faturanın vadesi: ikinci düzeltme",
        fark=["4ed5b6f5c", "e095d72c6", "1019896683", "9cf1306bf", "48d42f514"],
        sorular=[25, 26, 59, 67, 14], isler="67'nin 6. satırı (devreden KDV) · 14'ün ET-59 satırı",
        yorum=[
            "\"En son alış\" belgenin gününden okunur. Fiyatlar farklıysa her alış üstüne yazar (2.5.6'dan beri). Geri yüklemede fiyatı kim geri yüklerse yüklesin döner (S-258-26 = A).",
            "Eskiyen KDV mahsubunun farkını sonraki bir ayın mahsubu kısmen ya da tamamen kullandıysa yeni yıla yanlış sayı geçmez; geçecekse devir durur ve nedenini yazar.",
            "S-258-59: kısmen tutulan ödemede aşan yalnız 50 iken 250'nin tamamı şüpheliden düşer (Şüpheli 250, Gecikmiş 200); \"Normal Cari Hesaba İşle\" kutusu kullanıcınındır.",
            "Faturanın vadesi, kalanı alacakla kapanmışsa \"Vadesi Geçmiş\" yazmaz (S-258-14 = A).",
            "SORULDU, bulgu değildir: 78 (çekli Değersiz sınırı) · 86'nın 3. ve 4. satırı.",
        ],
        bak="kart fiyatı: geç girilen eski günlü alış, aynı gün iki alış, düzelt / sil / iptal / geri yükle, yetkisiz kullanıcı, alış iadesi, dövizli · KDV mahsubu: yapılmamış, eskimiş, yenilenmiş; sonraki ay tam / kısmen kullanmış; alışı satışından çok ay; iki yıl arka arkaya devir, Devri Yenile · aynı gün: önce ödeme sonra şüpheli, ödeme faturaya / karta bağlı, kısmen tutulan ödeme, düzelt / sil / geri yükle · fatura vadesi: Alacak Yaz, avans, iade ve mahsupla kapanan fatura; listede, kutuda, raporda, telefonda aynı söz"),
    "ekran": dict(
        baslik="Fatura formu, ciro çeki, Kayda Git, iptal penceresi, telefon özeti: ikinci düzeltme",
        fark=["449f4adcf", "4ac270e4c", "e93e533ab", "06c94ce19"],
        sorular=[16, 48, 57, 67], isler="16'nın ciro çeki ve iptal yazısı satırları · 57'nin tarih ve ürün satırları · 67'nin 1., 2. ve 5. satırı",
        yorum=[
            "Enter'da imleç yanıt beklenmeden Miktar'a geçer, kutunun içi seçili gelir. Üründen gelen fiyat ürün değişince değişir, elle yazılan kalır.",
            "Taslakta ve Düzenle'de belgenin kendi ciro çeki işaretli gelir; cari değişince de kalır; portföyden çıkmış çek listeden düşer ve söylenir.",
            "Kayda Git yalnız o kişi tabloda bulunamazsa sorar; kişinin adı kayıttan değil carinin / kartın saklı adından karşılaştırılır.",
            "KDV mahsubu yapılmış ayın alışı iptal edilirken yazılan ay, iptal ayı ile alışın KDV İndirim Dönemi'nden sonra gelendir.",
            "Program kapanırken araya kayıt girdiyse telefon özeti aynı beş saniyelik süre içinde bir kez daha yüklenir.",
            "SORULDU, bulgu değildir: 80 · 83 (KDV'si boş ürün) · 84 (özel tireli numara) · 85'in 1–5. satırları.",
        ],
        bak="insan hızında yazım, Tab, Enter, fare, barkod, yavaş ve sırası karışan yanıt; miktarın üstüne yazma; satır sil + ekle · ciro: taslak, Düzenle, cari değişimi, başka faturada kullanılmış çek, silinen çek, iki kişi aynı anda · Kayda Git'i çağıran HER yer: adı değişmiş, taşınmış, silinmiş kişi · iptal ve silme pencerelerinin söylediği ay ve tutar gerçekle aynı mı · telefon özeti: kapanışta tahsilat, iki şirket, internet yok, yükleme sürerken ikinci kayıt"),
    "siparis": dict(
        baslik="Siparişten fatura, kapora ve \"Önce Avansı Düş\"",
        fark=[TEKLIF_FATURA, "d891964e9", "1fb1ef124", "10561ecfe", "c621baef8", "fcf578d27", "d5b3c3cc1"],
        sorular=[44, 45, 54, 55, 56, 72, 74, 21, 25, 57, 67], isler="siparişten fatura, siparişte kalan, kapora, taksitlere bölme, iptal / silme / geri yükleme, Siparişi İptal Et düğmesi, E-Posta düğmesi · ayrıca küçük farklar: 10561ecfe (57'nin 1., 67'nin 2. satırı: açılan belgede ürün değişince yeni ürün bağlanır), c621baef8 (25: günü düzeltilen alış), fcf578d27 (21: not geçmişi), 1fb1ef124 (taksit alanları insan hızında), d5b3c3cc1 (iki yazı)",
        kurallar=["3", "3b", "4", "4b", "5", "6", "7", "8", "9", "10", "11", "14", "15", "16"],
        yorum=[
            "Faturalanmış ya da taslakta geçen sipariş satırının ürünü ve birimi değiştirilemez, satır silinemez; \"faturalananın altına inemez\" yalnız miktarı azaltılan satıra bakar. Siparişte karşılığı kalmayan satır, geri yüklenen faturada siparişe bağsız döner.",
            "Kapatılmış siparişin duran taslağı düzenlenmez, faturaya çevrilmez; silinebilir. Silinmiş taslak geri yüklenirken fazla sorusu taslak kuralıyla gelir.",
            "Düşen kısım, vadesi aynı güne denk gelse de, kendi faturasının ilk taksitinden önce gelir. Hiçbir şeyi değişmeden (yalnız tarihi değişen dahil) kaydedilen ya da silinip geri yüklenen faturada kart ve düşen avans aynen kalır.",
            "Bütün satırları siparişten kopmuş fatura sıradan faturadır: sonradan taksitlenirse kutu işaretsiz gelir. Siparişin carisi değişmişse geri yüklenen fatura siparişe bağsız döner.",
            "\"… günü alınan … eski borçlara sayıldı\" yazısı siparişsiz taksitli satışta da çıkar; bilgidir (S-258-56 = A), sıklığı bulgu değildir.",
            "Ödeme bölümünün alanları (Taksit Sayısı, İlk Vade, Aralık, Vade Tarihi) hesap dönünce yeniden çizilmez; yalnız Kalan ve avans yazısı yerinde yenilenir.",
            "Taslakta, Düzenle'de, Kopyala'da ve teklifte ürün değişince yeni ürün bağlanır. Fiyat bugün de eski ürünün kart fiyatıysa kendiliğinden gelmiş sayılır, yeni ürününki gelir; değilse elle yazılmıştır, kalır.",
            "SORULDU, bulgu değildir: 80 (dar pencere) · 83 (KDV'si boş ürün).",
        ],
        bak="İNSAN HIZINDA YAZIM (tuş arası 300–800 ms) ve yavaş yanıt: formun her alanında odak ve rakamlar kalıyor mu · kalan: parça parça, Düzenle, iptal, sil, geri yükle, iade, iki kişi aynı anda, taslaklar, yıl sonundan sonra (arşiv), Devri Yenile · kapora: eski borçlu, taksitli, gecikmiş müşteri; fatura gününden önce / aynı gün / sonra alınan para; peşin + kapora; kaporanın silinmesi, düzeltilmesi; fatura tutarı artar / azalır; iade, indirim, Mahsup Et ile birlikte; kartların Kalan toplamı = borç; Gecikmiş doğru mu · siparişi OLMAYAN faturada hiçbir şey değişmemiş mi (kart, yanıt, PDF) · dövizli, KDV dahil, iskontolu sipariş · Kopyala ve Tekrarla bağı taşımamalı · düğmenin adı ile durumun adı, cari ve ürün silme engelinin söylediği yol · e-posta: konu, adres, uzun metin, adresi olmayan cari"),
    "kapora": dict(
        baslik="Kaporalı taksitli fatura (ikinci ve son düzeltme) ve Mahsup Et edilen kartın Tahsil Edilen'i",
        fark=["698365434", "a43dd81ef"],
        sorular=[9, 44, 45, 54, 55, 56], isler="\"Önce Avansı Düş\" ile taksitlenen faturanın iadesi, iadenin iptali / silinmesi / düzeltilmesi, dönem kilidi, Otomatik Dağıt, biten kartın durumu, formdaki avans cümlesi · Mahsup Et edilen kartta \"Tahsil Edilen\"",
        kurallar=["3", "9", "10", "11"],
        yorum=[
            "Kapora sayılan para, fatura tarihine kadar (o gün dahil) alınmış paradır. Kartın Toplam'ı faturanın toplamıdır; taksitlere yalnız kalanı bölünür; düşen kısım, vadesi aynı güne denk gelse de, ilk taksitten önce kapanır.",
            "İade geri alınınca (iptal, silme, düzeltme; dönem kilidi kalkıp yeniden konunca) kart hiç iade yazılmamış gibi olur: taksitlere bölünmemiş kapora payı da kendi yerine döner.",
            "Kaporalı kartın bütün taksitleri ödenince kart Tamamlandı olur.",
            "Kartta \"Kartın ₺… kısmı avansla ödendi; taksitler kalan ₺… içindir.\" yazar. Otomatik Dağıt yalnız kalanı böler; kalan yoksa bölmez ve nedenini yazar.",
            "Siparişten açık hesap faturada yazan avans tutarı, kaydedilince gerçekten düşen tutardır (vadesi önce gelen eski borç öndedir).",
            "Mahsup Et edilen kartta \"Tahsil Edilen\" yalnız alınan paradır. Yalnız gösterimdir; kapama sırası, Kalan ve Gecikmiş Borç değişmez.",
            "BİLİNİYOR, kullanıcıya soruldu ya da soruluyor, bulgu değildir: yıl devrinden / kilitten sonra gelen iadenin hangi karttan düştüğü · yanlış ödeme silinince sonraki faturasız iadenin yeri · eski faturası açık müşterinin yeni taksit kartı · karttan kalanından fazla para · taksitleri yazılmamış işin iptali, Mahsup Et'le kapanmış faturanın iptali, aynı işe Mahsup Et + iade, borcu iki karta bölünmüş işin iadesi · faturanın yalnız bir kısmı taksitliyken Mahsup Et · taksit indiriminin uç hâlleri (bölünmemiş kart, indirimden önceki kaydın silinmesi, taksitsiz kaydedilip yeniden taksitlendirme, indirimin gününün / tutarının düzeltilmesi) · \"Kalanın Tamamını Tahsil Et\" düğmesinin kaporayı ikinci kez yazması · geçen yıl alınıp eski borca sayılan kaporada bilgi cümlesinin çıkmaması · devirden önce yazılmış iki iadeden birincisinin yeni yılda iptali.",
        ],
        bak="ölçü 1: açık kartların Kalan toplamı = borç; ölçü 2: Alınan'ların toplamı alınan parayı aşmaz; ölçü 3: geri alınan işlem hiç yapılmamış gibi (ikiz); ölçü 4: devirli = devirsiz · kaporalı fatura: kısmi / tam iade, iki iade, birincisi ya da ikincisi iptal, iade düzelt, iade sil + geri yükle, nakit geri ödemeli iade; kapora kadar, kaporadan büyük, taksitlerin tamamından büyük iade; iade + taksit tahsilatı, taksit tahsilatı + iade; fatura tutarını artır / azalt, iadeli faturayı düzelt; peşin + kapora + taksit; çekli kapora · kapora satırının silinmesi, azaltılması, geri yüklenmesi · dönem kilidi: konması, kaldırılması, yeniden konması; kilit altında iade ve iptali; yıl sonu devri, Devri Yenile · Otomatik Dağıt, + Taksit, taksit silme, Toplam'ı düzeltme, Kartı Kapat / Yeniden Aç · kaporalı karta indirim, Mahsup Et, Alacak Yaz · kutunun işaretsiz olduğu ve hiç siparişi olmayan taksitli faturada hiçbir sayı değişmemiş mi (önceki ağaçla karşılaştırın) · Mahsup Et: iki iş, tahsilat önce / sonra, mahsup tam / kısmi, mahsubun kaldırılması, iade, indirim; 2.5.7'deki sayıyla karşılaştırma"),
    "yetki": dict(
        baslik="Taksit Kartlarını Görme yetkisi, boş şirket kutusu, iki sayfada aynı Dosya No",
        fark=["6dbd8391f..e429f81cf"],
        sorular=[19, 20, 21], isler="hepsi",
        yorum=[
            "Kartları görmeyen kişi kartın adını, tutarını, taksitlerini ve sıradaki taksidi hiçbir yanıtta almaz; Bakiye, Gecikmiş Borç ve hareket satırlarının tutarı aynen görünür. İzinli yerler: Finans Raporları yetkisi, İşlem Geçmişi yetkisi, Kayıt Silme yetkisi (Silinenler).",
            "Müşteriye giden Fatura PDF'i basana göre değişmez. Kartları görmeyenin elle gönderdiği WhatsApp ekstresinde kart adı ve sıradaki taksit yazmaz; Otomatik Gönder aynen.",
            "Devirde kapatılmış kartın kalanı yeni yılın ekstresinde taksit taksit yazar (kart adı yok); böyle kalır.",
            "Kutusuna hiç dokunulmamış kişi 001'i görür; bütün kutuları kaldırılmış kişi hiçbir şirketi göremez; yönetici her zaman hepsini görür.",
            "Aynı adlı kişi iki sayfadaysa aynı kişi sayılır, notu ikisinde de işaretsiz görünür. Eski satır ve sayfası bugün olmayan satır \"kime ait olduğu belli değil\" yazısıyla görünür.",
            "SORULDU, bulgu değildir: 82 (yüklenen belgeler).",
        ],
        bak="kartları görmeyen kişi, tek tek yetkilerle: her GET ve yazma ucunun yanıtı, hata iletisi, canlı olay, PDF, Excel, arama, telefon özeti; kart adıyla arama ve sıralama ipucu veriyor mu; yeni yıl ve arşiv · kısıtlı kişinin değiştirmeden kaydettiği form saklı bilgiyi siliyor mu (açıklama, plan, bağ) · yetki pencere açıkken alınınca / verilince · şirket: eski bağlantı, iki pencere, telefon, silinen şirket · notlar: numara değişimi, sayfa adı değişimi, yeniden yükleme, Kayıt Sil ve geri alma, devir; başkasının notunu düzeltme / silme yetkisi"),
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
    if (paket == "kapora") != bool(ONCEKI):
        continue
    fark = []
    for f in p["fark"]:
        fark.append(f"- `git -C {YENI} diff {f.replace('..', ' ')} -- server client bulut`" if ".." in f else f"- `git -C {YENI} show --format=%h {f} -- server client bulut`")
    b = [f"# BAĞIMSIZ KONTROL — {paket}: {p['baslik']}", "", "Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.", "",
         f"- YENİ ağaç: `{YENI}` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)",
         f"- ESKİ ağaç: `{ESKI}` (müşterideki 2.5.7)", *([f"- ÖNCEKİ ağaç: `{ONCEKI}` (bu düzeltmeden hemen önceki hâl; 2.5.7'de kapora kutusu yoktur, kaporalı fatura bu ağaçla karşılaştırılır)"] if ONCEKI else []), "", "## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)", *fark, "",
         "## BU PAKETTEKİ SATIRLAR", "- " + p["isler"], "", "## BAKILACAK YERLER (yön verir, sınırlamaz)", "- " + p["bak"], ""]
    if p.get("kurallar"):
        satirlar = {s.split("|")[1].strip(): s for s in PLAN[PLAN.index("## 3. Kurallar"):PLAN.index("## 4. ")].split("\n") if s.startswith("| ")}
        b += ["## KULLANICIYA GÖSTERİLMİŞ KURALLAR (AYNEN)", "", "| No | Kural | Dayanak |", "|---|---|---|", *[satirlar[no] for no in p["kurallar"]], "", PLAN[PLAN.index("1. **S-258-51 = A"):PLAN.index("2. **S-258-52 = A")].rstrip(), ""]
    if p.get("ek"):
        b += ["## KULLANICININ İSTEĞİ", *[f"- {s}" for s in p["ek"]], ""]
    b += ["## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)", ""]
    for no in p["sorular"]:
        b += [soru(no), "", "**KULLANICININ YANITI: A**", ""]
    b += ["## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)", *[f"- {s}" for s in p["yorum"]], ""]
    yol = Path(__file__).with_name(f"{paket}.md")
    yol.write_text("\n".join(b), encoding="utf8")
    print(f"{paket}: {len(yol.read_text(encoding='utf8'))} karakter")
