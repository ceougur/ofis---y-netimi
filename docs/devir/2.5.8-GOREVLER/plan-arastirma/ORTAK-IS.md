# 2.5.8 plan araştırması — ortak yönerge (31.12.2026)

Kullanıcı 2.5.8'in kodunu "başla" deyince başlatacak. Şimdi yalnız PLAN yazılıyor: sizden istenen, size verilen işlerin bugünkü programda YENİDEN ÜRETİLMESİ, nedeninin KODDA bulunması ve kod ajanının doğrudan uygulayabileceği
bir plan bölümü. Karar kullanıcınındır; siz yalnız öneri ve soru yazarsınız.

## Sınırlar
- Ürün koduna, depoya ve dallara DOKUNULMAZ: `/home/user/ofis---y-netimi` içinde dosya oluşturma / değiştirme, commit, push, `git checkout`, `git worktree`, `git stash` yok. Orası yalnız okunur (ürün kodu = yayındaki v2.5.7).
- Yazdığınız her şey yalnız kendi klasörünüze: `/tmp/claude-0/s/464153500745/scratchpad/plan258/isler/<ad>/` (ad görev metninizde). Betikler, çıktılar, varsa deneme kopyası da orada.
- Çözümü denemek isterseniz kendi klasörünüzde kopya açın: `mkdir kopya && git -C /home/user/ofis---y-netimi archive HEAD client server test tools package.json | tar -x -C kopya && ln -s /home/user/ofis---y-netimi/node_modules kopya/node_modules` (kopyada `npm ci` / `npm install` YOK; yalnız bu beş ad alınır, bütün depo 1,4 GB'tır ve makineyi kilitler).
  Eski sürümle karşılaştırma gerekiyorsa aynı yolla `git archive v2.5.6`. Kopya iş bitince silinir (yalnız kendi tam yolunuz); denediğiniz fark `deneme.patch` olarak kalır.
- Müşteri verisi yok, dış siteye istek yok, gizli anahtar okunmaz. Betiklerde `HUKUK_LICENSE_URL=http://127.0.0.1:9` verilir, `TMPDIR` kendi klasörünüzdedir. Uydurma ad ve numara kullanılır (telefon 0500 111 22 33).
- YÜK: makine 4 çekirdek ve başka ajanlar da çalışıyor. Aynı anda TEK node süreci; tam `npm test`, e2e yığını, mutasyon ve 100 binlik ölçüm koşulmaz; tek tek test dosyası serbest. Bir komut en çok ~5 dakika. `pkill` / `killall` ve joker silme yok.
- Kapalı konular, yeniden açılmaz: 1.4 Gider Ödemesi · S-257-6a / 6b · S-257-9 · çok kişili ofiste hız (14. iş) · davalık müşteri 1.2 / 1.3 (2.5.6 iş listesi).

## Yeniden üretme
Örnek düzen: `docs/devir/2.5.7-DENETIM/ornek/iki-kismen-kart.mjs` (test/banka-210-ortak.mjs `boot`, test/fixtures/para-254-ortak.mjs `islemler`, `saat`). Betik `node <betik> /home/user/ofis---y-netimi` diye koşar. Sonuç, programın API'sinden
okunan sayıdır (yanıt kodu da okunur). Ekran konusu ise istemci kodu okunur; gerekirse test/e2e yardımcılarıyla tek ekran görüntüsü alınır (Chromium kurulu; `PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194`).
Koşmadığınız şeyi "koşuldu" diye yazmayın. Üretemediyseniz "ÜRETİLEMEDİ" yazıp neyi denediğinizi söyleyin; kodu okuyarak vardığınız sonuç "okundu, koşulmadı" diye ayrılır.

## Çıktı: `plan.md` (kendi klasörünüzde; Türkçe, kısa cümle; iş başına bu başlıklar)
### <iş no>) <başlık>
- BUGÜN: günlük işten bir örnek, sayılarla; betik adı ve çıktı satırı. Ne kadar sık olur (her ofiste / bazen / seyrek), kullanıcı ne görür, ne kaybeder.
- NEDEN VE YERİ: dosya:satır ve işlev adı; kök neden bir iki cümle.
- ÇÖZÜM: işlev düzeyinde ne değişecek. Birden çok yol varsa seçileni ve nedenini yazın; en basit yol seçilir, istenenden geniş iş önerilmez.
- AYNI KODU KULLANAN YOLLAR: değişen işlevi / alanı kullanan her yol (rapor, devir, Devri Yenile, WhatsApp tutarı, mobil özet, geri yükleme, Mutabakat Testi, Excel / PDF…), dosya adıyla.
- NASIL BOZULUR?: önce yazılan liste (sıra değiştir, sil + geri yükle, iki kişi aynı anda, devredilmiş dosya, eski sürüm verisi, kısmî / fazla tutar, aynı gün, yarıda kesilme…).
- TESTLER: yazılacak yeni test (dosya adı ve neyi sınadığı; "hangi yanlış kod bu testi geçerdi?") + koşulacak var olan komşu test dosyaları (gerçek adları).
- ÇELİŞKİ DENETİMİ: aynı konuda eski kararlar aranır (docs/GECMIS-KARARLAR.md, docs/devir/2.5.3–2.5.7 iş listelerinin C / D bölümleri, plan belgeleri, koddaki karar numaraları). Bakılan kararlar numara + dosya:satır ile, sonuç bir cümle.
  Uzun satırlı belgelerde düzenli ifadeli grep takılabilir: python ile satır satır arayın, dosyayı baştan sona okumayın.
- DOSYALAR: değişecek ürün dosyaları ve test dosyaları.
- BOYUT VE RİSK: küçük / orta / büyük; para çekirdeği mi; hangi işle aynı ajana verilmeli, hangisini bekler.
- SORU (yalnız gerekiyorsa): günlük işten örnek (sayıları koşularak doğrulanmış), terimsiz; A / B / C şıkları; öneri ve bir cümle nedeni; konu uçtaysa "Uç nokta, böyle kalsın" şıkkı. Yaygın programların davranışını ancak belgesini okuduysanız yazın.
  Soru yazmadan önce CLAUDE.md "ÖNERİ SÜZGECİ": aynı iş bugünkü programda baştan sona yürütülür (eksik, tam ve FAZLA tutar, taksitli, iadeli, davalık cari), "bu hangi günlük işi bozar?" yanıtlanır, kılavuz (client/kilavuz) ve eski kararlar aranır.
- SONUÇ: YAPILIR / SORULUR / ÇIKSIN (neden).
Bölüm başına en çok ~5.000 karakter; ham çıktılar ayrı dosyada kalır.

## Bitirirken
plan.md'yi baştan sona okuyun: sayılar betik çıktısıyla aynı mı, her dosya:satır doğru mu, bütün işler var mı. Sonra istenen biçimde kısa özet döndürün; ayrıntı dosyada kalır.
