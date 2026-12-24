# CARİ KÂHİNİ BAKIMI 50 — RAPOR (kb-2)

ANA YANIT HAZIR: kod e30bd57f7, belge e5da3594e (16:41 UTC)

## Sonuç
- A1 (S-255-31 = A) ve C2'nin sınırı modele işlendi. C1, C3, C4'te kural değişmedi, eşleri eklendi. A2'nin dilde karşılığı yok, sayısı KARARLAR §62'de.
- 6 yeni senaryo (k50-01 … k50-06), 6 eski senaryonun elle tablosu değişti (d30, d47, k49-04 … k49-07), 7 yeni mutant (515 – 521).
- Öz test UTC ve Europe/Istanbul'da GEÇTİ: 24174/24174, çıkış 0.
- Yeni ve değişen senaryolar eski kâhinde (2b390193d) 1.070 denetimin 135'inde kırmızı. Tabana göre BEKLENMEYEN fark 0.
- Üç yerde kâhin susuyor ve yanıt bekliyor: arada para alınmışken kart geri yükleme (kullanıcı), C4 (a)'da kart Toplam'ı ve "ödenmiş taksit" sözü (baş mimar).

## Kanıt
- Kural yorumu ve elle sayılar koddan ÖNCE: 3ce3efb6f. Kod, senaryolar, mutantlar: e30bd57f7. Sonraki commit'ler yalnız belge ve kanıt.
- Öz test: kb-2-oz-utc.json, kb-2-oz-europe-istanbul.json; mutant satırları kb-2-mutant.txt (hepsi docs/kanit/2026-12-24/).
- Elle tablo ↔ model, bütün /3 senaryolar: 10.519 denetim, 0 fark (kb-2-elle.py).
- Fark (kb-2-fark.txt): 231 eski senaryo; kural 2.5.0'da 6 senaryo, 2.4.9 / 2.4.6 / 2.4.5 / 2.4.4'te 0.
- Rastgele: s1, ux18, m2, c5c, m28 × tohum 1–12 = 60 senaryo, fark 0. Üretici bu bakımın değişen sınıflarını kurmuyor; kanıt değeri yalnız "başka yer bozulmadı".

## Eski kâhinde durum (kb-2-eski-kirmizi.txt)
| Senaryo | Kırmızı | Neden |
|---|---|---|
| k50-01 | 2 | GH: fazla 200 şüpheliden düşüyordu (şüpheli 300, doğrusu 500) |
| k50-02 / -03 / -04 | 18'er | BH: sınır brüt Kalan'dan okunuyor, kart adımı SUS'a düşüyordu; BJ ve DA değer yazıyordu |
| k50-05 / -06 | 6 / 3 | üç SUS alanında değer yazılıyordu |
| k49-04, -05 / -06, -07 | 20'şer / 12'şer | SE ve SG'nin 800'ü KABUL ediliyordu |
| d47 / d30 | 4 / 2 | Z6'nın 600'ü KABUL; QS kartı SUS (SK-18) |

Zaten doğruydu (eski kâhinde yeşil): k50-01 GA, GB, GC; k50-02 … k50-04'te CA, CB, CC, CD, BA, BB, BC, BD, BE, BF, BG, BI, DB, DC; k49-04 … k49-07'de SA, SB, SC, SD, SH.

## KULLANICIYA SORULMALI
Müşterinin 900 TL borcu iki karta bölünmüş: 300 + 600. 600'lük kartı sildiniz, sonra müşteri 400 TL getirdi. Silinen kartı geri yüklüyorsunuz; borç artık 500.
- **A (öneri)** Kart geri gelsin, 400 TL iki kartın vadesi önce gelen taksitlerinden düşülmüş görünsün: kalanlar 200 + 300 = 500.
- **B** Geri yükleme alınmasın, "kart kalan borçtan büyük" desin: kart 300, faturada 200 açık.
- **C** Uç durum böyle kalsın (BİLİNEN SINIR).
Bakiye üçünde de 500. Program bugün ne yapıyor: okunmadı (yasak). Kodlanmadı, BJ carisi susuyor.

## BAŞ MİMAR KARARI GEREKİYOR
1. **A2, "vadesi en geç olan ÖDENMİŞ taksit":** üstünde ödeme olan taksit okundu → 0 / 300 / 200, gecikmiş 20.01'de 0, 20.02'de 300. Yalnız TAMAMI ödenmiş taksit okunursa 100 / 300 / 100 (100 ve 400). Öneri: ilki.
2. **C4 (a), kart Toplam'ı:** (1) önce faturanın açık kısmı (S239 = A) → Toplam 250, karttan 50, 50 avans; (2) "bağlar önce" (KS38-3 = A) → Toplam 300, Ödenen 150. KS38-3 yalnız BAĞSIZ para için soruldu, burada kart dışını BAĞLI para kapatmış. (1) S244 = C alanına düştüğü için kâhin susar.
   Bakiye 150, Kalan 150, gecikmiş 0 / 50 / 150 iki okumada da aynı; bu sayılarla karşılaştırılabilir.
3. **C3 ↔ S254 = C (eski karar geçti):** girdi "iki kartın tutarı, Kalan'ı" okunsun diyor; S254 = C: iki Mevcut Borç kartı + faturasız iadede hangi kartın küçüldüğü BİLİNEN SINIR. Yalnız bakiye 800 yazılır; elle: toplam küçülme 100, Kalan toplamı 800.
4. **C2 (e) (g):** Borçta Kalsın ile kapatılmış kartın Kalan'ı da düşülür → 600 ve 700'lük yeni kart ALINMAZ. O borç yalnız Yeniden Aç ile yeniden taksitlenir. Günlük işte istenen bu mu, bakılsın.
5. **d30 QS (SK-18):** fatura 600, alış 300, kart 600 → artık RET. SK-18'in "sınır net bakiye" önerisi girdinin sınır cümlesiyle kural oldu; kullanıcıya ayrıca sorulmamıştı.
6. **A1 (h):** önceki girdinin "C 400 → 200"ü yerine açıklar A 300, C 400 yazıldı (S25 (b), d49 B1: fazla tek borç sırasına). Bakiye 700, şüpheli 500, gecikmiş 200 aynı.
7. **A1 sınırı:** SD (fatura 1.000, iade 400, 800 tahsilat) alınır, SE (fatura 600, 800 tahsilat) alınmaz. Ayıran, faturanın iadeden önceki TUTARIDIR (girdinin "(a) – (f) değişmez" sözü).

A3'ün üç notu: çelişki görülmedi. "Yeni borç" kartının karta girmiş sayılması: çelişki yok, model zaten öyleydi.

## DOĞRULANMADI
- Programla karşılaştırma (`npm run test:kahin-cari`), tam mutasyon koşusu, geniş tohum taraması ana oturumun; koşulmadı. `kos.mjs` açılmadı: yeni işlem türü yok, ama BF ve BJ'nin `kart_sil` / `kart_geri_yukle` adımları `tarih` alanı taşıyor (eski senaryolarda yok; kâhin bu alanı kullanmaz). Sürücünün onu yok saydığı doğrulanmadı.

## DENENMEYEN
- 1.6 (c); (g)'nin "5 taksite bölünür" yarısı; S-255-32'nin Şüpheliden Çıkar yarısı (dilde tarihi yok); "Alacak Yaz / alışla kapanan" göstergeleri (anahtar yok; elle CA 100 / 50, CB 400 / 0, CC 50 / 0, CD 100 / 0).
- C4 (a) fatura vadesi dilde olmadığından iki faturanın günü yer değiştirerek; C4 (b)'nin taksite sayılan çeki bağsız çekle kuruldu.
- 0,01 TL'lik sınır denemeleri BA, BC, BH, BD'de; BB, BE, BG'de tek tutarla (100, 600, 700 / 100).

## DEĞİŞEN ANAHTARLARIN TAM LİSTESİ (eski → yeni; — = yazılmıyordu; yeni senaryolar hariç)
**d30** (QS; kart kabulü artık belli): `adim:kqs:durum` — → ret; `k1:cari:QS:{gecikmis, acikToplam}` — → 30000; `acikEsitBakiye` — → True; `k1:fatura:QSA:{acik, gosterilen, liste:gosterilen}` — → 30000; `k1:fatura:QSF:{gosterilen, liste:gosterilen}` — → 60000;
ikisinde `kartta` — → 0, `taksitte`, `liste:taksitte` — → False; `k1:{takvim, vadeTakip, projeksiyon}:cariToplam:QS` — → 30000; aynı üçünde `fatura:QSA` — → yok, `fatura:QSF` — → 30000, in.
**d47** (Z6, bakım 48'deki hâline döndü): `adim:z6t1:durum` ok → ret; `adim:z6t2:durum` — → ok; `k1:cari:Z6:bakiye` — → 100000; `gecikmis` — → 0; `k1:fatura:FZ6a:{acik, gosterilen, liste:gosterilen}` — → 100000; `k1:{takvim, vadeTakip, projeksiyon}:cariToplam:Z6` — → 0, `fatura:FZ6a`, `fatura:FZ6b` — → yok.
**k49-04 … k49-07** (dördünde aynı; -04 / -05'te k1 ve k2, -06 / -07'de k1):
- `adim:t-SE:durum`, `adim:t-SG:durum` ok → ret; `k:cari:SE:bakiye`, `k:cari:SG:bakiye` 30000 → 110000; `gecikmis` SE — → 60000, SG — → 0; `k:kasa`, `k:kasaRapor:giris` 480000 → 320000.
- `{acik, gosterilen, liste:gosterilen}`: ASE 30000 → 50000, BSE 0 → 60000, ASG 0 → 60000, BSG 30000 → 50000; `k:takvim:fatura:` ASE, ASG, BSG — → yok, BSE — → 60000, in.
- Senaryoda Değersiz denemesinin tutarı değişti (SE 500,01 / 500; SG 1.100,01 / 1.100): `d1` ret, `d2` ok beklenir. (Eski tutarlarla fark dökümünde d1 ok, d2-SE ret görünür.)

## SÜRÜCÜ İÇİN
- Yeni işlem türü ve yeni anahtar YOK. YAPIM-ASAMASI.json ve BILINEN.json'a dokunulmadı: k50-* ve değişen anahtarlar orada yok.

| Devir eşi (31.12.2026), k50-02 / -03 / -04 | Şu adımdan sonra devredilir | Devirden sonraki adımlar |
|---|---|---|
| CA (C1 (a)) | f9-CA | yok |
| BA (C2 (a)) | k2-BA | yok |
| DA (C4 (a)) | t2-DA | i-DA (11.01) |
| DB, DC (C4 (b) ve eşi) | e-DB, e-DC | x-DB (12.01), x-DC (15.01) |

Devir eşi OLMAYAN 2027 adımları: BE, BG kapatma (bugün), BF / BJ silme, tahsilat, geri yükleme (11 – 13.01).

## DERS 59 ve mutantlar
Yanlış yol tablosu KARARLAR §62'de. Ayırt ETMEYEN yerler: GH'de bakiye (yalnız şüpheli sınırı ayırır); BB tek başına (brüt okuma da RET verir, BH bunun için eklendi); CA'da 20.01 ve 20.02 gecikmişi (20.03 ayırır).

| Mutant | Yanlış kural | Yakalayan elle senaryo | İlk |
|---|---|---|---|
| 515 | fazla her durumda şüpheliden | 6 | d47 z6t1 |
| 516 | kapalı kart sınırdan düşülmez | 3 | k50-02 BE 600 KABUL |
| 517 | sınır brüt Kalan'dan | 3 | k50-02 BH 200 RET |
| 518 | "yeni borç" kartı düşülmez | 4 | d38 km14 |
| 519 / 520 / 521 | BJ / DA / XA, XB, XC'de susulmaz (SUS kuralı) | 3 / 3 / 2 | k50-02, k50-02, k50-05 |

## Okunan dosyalar
kod-kb-2-istem.txt, kahin-2-girdi.md (satır 1–24 ve 36–55; başlık listesinde §B ve §C5'in yalnız BAŞLIKLARI göründü), kb-1-girdi.md (0, 1.1, 1.2, 1.3, 1.5, 1.6), kb-1-rapor.md, yuk-yer.sh; `test/bagimsiz/cari/` içinde KARARLAR.md, model.py, oz-test.py, uretici.py, senaryolar/. Program kodu, program testleri,
öbür kâhinler, YAPIM-ASAMASI.json, BILINEN.json, iş listeleri OKUNMADI.
KURAL KAYMASI: (1) KARARLAR.md aranırken dizinin göstermediği bölümlerin satırları da ekrana geldi; hepsi kâhinin kendi belgesi. (2) `docs/devir/2.5.5-DEVAM` klasöründe yalnız "kb" geçen dosya adları listelendi.
(3) İki tarama ve elle karşılaştırma koşusu (saniyeler) `yuk-yer.sh` dışında çalıştı; öz test ve fark koşusu içinde. (4) Görev metnindeki `git -C <ana depo>` reddedildi, aynı commit'ler kendi ağacımdan `git show` ile okundu.
