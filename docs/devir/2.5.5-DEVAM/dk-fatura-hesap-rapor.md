# DK fatura — HESAP (t255-birlesim-4 = 53343c969; önceki kod t255-birlesim-3 = 7e184a2b3)
**YÜKSEK / ORTA bulgu YOK.** (14:06 UTC; SÜREN KOŞU: H1/H2 üretecinin 6 ek tohumu, eski kod karşılaştırmaları.)

## DÜŞÜK
**D1 — Cari değiştirilen stoklu faturanın İKİNCİ düzenlemesi stok kartındaki yerini kaybeder** (H5'e ve "cari değişirse … stok yerinde kalır" kararına aykırı).
Örnek (aynı gün 02.02): A'dan stoklu alış 10, müşteriye satış 4. (1) alışın carisi B yapılır → stok kartı `+10 → 10, −4 → 6` (doğru). (2) aynı fatura yalnız notu değiştirilip kaydedilir → `−4 → −4, +10 → 6`.
Neden: `server/routes/invoices.mjs:1371` stokun yerini cari satırının anından okur; cari değişince o satır yeni ana yazılmıştır. Miktar, bakiye, maliyet değişmez (yıllık ortalama); yalnız ara bakiye ve sıra.
En küçük düzeltme: stok için an, faturanın kendi stok hareketinden (yoksa cari satırından) okunur.
**D2 — Geçen yılın belgesi, Aralık mahsupsuz ama SONRAKİ ay mahsupluyken iptal edilir; 391 / 191 artığı kalır** (H2 / H3'ün kenarı; S-255-1'in metnine uygun).
Örnek: 10.11.2026 satış 1.000 + 200, Kasım mahsuplu; Aralık'ta KDV hareketi yok (mahsup zaten yapılamaz); Ocak 2027 mahsuplu; 10.02.2027'de iptal kabul edilir, ters kayıt 31.12.2026. Sonuç 391'de 200 borç; Şubat ön izlemesi devreden 0, uyarı yok; Aralık'a mahsup "Sonraki ay(lar) mahsup edilmiş" diye reddedilir.
Eski ↔ yeni: artık iki kodda da aynı (391 200; alışta 191 −200). Fark: eskide mahsup listesinde Kasım "Güncel Değil" idi, yenide bütün satırlar güncel; uyarı yalnız KDV Özeti'nde ("Mahsup Edilmemiş Ay" Aralık 2026). Alışta da böyle.
Yer: `server/routes/invoices.mjs` assertCancelYear yalnız Aralık'ın mahsubuna bakar. Yol var: sonraki mahsupları geri al, Aralık'tan başlayarak yeniden yap.
