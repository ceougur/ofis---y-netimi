<!-- dk-kucukler ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T04:07:10 UTC) -->

**(A) onizle: YÜKSEK / ORTA bulgu YOK. (B) kucuk-o: YÜKSEK / ORTA bulgu YOK.** İki sonda yapılamadı: yavaş yanıtta pencere kapatma ve desteklenmeyen öğe reddi (aşağıda).

**DÜŞÜK (test eksiği; programda hata yok)**
1. B: `link: true` ve "+3 ay = 4 ay" yapılan mutant kopyada `operator-kurallar.test.mjs` 19/19 geçti. Ay tablosunu (`admin.js:1127`) ve Geçmiş'teki düz yazıyı (`admin.js:848`) tutan test yok.
2. A: "Önizleme hazırlanamadı." yolunu (`hof-invoices.js:3721-3725`) sınayan test yok.
3. A: `senaryo-onizle-255` `package.json`, `.github` ve `tools` içinde geçmiyor, yani CI onu koşmuyor. Son aday kapısından önce değerlendirin.

**İddialar**
- **A1 doğru:** Sunucu farkı tek açıklama satırı. 39 önizleme yanıtı eski ve yeni kodda bayt bayt aynı.
- **A2 doğru:** API'den 60 kesilmiş belge, 39 önizleme ve 44 türetilmiş belge karşılaştırıldı.
  - lxml: 141 aynı, 2 farklı. Java: 137 aynı, 3 farklı, 3 koşmadı (dosya adındaki Türkçe harf).
  - Farkların nedeni okundu: ikili yuvarlama, "-0" / "1e5" yazımı, satır sonu yazımı. Çizici elle hesapla uyumlu.
  - Şablonun 98 dalından yalnız erişilemeyen biri çalışmadı.
- **A3 doğru:** 429 sayı × 4 biçimde Python Decimal ile fark 0.
- **A4 doğru:** Gerçek ekranda betik ve HTML yazı kaldı; betik öğesi 0, iletişim kutusu 0, `sandbox=""`, CSP eskiyle aynı.
- **A5 kısmen sınandı:** `hof-xslt.js` yüklenmeyince "Önizleme hazırlanamadı." görünüyor, yarım pencere açılmıyor. Tanınmayan öğenin reddini yalnız koddan okudum.
- **A6 doğru:** Program açılışı, Fatura ve ayar pencereleri ile 390 mobil açılış hatasız. Öbür modüllerin pencereleri açılmadı.
- **B1 doğru:** 4 saat diliminde 616 denetim, yanlış 0; önceki kodda 114 yanlış. Ay kuralı 21.918 birleşimde takvimle aynı. Deneme uzatma koşulmadı, kodu farkta değişmiyor.
- **B2 doğru:** Geçmiş'te ad düğmesi 0 (önce 3), ad kaçışlanmış duruyor. Özet ve Hareketler'deki düğmeler kartı açıyor.

**Karar çelişkisi:** Yok. **KULLANICIYA SORULMALI:** Yok.

**SONRAKİ SÜRÜME:** Önizle'ye art arda iki basışta iki pencere açılıyor (eski kodda da). `gorunum.mjs:6-7` açıklaması hâlâ tarayıcı işlemcisini anlatıyor.

**DOĞRULANMADI:** Yavaş yanıtta pencere kapatma. Betiğimde istek hiç görünmedi (eski ve yeni kodda aynı), nedeni ayrılamadı.

**DENENMEYEN:** Yavaş yanıt yinelemesi ve 18 desteklenmeyen öğe sondası (betikler hazır; iki kez yer çıkmadı, çıkış 75); SaxonJS; tarayıcının kendi işlemcisi; Firefox / Safari; gerçek operatör sunucusu. 0 kalem ve eksi tutarı API 400 ile reddediyor, yalnız türetilmiş belgede sınandı.

**Yer:** yedek dalı `claude/ajan-255-dk-kucukler` ucu acc2c78ea; rapor `/home/user/ofis---y-netimi/.claude/worktrees/agent-ae98e99ab5629162a/docs/devir/2.5.5-DEVAM/dk-kucukler-rapor.md`. `/root/destek-ortam/dk-kucukler` (319 MB; betikler, çıktılar, `eski` çalışma ağacı) silinmedi. Süren koşum yok; 40 dakikalık süreyi yaklaşık 11 dakika aştım (kilit sırası).
