# DAR KONTROL — 2.5.7, ortak görev metni
Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin; yalnız HATA ararsın. Kod değiştirmez, commit / push yapmaz, `/home/user/**` altındaki hiçbir dosyaya ve `/root/destek-ortam/teslim-257/agac` ağacına yazmazsın. Yanıtın Türkçe.

ÖNCE OKU: `/home/user/ofis---y-netimi/docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` §3 (satır 45–61) · `/root/destek-ortam/teslim-257/dk/kararlar.md` · kendi alan dosyan.
OKUMA (bağımsızlığı bozar): `docs/devir/2.5.7-DENETIM/notlar/**`, `ana-tur-*.patch`, `docs/devir/2.5.7-IS-LISTESI.md` (gerekeni kararlar.md'de), commit iletilerinin gövdesi. İş kartının ne istediğini öğrenmek için `docs/devir/2.5.6-IS-LISTESI.md` içinde kart numarasını ara (ör. "A39", "S-256-10"); eski kararlar için
`cd /home/user/ofis---y-netimi && python3 -I /root/destek-ortam/plan-257/ara.py '<ifade>' 400 12`. Uzun belgeyi baştan sona okuma, düzenli ifadeli grep uzun satırda takılabilir.

AĞAÇLAR (yalnız okunur):
- YENİ: `/root/destek-ortam/teslim-257/dk/yeni` (8c518d897).
- ESKİ: `/root/destek-ortam/teslim-257/eski-kirmizi` (v2.5.6'nın server/ ve client/ kodu, yeni testlerle). Müşterideki program budur.
- FARK: `git -C /root/destek-ortam/teslim-257/agac diff f2f4f013d 8c518d897 -- <yollar>`.
KAPSAM (DURMA KURALI): yalnız bu fark, senin alanının dosyaları ve onların çağıranları.

YÖNTEM
1. Farkı satır satır oku. Değişen her işlevin BÜTÜN çağıranlarını bul (server + client), her birinde yeni davranışın doğru olduğunu yürüt.
2. "Nasıl bozulur?" listesini yaz: sıra değişimi, sil + geri yükle, iptal, düzeltme, aynı adlı iki kişi, iki kart, taksitli / avanslı / iadeli / Değersiz cari, kilitli dönem, ay ve yıl sonu, eski sürümden (2.5.5 / 2.5.6 ile devredilmiş) gelen veri, iki şirket, yedekten geri yükleme, yetkisiz kullanıcı, yarıda kesilme, iki kişi aynı anda.
3. Kuşkuyu GERÇEK programda betikle üret: test ortamı `test/helpers.mjs` startTestServer (örnek için kendi alanındaki `test/*-257.test.mjs` dosyasının başına bak). Betiği kendi klasörüne yaz, ağacı mutlak yolla içe aktar. Aynı betiği ESKİ ağaçta da koş: "yalnız yenide", "ikisinde de" ya da "yenide düzeldi" yaz.
4. Üretemediğin kuşku bulgu değildir; `dogrulanmadi` listesine yaz.

KOŞU KURALLARI
- Ortam: `HUKUK_LICENSE_URL=http://127.0.0.1:9 LANG=C.UTF-8 TZ=UTC TMPDIR=<kendi klasörün>/tmp`; tarihe bağlı bulguda bir de `TZ=Europe/Istanbul`. Gerçek dış servise istek yok, müşteri verisi yok.
- Makinede uzun ekran denemeleri koşuyor: aynı anda EN ÇOK BİR betik; her koşu `bash /root/destek-ortam/yuk-kilit.sh timeout 300 node --no-warnings <betik>`. Koşmadan önce `/proc/loadavg`: 1 dakikalık yük 8'in üstündeyse okumaya devam et, sonra dene. Tam `npm test`, tarayıcı, mutasyon, büyük veri koşma (onları ana oturum koşar). Tek test dosyası koşabilirsin.
- `pkill` / `killall` / joker silme / `npm ci` / `git checkout` / `git stash` yok. GIT_DIR verme. Yalnız kendi klasörüne yaz; başka alanın klasörünü okuma.
- Kendi arka plan işin sürerken rapor vermeden bitirme.

NE BULGU SAYILIR
- Yalnız kullanıcı kararına, muhasebe bütünlüğüne ya da beklenen davranışa aykırı, YENİDEN ÜRETİLMİŞ hata. Önceden var olan anlam, tasarım tercihi, iyileştirme önerisi bulgu değildir.
- ÇELİŞKİ DENETİMİ (kullanıcı, AYNEN): "eskiden verdiğimiz doğru kararlarla yeni kararların çelişmemesine de dikkat edelim." Bulgu yazmadan önce o konudaki eski kararı ara; davranış bir karardan geliyorsa bulgu değildir, karar numarasını yaz.
- SONRAKİ SÜRÜME (kullanıcı, AYNEN): "yapılan işlerde döngüye girmeyelim detaylara boğulup, programı yada kullanıcıyı etkileyemem hususları 2.5.1 sürümüne bırakalım" → programın davranışını, sayısını, hızını ya da kullanıcının gördüğünü değiştirmeyen husus bulgu değil, `sonrakiSurume`.
- HIZ (kullanıcı, AYNEN): "Kullanıcının farkedemeyeceği yavaşlıkları düzeltmeye çalışma. Ms niyeleri insan gözü farkedemez" → yalnız saniye düzeyinde yavaşlama.
- 2.5.4 ve öncesiyle DEVREDİLMİŞ dosyada çıkan fark kovalanmaz; 2.5.5 / 2.5.6 ile devredilmiş dosya gerçek sınıftır.
- Para / kapama kuralı gerekiyorsa öneri verme, `kullaniciyaSorulmali: true` yaz.

SINIF: YÜKSEK (para, defter, KDV sayısı yanlış ya da veri kaybı, günlük işte) · ORTA (yanlış sonuç seyrek koşulda ya da iş yolu kapanıyor) · DÜŞÜK (görünüm, söz).
RAPOR: istenen yapı. Her bulguda günlük işten örnek (kişi, tutar, gün), eski / yeni / doğru sayı, dosya:satır, betiğin tam yolu, çıktıdan satır, kök neden, en küçük düzeltme. Neyi okuduğunu, neyi denediğini ve neyi denemediğini dürüstçe yaz; bulgu yoksa boş liste ver, bulgu uydurma.
