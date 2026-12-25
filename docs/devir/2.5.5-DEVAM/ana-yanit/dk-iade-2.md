<!-- dk-iade-2 ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-25T01:18:56 UTC) -->

YÜKSEK / ORTA bulgu YOK (9232e1cd3 → c4afc1595). 1 DÜŞÜK bulgu (test açığı, program doğru). Önceki kodda da aynen olan 2 yanlış gider SONRAKİ SÜRÜME'de; kullanıcıya 2 soru var.

**Kanıt:** 61 hücre × (baştan / sonradan / kutusuz) = 183 cari; devirli ve devirsiz dosyada, önceki ve yeni kodda koştu (dört koşu da çıkış 0). Beklenen sayılar elle.
- Önceki kodun doğru verip yeni kodun bozduğu hücre: 0.
- Yeni kodda devirli = devirsiz 183 / 183, baştan = sonradan 61 / 61 (iki dosyada).
- Açık borç + alınan para ≠ alacaklı bakiye: 0.
- Elle beklenenden ayrılan 4 hücre: ikisi aşağıdaki (a) ve (b), ikisi yazılı BİLİNEN SINIR (iki iadeli satış, araya giren para).

**İddialar**
- **K1 KAPANDI.** Ara sürümde hücre 2 gider 6.000 (doğrusu 10.000), hücre 6 devirli-sonradan 6.000 (doğrusu 5.000). Yeni kodda altı hücre de doğru.
- **K2 TUTUYOR.** 61 kutusuz cari × 2 dosyada kart, raporlar ve Vade Takip aynı. Fark yalnız rastgele belge numarası ve aynı günlü iki faturanın satır sırası.
- **K3 TUTUYOR.**
- **K4 TUTUYOR.** Tarayıcıda 5 yürüyüş (hücre 2 ve 5: form + Düzelt; devirli hücre 1: form): cümle = kayıt = bakiye. API'de 240 / 240 ödemede cümle = yazılan gider.
- **K5 TUTUYOR.** Mutabakat 64 / 65 denetim (devirsiz / devirli) yeşil, Mizan farkı 0.
- **T1 KISMEN.** 3 yanlış koddan 2'si yakalandı.

**DÜŞÜK (T1):** `server/lib/expense-payment.mjs:92`'deki `{ history: "all" }` silinince farktaki iki test dosyası yine 24 / 24 yeşil. Oysa hücre 6 devirli-sonradan 6.000 / −9.000 olur (doğrusu 5.000 / −8.000). Düzeltme: hücre 6'yı `test/gider-alinan-para-255.test.mjs` hücre 18'e eklemek.

**SONRAKİ SÜRÜME (önceki kod = yeni kod; her biri 4 şart)**
- **(a) Alıştan iadenin aynası:** ödenmemiş alış 10.000 → tam iade → Tahsilat 50.000 → işaretli Ödeme 20.000. Gider 10.000, bakiye −40.000 çıkıyor; beklenen 20.000 / −50.000 (`obligation-queue.mjs:616-633`).
- **(b) Taksitli satış, kart seçmeden Tahsilat 4.000:** tam iade → işaretli Ödeme 12.000. Gider 12.000, bakiye −4.000 çıkıyor; aynı para karttan alınınca 8.000 / 0 (`obligation-queue.mjs:611`).

**KULLANICIYA SORULMALI**
1. "10.000'lik mal aldınız, ödemeden iade ettiniz. Sonra aynı kişi size 50.000 borç verdi, siz ona 20.000 kira ödediniz."
   - A) Gider 20.000 (önerim: S-255-39'daki A yanıtının aynısı).
   - B) Bugünkü gibi 10.000, BİLİNEN SINIR.
   - A'nın 2.5.5'e alınması para çekirdeğinde yeni tur demektir.
2. 2.5.4 ile devredilmiş dosyada S-255-39 (2)'nin kendi örneği, Devri Yenile'den ÖNCE 12.000 gider YAZIYOR (beklenen 2.000), bakiye −10.000 kalıyor. Devri Yenile'den sonra 2.000 / 0. İlk gerçek devirler 2.5.4 ile yapılacağı için önemli; bilinen sınır bunu yalnız "görünüm" diye anlatıyor.
   - A) Sürüm ve teslim notuna "Ocak'ta Gider Ödemesi girmeden önce Devri Yenile'yi bir kez çalıştırın" (önerim).
   - B) Yalnız bilinen sınırda kalsın.
   - Ölçüm: gerçek v2.5.4 koduyla devredilmiş 30 cari; önceki kod = yeni kod 30 / 30, Devri Yenile'den sonra 30 / 30 doğru.

**Karar çelişkisi:** bulunmadı. En yakın eski karar KS8.1 (`docs/2.4.6-IS-LISTESI.md:59`), kutusuz ödemede aynen sürüyor. Baş mimar yorumları kararlara uyuyor; yalnız (b)'de İADE BORCU tanımı tutmuyor.

**DOĞRULANMADI:** bozuk devir geçmişi satırı artık bu formu da reddedebilir (`history.mjs:143`); üretilmedi.

**DENENMEYEN:** POS / kart, stoklu satış, Mevcut Borç kartı, şüpheli alacak, "Sadece Bakiyeyi Aktar", ikinci devir, mobil, eşzamanlı kullanım, hız, ikinci saat dilimi, makbuz PDF'i (`plan-report.mjs:206` yalnız okundu).

Rapor: `/home/user/ofis---y-netimi/.claude/worktrees/agent-a8d241d7f869a7fcc/docs/devir/2.5.5-DEVAM/dk-iade-2-rapor.md`. Yedek dalı `claude/ajan-255-dk-iade-2`, ucu 1f8029b0a. Betikler, çıktılar ve ekran görüntüleri `/root/destek-ortam/dk-iade-2/`. Süren koşum yok.
