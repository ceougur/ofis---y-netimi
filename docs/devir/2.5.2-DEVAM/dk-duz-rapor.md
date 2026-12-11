# dk-duz — 2.5.2 son adayın TEK düzeltme turunun TEK dar kontrolü (MM-1 + UX-13 + O-1) — TASLAK

Ağaç: t252-son-aday (1289379b6). Eski kod: t252-b2 (04fa11d18) — /root/destek-ortam/dk-duz/eski (git worktree --detach).

## Bulgu taslakları
### (p) BAŞ MİMAR KUŞKUSU — GERÇEK PROGRAMDA ÜRETİLDİ (iki TZ aynı)
Betik: docs/kanit/2026-12-11/dk-duz/p-kusku.test.mjs; çıktılar p-kusku-aday-UTC.json, p-kusku-aday-Europe-Istanbul.json, p-kusku-b2-UTC.json.
- X = 80 (Aralık alışı iptal −60 + Ocak mahsubundan sonra Ocak geç alışı +80; Ocak mahsubu devirden önce): ön izleme DURMUYOR; devirli Ocak yeniden mahsubu ödenecek 0 / devreden 40, 191 = −60,00, 190 = 40,00, 360 = −240,00; DEVİRSİZ eş Ocak ödenecek 20,00, 191 = 0, 190 = 0, 360 = −260,00 (fark 60,00 TL). t252-b2'de AYNI (önceden var, gerileme değil).
- X = 20: DURUR ama ileti '40,00 TL azaldı' (gerçek azalış 60,00) — t252-b2'de hiç durmuyordu.

SÜREN KOŞU: yok
