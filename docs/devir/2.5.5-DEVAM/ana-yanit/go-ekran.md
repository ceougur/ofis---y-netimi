<!-- go-ekran ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T03:35:41 UTC) -->

go-ekran BİTTİ (SIRA 1–7). Yedek dalı `claude/ajan-255-go-ekran`, uç 2a028a6e2 (uzak = yerel).
**Ekran yalnız SAHTE sunucu yanıtıyla (sözleşme §10) denendi. Gerçek `go-sunucu` ile uçtan uca deneme yapılmadı.**
Ayrıntı ve kanıt (kendi ağacımda ve dalda): `/home/user/ofis---y-netimi/.claude/worktrees/agent-ab5eb54d17b6c1fa5/docs/devir/2.5.5-DEVAM/go-ekran-rapor.md`, `…/docs/kanit/2026-12-24/go-ekran-*`

**DEĞİŞEN DAVRANIŞ (önce → sonra)**
- Cari › Ödeme (Tedarikçi, Diğer): 9.000 kira cariyi 9.000 borçlu bırakıyordu → Gider Ödemesi kutusu, Gider Türü ve "hep işaretli" ile bakiye 0. Açık borç 3.000 iken 12.000 ödemede "9.000 TL'si gider karşılığı yazılır". Müşteride kutu yok, açıklama cümlesi var.
- Cari kartı: Gider Karşılığı satırında yalnız Ödemeyi Aç; avansı kalan ödemede Karşılığını Yaz (yeni pencere, tek ya da toplu, yazılamayanlar nedeniyle).
- Zil / takvim: "Karşılığı Girilmedi" + Karşılığını Yaz; müşteri kalemi değişmedi. Vade Takip: Verilen Avanslar + Seçilenlerin Karşılığını Yaz.
- Alacak Yaz (müşteri): Neden (Diğer, İndirim / İskonto). Değersiz Alacak'lı müşteride soru; Vazgeç yazmaz, onay bir kez yazar.
- Tahsilat / Ödeme → Çek / Senet: formdaki tarih ve açıklama evrak penceresine geçer. Çek / Senet Ver'e gider cümlesi eklendi.
- Küçük yazılar: "çek vadesi geçmiş ya da 7 gün içinde"; Nakit Akış'ta "POS", "Blokeli POS", "Komisyon Tahsili"; Kayda Git yazısı tıklanır; devredilmiş dosyada fatura boş cümlesi.
- Mobil Ödeme: kutu ve Gider Türü.

**DOSYALAR:** hof-accounts, hof-promises, hof-alerts, hof-overview, hof-cheques, hof-plans (.js), hof-ui.css; mobil yazma.js / yazma.css; §6 testleri. `server/`, `package.json`, `tools/`, `.github/` değişmedi.

**KOŞULAR**
| Koşu | Eski kod | Yeni kod |
|---|---|---|
| gider-formu-255 (birim) | 0/22, çıkış 1 | 22/22, iki TZ |
| Dar liste (komşu birimler dahil) | – | 341/341, iki TZ |
| senaryo-gider-odemesi-255 (sahte) | 7 geçti / 28 kaldı | 79 / 0, 2 denenmedi |
| senaryo-alacak-nedeni-255 (sahte) | 11 / 14 | 36 / 0, 1 denenmedi |
| cari-vade-245, pil-karti-245, tyk-tur2a-250, 211, mobil-yazma-247 | – | 45, 85, 51, 60, 74; hepsi geçti (bugünkü sunucuyla) |
| senaryo-dokunmadan-para, yalnız 4 adım, bugünkü sunucu | – | 97 / 7, çıkış 1 |

- Dokunmadan-para'nın 7 kırmızısı yeni `gider-odemesi` ve `alacak-nedeni` adımlarında; sunucu tür listesini ve `reason`'ı henüz vermiyor. Var olan iki adım yeşil. **Yeni iki adımın yeşili görülmedi.**
- Eski kodda kırmızının nedeni: kutu, Neden, düğme ve süzgeç yok; evrak tarihi bugün; "pos" / "posFee". Hücre 24 bağlantı yazısı bulunamadığı için düşüyor.
- Mutant: 8'in 7'si birim testte yakalandı. Yaşayan: mobilde açılış türü varsayılan yerine "Diğer" (yazma.js:141). Senaryonun 18. hücresi "rent" bekliyor ama o mutantla koşulmadı.
- DERS 59: "beklenen ↔ yanlış kod" satırları testlerin başında.
- Ekran görüntüsüne bakıldı (masaüstü, dar, telefon). Düzeltilen: Anlık Durum uyarısı iki satıra sarınca simgesi küçülüyordu.

**KOMŞU LİSTESİ (siz koşacaksınız; tamamı raporda):** senaryo-225, iz5-230, form-izolasyon-243, ux18-244, g1-kart-253, kayit-tahsilat-244, mobil-247, sutun-sirasi-254, tablodan-aktar, bkt1-cari-252, mi2-251, e2e/run.mjs. S-PG-6 ile beklentisi değişecek e2e ancak sunucu birleşince görülür.

**BAŞ MİMAR KARARI GEREKİYOR (kodda böyle yaptım)**
1. Türü sonradan Müşteri olmuş işaretli ödemede fatura seçilirse `expense: false` gider (sözleşme istisnası; iş emri "hiçbir alan" diyor).
2. Karşılığı 0 olan işaretli ödeme silinirken de "Gider karşılığı da birlikte silinir." yazılır (iş emrinin metni).
3. Ödemeyi Aç yalnız ödeme düzenlenebiliyorsa görünür.
4. Düzelt'te kutu kaldırılınca carinin varsayılanı değişmez.
5. İş emrinde olmayan iki metin ekledim: bildirim başlığı "KARŞILIĞI GİRİLMEDİ" ve Karşılığını Yaz penceresinin açıklama cümlesi.
6. Tarih klavyeyle yazılınca açık borç satırı yaklaşık 0,7 sn sonra gelir; kabul betikleriniz beklemeli.

**ÖBÜR BAŞLIKLAR**
- KULLANICIYA SORULMALI: yok. İŞ EMRİ EKSİK: yok. ALAN DIŞI: yok.
- CI LİSTESİNE EKLENECEK: senaryo-gider-odemesi-255, senaryo-alacak-nedeni-255 (sunucu birleşince `GIDER_SAHTE` olmadan).
- SONRAKİ SÜRÜME: 390 px genişlikte Karşılığını Yaz tablosunda Gider Türü yana kaydırmayla tam görünür.
- `/dev/null`: 02:15–02:30 aralığına değen gider senaryosu onarımdan sonra commit'li kodla yinelendi (79 / 0).

**DENENMEYEN:** gerçek sunucuyla gider akışı; 611 = 1.750 ve 770 = 10.250; Verilen Avanslar PDF / Excel içeriği; yeni iki dokunmadan-kaydet adımının yeşili; tam `npm test`; e2e yığını; hız; Windows.

**COMMIT'LER:** 142efe8b0 test · a1b723614 · 8fe996ade · 86f9222cf · 4d76999d6 · c6e8de6ae · d039dc096 (adım 1–6) · 9314c3ea0 (3b) · a6c9c0037, 97476a2ad (adım 7) · 1946cbe6d rapor · 2a028a6e2 kanıt. Çalışma klasörüm ve eski kod kopyam silindi, süren koşum yok.
