# F1 (taslak) — güncellemeden önce iadesi yazılmış faturanın kartı: ilk açılıştan sonra kart Kalan ≠ taksitler
s1.mjs "iade sonra, eski fatura 700": 700 fatura (vade 5 Eki), 1.200 fatura, 11 Eki kart 3×400 (11 Kas/11 Ara/11 Oca), 13 Eki iade 500. 
2.5.7: kart Kalan 1200 = 400+400+400. YENİ ve ÖNCEKİ ilk açılış: kart Kalan 1200, taksitler 400/300/0 (700); 25 Kas Gecikmiş 1100; yerli (baştan kurulmuş) kart 700/700, Gecikmiş 700. 
Koşu: bash k.sh $D/el.mjs $D/s1.mjs <eski> <rapor4> <dar7-agac>
F1 koşu: bash k.sh $PWD/iz.mjs $PWD/s1.mjs <eski> <rapor4> 2026-11-25 "iade sonra" → coverDebt = ikinci fatura, iadenin coverCuts'ı yok → Kalan 1200, taksitler [400,300,0], liste Gecikmiş 1100 (doğru 700; 2.5.7: 600)

# F2 — iki faturası iki kartta; güncellemeden önce birinden iade/Düzenle: ilk açılışta bir kartın borcu BOŞ, kardeşininki YAZILI kalır
s3.mjs "iki kart, birinci faturadan iade 200": F1 600 (9 Kas), F2 900 (14 Kas); 19 Eki kart 900 (F2) 300×3 5 Kas'tan; 12 Kas kart 600 (F1) 300×2 11 Ara'dan; 8 Ara F1'den 200 iade.
20 Ara: 2.5.7 Gecikmiş 700, kartlar 100/300/300 ve 300/300. YENİ: Gecikmiş 1000, 600'lük kart Kalan 600 ama taksitleri 0/0, Açık Faturalar'da F2 600 açık. ÖNCEKİ: 1000 (listede 900). Yerli 700.
"birinci fatura 600 → 400" 700 → 1000; "ikinci fatura 900 → 700" 700 → 900.
F1 en sade örnek (s5.mjs "300 + 1200, iade 300"): 2.5.7 = yerli = 400 (doğru: 300 + (400−300) ), YENİ ilk açılış 700. Kart Kalan 1200, taksitler 400/400/100, bakiye 1200 (+ eski fatura 300 açık).
# F3 — Mevcut Borç kartındaki fatura Düzenle'de "Kalanın Tamamını" ödenmiş başka borcu avans sayıyor (kartdugme.mjs)
300 borç (19 Eki) + 900 fatura (1 Ara), kart 900 = fatura, 9 Ara 300 tahsilat (eski borcu kapattı; bakiye 900). Düğme: 2.5.7 900 (doğru, bakiye 0) · ÖNCEKİ 600 · YENİ 600 → bakiye 300 kalır. Kart yokken 900. lib/invoice-advance.mjs creditFor (kartın borcu PROBE'a çevrilmiyor).
Koşu: bash k.sh $PWD/kartdugme.mjs <ağaç>
F1 + F2 Devri Yenile'de (yenile.mjs s8.mjs): 2.5.7'de devredilmiş dosya; yalnız BAŞKA carinin Aralık tahsilatı yazılıp bitirilince: "eski açık + kart + iade 300" Gecikmiş 800 → 1100 (2.5.7'nin kendi yenilemesi 800); "iki kart, birinci faturadan iade 200" 700 → 900. 
Tek kök: nameCoverDebts (plans.mjs 2834). DENEME yaması (yama/ kopyası: kart açıldıktan sonra iadesi / Düzenle azaltması olan caride bütün kartlar boş) F1, F2 ve Devri Yenile'nin hepsinde 2.5.7 sayısını geri verdi.
Son örnek (s9.mjs): Ali 300 + 1.200, kart 3×400, 300 iade. 25 Kas ilk açılış 700 (2.5.7: 400 = doğru). Eski 300 ödenince: YENİ Gecikmiş 400, kart Kalan 1.200 (bakiye 900); 2.5.7 Gecikmiş 100, kart Kalan 900.
mahsupgeri.mjs: arada 800 bağlanınca mahsup hiç kurulmuyor (kalanı 200 kadar değil); ileti söylüyor.
