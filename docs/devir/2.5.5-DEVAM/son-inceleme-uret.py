# 2.5.5 SON ADAYININ inceleme metinleri (SON-ADAY.md §4): ekran (ux-255) ve günlük işin dört gözü (s10-*-255). 2.5.4'ün metinlerinden üretilir, kapsam 2.5.5'e göre yazılır.
# Mali müşavirin metni ayrı dosyadır: ms-255-istem.txt (elle düzenlendi). Kullanım: python3 -I son-inceleme-uret.py   (göndermeden önce okunur — ders 56)
import os

B = os.path.dirname(os.path.abspath(__file__))
E = os.path.join(B, "..", "2.5.4-DEVAM")


def oku(ad):
    return open(os.path.join(E, ad), encoding="utf-8").read()


def bir(metin, eski, yeni):
    assert metin.count(eski) == 1, (metin.count(eski), eski[:90])
    return metin.replace(eski, yeni)


def surum(metin):
    """Sürüm adları: 2.5.4 → 2.5.5, yayındaki 2.5.3 → 2.5.4 (sıra önemli)."""
    metin = metin.replace("2.5.4", "@@YENI@@").replace("2.5.3", "2.5.4").replace("@@YENI@@", "2.5.5")
    metin = metin.replace("ajan-254-", "ajan-255-").replace("/root/destek-ortam/ana-yk/son3", "/root/destek-ortam/ana-yk/rest-dene")
    return metin


# ---------- Ekran incelemesi ----------
UX_KAPSAM = """## Kapsam (öncelik sırasıyla; her adımda resim AL ve BAK; gerçek tıklama, Tab / Enter / Esc, insan hızı). 2.5.5'in değiştirdiği ekranlar; günlük iş listesinin tamamını başka dört göz yürüyor
1. GİDER ÖDEMESİ (ev sahibi, çalışan, tedarikçi, ortak): − Ödeme formunda kutu, Gider Türü, açık borç cümlesi (borçsuz, borcu az, borcu çok, size borç para vermiş, aynı kişiye hem satış hem alış yapılmış cari); aynı ödeme İKİ AY ÜST ÜSTE, biri baştan biri sonradan işaretli (cümle ve sonuç aynı mı); 'Bu caride hep işaretli gelsin' (tek ödemede kutuyu kaldırınca ne oluyor), Düzelt, sil, geri yükle; karşılığı girilmemiş ödeme nerede görünüyor (kart, zil, Vade Takip → Verilen Avanslar) ve tek / toplu Karşılığını Yaz; yazılamayanın nedeni okunuyor mu; telefondaki Ödeme Gir.
2. GELİR TABLOSU, BİLANÇO, BÜYÜK DEFTER, Yevmiye'de Hesap süzgeci: ilk açılıştaki Defter Türü sorusu, dönem ve tarih seçimi, 'Kesin Değil' nedenleri (kullanıcı ne yapacağını anlıyor mu), hesap satırından Büyük Defter'e ve Kayda Git'le kayda iniş, 'Kayıtlar değişti', boş dönem; ekran ↔ PDF ↔ Excel görünümü; %100, %125, %150 ekran ölçeği.
3. FATURA KARTI: İptal Et penceresi (hangi güne yazılacağını söylüyor mu), Sil kapalıyken nedeni, İptal Edilenler sekmesi, geçen yılın faturasında durma cümlesi ve gösterdiği yol; + Tahsilat Ekle'de POS seçimi (cari kartındaki formla aynı mı), borcu faturadan az olan müşteride alttaki cümle; taslak kart; aynı faturayı iki pencerede düzenleme uyarısı.
4. ALACAK YAZ ve DEĞERSİZ ALACAK: Neden kutusu, 'Değersiz Alacak Var' sorusu, KDV Payı kutusu (işaretli, işaretsiz, kapalı ve nedeni; kutu işaretlenip tarih SONRA, yavaş yazılınca).
5. TAKSİT KARTI: aynı kişiden mal alınca, Alacak Yaz girilince ve Mahsup Et'ten sonra kartın Kalan'ı ile yeni kutular (Alacak Yaz ile Kapanan, Alış ile Kapanan); üstteki Kalan = taksit satırlarının toplamı mı; yeni kart açarken yazılan sınır; + Tahsilat'ın üstündeki ipucu cümlesi (kart başka kayıtlarla kapandıysa nedeni doğru mu); taksit makbuzunda uzun satır adı tutarın üstüne biniyor mu; bu yıl ve geçen yıl kapatılmış kartı yeniden taksitlendirme yolu (cümlenin dediği yol yürünür).
6. YIL SONU DEVRİ: Ön Denetim'de Karşılığı Girilmemiş Ödeme satırı, Devri Yenile'nin durma cümleleri (carisi, günü, tutarı ve yolu), zorunlu yedek alınamayınca (yedek klasörünü salt okunur yap) çıkan yazı; Devir Raporu.
7. YETKİ: Yetkiler penceresinde POS Geçişini Onaylama; yetkili olduğu tek şirket silinen kullanıcının gördüğü ekran; muhasebe, avukat ve personel mali tabloları görüyor mu (adres çubuğuna yazılan adres dahil).
8. KÜÇÜK DÜZELTMELER: Görüşme Notu (iki bilgisayar, kopan bağlantı), Görevler'de kaydın adı ve Kayda Git, bir kullanıcının eklediği sütunun öbüründe görünmesi, yüklenemeyen belgenin adı, Entegratör Ayarları → Görünüm → Önizle, dar ekranda pencerelerin üst düğmeleri, kuruş altı birim fiyat.
9. İLK KULLANIM: boş kurulum, ilk Excel, ilk cari, ilk fatura; 2.5.4 verisinin adayla ilk açılışı.
10. GENEL: her pencere başlığı, düğme, sütun adı yazım düzeninde mi; iç kod, İngilizce, ISO tarih görünen ileti; ders 57 (yeni ya da değişen her denetim komşusuyla aynı yazı ailesi, punto, yükseklik, çerçeve — hesaplanmış stille tablo); 390 px ve 1366 × 768; kılavuzun 2.5.5'te değişen bölümleri (Cari → Gider Ödemesi, Taksitler, Fatura → Sil mi İptal Et mi, Raporlar → Gelir Tablosu, Yönetici İçin → Yıl Sonu Devri): ad, adım ve resim ekranla aynı mı.

"""

ux = oku("ux-254-istem.txt")
i, j = ux.index("## Kapsam"), ux.index("## Sınıflama")
ux = surum(ux[:i]) + UX_KAPSAM + surum(ux[j:])
ux = ux.replace("t254-aday", "t255-aday").replace("ux-254", "ux-255")
ux = bir(ux, "`/home/user/ofis---y-netimi/docs/devir/2.5.5-DEVAM/ms-ux-kararlar.md` (kendi ağacında YOK, ana depodan okunur), kendi ağacında `docs/2.5.5-DEGISIKLIKLER.md` (bilinen sınırlar dahil)",
         "kendi ağacında `docs/2.5.5-DEGISIKLIKLER.md` (davranışların kullanıcı diliyle tamamı, bilinen sınırlar dahil)")
open(os.path.join(B, "ux-255-istem.txt"), "w", encoding="utf-8").write(ux)

# ---------- Günlük işin dört gözü ----------
EK = {
    "para1": "- 2.5.5'İN YENİLERİ günlük işin içinde: kira ve maaş İKİ AY ÜST ÜSTE (Gider Ödemesi; borcu olan, olmayan, size borç para vermiş, aynı kişiye hem satış hem alış yapılmış cari; baştan ve sonradan işaretli aynı sonucu vermeli), İndirim / İskonto nedenli Alacak Yaz, aynı kişiden hem satış hem alış (taksit kartının Kalan'ı; Mahsup Et; aynı gün yazılan indirim), borcu kartta olan müşteriye ikinci kart, faturanın bir ay sonra iptali, aynı gün kesilmiş iki faturanın düzenlenmesi, taksitli faturanın tutarının değişmesi. PARA GİRİLEN HER YERDE eksik, tam ve FAZLA tutar (fazlası avans); davalık, iadeli ve taksitli müşteride ayrıca.",
    "para2": "- 2.5.5'İN YENİLERİ: Gelir Tablosu ve Bilanço kendi mizanından çıkardığın tabloyla aynı mı (Aktif = Pasif, dönem kârı); Büyük Defter'in kapanışı = Mizan; iptal edilen faturanın ters kaydı iki ayda da doğru mu; kira ve maaşın Gider Raporu ile Gelir Tablosu'ndaki yeri; 2.5.4 ile devredilmiş dosyada Devri Yenile bir kez çalıştırılınca Gecikmiş ve taksitler; geçen yıl taksite sayılmış çekin Ocak'ta karşılıksız çıkması; İKİNCİ yıl devri (2026, sonra 2027) ve arada müşavirin geçmiş yıl kârıyla ilgili fişi (kâr payı, ters kaydı): Bilanço'da yılların kârı doğru yılda mı. PARA GİRİLEN HER YERDE eksik, tam ve FAZLA tutar.",
    "ekran1": "- 2.5.5'İN YENİLERİ günlük işin içinde: − Ödeme formundaki Gider Ödemesi kutusu, Alacak Yaz'ın Neden kutusu, faturada + Tahsilat Ekle → POS, İptal Et ve Sil, aynı faturanın iki pencerede düzenlenmesi, çek kartında numara düzeltme. PARA GİRİLEN HER YERDE eksik, tam ve FAZLA tutar: form ne diyor, sonra kart ne gösteriyor.",
    "ekran2": "- 2.5.5'İN YENİLERİ: Raporlar → Mali Tablolar (Gelir Tablosu, Bilanço), Büyük Defter, Yevmiye'de Hesap süzgeci; Vade Takip → Verilen Avanslar; Görevler'de Kayda Git; Yetkiler'de POS Geçişini Onaylama; Entegratör Ayarları → Görünüm → Önizle.",
}
ZATEN = ("ZATEN YAZILI, yeniden raporlama: `docs/2.5.5-DEGISIKLIKLER.md` BİLİNEN SINIRLAR'ın bütün satırları; POS İadesi satırının düzenlenememesi; ciro edilen çekin Faturayı Düzenle'de görünmemesi; "
         "eksi stokta yinelenen soru; açılış stoku satırına tutar; 'Taksite Say'ın iki köşesi; vergi no'su olmayan carinin kartı düzeltilince eski belgedeki ad.")
for ad in ("para1", "para2", "ekran1", "ekran2"):
    t = oku(f"s10-{ad}-istem.txt")
    a = t.index("ZATEN YAZILI, yeniden raporlama:")
    b = t.index("\n", a)
    t = t[:a] + "@@ZATEN@@" + t[b:]
    t = surum(t).replace("@@ZATEN@@", ZATEN)
    t = t.replace("t254-son5", "t255-aday").replace("(ace3aad17; tutmuyorsa DUR, bildir)", "(etiketin gösterdiği commit; tutmuyorsa DUR, bildir)")
    t = t.replace(f"/root/destek-ortam/s10/{ad}/", f"/root/destek-ortam/s10/{ad}-255/").replace(f"s10.sh {ad}\"", f"s10.sh {ad}-255\"")
    if ad == "ekran2":
        t = bir(t, "`s10.sh ekran2 wa ", "`s10.sh ekran2-255 wa ")
    t = bir(t, "Verin AYIRT EDİCİ olsun (ders 59)", EK[ad] + "\nVerin AYIRT EDİCİ olsun (ders 59)")
    open(os.path.join(B, f"s10-{ad}-255-istem.txt"), "w", encoding="utf-8").write(t)
    print(ad, len(t))
print("ux", len(ux))
