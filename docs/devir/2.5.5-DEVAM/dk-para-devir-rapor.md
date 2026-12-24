YÜKSEK / ORTA bulgu VAR (taslak — sürüyor)

## Bulgu 1 — YÜKSEK (D3) — Devri Yenile hiç açılmıyor
Devirden önce yazılmış, yeni yılda iptal edilmiş Ocak iadesinin iptali devir öncesi kopyada stoku ya da kasayı eksiye düşürüyorsa oturum AÇILMAZ: 500 'yenile:beklenmeyen', günlükte iz yok, her denemede aynı. Eski kod: 200, oturum açık.
Betik /root/destek-ortam/dk-para-devir/b1.mjs (STOK ve KASA). Neden: server/app.mjs:607 `force: { negative: true }` — stok (`force.stock`) ve kasa (`force.cash`) onayı verilmiyor (server/routes/invoices.mjs reverseEffects).
