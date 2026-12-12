ANA YANIT HAZIR: b00fb1151 (10:58 UTC); öz test iki TZ 21539 / 21539 GEÇTİ (c90bff582); TAM mutasyon (UTC, 12 parça) 448 / 448 yakalandı (7c651d5f6, 840d860db); ders 58 kaynak tarayan testler 73 / 73 (b6081910a). İŞ BİTTİ (15:58 UTC).
DURAKLATILDI (kullanıcı, ~11:10 UTC — kullanım sınırı) → DEVAM (15:40 UTC; kapsayıcı 15:30'da yeniden başlamıştı, arka planda yarım koşu YOKTU — öz test duraklamadan önce bitmişti): kalan işin hepsi (TAM mutasyon, ders 58, rapor sonu, temizlik) DEVAM'dan sonra yapıldı; yeni kod / senaryo / model değişikliği DEVAM'dan sonra da YOK.

# Cari kâhini bakımı 43 — rapor (2.5.3, kb1c)

## Sonuç (kısa)
- Kullanıcının "1A 2A 3A 4A" yanıtı kâhine işlendi: KS42-1 / KS42-2 / KS42-3'ün üç SUS alt hâli artık DEĞERLE; KS42-4 = A yalnız belgeye yazıldı (model değişmedi).
- Üç kuralın da okuması TEK (gerekçe §55 Y43-1 … Y43-3, KODDAN ÖNCE ayrı commit 11158f185). Yeni dil adımı / alanı YOK.
- Elle senaryolar: k42-03 (SUS → değer) + yeni k43-01 … k43-04; yeni modelde 5 / 5 elle tabloyla birebir; eski kâhinde 5 / 5 KIRMIZI (iki TZ aynı).
- Yeni mutantlar 491 / 492 / 493 (+ 486 / 484 / 489 / 490 / 478) iki TZ'de 8 / 8 BEKLENEN NEDENLE yakalandı.
- G3: 238 senaryo × 5 kip; fark YALNIZ 5 yeni / değişen elle senaryoda; DEĞER 0, DÖNEN 0, ÇÖKÜŞ 0 — beklenmeyen 0.
- Kararların söylemediği iki uç alt hâl SUS'ta bırakıldı ve soruldu (KS43-1, KS43-2).

## Madde madde yorum
- **1.1 KS42-1 = A (Y43-1):** kapsayan Mevcut Borç kartının kilitli iadeli sınıfında Taksit Tahsilatı sınırı TEK sayı = görünen Kalan (kart seçilmeden alınan paranın payı dahil). Seçeneksiz: tutar > görünen Kalan → RET; eşit → KABUL. Bakım 42'nin iki dünyası (adım kabul / adım yok) kalktı. (a) / (d) alt hâlleri ve sınıfın tanımı değişmedi.
- **1.2 KS42-2 = A (Y43-2):** 'Fazlasını Avans Yaz'lı aşan tutar KABUL; karta yazıldığı andaki görünen Kalan bağlanır, fazla = tutar − görünen Kalan carinin avansı (S118 B sırasıyla açık borçlara). Kart küçülmez, iade kartta kalır, iade belgesi açık 0. Kartın içindeki yerleşim, görünen Kalan'a eşit tahsilatınki (k42-02 M2) ile aynı.
- **1.3 KS42-3 = A (Y43-3):** Kartı Kapat görmüş, Yeniden Aç ile açılmış kendi kart açık → normal sınırla (K = kart tutarı − karttan alınan) KABUL; Yeniden Aç'tan önce RET (Y42-5 (a) AYNEN). Kartı Kapat'tan sonra Düzenle ile AÇIK kurulmuş kart (S235 = B / S249 (b)) da aynı (KS41-5 = A'nın düzenlenmiş tutarı + "kart artık açık" — iki kararın aynı sayısı). Düzenle'nin tanımsız kolları (Y42-5 (ç)) SUS AYNEN.
- **1.4 KS42-4 = A (Y43-4):** model DEĞİŞMEZ — kullanıcı kararı. Kilitsiz yazılmış iade (ödenmiş taksit kartta kalır) ile kilitliyken yazılıp kilidi kalkmış iade (kayıttan küçülme, k41-08 Toplam 0) FARKLI olabilir. Öz testin §15 Y40-3 değişmezinin 'değer ↔ değer' kabulü bu kararla tutarlı.
- **§2:** G3 ve TAM mutasyon (UTC, 12 parça, 448 / 448) yapıldı (aşağıda).
- **§3:** muhasebe kâhini okunmadı / yazılmadı; rastgele üretici değişmedi; devirli dosya kapsam dışı.
- **§4:** yeni dil adımı / alanı yok.

## Okuma tek mi iki mi
- Y43-1 TEK: şıkkın cümlesi sınırı tek sayı (görünen Kalan) olarak veriyor; K1 > K2 olan seyrek kurguda da cümle aynı sayıyı söylüyor.
- Y43-2 TEK: şık fazlanın ölçüsünü, kartın kapanışını ve iade belgesi açığını (0) sayıyla veriyor. Kalan iki uç alt hâl (aşağıda KS43-1 / KS43-2) SUS.
- Y43-3 TEK: "kart artık açık → normal sınırla KABUL".

## SÜRÜCÜ İÇİN
- Anlamı değişen alan YOK. `kart_tahsilat {kayit, fazlasiniAvansYaz}`, `kart_tahsilat {fatura}`, `kart_kapat`, `kart_yeniden_ac`, `fatura_duzenle` aynı anlamda; yalnız sonuçlar değişti:
  - kapsayan kartın kilitli iadeli sınıfında görünen Kalan ile '2.5.1'deki gibi' sınırın ARASINDAKİ seçeneksiz tutar artık RET (önce SUS);
  - aynı sınıfta seçenekli aşan tutarın kuyruğu artık değerle (önce cari SUS);
  - Yeniden Aç görmüş kendi karta tahsilatın kuyruğu artık değerle (önce cari SUS).

## SUS'tan çıkan anahtarlar (TAM liste — G3 ÇIKAN, var olan senaryolarda)
- k42-03 (Y43-1 / M4): `adim:t-M4:durum`, `k1:cari:M4:bakiye`, `k1:cari:M4:gecikmis`, `k1:kart:KM4:kalan`, `k1:kart:KM4:odenen`, `k1:kart:KM4:taksit1..3:odenen`, `k1:fatura:FM4:acik` / `kartta` / `taksitte` / `liste:taksitte`, `k1:fatura:IM4:acik` / `gosterilen` / `liste:gosterilen`, `k1:kasa`, `k1:kasaRapor:giris`, `k1:mizan:100`, `k1:mizan:120`.
- k42-03 (Y43-2 / M5): `k1:cari:M5:gecikmis`, `k1:kart:KM5:kalan`, `k1:kart:KM5:taksit1..3:odenen`, `k1:fatura:IM5:acik` / `gosterilen` / `kartta` / `liste:gosterilen` / `liste:taksitte` / `taksitte`.
- k42-03 (Y43-3 / K4): `k1:cari:K4:gecikmis`, `k1:fatura:FK4:acik`, `k1:kart:fatura:FK4:kalan`.
- Var olan öbür senaryolarda ve rastgele kümelerde: 0. SUS'a DÖNEN: 0.
- SUS kalan (bugünkü BİLİNEN SINIRLAR): `k1:kart:KM5:odenen` (S144 = C — KS43-1), `k1:fatura:FM5:acik` (S141 = C).

## Elle senaryolar (beklenenler ELLE, kâhin koşulmadan) ve DERS 59 TABLOSU
| Test | Beklenen sayı | Ayırt ettiği yanlış yol | Ayırt edemediği |
|---|---|---|---|
| k42-03 M4 | t-M4 RET; bakiye 500; Kalan 500; gecikmiş 200; Kasa 1.100 | 491 (sınır 600: KABUL, bakiye −50); eski kâhin (SUS) | yok |
| k42-03 M5 | IM5 açık 0; taksit Ödenen 300 / 300 / 0; Kalan 0; bakiye −100 | 492 (IM5 açık 100, taksit3 100) | yok |
| k42-03 K4 | t-K4 KABUL; bakiye 600; kendi kart Kalan 600; gecikmiş 300 | 493 (RET: bakiye 900, gecikmiş 600) | yok |
| k43-01 N1–N4 | N1 550 RET, N2 500 KABUL, N3 500,01 RET, N4 600 RET; RET'lerde bakiye 500, gecikmiş 200; N2 bakiye 0, Ödenen 600; Kasa 900 | 491 (N1 / N3 / N4 KABUL), 486 (N2 RET), 484 (hepsi KABUL), bir kuruş geniş sınır (N3) | yok |
| k43-02 A1 | bakiye 20; gecikmiş 0 (avans önce vadesi gelen DA2'ye); taksit3 Ödenen 0; IA1 açık 0 | 492 (taksit3 100, gecikmiş 20); vade yerine belge gününe göre avans dağıtan yol (gecikmiş 20) | 492'yi IA1 açığıyla ayırmaz (k42-03 M5 ayırır) |
| k43-02 A2 | bakiye −200; Kalan 0; IA2 açık 0 (kart dışı pay 100 + iade 300 + 500 tahsilat) | 491 (IA2 açık 100), 492 (IA2 açık 200) | yok |
| k43-03 R1 | 15.01 RET (kapalı), 20.01 300 KABUL, 21.01 650 RET; bakiye 600; gecikmiş 0 | 493 (20.01 RET), 489 (15.01 KABUL), 478 (650 KABUL) | yok |
| k43-03 R2 | Kapat → Düzenle 3 → 2 (açık kurulur); 700 RET, 600 KABUL; bakiye 0 | 493 (600 RET), 490 (700 KABUL) | yok |
| k43-04 S1 | adım ok, bakiye −100; kart Kalan ve iade açığı SUS (KS43-2) | SUS'un sessizce atlanması (elleBelirsiz) | SUS kuralının mutantı yok |
- Tarihler: bugün 02.03.2027 / 02.02.2027 (taksit vadesinin ertesi günü); iki TZ'de aynı sonuç.

## Mutant tablosu (iki TZ; `kb1c-yeni-mutant-utc/ist`; iki çıktı bayt bayt aynı, ilk satır hariç)
| Mutant | Anlam | Sonuç | İlk kırmızı (beklenen neden) |
|---|---|---|---|
| 491 | Y43-1 B: sınır '2.5.1'deki gibi' | YAKALANDI (3 senaryo) | k42-03 t-M4 ret → ok, M4 bakiye 500 → −50 |
| 492 | Y43-2 B: tamamı önce karta | YAKALANDI (3) | k42-03 IM5 açık 0 → 100, KM5 taksit3 0 → 100 |
| 493 | Y43-3 B: Yeniden Aç görmüş karta RET | YAKALANDI (2) | k42-03 t-K4 ok → ret, K4 bakiye 600 → 900 |
| 486 | görünen Kalan'a eşit RET | YAKALANDI (2) | k43-01 t-N2 ok → ret |
| 484 / 489 / 490 / 478 | bakım 41 / 42 (komşu) | YAKALANDI | yeni senaryolarda da (k43-01, k43-03) |
- TAM mutasyon (YALNIZ TZ=UTC; `kb1c-tam-mutasyon-p1` … `-p12`, araç docs/kanit/2026-12-12/kb1c-tam-mutasyon.py; model eea011e5c'den beri değişmedi): 12 parça (4 × 38 + 8 × 37 = 448 mutant), her parça 31–39 sn, her biri GEÇTİ, çıkış 0. Birleşik: koşucu kiplerinde yakalanan 448 · yalnız tamamlayıcı taramada (her senaryo × beş kip) 0 · YAŞAYAN 0 · tabanı çöken (senaryo, kip) 0. 491 / 492 / 493 TAM taramada da k42-03 [2.5.0]'da, 486 k42-02 [2.5.0]'da ilk kırmızı.

## Eski kâhin kırmızısı (eski kâhin = taban afbdac74d, `git archive` → /root/destek-ortam/kb1c/eski; iki TZ aynı)
- Koşulan senaryo: 5 (yeni 4 + değişen 1) = yeni + değişen sayısı. 5 / 5 KIRMIZI.
- k42-03: eski modelde SUS — değer yok 14 anahtar (M4 adım / bakiye / gecikmiş / Kalan / Ödenen, M5 gecikmiş / Kalan / IM5 açık / taksit Ödenen'leri, K4 gecikmiş / FK4 Kalan, Kasa) + 2 belirsiz satırı yok (S144 / S141 — eski modelde cari bütünüyle SUS'tu).
- k43-01: SUS — değer yok 15 (N1 / N3 / N4 adım durumları — iki dünya; bakiye / gecikmiş / Kalan / Kasa).
- k43-02: SUS — değer yok 9 (A1 / A2 kuyruk alanları — KS42-2) + 2 belirsiz satırı yok.
- k43-03: SUS — değer yok 4 (R1 / R2 gecikmiş ve kendi kart Kalan — KS42-3).
- k43-04: yalnız belirsiz etiketi (eski: KS42-2, yeni: KS43-2) — SUS her iki modelde; kırmızı etiket farkından.

## G3 (taban afbdac74d ↔ bakım 43; `kb1c-g3`)
- 238 senaryo × 5 kip = 1.190 koşu; farklı senaryo 5 (yalnız 2.5.0 kipinde): k42-03, k43-01 … k43-04. DEĞER 0 · ÇIKAN 110 · DÖNEN 0 · ETİKET 10 · BELİRSİZ+ 10 · BELİRSİZ− 15 · ÇÖKÜŞ 0.
- Girdinin maddelerinin alanları DIŞINDA beklenmeyen fark: 0 (rastgele kümelerin hepsi 0 fark — üretici bu sınıfları kurmuyor).
- Not: kanit.mjs G3'e 'BELİRSİZ (özet satırı tanınmadı)' diyor — araç döküm aracı, TAP özeti yok (bakım 42'nin SONRAKİ SÜRÜME maddesi); hüküm çıktının ÖZET satırından okundu.

## KULLANICIYA SORULMALI
1. **KS43-1 (uç) — kapsayan kartın kilitli iadeli sınıfında 'Fazlasını Avans Yaz'lı aşan tahsilatta kartın 'Tahsil Edilen' göstergesi.** Örnek (k42-03 M5): kart 900, iade 300 (görünen Kalan 600), 700 'Fazlasını Avans Yaz' → kart 600 tahsilatla kapanır, 100 avans.
   - A) 700 — normal Mevcut Borç kartındaki S154 B gibi ("kendi kalanını aşan 'Fazlasını Avans Yaz' adımıyla kapanan kartta karttan alınan paranın tamamı").
   - B) 600 — kartı kapatan kısım ("kart 600 tahsilatla kapanır").
   - C) Uç durum böyle kalsın (BİLİNEN SINIR) — kâhin susar (bugünkü S144 = C).
   Bakiye (−100), Kalan (0), taksit Ödenen (300 / 300 / 0), gecikmiş, iade açığı üç seçenekte AYNI; ayrışan yalnız kartın 'Tahsil Edilen' sayısı. ÖNERİ: A (normal kartla aynı gösterim). Yaygın programlarda nasıl: okunmadı.
2. **KS43-2 (uç) — avanslı aşan tahsilattan SONRA sınıf biterse (kilit kaldırılır ya da iade iptal edilir).** Örnek (k43-04): yukarıdaki M5 + 25.01 kilit kaldırılır (kart 600'e küçülür).
   - A) Yazıldığı andaki ölçü kalır: karta 600, avans 100 (kayıt bir kez bölünür).
   - B) Sınıfsız hâlin kuralı (S118 B — sınır kart tutarı − karttan alınan) yeniden uygulanır.
   - C) Uç durum böyle kalsın (BİLİNEN SINIR) — kâhin susar.
   Kilit kaldırma örneğinde iki okuma aynı sayıları verir (bakiye −100, Kalan 0); iade İPTALİNDE ve carinin başka açık borcu varken ayrışır (A: avans önce o borcu kapatır, kartta 300 açık; B: 700 karta, Kalan 200, borç açık). ÖNERİ: A (kayıt yazıldığı anda bölünür — programın 'Fazlasını Avans Yaz'ı iki satır yazması). Yaygın programlarda nasıl: okunmadı.

## BAŞ MİMAR KARARI GEREKİYOR
- Yok.

## SONRAKİ SÜRÜME
- kanit.mjs'in G3 / eski kırmızı araçları için TAP özeti (G3 'BELİRSİZ (özet satırı tanınmadı)') — bakım 42'den süren.
- Rastgele üreticiye 1.1 / 1.2 / 1.3 sınıfları (kapsayan kart + kilitli iade + karttan avanslı tahsilat; Kartı Kapat → Yeniden Aç → tahsilat) — girdi §3 gereği bu bakımda yok.

## DOĞRULANMADI
- Yok.

## DENENMEYEN
- TAM mutasyon Europe/Istanbul'da koşulmadı (girdi: YALNIZ UTC). Yeni mutantlar iki TZ'de koşuldu (yukarıda).
- Rastgele üreticide bakım 43 sınıfları yok (girdi §3) — TAM mutasyon ve G3 bu sınıfları yalnız elle senaryolarla görüyor.
- Program ↔ kâhin karşılaştırması (`test:kahin-cari`) bu bakımda koşulmadı (ana oturumun adımı; sürücü değişmedi).
- Mutabakat / güvenilirlik (ders 60 komşuları) koşulmadı — kâhin bakımı program kodunu değiştirmez; ana oturumun birleşim adımı.
- Ders 58: kaynak tarayan beş test TAM ağaçta (seyrek kopya değil) koşuldu, 73 / 73; `ci-kapi-listesi` kırmızı değil (yeni uçtan uca dosyası yok) — CI LİSTESİ eklemesi gerekmiyor.

## Commit listesi (taban afbdac74d → uç)
- 11158f185 KARARLAR §55 (koddan önce) · eea011e5c model + mutantlar + elle senaryolar · c21c2c23f kanıt: yeni mutantlar + eski kırmızı · 56bf09e46 kanıt: G3 · b00fb1151 rapor ANA YANIT · 79f4395e6 öz test açıklaması · 465cf7b74 KARARLAR kod sırasında netleşen + DENENMEYEN · 7352e00da rapor SÜREN KOŞU · c90bff582 kanıt: öz test · 565531717 rapor DURAKLATILDI → DEVAM · 83164768d rapor SÜREN KOŞU (TAM mutasyon) · 7c651d5f6 kanıt: TAM p1 · 840d860db kanıt: TAM p2–p12 · b6081910a kanıt: ders 58 · (bu rapor commit'i).
- Yedek dalı: `claude/ajan-253-kb1c` — ucu bu raporun son commit'i (aşağıdaki gönderimden sonra `git ls-remote origin claude/ajan-253-kb1c` ile okunur).

## Ana oturumun yeniden koşacağı komutlar (her biri `node tools/kanit.mjs kos <ad> -- <komut>` ile)
- Öz test (iki TZ): `TZ=UTC python3 -I -B test/bagimsiz/cari/oz-test.py` ve `TZ=Europe/Istanbul …` (21539 / 21539).
- Yeni mutantlar (iki TZ): `python3 -I -B docs/kanit/2026-12-12/kb1c-yeni-mutant.py test/bagimsiz/cari/model.py test/bagimsiz/cari/senaryolar 491 492 493 486 484 489 490 478` (8 / 8).
- Eski kâhin kırmızısı (iki TZ): önce `git archive afbdac74d test/bagimsiz/cari | tar -x -C <boş klasör>`; sonra `python3 -I -B docs/kanit/2026-12-12/kb1c-eski-kirmizi.py <klasör>/test/bagimsiz/cari/model.py test/bagimsiz/cari/senaryolar/k42-03-*.json test/bagimsiz/cari/senaryolar/k43-0[1-4]-*.json` (5 / 5 kırmızı).
- G3: `python3 -I -B docs/kanit/2026-12-12/kb1c-g3.py <klasör>/test/bagimsiz/cari/model.py test/bagimsiz/cari/model.py test/bagimsiz/cari/senaryolar test/bagimsiz/cari/uretici.py`.
- TAM mutasyon (YALNIZ UTC, p = 1 … 12): `TZ=UTC python3 -I -B docs/kanit/2026-12-12/kb1c-tam-mutasyon.py test/bagimsiz/cari/model.py test/bagimsiz/cari/senaryolar test/bagimsiz/cari/uretici.py <p> 12` (her parça ~35 sn).

## Okunan dosyalar (ders 5 beyanı)
- Okundu: docs/devir/2.5.3-DEVAM/kb1c-istem.txt, kb1c-kararlar.md, kb1c-rapor.md; test/bagimsiz/cari/ (KARARLAR.md, model.py, oz-test.py, uretici.py, senaryolar/); bakım 42'nin araçları docs/kanit/2026-12-12/kb1b-*.py (kopyalanıp kb1c-*.py yapıldı); kendi kanıt çıktılarım (/root/destek-ortam/kb1c/kanit); /root/destek-ortam/yuk-kilit.sh yalnız ÇALIŞTIRILDI; tools/kanit.mjs yalnız ÇALIŞTIRILDI.
- Kaynak tarayan beş test (`test/lisans-servisi-izolasyonu`, `platform-tasinabilirlik`, `yazim-duzeni`, `ci-kapi-listesi`, `kanit-araci`) yalnız ÇALIŞTIRILDI, kaynağı okunmadı.
- docs/kanit/ altında başka işlerin kanıt dosyalarının YALNIZ ADLARI listelendi (önceki TAM mutasyon süresini bulmak için); içerikleri okunmadı.
- Program kodu (server / client / bulut / packaging / tools kaynağı), program testleri, öbür kâhinler, YAPIM-ASAMASI / BILINEN, iş listeleri: OKUNMADI. Kural kayması: yok.

## SÜREN KOŞU (hepsi bitti)
- Öz test BİTTİ: kb1c-oz-test-utc (11:02 UTC, 423 sn) ve kb1c-oz-test-ist (11:09 UTC, 402 sn) — ikisi de GEÇTİ, 21539 / 21539, çıkış 0, commit 7352e00; kanıt docs/kanit/2026-12-12/kb1c-oz-test-* (c90bff582).
- TAM mutasyon BİTTİ (15:51 UTC): 12 parça 448 / 448 yakalandı (yukarıda mutant tablosu altı); kb1c-tam-mutasyon-p1 başlamıştı 15:44 UTC (yük 3,4); kanıt docs/kanit/2026-12-12/kb1c-tam-mutasyon-p*.
