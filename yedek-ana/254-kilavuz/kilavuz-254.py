# 2.5.4 kılavuz metinleri. Kullanım: python3 -I kilavuz-254.py <ağaç>. Her değişiklik tam metin eşleşmesiyle; eşleşme 1 değilse durur. Sonra: docs/kilavuz/pdf-uret.mjs + pdf-denetle.mjs (ders 42).
import io, sys
p = sys.argv[1] + "/docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.html"
s = io.open(p, encoding="utf-8", newline="").read()
def d(eski, yeni):
    global s
    n = s.count(eski)
    if n != 1: sys.exit(f"beklenen 1, bulunan {n}: {eski[:90]!r}")
    s = s.replace(eski, yeni)
# EK-6: Görev Ata, Görevler'in içinde
d("Görevler, Mesajlar, Görev Ata, Cari,", "Görevler, Mesajlar, Cari,")
d("<b>Dışa Aktar</b>'ın yanındadır.</li>", "<b>Dışa Aktar</b>'ın yanındadır. Görev vermek için <b>Görevler → + Görev Ata</b>; verdikleriniz aynı pencerede <i>Verdiğim Görevler</i>'dedir.</li>")
# EK-5: iki kart kalktı, Veri Sağlığı düğme oldu
d("<b>özet kartları:</b> toplam kayıt, tutar toplamı, Veri Sağlığı. Karta tıklayınca ilgili liste açılır.</li>", "<b>özet kartları:</b> tablodaki tutar toplamı ve yaklaşan tarihler. Karta tıklayınca ilgili liste açılır.</li>")
d("<b>Dışa Aktar</b> (Excel/CSV), yenile ve sık görünüm;", "<b>Dışa Aktar</b> (Excel/CSV), <b>Veri Sağlığı</b>, yenile ve sık görünüm;")
d("<p>Ana ekrandaki <b>Veri Sağlığı</b> kartı tablodaki eksik ve hatalı hücreleri sayar. Karta tıklayın:</p>", "<p>Tablonun üstündeki <b>Veri Sağlığı</b> düğmesi (kalkan) eksik ve hatalı hücreleri sayar; üzerindeki rakam uyarı sayısıdır. Düğmeye tıklayın:</p>")
# MI-1: sütun sırası; MI-3: Kayıt Adı; MI-2: seçilen resimlerle WhatsApp
d("<b>WhatsApp</b> kayıttaki numaraya yazar. Tahsilat ve taksit cariden girilir:", "<b>WhatsApp</b> kayıttaki numaraya yazar. Kartın başlığını <b>Kayıt Adı</b> belirler: <b>Yeni Kayıt</b>'ta en üstteki kutuya yazın ya da başlığın yanındaki <b>✎</b> ile değiştirin; boş bırakırsanız ad tablodan gelir. Tahsilat ve taksit cariden girilir:")
d("""  <li><b>Sütun ekle / sil</b> (yönetici): başlığın üzerine gelin;""", """  <li><b>Seçtiğiniz resimleri WhatsApp ile gönderme:</b> kartın <b>Belgeler</b> listesinde resimleri işaretleyin, <b>WhatsApp (3 Resim)</b> düğmesine basın. Resimlerle birlikte gitmesini istediğiniz kart bilgilerini de işaretleyin; hepsi tek görsel olur. <b>WhatsApp İçin Kopyala</b> → <b>WhatsApp'ta Aç</b> → sohbette <b>Ctrl+V</b> → Gönder.</li>
  <li><b>Sütunları sırala</b> (yönetici): başlığın üzerine gelin, <b>⇄ Sırala</b>'ya basın; sütunları <b>↑ ↓</b> ile dizip kaydedin. Sıra herkeste aynıdır; yeni kayıt ya da yeniden yükleme bozmaz. <b>Excel'deki Sıraya Dön</b> dosyanın sırasını geri getirir.</li>
  <li><b>Sütun ekle / sil</b> (yönetici): başlığın üzerine gelin;""")
# D1: şüpheliye alınan fatura devirden sonra da görünür
d("Karşılıksız dönen çekin / senedin kartındaki <b>Şüpheli Alacağa Al</b> neden ve tutarı evraktan alır.", "Şüpheliye aldığınız fatura, yıl sonu devrinden sonra da <i>Açık Faturalar</i>'da ve <b>Kapatılacak Fatura</b> listesinde görünür. Karşılıksız dönen çekin / senedin kartındaki <b>Şüpheli Alacağa Al</b> neden ve tutarı evraktan alır.")
# OH: Ödeme Hatırlatma kime gider
d("elenen kişiler nedenleriyle görünür. Bu dönem daha önce", "elenen kişiler nedenleriyle görünür. <b>Ödeme Hatırlatma</b> kartında <i>Gecikmiş Borç</i> olan herkese gider; tutar ve vade kartta gördüğünüzdür, şüpheliye alınan tutar yazılmaz. Tedarikçiye, şüpheli alacağı olana ve ödeme sözü verene kendiliğinden gitmez; şüpheli ya da sözlü kişiye göndermek için satırındaki <b>Yine de Ekle</b>'yi işaretleyin. Bu dönem daha önce")
# D4: Hangi Taksite
d("en eski açık taksite sayılır, fazlası sonrakine geçer. Nakit Kasa'ya,", "en eski açık taksite sayılır, fazlası sonrakine geçer. <b>Hangi Taksite</b>'den başka taksit de seçebilirsiniz; iade ya da avansla kapanmış taksitin yanında nedeni yazar. Nakit Kasa'ya,")
# D1: eski sürümle yapılmış devir (yıl sonu bölümü, Devri Yenile'nin ilk cümlesinin yanına)
d("devri geri almadan düzeltebilirsiniz.</p>", "devri geri almadan düzeltebilirsiniz. Devri eski sürümle yaptıysanız, şüpheliye aldığınız faturaların <i>Açık Faturalar</i>'da görünmesi için de <b>Devri Yenile</b>'yi bir kez çalıştırın.</p>")
# OH: Yine de Gönder güncel tutarla
d("satırdaki <b>Yine de Gönder</b> ile gönderirsiniz (kişiye iki kez gidebilir).</li>", "satırdaki <b>Yine de Gönder</b> ile gönderirsiniz (kişiye iki kez gidebilir; Ödeme Hatırlatma'da o günkü güncel borç yazılır).</li>")
# D2: oturumun kilidi
d("Düzeltmeden sonra aynı yerden kilidi yeniden yıl sonuna alın. Kilit yalnız bu oturumda değişir;", "<b>Bitir</b>, kilidi eski gününe kendisi alır. Kilit yalnız bu oturumda değişir;")
io.open(p, "w", encoding="utf-8", newline="").write(s)
print("kılavuz yazıldı")
