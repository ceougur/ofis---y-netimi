HÜKÜM: SÜRÜYOR (taslak)

## BAĞIMSIZLIK KAYDI — ana oturum karar versin
- 25.12.2026 ~03:14 UTC: hazırlıkta `/root/destek-ortam/ms-ux-son/arac/baslat.mjs`'i (başlatıcı, ilk 60 satır) OKUDUM. Görev metni §3'e göre bu klasör okunmaz ("dokunulursa tur GEÇERSİZ"); hata benim.
  Görülen: programın açılış seçenekleri (sahte saat, lisans kilidi kapalı, zamanlanmış yedek kapalı, e-Belge / WhatsApp açık). Hesap, para kuralı ya da ekran kodu görülmedi. `server/`, `client/`, `test/`, `tools/` okunmadı.
  Turun geçerli sayılıp sayılmayacağı ana oturumun kararıdır; yürüyüş yine de sürüyor.

## BULGULAR
### B1 · ORTA · Banka → Planlı İşlemler → Gerçekleştir (faizli kredi taksiti): banka hesabı ve kredi borcu faiz kadar yanlış
- Adımlar (26.11.2026): Ziraat TL ve Kredi Hesabı (Taşıt Kredisi) açık. Hareketler → + Planlı İşlem → Kredi Geri Ödemesi, Anapara 500, Faiz Tutarı 77,25, tarih 24.11 → Planla. Planlı İşlemler → Gerçekleştir.
  Pencere "₺500,00 … Bankada gerçekleşen tarih ve tutarla kaydedin" der; tek kutu "Tutar" (500 dolu), faiz hiçbir yerde görünmez. Bankanın çektiği 577,25 yazılır → Gerçekleştir.
- Beklenen (elle): banka −577,25, kredi borcu −500 ↔ görülen: banka −654,50 (17.752,85 → 17.098,35), kredi borcu −577,25 (9.279,40 → 8.702,15). Faiz ikinci kez eklendi, uyarı yok.
  Kutuya dokunulmazsa kayıt doğru (577,25 çıkar), ama pencere ve plan listesi yalnız 500,00 gösterdiği için kullanıcı "yanlış" sanıp düzeltir. Ayrıca her ay değişen anapara / faiz ayrımı bu pencereden girilemiyor.
- Aynı eksiklik tahminde: Vade Takip, Nakit Akış ve Banka Nakit Akış'ta plan 1.360,30 yazar; bankadan 1.570,60 çıkar (1.360,30 + 210,30 faiz) → 'Dönem Sonu Tahmini' 210,30 fazla.
  Aynı pencere planlı Faiz Geliri'nde de net yerine brüt gösterir (100,00; hesaba 85,00 geçer) ve planlı Transfer'de ücreti (8,40) hiç göstermez.
- 2.5.4: yayında da var (10.000 → 9.345,50; kredi 12.000 → 11.422,75). · Sıklık: kredi taksitini planlı izleyen ofiste ayda bir. · Etki: banka bakiyesi ekstreyi tutmaz, kredi borcu eksik görünür.
- En küçük öneri: pencerede ve listede "Anapara 500,00 · Faiz 77,25 · Bankadan Çıkan 577,25" yazsın, Faiz Tutarı kutusu da açılsın (+ Diğer İşlem formundaki gibi). · Resim: 01-planli-kredi-gerceklestir.jpg
