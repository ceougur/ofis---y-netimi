<!-- dk-gunluk-para ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T06:01:06 UTC) -->

**YÜKSEK / ORTA bulgu VAR** (1 YÜKSEK, 1 ORTA, 1 DÜŞÜK)

Kapsam: `348032878` ↔ `t255-taban`. Koştuğum son koşuların hepsi CIKIS=0; p4'ü yeni ve eski ağaçta ana oturum koştu, çıktısını ben okudum.

**B1 — YÜKSEK, GERİLEME (P1).** İki kez fiyatı düzeltilen alış iptal edilince kart ara fiyata geçiyor.
- Adımlar: kart 100, stok 20. Alış 100'den yazılır → Düzenle ile 1.000 → Düzenle ile geri 100 → iptal.
- Sonuç: eski kod kart 100, stok değeri 2.000. **Yeni kod kart 1.000, stok değeri 20.000.**
- Yıl sonu açılışı (kart 100, 20 Adet fiyatsız Giriş'li ürün): eski 2.000, **yeni 20.000**.
- Ürün belgeye sonradan 1.000 ile eklenip 900'e düzeltilince de kart 1.000 oluyor (doğrusu 100, eski kod 900).
- Neden: `server/lib/stock-price.mjs:39-49`. İlk yazılış fiyat satırı düşürmemişse yalnız son kendi satırı belgenin sayılıyor. Bilinenler (1)–(5) bunu kapsamıyor.
- Öneri: Düzenle anları `invoice.edited` izinden (`invoices.mjs:1409`) okunsun, o satırlar da belgenin sayılsın. Kanıt: p1b.mjs, p1d.mjs.

**B2 — ORTA (P1; gerileme değil, eksik).** Yanlış alış dururken düzeltilen doğru alışın yeni fiyatı kayboluyor.
- Adımlar: kart 90, doğru alış 100 → yanlış alış 1.000 → doğru alış 110'a düzeltilir → yanlış iptal.
- Sonuç: kart 100, doğrusu 110 (eski kod 1.000). Rastgele 560 dizide 21 fark çıktı, 12'si yalnız bu sınıf.
- Öneri: öbür alışların Düzenle anları da olay sayılsın; yapılmazsa BİLİNEN SINIR yazılsın.

**B3 — DÜŞÜK (P8; eski kodda da var).** Portal taslağında Düzenle EDM'yi beklerken çekin vadesi kendi kartından değiştirilirse iki istek de 200 alıyor, çek düzeltmesi siliniyor. Öneri: `confirmDraft`'tan sonra sürüm bir kez daha denetlensin.

**Hükümler**
- **P1:** TUTMUYOR (B1, B2).
- **P2:** tuttu. Mizan ve miktar eski kodla birebir; satış maliyeti ve kilit izi aynı.
- **P3:** tuttu, 23 deneme.
- **P4:** tuttu. 15 iade faturası, 4 stok iadesi ve kilitten sonraki 2 iade düzeltilmemiş ikiziyle aynı; eski kodda aynı betik kırmızı.
- **P5:** tuttu. 232 karşılaştırmada fark yok; eski kod 116'da 77 fark verdi.
- **P6:** tuttu (soru S1).
- **P7:** tuttu. 350,54 ret, 350,55 kabul.
- **P8:** B3 dışında tuttu; aynı anda gelen isteklerde hep tek kazanan var.
- **P9:** tuttu; yetki kolu yalnız koddan okundu.
- **2.5.4 ile devredilmiş dosya:** temiz; Mutabakat açılışta ve sonda temiz.
- **Karar çelişkisi:** bulunmadı (anahtar sözcükle arandı, belgeler baştan sona okunmadı). B1, S-D4B1-1 = A'nın (31.12 kart fiyatı) sonucunu bozuyor.

**KULLANICIYA SORULMALI — S1 (P6).** 900 TL'lik fatura 3 taksit, ikincisini elle 25 Ocak yaptınız. Tutarı yanlışlıkla 250 yazıp yeniden 900 yaptınız. Şimdi kart tek taksit oluyor: 12 Aralık 900 TL. Önceki sürüm 3 × 300 kuruyordu, 25 Ocak kayboluyordu.
- **A (önerim):** silinen taksitler eski vade ve notuyla geri gelsin: 300, 300 (25 Ocak), 300.
- **B:** böyle kalsın (BİLİNEN SINIR).

**SONRAKİ SÜRÜME**
- Tahsilatsız kapatılmış, elle vadeli kartta tutar değişince eşit plan kuruluyor (eski davranış).
- Testlerin dişi: rastgele dizide Düzenle yok, "iki kez düzeltilmiş" örneği de karttan farklı fiyatla başlıyor; B1 bu yüzden geçiyor. B1 düzeltmesiyle birlikte eklenmeli.
- [G4-11..13] açılış tutarları ayırt etmiyor: ürünler fiyatlı açılışla kurulmuş, eşdeğer örnek eski kodda da aynı tutarı veriyor. Fiyatsız Giriş'li ürün gerekir.

**DOĞRULANMADI:** yok.

**DENENMEYEN:** yarıda kesilen kayıt, iki şirket, yedek geri yükleme, Windows, dövizli alış, yetkisiz kullanıcının girişini yöneticinin silmesi, mutasyon koşusu, geri yüklenen Stok › Giriş'in rastgele dizide sınanması.

**Yedek dalı:** `claude/ajan-255-dk-gunluk-para` ucu `753ee240a`. Arka planda süren koşum yok.
- Rapor: /home/user/ofis---y-netimi/.claude/worktrees/agent-a4ed05cdb7f4ef7f3/docs/devir/2.5.5-DEVAM/dk-gunluk-para-rapor.md
- Betikler: /root/destek-ortam/dk-gunluk-para/betik (ham çıktılar bir üst klasörde, `*-yeni.txt` ve `*-eski.txt`)
