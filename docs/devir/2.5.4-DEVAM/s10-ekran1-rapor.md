YÜKSEK / ORTA VAR (3) — SÜRÜYOR (ara kayıt, kapsamın ilk yarısı)

# s10 · ekran1 — ekran gözü (t254-son5, ace3aad17)

Program saati 07.12.2026, 1366 × 768 ve 1440 × 900. 2.5.3 karşılaştırması ayrı veri klasöründe, ekrandan.

## BULGULAR

### E1-1 · ORTA · Cari › − Ödeme ve Alış Faturası › + Kredi Kartı: kart ödemesi "karta yazılır" deniyor, karta yazılmıyor
- Adımlar: 07.12.2026'da Banka › Ziraat Vadesiz › Düzenle › Kredi Kartı Kullan › + Kredi Kartı Ekle (Ziraat Ticari Kart, son 4: 4321, limit 60.000; Açılış Tarihi kendiliğinden
  07.12.2026, açılıştaki borç boş). Cari › Demir Yapı › − Ödeme: 12,34 · Kredi Kartı · Tarih 02.12.2026 › Ödeme.
- Formun yazdığı: "Ziraat Ticari Kart •••• 4321 kredi kartına yazılır. Kart (02.12.2026): Borç 0,00 · İşlemden Sonra: Borç 12,34 · İleri tarihli hareketlerle: Borç 337,84".
- Beklenen: kart borcu 325,50 + 12,34 = 337,84 ya da kayıt durup nedenini söylemesi. Görülen: "Ödeme kaydedildi", kart borcu 325,50 kalıyor; ödeme satırı ✎ ile açılınca Kredi
  Kartı "Atanmamış (Eski Hareket)". Uyarı yok. Aynı şey alış faturasındaki + Kredi Kartı 211,11 (fatura 01.12.2026) ile de oldu: toplam 223,45 TL kart borcunda yok.
- Program doğru kuralı biliyor: aynı satır ✎ ile karta atanmak istenince "İşlem tarihi (02.12.2026) … hesabının açılışından (07.12.2026) önce … Hesapsız (Açılıştan Önce) seçin" diye
  durduruyor. Yeni girişte bu ileti yok.
- 2.5.3: yayında da var (aynı adımlar; form "Borç 12,34" dedi, kart borcu 0,00 kaldı). Tek banka hesabı varken + Tahsilat › Havale'de de (tarih 30.12.2025, açılış 01.01.2026) uyarısız kaydetti.
- Sıklık: programa başlanan ilk haftalar (kart bugün tanımlanır, geçmiş ayın ödemeleri girilir); sonra seyrek.
- Etki: kart borcu ve Kart ve Kredi Borcu eksik; tedarikçi bakiyesi doğru.
- En küçük öneri: yeni kayıtta da düzeltmedeki aynı ileti çıksın; formdaki "karta yazılır" satırı kartın açılışından önceki günde yazmasın.
- Resim: s10-ekran1-kanit/01-kart-soz-veriyor.jpg, 02-kart-borcu-degismedi.jpg

### E1-2 · ORTA · Yeni Fatura (satış ve alış): fatura tarihi sonradan değiştirilince Vade Tarihi eski güne göre kalıyor
- Adımlar: Vade Günü 12 olan cari (Ayşe Yılmaz, No A-17). Fatura › + Yeni Fatura › Hizmet Satışı › cariyi seç › kalem adı ve birim fiyat 100 yaz (Vade Tarihi 19.12.2026 olur: bugün + 12) ›
  Tarih'i 10.11.2026 yap › Faturayı Kaydet.
- Beklenen (elle): 10.11.2026 + 12 = 22.11.2026. Görülen: 19.12.2026 kalıyor ve öyle kaydediliyor. Alışta da: vade günü 30, tarih 01.12 → 31.12; tarih 05.11 yapılınca 31.12 kalıyor (05.12 olmalı).
- Tarih, tutar yazılmadan ÖNCE değiştirilirse vade doğru (01.12 + 30 = 31.12). Yani aynı fatura, kutuların doldurulma sırasına göre iki ayrı vade alıyor.
- 2.5.3: yayında da var (aynı adımlar, kaydedilen belgede VADE 19.12.2026).
- Sıklık: haftada bir – ayda bir (geçmiş tarihli fatura girilen ve vade günü tanımlı her cari).
- Etki: Gecikmiş Borç, takvim ve hatırlatma 27 gün geç çalışır; bakiye doğru. Vade kutusu ekranda görünüyor, dikkat eden fark eder.
- En küçük öneri: kullanıcı Vade Tarihi'ne dokunmadıysa tarih değişince vade yeniden hesaplansın; dokunduysa kalsın.
- Resim: s10-ekran1-kanit/03-vade-eski-gunde.jpg

### E1-3 · ORTA (alt sınırda) · Cari › + Tahsilat › Çek / Senet: yazılan tarih ve açıklama sessizce kayboluyor
- Adımlar: + Tahsilat: 400,40 · Çek / Senet (portföye alınır) · Tarih 04.12.2026 · Açıklama "çekle dört" › Tahsilat. Çek / Senet Al penceresi açılıyor: tutar ve cari taşınmış, Alış Tarihi
  07.12.2026 (bugün), Açıklama boş.
- Beklenen: tarih ve açıklama da taşınır. Görülen: fark edilmezse çek 07.12.2026 tarihiyle yazılıyor (cari ekstresi ve çek alış günü yanlış).
- 2.5.3: yayında da var. Sıklık: geçmiş günün çeki girilince (ayda birkaç). Etki: hareket günü yanlış; ay sınırında rapor ayı da değişir. Alış Tarihi ikinci pencerede görünür.
- En küçük öneri: ikinci pencereye tarih ve açıklama da geçsin.
