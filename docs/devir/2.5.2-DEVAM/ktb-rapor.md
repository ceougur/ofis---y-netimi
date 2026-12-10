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
