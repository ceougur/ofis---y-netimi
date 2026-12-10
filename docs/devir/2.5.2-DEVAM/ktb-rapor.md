# DEVİR KOD TURU B (KTB) — RAPOR TASLAĞI (adım adım yazılır)

Taban: t252-ktb-taban = a95d08a5f (doğrulandı: `git log --oneline -1`). Yedek dalı: claude/ajan-252-ktb.

SÜREN KOŞU: yok.

## 0. TABAN YEŞİL Mİ (iki TZ)
Değişecek alanın testleri (KDV mahsup / ön denetim / KDV Özeti zinciri / O1 / O2 / yaşlandırma / sıfırlama) — 11 dosya, 44 test:
devir-d4a8-kdv-mahsup, devir-d4a9-kdv-ileti, devir-d4a10-kdv-kapsam, devir-d4c4-kdv, devir-d4a13-o1, devir-d4a13-o2, devir-d4a11-yaslandirma,
devir-d4c4-sifirla-kilit, devir-d4a13-sifirla-kapsam, c7b-sifirla-kdv-mahsup-250, kdv-ozeti-zincir-251.
| Koşu | TZ | Sonuç |
|---|---|---|
| ktb-taban0-utc | UTC | GEÇTİ 44/44 |
| ktb-taban0-ist | Europe/Istanbul | GEÇTİ 44/44 |
Kanıt: docs/kanit/2026-12-10/ktb-taban0-*.

## (a) 'SIRAYLA MAHSUP ET' — kod bitti (3790a0b00, 3b88ba0de); kanıt adımları (eski kod kırmızısı ayrı kopyada, mutant, hız, kâhin, komşu) sonra
- Sunucu: GET/POST /api/workspace/tax/vat-offset/sequential; GET vat-offset yanıtına `sirayla` { gorunur, yil, aylar, pasifNeden }. Tek ay mahsubu `writeOffset`'e alındı (tek ay ucu ve düğme AYNI işlev).
- Onay planı yazımsız: `preview(month, ctx)` — önceki ayların fişi defterin satırlarıyla (vatOffsetLines) bellekte eklenir; plan = yazılan (test).
- Ön denetim: eski 'ne yapmalı' cümlesi AYNEN + düğme adımı (yalnız düğmenin yılı = devredilen yıl).
- İstemci: hof-tax.js düğme + onay + sonuç pencereleri; e2e senaryo-ktb-sirayla-mahsup-252 (UTC 19/19).

## (d) TUR 11'in iki kabulü — test 8715f4030 (tabanda Nakit Akış'ta KIRMIZI = BULGU), düzeltme c74bdf393
- (d)(a) v2.5.1 fikstüründe (test/fixtures/d4a6-v251) devirli Alacak Yaşlandırma: 'Şüpheli Müşteri' dışında bütün cariler devirli = devirsiz (iki seçenek). BULGU (kodlanmadı — BAŞ MİMAR KARARI
  GEREKİYOR): devrin şüpheli alacak satırı (`devir-2026-supheli-<kayıt>`, 1.300, vadesiz, 01.01.2027) devir gününden yaşlanıyor → devirli 1–30 Gün 1.300 + 90+ 500; devirsiz 90+ 1.800
  (borç 01.09.2026). Toplam / Toplam Gecikmiş / Şüpheli / Vade Gecikme aynı. Test bu carinin dilimlerini karar gelene kadar karşılaştırma dışında tutar (diğer sütunlar eşit olmalı).
- (d)(b) Nakit Akış: 'Faturasız Cari Alacağı' satırı yalnız Cari görüntüleme yetkisi olmayan gözde çıkıyor (TUR 11 verisi yönetici gözüyle okunduğu için satır hiç yoktu). BULGU (düzeltildi,
  overview.mjs ~15 satır): o gözde devrin fatura kalemi — satış 'Faturasız Cari Alacağı' sayılıyor, geçen yılın açık ALIŞ faturası (v2.5.1 verisinde Mal Tedarikçisi 1.200) projeksiyondan
  HİÇ çıkmıyordu (devirsizde 28.12.2026 çıkış). Şimdi o gözde devirsizdeki gibi Satış / Alış faturası. Yönetici gözünde kalem cari kalemi (Vade Takip'le aynı; değişmedi).
- Kesif çıktıları (not defteri): /root/destek-ortam/ktb/kesif/d-ilk.txt (taban — 6 kırmızı), d-iki.txt (düzeltmeyle 8/8), nakit.txt, supheli.txt.

## (c) O2 iki şirket — test 911ac88fc (tabanda da yeşil beklenir — bulgu yok)
- 002 sıfırlaması 001'in dosyasında yalnız işlem geçmişine 'company.reset' (entity 002) satırı ekler — tasarım (lib/ledger-vouchers.mjs notu: 001 ortak katman). Dosya özeti bu yüzden
  bayt bayt aynı OLAMAZ; test bütün tabloları satır satır karşılaştırır (tek fark o iz).
- Sıfırlamadan sonra Devri Geri Al: ön bilgi durmaz, sıfırlamanın sildiği devir sonrası kayıtları 'silinen' sayar (movements 5, all 8), Geri Al devir öncesi hâli kurar (Mutabakat yeşil).
