# 2.5.8 / 0. ADIM — test düzeni ve GitHub eylemleri (ana oturum yapar, ajan açılmaz)

"Başla"dan sonraki ilk iki gönderme. Ürün kodu değişmez. Ayrıntı: `docs/devir/2.5.8-GOREVLER/plan-arastirma/isler/son-aday/plan.md` (17, TD-1, Z-3).
1. BİRİNCİ GÖNDERME: `ud-bolum.patch` (Uzun Doğrulama'nın 8601-10000 bölümü üçe: 8601-9100, 9101-9550, 9551-10000; doğrulanan işlem aynı) + `deneme.patch` (iki devirsiz ekran karşılaştırmasının düzeltmesi) + test/ci-kapi-listesi.test.mjs:171 yorumu ("dört" → "altı").
   Önce yerelde: ci-kapi-listesi 10 / 10; iki dosyada birer bozma kırmızı; üç iş akışı dosyası `yaml.safe_load`. Sonra CI (2027'nin ilk tam koşusu: tarihe bağlı kırmızı varsa burada görülür).
2. İKİNCİ GÖNDERME (yalnız eylem sürümleri, dört dosya birlikte): checkout v5 · setup-node v5 · setup-go v6 · upload-artifact v6 · download-artifact v7 (59 satır). Yükleme ve indirme eylemi ayrı ayrı değiştirilmez. Sonra CI + UD + windows.yml aynı commit'te; kapının kayıt sayısı öncekiyle aynı,
   "Node.js 20 is deprecated" notu yok. Kırmızıysa yalnız bu commit geri alınır.
3. Firefox ve Safari motoru denemesi (Z-4): `claude/ajan-258-motor` dalında geçici iş akışı, sonuç ekran görüntüleriyle okunur; kalıcı işe ondan sonra geçilir.
   SONUÇ (31.12.2026 09.05; GitHub'ın Linux ve Mac makineleri, görüntülere bakıldı):
   - Firefox 142: masaüstü gezintisi (senaryo-211) üç koşuda 60 / 60; telefon gezintisi 77 / 77; tek kullanıcının tarayıcısında 8 sekmenin 8'i açıldı. Ara sıra bitmeyen açılış deneme aracındandı (40'ta 15; tarayıcı ayarıyla 40'ta 0).
   - Safari'nin motoru (WebKit 26.0): telefon gezintisi 77 / 77 (Linux ve Mac). Masaüstü gezintisi KUSUR 1 düzeltilmiş kopyada iki koşuda 60 / 60.
   - Gerçek Safari 27.2 (macOS 15 ve 26): Excel yüklü ekran 40 kez yenilendi, 40'ı açıldı. Deneme motorundaki çökme yalnız o derlemenin kusurudur; gezintide araya boş sayfa konarak geçilir (`dosyadanSonraYenile`).
   - KUSUR 1 (S-258-53, sorulur; onaysız düzeltilmez): yenilemede ana ekran bazen eski görünümle açılıyor (gerçek Safari'de 100 yenilemede 6).
   - BİLİNEN SINIR adayı: Stok › Yeni Ürün'de "Ürünü Aç"a 0 ms basılırsa (yalnız otomatik araç) Safari'de basış boşa gidiyor; 10, 30, 60 ve 120 ms'de gitmiyor. İnsan basışında görülmediği için sorulmaz ve düzeltilmez; test insan gibi 30 ms basar.
   KALICI İŞ: `ajan-258-d0` dalında hazır, ikinci göndermeyle gider: Uzun Doğrulama'da "Ekran gezintisi (Firefox)" ve "Telefon gezintisi (Safari'nin motoru)". Safari'nin masaüstü gezintisi S-258-53 düzeltilince aynı işe eklenir (düzeltilmezse ara sıra kırmızı olurdu).
Bitti ölçüsü: iki commit'in CI hükmü ayrı ayrı `node tools/kanit.mjs ci <sha> --bekle <dk>` ile YEŞİL; UD işlerinin en uzunu 240 dakikanın altında (iş süreleri okunur, plana yazılır).
