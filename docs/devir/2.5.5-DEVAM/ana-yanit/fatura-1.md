<!-- fatura-1 ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T13:04:57 UTC) -->

fatura-1 BİTTİ. SIRA 0–6'nın hepsi yazıldı, adım adım ayrı commit'le gönderildi. Kullanıcıya sorulacak ya da baş mimar kararı bekleyen madde yok. Yedek dalı `claude/ajan-255-fatura-1`, ucu 8daec755c. Ürün kodu 0eb2bd193'ten beri aynı; sonraki commit'ler yalnız test, belge ve kanıt.
Ayrıntılı rapor: /home/user/ofis---y-netimi/.claude/worktrees/agent-a92c8f8c98b1a965d/docs/devir/2.5.5-DEVAM/fatura-1-rapor.md. Kanıt aynı ağaçta docs/kanit/2026-12-24/fatura-1-*.

**Commit'ler**
- Adım 0: e18fb0f53
- Adım 1: 34a37ffed (beklentisi değişen testler 78640f4cb)
- Adım 2: d5833f959
- Adım 3: d5685f4bf
- Adım 4: 9c06d5020
- Adım 5: db554bf67
- Adım 6: 0eb2bd193
- Sonraki test düzeltmeleri: b27e9ef15'e kadar

**Değişen davranış (önce → sonra)**
- Aynı gün, aynı vadeli iki faturadan ilki düzeltilince açık 1.200 / 1.500 → 300 / 2.400. Cari, Kasa ve stok satırları yerinde kalır. Stok kartında düzeltilen satır artık "· düzeltildi" yazar.
- İptalde asıl madde durur, iptal gününe ters kayıt yazılır. 28.02 mizanında 120: 0 → 6.000, 391: 1.000 B → 0; KDV mahsup fişi güncel kalır.
- KDV Özeti'nde Mart'ta "İptal Edilen Satış Faturası" −1.000; Stopaj ve Tevkifat Özeti'nde "(İptal)" −900.
- Geçen yılın faturasında ters kayıt 31.12'ye yazılır. Aralık mahsubu yapılmışsa 409 `invoice-cancel-year-closed`, iş emrindeki cümleyle.
- Sil: mahsup edilmiş ayın belgesi ve iptali deftere yazılmış belge silinmez; nedeni kartta görünür yazı.
- Finansman Gideri → 780. Türü boş ya da tanınmayan kalem → 770.90 "Sınıflandırılmamış". 191 satırına dönem etiketi eklendi.
- Var olan devir cümleleri değişmedi. Devri Yenile oturumunda yeni ret olarak yalnız İptal Et'in yıl cümlesi çıkar.

**Kanıt (son hâlde)**
- Yeni testler ve kaynak tarayıcılar: UTC 160/160. Yeni testler ve seçilmiş komşular: Europe/Istanbul 121/121.
- Eski kodda (ayrı kopya) kırmızı ve nedeni okundu: sıra 10/13, iptal 15/18, devir + gider türü + etiket 8/9. Yeşil kalanlar 'değişmez' hücreler.
- Devri Yenile (hücre 12) hem bu kodun devriyle hem 2.5.4'ün GERÇEK koduyla devredilmiş dosyada geçti. O arşivin geçmiş yıl görünümü de açılıyor.
- Mutant 21/21 öldü. İkisi (hızlı kapı, eski gider kalemi) önce yaşadı; sınamaları eklendi.
- Ekran: yeni senaryo 22/22, görüntülere bakıldı (masaüstü ve 390 px). Dokunmadan fatura taraması 523/523, iki 'BİLİNEN' işareti kalktı. Sekiz komşu ekran senaryosu yeşil.
- İptal / Sil / KDV / gider türü komşularını da koştum. Kırmızı çıkanların hepsi eski iptal ya da Sil beklentisiydi, düzeltildi. S4 testleri azalışı artık Düzenle ile üretiyor (test/fixtures/kdv-azalt-255.mjs); S4'ün kodu değişmedi.

**Senin bakman gerekenler (ikisi de tabanda var, bu paketten değil)**
1. test/banka-210-post-statik.test.mjs `t255-fatura`'da kırmızı: go-sunucu'nun server/lib/expense-payment.mjs'teki beş yazımı test/bank-post-izinli.json'da yok. Dokunmadım.
2. Mutabakat motoru tohum 256 (1.200 işlem) 192. işlemde "yanlış ret 409 plan-closed" veriyor. Aynı tohum tabanın kodu ve motoruyla da aynı işlemde düşüyor. Nedenini aramadım. Tohum 255 yeşil.

**İŞ EMRİ EKSİK (metin aynen uygulandı)**
- 31.12 tarihli KDV'li banka masrafının Ters Kaydet'i, Aralık mahsubu yapılmışsa 409 alır; 30.12 tarihlisi almaz. §9 masraf için "bugün de aynı" diyor.
- 9b'de iptal 31.12'nin kendisinde yapılsa da cümle "geçen yılın faturası olduğu için" der.

**ALAN DIŞI**
- Yeni dosya server/lib/invoice-cancel.mjs: deftere giren belge kümesi ve KDV dönem haritası tek yerde. §3.10'daki `vatPeriodLabels()` servisi yerine bu okunuyor.
- Türsüz (770.90) kayıtlı kalem Düzenle'de "Sınıflandırılmamış" seçeneğiyle açılır; yoksa dokunmadan kaydet hesabı 770'e çevirirdi.

**CI listesine eklenecek:** test/e2e/senaryo-fatura-iptal-255.mjs (ci.yml ve package.json'a yazmadım).

**SONRAKİ SÜRÜME:** telefon genişliğinde fatura kartının üst başlığında tutar sağda kesik. Bu pakette o bölüme dokunulmadı; tabanla karşılaştırmadım.

**DENENMEYEN / DOĞRULANMADI**
- Tam `npm test`, Windows, 100 bin satırda hız. Yalnız LED:293 koşulunun sorgu planı küçük veride okundu: MULTI-INDEX OR, iki kol da idx_invoices_status.
- Kâhin karşılaştırmaları. test/bagimsiz'deki gider türü listesi yeni türü bilmiyor; kâhin bakımı gerekir.
- e-Arşiv / e-SMM ve "Yalnız Programda İptal Et" pencereleri ekrandan görülmedi. Yarıda kalan e-Arşiv iptali (hücre 25) sunucuda sınandı.
- Beş hız testi, güvenilirlik testleri ve iptal kullanan öbür ekran senaryoları koşulmadı; adları raporun 6. bölümünde.

Kendi klasörüm ve iki kopya ağacım silindi, süren işim yok.
