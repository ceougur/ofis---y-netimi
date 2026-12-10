# CIK — CI #1166 Windows Node 22 kırmızıları (rapor taslağı)

Taban: t252-d2-birlesim = c5579a16e (doğrulandı). Yedek dalı: claude/ajan-252-cik.

SÜREN KOŞU: İŞ 1 zorla üretim matrisi (K0–K8 × 3) — başlangıç 01:22 UTC, özel ölçüm kilidi + yük ≤ 2 beklemesi; araç kopyası 3354f4aae (/dev/shm/cik-olc/tani); ham özet not defteri zorla1.jsonl → docs/kanit/2026-12-10/cik-is1-zorla/.

## Adım kaydı
- 01:10 UTC hazırlık: ağaç t252-d2-birlesim'e alındı, node_modules bağlandı; belgeler okundu (CLAUDE.md, BAĞIMSIZ DOĞRULAMA PRENSİBİ, BM-CI-4, dersler 20/34/38/45/47 tam metin).
- 01:12–01:22 UTC keşif koşuları (KONTROLSÜZ YÜK 3,99–11,72 — ana oturum bildirimi 01:16: kanıt sayılmaz, yalnız yön): Linux'ta askı koşusu 1 askı; taban (askısız) en uzun Kaydet ve Gönder 727 ms.
- İŞ 1 tanı alanları (tools/edm-gercek.mjs, yalnız kayıt): izleyiciye zaman çizelgesi (işlem, makbuz no, başlangıç / bitiş), eşzamanlı kayıt adımına `cizelge` (istek başı, GERÇEK yanıt anı, numara, o numaranın SendSMM başı / bitişi, gönderim öncesi / sonrası, giriş satırları, olay döngüsü gecikmesi, tutulan gönderim). test/esmm-mock.mjs: tutulan gönderimin numarası + geliş anı.
- 01:21 UTC işlev denemesi (yük 4,50 — GEÇERSİZ, yalnız yön): SendSMM yoluna ilk gönderim hariç 3.200 ms gecikme (ön yükleme) CI desenini birebir verdi: A01 geçti, A02–A20 ASKIDA (19), B'ler en çok 409 ms; askıdaki 18 istek tutulan gönderim bırakılmadan (9.357 ms) ÖNCE yanıt aldı (en çok 3.606 ms) → tutulan çağrıyı BEKLEMEDİLER.
