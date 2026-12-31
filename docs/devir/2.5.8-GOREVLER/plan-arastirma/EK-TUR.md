# 2.5.8 plan araştırması, ikinci tur (31.12.2026): taramadan çıkan konular

Ortak yönerge: `/tmp/claude-0/s/464153500745/scratchpad/plan258/girdi/ORTAK-IS.md` (sınırlar, yeniden üretme, plan.md başlıkları, "Bitirirken") AYNEN geçerlidir. Ek kurallar:

- Konular taramada üretildi ve çoğunu ana oturum da gerçek programda koştu; "var mı" sorusuna zaman harcamayın. Sizden istenen NEDEN (dosya:satır), EN BASİT ÇÖZÜM (kopyada denenmiş), komşular, testler ve kullanıcıya sorulacak tek kısa soru.
- Çözüm kopyanızda denenir (`deneme-<konu>.patch`); denenen sayı yazılır. Düzeltme başka sayıyı bozuyorsa önerilmez.
- Her konu kullanıcıya SORULACAK (kullanıcı kuralı: "Bir sorunu yada bulguyu yapmadan önce bana sor, 3 şık ver, birisi önerin olsun diğeride uç nokta ise uç nokta olsun"). SORU başlığı her konuda dolu olur: günlük işten bir örnek (iki üç cümle, sayıları sizin koşunuzdan),
  A = öneri (ne olacak), B = ikinci yol, C = "Uç nokta, böyle kalsın" (konu uçtaysa) ya da üçüncü yol. Terimsiz, kısa; iç ad, dosya adı, kod sözcüğü yok. Aynı kökten gelen konular tek soruda birleştirilir.
- GÖÇ YOK: çözümler veri tabanı düzenini değiştirmeden tasarlanır (bu düzeltmeler Ocak'ta, ofisler yıl sonu devrini yaparken çıkacak; düzen değişikliği o sırada devri düşürür). Mümkün değilse açıkça yazılır.
- Devredilmiş dosya: düzeltme yalnız yeni devirde mi etkili, 2.5.5–2.5.7 ile devredilmiş dosyada da mı düzelir (kendiliğinden / Devri Yenile ile / düzelmez)? Her devir konusunda yazılır.
- Ana oturumun betikleri: `…/plan258/ana/` (ana1, ana2, ana3, r-*.txt, s07.mjs, r-is3c.mjs); tarama ajanlarınınki `…/plan258/tarama/` (t2-dene.mjs, t2-dene2.mjs, t2-dene3.mjs, t3-a33.mjs, t3-a5.mjs, t1d/, t2d/, t3d/). Hazır olanı kullanın, baştan yazmayın.
- 2.5.8'in 1, 2, 3, 4, 7 numaralı işlerinin planı `…/plan258/isler/kart-sayi` ve `…/plan258/isler/devir-belge` klasörlerindedir; aynı dosyaya dokunan çözümünüz onlarla çelişmesin (yazın: hangi işlev, hangi sıra).
- YÜK: koşudan önce `cut -d' ' -f1 /proc/loadavg`; 6'nın üstündeyse 60 sn bekleyin. Tek node süreci, komut en çok ~2 dakika. Toplam süreniz en çok ~45 dakika: önce soruları ve nedenleri yazın (plan.md taslağı erken açılır), denemeler sonra.
- plan.md konu başına en çok ~3.500 karakter.
