<!-- kb-2 ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T16:50:17 UTC) -->

# CARİ KÂHİNİ BAKIMI 50 (kb-2) — özet

**Sonuç**
- S-255-31 = A (§A1) ve yeni kart sınırı (§C2) modele işlendi. C1, C3 ve C4'te kural değişmedi, yalnız eşleri eklendi. A2'nin dilde karşılığı yok; sayısı KARARLAR §62'de elle yazılı.
- 6 yeni senaryo (k50-01 … k50-06), elle tablosu değişen 6 eski senaryo (d30, d47, k49-04 … k49-07), 7 yeni mutant (515 – 521).
- Öz test UTC ve Europe/Istanbul'da GEÇTİ: 24174/24174, çıkış 0. Tabana göre BEKLENMEYEN fark 0.
- Kâhin yanıt gereken yerlerde susuyor. 1 soru kullanıcıya, 7 madde baş mimara.

**Kanıt**
- Yedek dalı `claude/ajan-255-kb-2`, ucu **6d722bb0c** (ls-remote ile okundu).
- Kural yorumu ve elle sayılar koddan ÖNCE: 3ce3efb6f. Kod, senaryo, mutant: e30bd57f7. Sonraki commit'ler yalnız belge ve kanıt.
- Eski kâhin (2b390193d): yeni ve değişen senaryolarda 1.070 denetimin 135'i kırmızı, nedenleri raporda. GA, GB, GC, BI ve C1, C2, C4 eşlerinin çoğu orada zaten doğruydu.
- Elle tablo ↔ model: 10.519 denetim, 0 fark.
- Eski senaryolarda fark (231 senaryo): kural 2.5.0'da 6 senaryo, eski dört kural setinde 0.
- Rastgele 60 senaryoda fark 0. Üretici değişen sınıfları kurmadığı için bu yalnız "başka yer bozulmadı" demektir.
- Yeni mutantlar: 515 – 518 değerle, 519 – 521 SUS kuralıyla yakalandı.

**KULLANICIYA SORULMALI**
Müşterinin 900 TL borcu iki karta bölünmüş: 300 + 600. 600'lük kart silindi, sonra 400 TL geldi, borç 500 oldu. Silinen kart geri yükleniyor:
- **A (öneri):** Kart geri gelsin, 400 TL vadesi önce gelen taksitlerden düşülsün. Kalanlar 200 + 300.
- **B:** Geri yükleme alınmasın. Kart 300, faturada 200 açık kalır.
- **C:** Uç durum böyle kalsın (BİLİNEN SINIR).

Bakiye üçünde de 500. Programın bugün ne yaptığı okunmadı.

**BAŞ MİMAR KARARI GEREKİYOR**
1. **A2, "ödenmiş taksit":** üstünde ödeme olan taksit okundu → 0 / 300 / 200. Yalnız tamamı ödenmiş taksit okunursa 100 / 300 / 100.
2. **C4 (a), kart Toplam'ı 250 mi 300 mü:** S239 = A ile KS38-3 = A ayrışıyor; KS38-3 yalnız BAĞSIZ para için sorulmuştu. Kâhin susuyor. Bakiye 150, Kalan 150, gecikmiş 0 / 50 / 150 iki okumada da aynı.
3. **C3 ile S254 = C çelişiyor, eski karar geçti:** iki kartın tutarı ve Kalan'ı SUS, yalnız bakiye 800 yazılıyor.
4. **C2 (e) ve (g):** Borçta Kalsın ile kapatılmış kartın Kalan'ı da sınırdan düşülür, yeni kart ALINMAZ. O borcu yeniden taksitlendirmenin tek yolu Yeniden Aç.
5. **d30 QS:** fatura 600, alış 300, kart 600 → artık RET (SUS'tu). SK-18'in bu yarısı girdinin sınır cümlesiyle kapandı; kullanıcıya ayrıca sorulmamıştı.
6. **A1 (h):** açıklar A 300, C 400 yazıldı. Önceki girdinin "C 400 → 200"ü geri alınan S-255-29'un örneğiydi. Bakiye 700, şüpheli 500, gecikmiş 200 aynı.
7. **A1'in sınırı:** açığı aşan tahsilat, iadeli faturada faturanın ilk TUTARINI aşmıyorsa alınır (SD). Tutarını da aşıyor ve başka normal borç yoksa alınmaz (SE, SG).

A3'ün üç notunda ve "yeni borç kartı da karta girmiş borçtur" kararında çelişki görülmedi.

**SÜRÜCÜ İÇİN**
- Yeni işlem türü ve yeni anahtar yok. YAPIM-ASAMASI.json ile BILINEN.json'a dokunulmadı.
- Devir eşleri (k50-02, -03, -04), 31.12.2026'da şu adımdan sonra:
  - CA: f9-CA
  - BA: k2-BA
  - DA: t2-DA (sonra i-DA)
  - DB: e-DB (sonra x-DB)
  - DC: e-DC (sonra x-DC)
- BF ve BJ'nin `kart_sil` / `kart_geri_yukle` adımları `tarih` alanı taşıyor; eski senaryolarda bu alan yok. Sürücünün onu yok saydığı doğrulanmadı.

**DOĞRULANMADI (ana oturumun):** `npm run test:kahin-cari`, tam mutasyon koşusu, geniş tohum taraması.

**DENENMEYEN**
- 1.6 (c), "5 taksite bölünür" yarısı, S-255-32'nin Şüpheliden Çıkar yarısı ve "Alacak Yaz / alışla kapanan" göstergeleri dilde yok.
- C4 (a) iki faturanın günü yer değiştirerek, C4 (b) taksite sayılan çek yerine bağsız çekle kuruldu.

**Kural kayması**
- Kısa taramalar ve elle karşılaştırma koşuları `yuk-yer.sh` dışında çalıştı; öz test ve fark koşusu içindeydi.
- `git -C <ana depo>` reddedildi; aynı commit'ler kendi ağacımdan `git show` ile okundu.
- Program kodu, program testleri, öbür kâhinler ve iş listeleri okunmadı.

**Dosyalar** (kök `/home/user/ofis---y-netimi/.claude/worktrees/agent-ade9d1c75a523623a`)
- `/home/user/ofis---y-netimi/.claude/worktrees/agent-ade9d1c75a523623a/docs/devir/2.5.5-DEVAM/kb-2-rapor.md` (değişen anahtarların tam listesi burada)
- `/home/user/ofis---y-netimi/.claude/worktrees/agent-ade9d1c75a523623a/test/bagimsiz/cari/KARARLAR.md` (§62 ve dizin)
- `/home/user/ofis---y-netimi/.claude/worktrees/agent-ade9d1c75a523623a/docs/kanit/2026-12-24/` altında `kb-2-*`

Çalışma klasörüm `/root/destek-ortam/kb-2` silindi, süren koşum yok.
