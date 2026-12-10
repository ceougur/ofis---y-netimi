# KC-38 — Cari kâhini bakımı 38 + Muhasebe kâhini bakımı 18 / K-D 6 — RAPOR TASLAĞI

(Taslak adım adım doldurulur; SON İLETİ bu dosyanın son hâlidir.)

## Durum
- Taban: `t252-kc38-taban` (be4da99a3). Yedek dalı: `claude/ajan-252-kc38`.
- Adım 0 (kural başına yorum): YAZILDI — muhasebe README "Kâhin bakımı 18 / K-D 6", cari KARARLAR.md "## 50.".
- SÜREN KOŞU: yok.

## Ön bulgular (adım 0)
- 1.1: muhasebe ve cari kâhininde değişen tek PARA kuralı (bağlı POS tahsilatının kilitli / devirli iadesi → ayrı borç kalemi). Bağsız / taksit kartlı kilitli tahsilat SUS'ta kalır (KS38-1).
- 1.2, 1.3, 1.4/2.2, 2.1 (azaltan eş dışı): muhasebe kâhininde ZATEN VAR (yeni senaryolarla tutulacak).
- 1.5: iki kâhinde de kapsam dışı (muhasebede cari silme yok; cari dilinde devir yok).
- 1.6: TEK OKUMA (Y25-3 + S-K4B3-2 B) — model değişmez, elle hesap KARARLAR §50.
- 1.7: dil eki §4 (e) — kayıt / stok kaynaklı POS; taksitli POS kapsam dışı.
- Keşif: devirli dosyada valörü K'de geçmiş POS tahsilatının iadesi bugünkü muhasebe modelinde ÇÖKÜYOR (KeyError) — İ18-1 (b) ile düzeltilecek.
