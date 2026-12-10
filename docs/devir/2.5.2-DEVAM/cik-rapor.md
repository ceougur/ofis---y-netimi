# CIK — CI #1166 Windows Node 22 kırmızıları (rapor taslağı)

Taban: t252-d2-birlesim = c5579a16e (doğrulandı). Yedek dalı: claude/ajan-252-cik.

SÜREN KOŞU: yok (taslak 10.12.2026 01:30 UTC).

## Adım kaydı
- 01:10 UTC hazırlık: ağaç t252-d2-birlesim'e alındı, node_modules bağlandı; belgeler okundu (CLAUDE.md, BAĞIMSIZ DOĞRULAMA PRENSİBİ, BM-CI-4, dersler 20/34/38/45/47 tam metin).
- 01:12–01:22 UTC keşif koşuları (KONTROLSÜZ YÜK 3,99–11,72 — ana oturum bildirimi 01:16: kanıt sayılmaz, yalnız yön): Linux'ta askı koşusu 1 askı; taban (askısız) en uzun Kaydet ve Gönder 727 ms.
- İŞ 1 tanı alanları (tools/edm-gercek.mjs, yalnız kayıt): izleyiciye zaman çizelgesi (işlem, makbuz no, başlangıç / bitiş), eşzamanlı kayıt adımına `cizelge` (istek başı, GERÇEK yanıt anı, numara, o numaranın SendSMM başı / bitişi, gönderim öncesi / sonrası, giriş satırları, olay döngüsü gecikmesi, tutulan gönderim). test/esmm-mock.mjs: tutulan gönderimin numarası + geliş anı.
