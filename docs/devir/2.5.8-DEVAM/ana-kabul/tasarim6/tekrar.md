# S-258-98 = A: devirden sonra yeniden kurulmuş tekrar varsa eskisi çalışmasın

Seçilen A: "Aynı müşteride aynı kalem için devirden sonra kurulmuş bir tekrar varsa eskisi çalışmasın; program bir kez söylesin. Yanlışlıkla durduysa faturadan yeniden başlatılır." Bulgu: `yil-sonu 2`. Üstündeki karar S-258-94 = A (`docs/devir/2.5.8-SORULAR-7.md`): 2.5.7 ile devredilmiş dosyada kaçan ayların taslakları kendiliğinden gelir.
Yerler: `server/routes/invoices.mjs` ~4845–4935 (`repeatOf`, `stopRepeats`, `repeatTemplate`, `runRepeats`, `safeRepeats`), `invoice_repeats` tablosu, devirde tekrarın taşınması (`server/lib/devir/{preflight,plan,apply,report}.mjs`), istemcide tekrar bildirimi.

İSTENEN: "aynı kalem" ne ile ölçülmeli? Ofis fiyatı değiştirir (5.000 → 6.000), ay adını değiştirir ("Aralık 2026 Kira" → "Ocak 2027 Kira"), açıklama ekler, KDV aynı kalır; aynı müşterinin gerçekten iki ayrı aboneliği de olabilir (kira + aidat, iki ayrı daire, iki araç). Saklanan alanlardan (satır adı, ürün kimliği, adet, tür, aralık, tekrarın başlangıcı, kaynağın
devirden gelip gelmediği, taslak üretip üretmediği) hangileriyle güvenle ayırt edilir; yanlış durdurmanın bedeli (kira faturası hiç kesilmez) yanlış çalıştırmanınkinden (silinecek fazla taslak) büyüktür: kural buna göre dar tutulur. Durdurulunca kullanıcı nerede, hangi cümleyle öğrenir, nasıl geri başlatır (bugünkü yolların hangisi kullanılır)?
2.5.8 ile yapılmış devirde (tekrar zaten sürüyor) kural hiç girmemeli. Denenecek hücreler ve beklenen taslak listeleri.
