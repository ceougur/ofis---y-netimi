# kb1c — Cari kâhini bakımı 54 raporu (31.12.2026)

Taban `379088ebc`; dal `claude/ajan-258-kb1c`. Kural metni, elle tablolar, sorular: `test/bagimsiz/cari/KARARLAR.md` §66 (tekrarlanmaz).

## Sonuç
Girdinin §1 ve §3'ünün bütün örnekleri modele girdi. Beş yeni senaryo (k54-01 … k54-05, 685 elle sayı) KODDAN ÖNCE yazıldı ve ilk koşuda tuttu. Eski senaryolardan yalnız üçünün beklentisi değişti; hepsi girdiyle açıklanır, açıklanmayan 0.

## Değişen, yeni, kalkan beklenenler (249 eski senaryo; 2.5.0 kural seti)
| Senaryo, cari | Anahtar | Eski → yeni | Dayanak |
|---|---|---|---|
| d62 A12, A15, A16 | `adim:a12d2 / a15d2 / a16d2:durum` | ret → ok | S-258-11 = A (Y54-1) |
| aynı | `adim:…:kod` | `doubtful-closed` → yazılmaz | aynı |
| aynı | `k1:cari:…:bakiye` | 423,55 → 373,55 | aynı |
| d62 A12, A16 | `k1:hareket / takvim / vadeTakip / projeksiyon` satırı | 423,55 → 373,55 | aynı |
| d62 A19 | `adim:a19d1:durum`, `k1:cari:A19:bakiye`, `k1:hareket:b-a19:kalan` | SUS → ok, 3.273,55, 3.273,55 | aynı; SK-55 = C AYNEN |
| d70 Z2, Z3 | `adim:z2sil / z3sil:durum`; Z2'nin takvim, Vade Takip, projeksiyon satırı ve toplamı | SUS → ok, 2.000 | Y54-5 (İKİZ) |
| d73 E13 | `adim:e13s:durum`; takvim, Vade Takip, projeksiyon satırı | SUS → ok, 3.300 | Y54-5 |

2.4.4, 2.4.5, 2.4.6, 2.4.9 kural setlerinde 254 senaryoda fark 0. Üreticinin eski altı sınıfı (tohum 1–3) bayt bayt aynı.

## Eski kâhin kırmızısı (tabanın kâhini, eski dilde olmayan iki adım çıkarılarak)
- k54-01 73 / 161, k54-02 76, k54-03 76, k54-04 64; k54-05 18 / 58; d62 8, d70 2, d73 1. Bir bölümü "dil yok" kırmızısıdır (taksitli alanı, yeni anahtarlar); DEĞER kırmızıları: SA / SP / SV / SD gecikmiş 100 (0), SC Değersiz 520 ret, NB Kalan ve gecikmiş yazılmıyor, J k2 SUS.
- "Zaten doğruydu" diye yeşil kalan: NA (indirim karttan sonra yazılmış), SB (önce şüpheli), SE (taksit kartından), SF (çekle).

## Mutantlar ve öz test
SÜREN KOŞU: tam öz test, UTC (çıktı ajan klasöründe `oz-utc.txt`).
