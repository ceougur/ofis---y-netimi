YÜKSEK YOK; ORTA 2 VAR (TASLAK — SÜREN KOŞU: K5 ikizleri, hücreler, hız)

# dk-para3-hesap — dar kontrol (taksit kartının hesabı), 24.12.2026

## O-1 (ORTA, K1) Aynı Alacak Yaz / alış iki kartta birden "… ile Kapanan" yazılıyor, ikinci kartın Kalan'ı eksik
Adımlar (adım betiği V3): 02.09 taksitli fatura 600 (2 taksit) · 06.09 fatura 500 (vade 05.12) · 13.09 Mevcut Borç kartı 500 · 13.09 Alacak Yaz 100 · 15.09 taksitli faturadan iade 100.
Bakiye 900. Yeni kod: iki kartta da "Alacak Yaz ile Kapanan 100" (toplam 200, yazılan 100), Kalan 400 + 400 = 800. Doğrusu 400 + 500 = 900.
t255-birlesim-6: Kalan 500 + 500. Yeni kart sınırı yeni kodda 100,00 TL (borcun tamamı kartta), eskide RET.

## O-2 (ORTA, K1) Müşteriye verilen ekstre ve makbuzda Alacak Yaz / alışla kapanan tutar yazmıyor; sayılar tutmuyor
"Yeni Borç" kartı 900 · Alacak Yaz 100 · alış 50 · karttan 200. Ekstre PDF: Toplam tutar 900,00 · Tahsil edilen 200,00 · Kalan 550,00 (150 TL açıklamasız). Makbuz aynı. t255-birlesim-6: Kalan 700,00 (900 − 200).
server/lib/plan-report.mjs:97 ve :221 yalnız `totals.returned` satırını yazar.
