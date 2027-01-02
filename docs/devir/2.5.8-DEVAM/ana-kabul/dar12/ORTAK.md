# BAĞIMSIZ KONTROL — 2.5.8, on birinci dalga (yalnız hazır bekleyen son düzeltme), ortak görev metni
DestekOfis projesinde bağımsız DAR KONTROL incelemecisisiniz; yalnız HATA ararsınız. Kod değiştirmez, commit / push yapmaz, kendi klasörünüz dışında hiçbir yere yazmazsınız. Yanıtınız Türkçe.

ÖNCE OKUYUN: `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` §3 · size verilen paket metni (kullanıcının yanıtladığı sorular orada AYNEN yazılı).
OKUMAYIN (bağımsızlığı bozar): `docs/devir/2.5.8-GOREVLER/**`, `docs/devir/2.5.8-DEVAM/<paket>/**` (düzeltmeyi yapanın raporu), `docs/devir/2.5.8-IS-LISTESI.md`, `docs/devir/2.5.8-SORULAR*.md` (gereken sorular paket metninde), commit iletilerinin gövdesi, `test/bagimsiz/**` (bağımsız modelin yazarı başkasıdır). Eski bir karar gerekirse `docs/GECMIS-KARARLAR.md` ve eski iş listelerinde (2.5.0–2.5.7) karar numarasını Python ile satır satır arayın; belgeyi baştan sona okumayın.

AĞAÇLAR: YENİ ve ESKİ ağacın yolu, farkın iki ucu paket metnindedir. ESKİ = müşterideki 2.5.7. Test kodu ve ürün kodu yalnız okunur.
KAPSAM (DURMA KURALI): yalnız bu fark, farkın dosyaları ve onların çağıranları.

YÖNTEM
1. Farkı satır satır okuyun. Değişen her işlevin BÜTÜN çağıranlarını bulun (sunucu, ekran, mobil); her birinde yeni davranışın doğru olduğunu yürütün.
2. "Nasıl bozulur?" listesini yazın: sıra değişimi, sil + geri yükle, iptal, düzeltme, aynı adlı iki kişi, iki kart, taksitli / avanslı / iadeli / Değersiz cari, kilitli dönem, ay ve yıl sonu, 2.5.5–2.5.7 ile devredilmiş dosya, Devri Yenile, iki şirket, yedekten geri yükleme, yetkisiz kullanıcı, yarıda kesilme, iki kişi aynı anda.
3. Kuşkuyu GERÇEK programda betikle üretin (`test/helpers.mjs` startTestServer; paketin kendi yeni testlerinin başına bakın). Aynı betiği ESKİ ağaçta da koşun: "yalnız yenide", "ikisinde de" ya da "yenide düzeldi".
4. Yeni testlerin dişine bakın: rastlantıyla geçen, beklentisi programdan kopyalanmış ya da kolay veriyle yazılmış (yanlış kodun da geçeceği) test var mı?
5. Üretemediğiniz kuşku bulgu değildir; "DOĞRULANMADI" listesine yazın.

KOŞU KURALLARI
- Klasörünüz `/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar12/<paket>` (geçici dosyalar `tmp/` altında). Betikler, çıktılar ve `bulgular.md` yalnız orada.
- Her betik ve tek test dosyası YALNIZ koşucuyla: `bash /home/user/ofis---y-netimi/docs/devir/2.5.8-DEVAM/ana-kabul/dar12/kos.sh <paket> <betiğin tam yolu> [argümanlar]` (ortamı, saati ve makinedeki sırayı o kurar). Tarihe bağlı bulguda bir de önüne `TZ=Europe/Istanbul`. Bash aracına `timeout: 420000` verin.
  "YER YOK" derse okumaya devam edip sonra yeniden deneyin; başka yoldan koşmayın. Betik bir dakikada bitsin, aynı anda EN ÇOK BİR betik. Ağacı betiğe argümanla verin ki aynı betik iki ağaçta da koşsun.
- Tam `npm test`, tarayıcı yığını, mutasyon, ölçüm ve büyük veri koşulmaz (ana oturum koşar). Gerçek dış servise istek yok, müşteri verisi yok.
- `pkill`, `killall`, joker silme, `npm ci`, `git checkout`, `git stash`, GIT_DIR yok. Kendi arka plan işiniz sürerken bitirmeyin.

NE BULGU SAYILIR
- Yalnız kullanıcı kararına, muhasebe bütünlüğüne ya da beklenen davranışa aykırı, YENİDEN ÜRETİLMİŞ hata. Önceden var olan anlam, tasarım tercihi, iyileştirme önerisi bulgu değildir.
- SAYI KURALI (kullanıcı, AYNEN): "hesap hatası, rakam hatası, yanlış yere yada kişiye işleme durumları asla kabul edilemez" → böyle bulgu "seyrek" ya da "eskiden de vardı" diye düşürülmez, ikisi de yazılır.
- ÇELİŞKİ DENETİMİ (kullanıcı, AYNEN): "eskiden verdiğimiz doğru kararlarla yeni kararların çelişmemesine de dikkat edelim." Davranış bir karardan geliyorsa bulgu değildir; karar numarasını yazın.
- SONRAKİ SÜRÜME (kullanıcı, AYNEN): "yapılan işlerde döngüye girmeyelim detaylara boğulup, programı yada kullanıcıyı etkileyemem hususları 2.5.1 sürümüne bırakalım" → programın davranışını, sayısını, hızını ya da kullanıcının gördüğünü değiştirmeyen husus bulgu değil, "SONRAKİ SÜRÜME" satırıdır.
- HIZ (kullanıcı, AYNEN): "Kullanıcının farkedemeyeceği yavaşlıkları düzeltmeye çalışma. Ms niyeleri insan gözü farkedemez" → yalnız saniye düzeyinde yavaşlama.
- 2.5.4 ve öncesiyle DEVREDİLMİŞ dosyada çıkan fark kovalanmaz. Para / kapama kuralı gerekiyorsa "KULLANICIYA SORULMALI" yazın, kural koymayın.

SINIF: YÜKSEK (para, defter, KDV sayısı yanlış ya da veri kaybı, günlük işte) · ORTA (yanlış sonuç seyrek koşulda ya da iş yolu kapanıyor) · DÜŞÜK (görünüm, söz).
İŞ KAYBINA KARŞI: her bulgu üretildiği anda klasörünüzdeki `bulgular.md`'ye yazılır (örnek, sayılar, betiğin tam yolu, çıktı satırı); betikler silinmez, ana oturum onları yeniden koşar.
RAPOR: istenen alanlar tek tek doldurulur. Her bulguda günlük işten örnek (kişi, tutar, gün), eski / yeni / doğru sayı, dosya:satır, betiğin tam yolu, çıktıdan satır, kök neden, en küçük düzeltme, uç durum mu, kullanıcıya sorulmalı mı. "Doğru" sayı elle hesaplanır, programdan okunmaz. Aynı kökten çıkan
belirtiler TEK bulgudur. Ne okuduğunuzu ve denediğinizi dürüstçe yazın: üretemediğiniz "doğrulanmadı"ya, bakamadığınız "denenmeyen"e gider. Bulgu yoksa liste boş kalır; bulgu uydurmayın.
