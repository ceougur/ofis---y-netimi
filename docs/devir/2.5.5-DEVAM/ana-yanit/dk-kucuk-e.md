<!-- dk-kucuk-e ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T06:24:19 UTC) -->

YÜKSEK / ORTA bulgu VAR (1 YÜKSEK, 4 ORTA, 2 DÜŞÜK) — kucuk-e dar kontrolü, ccc2fc040 ↔ t255-taban

**YÜKSEK-1 (K8, yetki):** 2.5.4 ekranından açılmış avukat, muhasebe ya da özel rollü kullanıcının yetki paneli dokunmadan kaydedilince kişi yetki kazanıyor.
- `remove:["bank.statement","bank.reconcile"]` → `[]`. Etkin yetki avukat ve muhasebede +2, özel rolde +1. POS "Onayla" ucu 403 iken yetki kapısını geçiyor.
- "Kutusu olmayan yetki AYNEN taşınır" kararına aykırı. Eski kodun kaydı koruduğu koddan okundu, eski ekranda koşulmadı.
- `client/assets/admin.js:276-282, 628`. Düzeltme: kayıttaki gizli `remove` anahtarlarını da taşımak.

**ORTA-1 (K5):** 002 bakımdayken 001'in Yönetim sayfasında yedek alınınca 'Şirket Bakımda' penceresi 002'yi yazıyor, düğme 001'in devir sayfasını açıyor (orada "Yıl Sonu Devrini Başlat" var). Eskide düğme hiç açmıyordu. `hof-devir.js:807-812`. Düzeltme: yanıttaki `maintenance.companyId` kullanılsın.
**ORTA-2 (K5):** Kilit penceresi "Bitir, kilidi yeniden 15.12.2026 gününe alır" diyor, Bitir'den sonra kilit 31.12.2026. Veri etkilenmiyor. `hof-devir.js:662, 708`. Düzeltme: gün yazılmasın.
**ORTA-3 (K9):** Görev satırındaki YENİ 'Kayda Git', iki çalışma sayfasında aynı Dosya No varsa başka kişinin kartını açıyor (Nil Er'in görevi → Mehmet Başka). `hof-workspace.js:845-848`.
**ORTA-4 (K11, gerileme DEĞİL, eski kodda da aynı):** İki bilgisayarda aynı kart açıkken 'Notu Kaydet' dokunulmamış kutuyla öbürünün notunu eziyor. "Dokunulmamış kutuyu yazmaz" kararı yalnız hiç not yokken sağlanıyor. `app-b419c601a3.js:223`. Düzeltme: koşul `B===hofB0.current`, kayıttan sonra `hofB0.current=B`.
**DÜŞÜK:** (K6) İtalya "+39 (0)6…" önce doğruydu, şimdi sıfırsız okunuyor. (K10) "Sayın X, Güncel…" büyük harf.

**Hükümler:** K1, K2, K3, K4, K7, K12 çürütülemedi. K6 ve K10 yukarıdaki DÜŞÜK'ler dışında çürütülemedi. K5, K9, K11 kısmen çürütüldü. K8 çürütüldü.
- K1: 497 uçta delik yok; masaüstü ve telefon ekranı doğru.
- K3: 10.000 görev, 33 süzgeç denemesi bağımsız hesapla aynı; en yavaş yanıt 75 ms.
- K5: 2.5.4 koduyla devredilmiş 001 ve 002'de Devri Yenile → düzelt → Bitir doğru.

**Karar çelişkisi:** Anahtar sözcük taramasında pakete aykırı eski karar görülmedi (belgeler baştan sona okunmadı).

**KULLANICIYA SORULMALI:**
1. 2.5.4'te açılan muhasebecinin "POS tahsilatını onayla" yetkisini program sizden habersiz kaldırmış. A) Siz değiştirmeden yetki değişmesin (ÖNERİ). B) Güncellemede bir kez, bildirerek geri verilsin.
2. İtalya numarası "+39 (0)6…": A) Sıfır korunsun (ÖNERİ). B) Böyle kalsın, BİLİNEN SINIR.

**SONRAKİ SÜRÜME:** Bu bulguların hiçbirini `test/kucuk-255.test.mjs` sınamıyor; andığı `test/e2e/senaryo-kucuk-255.mjs` depoda yok. Öbür kalemler raporda.
**DOĞRULANMADI:** Geç gelen ikinci okumanın formdaki seçimi ezmesi; aynı No'lu iki sayfada notların karışması.
**DENENMEYEN:** Oturum süresinin dolması, Bitir'in reddi, eşzamanlı görev atama, tablo sıralaması (K4), şüpheli alacak metni, uzaktan görüntüleme, Windows, tam `npm test`.

Rapor: `/home/user/ofis---y-netimi/.claude/worktrees/agent-a01fcf14e4eaea482/docs/devir/2.5.5-DEVAM/dk-kucuk-e-rapor.md`. Betik ve çıktılar: `/root/destek-ortam/dk-kucuk-e/b/`, görüntüler `/root/destek-ortam/dk-kucuk-e/ekran/`.
Yedek dalı `claude/ajan-255-dk-kucuk-e` = 529df91fa (ls-remote ile okundu). Süren koşum yok; program dosyasına dokunulmadı.
