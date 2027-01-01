# Okuma dalgası (2.5.8, "Hepsi A olsun" sonrası): ortak kurallar

Siz kod YAZMIYORSUNUZ: bir konunun bütün yollarını çıkarıyor, kök nedeni koddan kanıtlıyor ve en basit doğru çözümü öneriyorsunuz. Düzeltmeyi ana oturum yazar. Daha önceki turlarda eksik kalan hep "aynı işin başka
yolu" oldu; değeriniz yolları EKSİKSİZ saymanızda.

- OKUMA AĞACI: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/hazir/u76` (ortak ağacın ucu, 6cf67d5a8). İçinde HİÇBİR ŞEY değiştirilmez, yazılmaz; git komutu yalnız okuma (log, show, grep). 2.5.7'nin gerçek kodu:
  `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski`. Öbür ağaçlara (`y4`, `y8`, `.claude/worktrees`) dokunulmaz, oradan okunmaz.
- SORUNUN METNİ VE KARARLAR: `/home/user/ofis---y-netimi/docs/devir/2.5.8-SORULAR-8.md` (yalnız kendi başlığınız; kullanıcı hepsine A dedi). Kontrolün bulguları: `python3 -I /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar5/oku.py <paket> bulgular <n,…>`
  (her bulguda örnek, yer, kök neden ve deneme betiği yazılı). Eski kararların metni `docs/devir/2.5.8-SORULAR*.md`, `docs/2.5.*-IS-LISTESI.md` ve `docs/GECMIS-KARARLAR.md` içinde ARANIR (baştan sona okunmaz).
- DENEY: gerekirse küçük betik yazın; yalnız `/tmp/claude-0/s/464153500745/scratchpad/kabul258/tasarim/<adınız>/` içine. Her koşu `bash /tmp/claude-0/s/464153500745/scratchpad/kabul258/tasarim/deney.sh <saniye, en çok 110> <komut…>` ile
  (aynı anda iki deney; sıra bekler). Tam test, e2e yığını, tarayıcı, `npm` KOŞULMAZ. Bir öneriyi denemek isterseniz ağacı kopyalamayın; gereken tek dosyayı kendi klasörünüzde okuyup kodla gerekçelendirin, denenmediyse "denenmedi" yazın.
  Hazır kurulumlar: `test/fixtures/ikiz-255-ortak.mjs` (`kos({devirli, kilit, hucreler, …})`), `test/fixtures/para-254-ortak.mjs`, `test/fixtures/fatura-255-ortak.mjs` (`dosyaAc`), kontrolün betikleri `/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar5/<paket>/`.
- BU MAKİNE DÖRT ÇEKİRDEKLİ, başka testler koşuyor. Başkasının süreci durdurulmaz, başkasının dosyası silinmez. Ağa çıkılmaz. Müşteri verisi yok; telefon örneklerinde yalnız 0500 111 22 33 kalıbı.
- KURAL SÜZGECİ: kullanıcının A dediği davranıştan BAŞKA bir para / kapama kuralı önermeyin. Karara sığmayan uç durum görürseniz "emin olunmayan"a tek cümle yazın; çözüm büyütülmez (kullanıcı: "basit işleri karmaşıklaştırıyorsun"). İşi gören en
  basit yol, var olan işlevlerle. Her öneride: bu değişiklik hangi günlük işi bozabilir?
- Bir sayı yazıyorsanız ya koşmuş ya koddan izlemiş olun ve hangisi olduğunu yazın. Kendi arka plan işiniz sürerken rapor vermeden bitirmeyin.
- Yanıtınız Türkçe, kısa, somut: `dosya:satır` yerleri okuma ağacına göre. Son sözünüz istenen alanların doldurulmuş hâlidir.
