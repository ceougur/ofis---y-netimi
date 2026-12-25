<!-- tablo-b ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T04:09:00 UTC) -->

**`tablo-b` bitti.** Büyük Defter raporu ve Yevmiye'deki hesap süzgeci yazıldı. B1–B11 ve B13–B21 testleri 22 / 22 yeşil (TZ=UTC ve Europe/Istanbul). Ekran denenmedi; iş emri onu `tablo-m` birleşince ana oturuma bırakıyor.
- Yedek dalı: `claude/ajan-255-tablo-b`, ucu `e7b440a74`. Son kod ve test commit'i `29810f193`, kanıt commit'i `eaeb043a5`.
- Süren koşum yok; geçici klasörümü ve kopyalarımı sildim.

**Değişen davranış**
- **Büyük Defter:** Boş rapor yerine Devreden satırı, hareketler, Bakiye / Yön ve iki alt satır var. Örnek 120, Bu Yıl: devreden 4.800 B, dönem 15.600 / 2.400, son 18.000 B.
- **Kilit durumları:** Devreden dört durumda da 19.200: kilitsiz, kilit 31.12.2025, kilit 31.03.2026 ve bekleyen 2.4.9 koşusu. Her hesap Hesap Planı Mizanı'yla aynı.
- **Süzgeç hataları:** Cari hesabı olmayan hesapta cari 400, olmayan cari 404, planda olmayan hesap 400. Hesap seçilmezse 100 açılır; bu yüzden yalnız cari seçilirse de 400 döner.
- **Kayda Git (`rowLinks`):** Fatura, taksit, cari, çek, stok, banka ve kasa. Yetki ya da kaynak yoksa düğme yok.
- **Yevmiye:** Hesap 391 seçilince 4 madde, 13 satır. Süzgeçsiz çıktı 4dc6c5185 ile bayt bayt aynı (JSON, PDF, Excel × 3 dönem).

**Kanıt**
- **İskelet kodunda kırmızı:** 1 / 21 geçti. Neden Büyük Defter'de "satır yok", Yevmiye'de süzgecin yok sayılması. Geçen tek test B11 (değişmez hücre).
- **Mutant:** 10 / 10 yakalandı, mutantsız 22 / 22.
- **Dar liste:** 270 / 272. İki kırmızı `raporlar-224`'ün katalog testleri; dokunulmamış iskelette de aynı iki test aynı nedenle kırmızı.
- **B12:** JSON, PDF ve Excel'i bir kez okudum. Satırlar aynı, Excel'de tutarlar sayı. Kalıcı testi yok.
- **Mutabakat Testi:** yeşil.

**`tablo-m`'ye**
- `raporlar-224`'ün katalog listesine `buyuk-defter` ve `glAccount` seçenekleri eklenmeli.
- Süzgeç taraması Büyük Defter'i cariyle açarken hesap da vermeli (ör. 120); yoksa tasarım gereği 400 alır.

**Hız: 50 ms hedefi aşılıyor**
- Yapay 100.000 satırda sonucun iş parçacığından aktarımı olay döngüsünü en çok 131 ms, satırların biçimlenmesi 161 ms tuttu.
- Bu tek ölçüm, makine yüklüyken alındı ve ölçüm kilidi kullanılmadı; geçerli kabul ölçümü sayılmaz.
- Aktarım süresi iskelet sözleşmesinden (satır dizisi) geliyor. Hız İlkesi gereği düzeltmedim. İstenirse biçimleme parçalara bölünebilir.

**Başlıklar**
- KULLANICIYA SORULMALI, BAŞ MİMAR KARARI GEREKİYOR, İŞ EMRİ EKSİK, SONRAKİ SÜRÜME: yok.
- ALAN DIŞI: `test/fixtures/buyuk-defter-255.mjs` (iki testin ortak şirket verisi).

**DENENMEYEN**
- Ekran ve ekran görüntüsü; B21'in arşiv notu ekranda okunmadı.
- B13'ün Excel'indeki 251 satır sayılmadı, yalnız 200 yanıtı görüldü.
- POS komisyonu, çek tahsile verme ve taksit kapatma satırlarının bağı.
- Sonradan eklenen 22. testin iskelet kırmızısı (dişini iki mutant gösteriyor).
- Gerçek 100 bin satır, Windows, tam `npm test`, e2e, kâhin.

Mutant ve DERS 59 tabloları ile komşu listesi raporda, kanıt dosyaları `docs/kanit/2026-12-24/tablo-b-*` altında.

Dosyalar (`/home/user/ofis---y-netimi/.claude/worktrees/agent-aeb02bd3cbb7b6293/` altında):
- `/home/user/ofis---y-netimi/.claude/worktrees/agent-aeb02bd3cbb7b6293/docs/devir/2.5.5-DEVAM/tablo-b-rapor.md`
- `/home/user/ofis---y-netimi/.claude/worktrees/agent-aeb02bd3cbb7b6293/server/lib/account-ledger.mjs`
- `/home/user/ofis---y-netimi/.claude/worktrees/agent-aeb02bd3cbb7b6293/server/routes/reports-defter.mjs`
- `/home/user/ofis---y-netimi/.claude/worktrees/agent-aeb02bd3cbb7b6293/test/buyuk-defter-255.test.mjs`
- `/home/user/ofis---y-netimi/.claude/worktrees/agent-aeb02bd3cbb7b6293/test/yevmiye-hesap-suzgeci-255.test.mjs`
- `/home/user/ofis---y-netimi/.claude/worktrees/agent-aeb02bd3cbb7b6293/test/fixtures/buyuk-defter-255.mjs`
