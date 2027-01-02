"""Sekizinci (son) bağımsız kontrol dalgasının metinleri (S-258-133, 134, 136, 138; yedinci dalganın düzeltmeleri; 2.5.7 verisinin ilk açılışı): python3 -I metin.py <YENİ ağaç> <ÖNCEKİ ağaç> <ESKİ ağaç (2.5.7)>  → dar9/<paket>.md + ORTAK.md
Sorular, kullanıcının gördüğü hâliyle AYNEN alınır; ana oturumun altına yazdığı notlar (çelişki denetimi, çözüm, kaynak) verilmez."""
import re
import sys
from pathlib import Path

KOK = Path(__file__).resolve().parents[5]
BELGE = "\n".join((KOK / f"docs/devir/2.5.8-SORULAR{ek}.md").read_text(encoding="utf8") for ek in ("", *(f"-{n}" for n in range(2, 17))))
TARAMA = (KOK / "docs/devir/2.5.8-EKSIK-TARAMASI.md").read_text(encoding="utf8").split("\n")
YENI, ONCEKI, ESKI = sys.argv[1:4]
TABAN = "e8010c98f"  # yedinci dalganın gördüğü uç
YANIT = {123: "C"}
NOT = re.compile(r"^(ÇELİŞKİ DENETİMİ|FREN:|HAZIR:|HAZIR ÇÖZÜM|ÇÖZÜM:|KAPSAMI|SONUCU|EK OLGU|DAHA SADE HÂLİ|UÇ DURUM, |DIŞINDA KALAN|Kaynak:|Dayanak:|S-D5-1|1'i kabul eden|Yayımlanmış ikiz|BAŞ MİMAR|TAM TEST|YERİ:)")
SON_TUR = "KULLANICI bu aile için AYNEN şunu kabul etti: \"Son bir tur … Bundan sonra çıkan yeni uç durum düzeltilmez, yazılır.\" → yeni bir uç durum bulursanız yine yazın (sınıfı ve `ucDurum: true`); günlük işte çıkan yanlış sayı ya da 2.5.7'de doğru olanın bozulması ise uç durum değildir, açıkça söyleyin."
ORTAK_SINIR = "BİLİNEN SINIR ya da yanıtı verilmiş konu, bulgu değildir: 61, 69, 70, 75, 78, 79, 86, 90, 104, 105, 115 (aynı gün iki taksitli satış, iki kapora), 119 (kartla aynı gün Alacak Yaz + borcu büyütme), 121'in 4. ve 5. satırı · 123, 129, 131 · aynı caride Gider Ödemesi işaretleme sırası (S-258-35, ayrı iş) · "

TEK_YON = "GERİLEME ARAMASI en önemli ölçüdür: 2.5.7'de ya da ÖNCEKİ ağaçta doğru olan bir sayı YENİ'de yanlışsa uç durum bile olsa yazın."
DOSYA = {
    "sira-iade": "server/lib/obligation-queue.mjs server/lib/bank/doubtful-vat.mjs",
    "ilk-acilis-kart": "server/lib/obligation-queue.mjs server/lib/invoice-advance.mjs server/lib/invoice-restore.mjs server/routes/invoices.mjs server/routes/stock.mjs server/routes/plans.mjs server/routes/report-center.mjs client/assets/admin.js",
    "gider-sirasi": "server/lib/expense-payment.mjs server/lib/obligation-queue.mjs server/routes/accounts.mjs client/assets/hof-accounts.js client/mobil/app.js",
}
PAKETLER = {
    "sira-iade": dict(
        baslik="Aynı gün gelen para kendi faturasını kapatır; kilitten sonraki ikinci iade",
        sorular=[133, 134, 122, 125, 123, 135], isler="133 ve 134 (bu turun kararları); 122 ve 125 dayandıkları onaylı kurallardır; 123 ve 135 böyle kalır",
        yorum=[
            TEK_YON,
            "133 = A, 10.11.2026'daki S97 = A ve S102 = A'nın yerine geçer (\"aynı gün önce o günün kalemleri netleşir, sonra o günün ödemeleri\" artık geçerli değildir). S95, S96, S98, S99, S103 … S105 = A sürer; S106, S107, S108 = C.",
            "S-PG-3 = A: işaretli Gider Ödemesi önce o gün açık borcu kapatır.",
            "Yıl kilitliyken, faturaya bağlı tahsilatın çözdüğü netleşme de kilit günündeki ölçüye girer; yeni yıldaki iade açık yıldaki sonucu verir.",
            ORTAK_SINIR + "135'in üç durumu · S106, S107, S108 = C · borcu başka parayla kapanmış Mevcut Borç kartlı iki yönlü caride eski görünüm · takvimde ayrı satır olarak çıkmayan iade borcumuz.",
        ],
        bak="ölçü 1: TEK YÖNLÜ müşteride (yalnız satılan ya da yalnız alınan) ÖNCEKİ ve ESKİ ağaçla hiçbir sayı ayrılmaz; ölçü 2: fatura listesi = kart = takvim = Vade Takip = hatırlatma; ölçü 3: açık yıl = kilitli = devredilmiş = kilidi kaldırılmış; ölçü 4: aynı işler farklı SAATTE ama aynı günde girilirse sonuç aynı mı · aynı günde: peşin satış, peşin alış, iki satış + bir alış, iki ödeme, kapora + taksitli satış, çek, kart / POS, Mahsup Et, Alacak Yaz, şüpheli, Gider Ödemesi, iade (faturadan, stoktan), geri yükleme, silme · iki faturalı tek kartta: yıl içinde bir, kilitten sonra bir ve iki iade, iadenin iptali, tutar düzeltmesi, eşit iki fatura",
    ),
    "ilk-acilis-kart": dict(
        baslik="2.5.7'den gelen dosyanın ilk açılışı; karttaki borcun izi; silinen ve geri dönen belge; Kalanın Tamamını düğmesi",
        sorular=[81, 126, 128, 132, 124, 31, 32, 127], isler="81, 126, 128, 132, 31, 32 ve 127'nin yedinci kontrolde ve sonrasında düzeltilen eksik yerleri (124 dayandığı onaylı kuraldır)",
        yorum=[
            TEK_YON,
            "81: önceki sürümle açılmış Mevcut Borç kartının borcu, güncellemeden sonraki ilk açılışta bir kez bulunup kartın açılış izine yazılır. Güncellemeden önce tutarı değişmiş kartın borcu bilinemez: boş yazılır, 2.5.7'deki sayı sürer (karar). İlk açılış HİÇBİR müşteride durmamalı, yavaşlamamalı; ilk günkü ekranlar ertesi gününkiyle aynı olmalı.",
            "126: kart açılırken carinin olmayan borç karta girmez; cariye verilmiş ve karta alınmış para (ödeme) karttadır, sonradan gelmiş sayılmaz. Silinip geri yüklenen stok satışı eski kimliğiyle döner.",
            "128 (3): ek ölçü yalnız stoktan iadede; devirli dosyada da geçen yılın Değersiz satırlarıyla.",
            "132: Alacak Yaz / Borç Yaz ile mahsup edilmiş fatura da mahsuplu sayılır.",
            "Silinip geri yüklenen faturanın mahsubu, arada iade ya da bağlı para varsa kalanı kadar kurulur; yıl devredilmişse fatura yine döner. Hepsini Geri Yükle'de kartın sorusu en sona kalır.",
            ORTAK_SINIR + "129 (indirimli taksitli satıştan kısmi iade) · 131 · silinmiş borcun güncellemeden sonra geri yüklenmesinde kart izi (doğrulanmadı) · 2.5.7 ve öncesinde silinmiş faturalar \"İptal Edildi\" döner.",
        ],
        bak="ilk açılış: ESKİ ağacın koduyla veri klasörü üretip (test/helpers.mjs startTestServer, dataDir) AYNI klasörü YENİ ağaçla açın (-shm dosyası kopyalanmaz); ölçü: her müşteride ilk okuma = yeniden başlatma sonrası okuma = ertesi gün okuma; bakiye ve Gecikmiş ESKİ ile aynı; şirket açılıyor mu. Müşteri çeşitleri: iki kart, kapanmış kart, tahsilatı silinmiş kart, borcu silinmiş / küçülmüş kart, stok satışlı kart, çekli, şüpheli, iadeli, devredilmiş dosya (2.5.5 – 2.5.7), iki şirket, yedekten geri yükleme, Devri Yenile · kart + ödeme, kart + Alacak Yaz, silme + geri yükleme ikizi · düğme: mahsuplu, avanslı, Borç / Alacak Yaz'lı fatura; yazılan tutarla belge kapanıyor mu",
    ),
    "gider-sirasi": dict(
        baslik="Gider Ödemesi kutularının işaretlenme sırası; telefonda stok tarihi",
        sorular=[35, 136, 137, 138], isler="35, 136 ve 138 (bu turun yeni kodu); 137 böyle kalır",
        yorum=[
            TEK_YON,
            "Kural değişmedi: S-255-37 = A (cariden alınan para, Gider Ödemesi yazılınca borç olarak kalır), S-PG-3 = A (ödeme önce açık borcu kapatır), S-PG-6 = A (sonradan işaretlenen ödemede yalnız kalan kısım gider), S-PG-8 = A, S-KS35-4.",
            "Cariden hiç para alınmamışsa sıra sonucu zaten değiştirmez: öbür ödemeye dokunulmaz. İadesi olan kişide (kullanıcının istisna saydığı 1.4) ve \"Karşılığını Yaz\" ile yazılmış ödemede yeniden hesap yapılmaz.",
            "İşaretli ödeme başka cariye taşınırsa eski cari silme, yeni cari ekleme gibi sayılır.",
            "Yalnız payı o güne kadar bu ölçüye uyan öbür ödeme yeniden ölçülür; arada başka kaydı değişmiş olan yerinde kalır. Baştan işaretli yazılmış iki ödemeden eskisi silinirse yenisinin gideri değişmez; yalnız bu kuralın değiştirdiği ödeme eski hâline döner.",
            "Kutunun konuşu, gideri 0 çıksa da işlem izi bırakır. 2.5.7 ve öncesinde gideri 0 çıkmış ödemenin izi yoktur: hiç düzeltilmemişse yazılırken işaretlenmiş sayılır.",
            "Form kaydetmeden önce öbür ödemenin yeni gider tutarını yazar (en çok üçü tek tek); telefonda ödeme hep bugüne yazıldığı için cümle yoktur.",
            ORTAK_SINIR.replace("aynı caride Gider Ödemesi işaretleme sırası (S-258-35, ayrı iş) · ", "") + "137'nin iki durumu · işaretli ödemenin tarihini ya da tutarını, cariden alınan parayı ya da mal borcunu SONRADAN düzeltmek öbür ödemeleri yeniden ölçmez · 240'tan çok işaretli ödemesi olan kişide hız.",
        ],
        bak="ölçü 1: aynı ödemeler hangi sırayla işaretlenirse işaretlensin aynı bakiye, Gecikmiş, 770 toplamı ve gider dağılımı; ölçü 2: formun söylediği (open-payable) = kaydın yazdığı, öbür ödemeler dahil; ölçü 3: cariden para alınmamış kişide ve TEK işaretli ödemesi olan kişide ÖNCEKİ ve ESKİ ağaçla hiçbir sayı ayrılmaz; ölçü 4: ekle + sil, kutu koy + kaldır ikizi hiç yapılmamışla aynı; ölçü 5: 770 = ödemelerin karşılık satırları, Mutabakat tamam, Kasa / Banka değişmez · yollar: yeni ödeme, Düzelt (kutu, tarih, tutar, cari değişimi birlikte), sil, geri yükle (tek tek, Hepsini Geri Yükle), toplu Karşılığını Yaz, faturaya bağlama, banka / POS / kredi kartı ile ödeme, telefondan ödeme, \"hep işaretli\" cari, kilitli dönem, devredilmiş dosya, Devri Yenile, yedekten geri yükleme, iki kişi aynı anda, 2.5.7'de işaretlenmiş eski ödemeler (gideri 0 olan dahil), yetkisiz kullanıcı",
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
    fark = [f"- `git -C {YENI} diff {TABAN} HEAD -- {DOSYA[paket]}`", "- Aynı dosyalardaki farkın bir kısmı öbür iki paketindir; hepsi okunur, derin inceleme bu paketin konusunadır."]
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

ortak = (Path(__file__).parents[1] / "dar8/ORTAK.md").read_text(encoding="utf8")
for eski, yeni in (("yedinci dalga", "sekizinci dalga"), ("kabul258/dar8/<paket>", "kabul258/dar9/<paket>"), ("ana-kabul/dar8/kos.sh", "ana-kabul/dar9/kos.sh")):
    assert ortak.count(eski) == 1, eski
    ortak = ortak.replace(eski, yeni)
Path(__file__).with_name("ORTAK.md").write_text(ortak, encoding="utf8")
kos = (Path(__file__).parents[1] / "dar8/kos.sh").read_text(encoding="utf8")
assert kos.count("kabul258/dar8;") == 1
Path(__file__).with_name("kos.sh").write_text(kos.replace("kabul258/dar8;", "kabul258/dar9;"), encoding="utf8")
