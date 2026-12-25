# 2.5.5 iddia sınaması — "fatura" (taban 8499a3f30; kapsam §4, §5, BİLİNEN SINIRLAR fatura / taksit)

Yöntem: kendi betiklerim (/root/destek-ortam/iddia-255/fatura/, sahte saat, programın kendi API'si + Playwright). SÜREN KOŞU: g1, c1 (devir), 2.5.4 karşılaştırması.

## Taslak bulgular
- F1 (BELGE, satır 221): Borç Yaz azaltılınca "Toplam Tutar'a kalan borcu yazın" — kartta tahsilat varsa yanlış: 600 borç, kart 600, karttan 200 tahsil, borç 400'e iner → kalan borç 200 yazılınca kartın Kalan'ı 0 (doğrusu 400 → Kalan 200).
- F2 (PROGRAM, §4): Aralık'ı mahsup edilmiş fatura Ocak'ta silinmek istenince cümle "İptal Et'i kullanın … ters kayıt iptal gününe yazılır" der; İptal Et reddeder ve günü 31.12 söyler.
- F3 (BELGE, §4): Şubat kilitliyse 5 Mart'ta iptal reddedilir (period-locked); belgede yazmaz.
