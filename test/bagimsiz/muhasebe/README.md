# Muhasebe Çekirdeği + Yıl Sonu Devri — Kâhin (temiz oda modeli), DestekOfis 2.5.0

Programın kodunu GÖRMEDEN, yalnız yazılı kurallardan kurulmuş bağımsız Python modeli (CLAUDE.md KANIT KURALI 2, dersler 5, 40, 43).
Program (JavaScript) ayrı bir sürücü ajanıyla bu senaryolara karşı koşulup karşılaştırılır; **fark önce hatadır** (ders 6).

## GÜNCEL KURALLAR DİZİNİ
Okuma sırası: bu dizin → aşağıdaki güncel bölümler (Senaryo dili, Model kapsamı, Dallar, Değişmezler) → yalnız gereken bakım bölümü. "Geçerli bölüm" kuralın bugünkü metnidir; "Değiştiren / daraltan" onu sonradan değiştiren ya da genişleten satırdır
ve çelişirse O geçer. Bölüm bulma: satır numarası değil kural numarası aranır (ör. `| İ16-3 |`). Bakım bölümlerindeki "satır N" anmaları bölünmeden önceki sıraya aittir. Yeni bakım: kendi bölümünü en sona ekler ve bu dizinde değiştirdiği satırı günceller.

| Konu | Geçerli bölüm | Değiştiren / daraltan |
|---|---|---|
| Bağsız ödeme, bağ önceliği, vade sırası (TYK) | Bakım 2 R1, R2; Model kapsamı "Tek Yükümlülük Kuyruğu" | Bakım 8 U3 (hedefi sonra doğan bağ) |
| Kilitli kapanışın korunması, yazılış kilidi | Bakım 2 R3; bakım 4 Y11 – Y14 | Bakım 5 Z1 – Z4 (devir); bakım 15 İ15-6 – İ15-8; bakım 21 İ21-6 (güncel kilit); **bakım 25 İ25-1** (bağın gününden önceki son kilit günü; İ21-6'nın "kapsayınca karar (2)" cümlesi yalnız geri almada) |
| İki yönlü bakiyenin netleşmesi, Açık Faturalar görünümü | Bakım 2 R5 | Bakım 14 İ4 (şüpheli fatura); bakım 18 İ18-2; bakım 22 İ22-5 (devirli); **bakım 25 İ25-2** (Borç Yaz / Alacak Yaz da faturayı kendiliğinden kapatmaz) |
| Mahsup Et, açık sınırı | Bakım 21 İ21-7 | Bakım 22 İ22-3, İ22-4 (geri yüklenen); K-D 2 KD2-1, K-D 3 KD3-5, bakım 18 İ18-3 (devir) |
| Satıştan / alıştan iade ve kart küçülmesi | Bakım 2 R4; bakım 13 Ü1 | Bakım 15 İ15-6; bakım 16 İ16-12, İ16-13; bakım 17 İ17-1 – İ17-3; bakım 19 İ19-6 |
| **Fatura iptali (ters kayıt)** | **Bakım 23 İ23-1 – İ23-6, İ23-8, İ23-9** | Önceki iz bırakmayan iptal yalnız `yedekten: true` için; kart sonucu bakım 4 Y8, Y9 ve bakım 14 İ2, İ3 aynen; bakım 24 İ24-3 (iptal ayı mahsupluysa SUS = bilinen sınır) |
| Fatura silme | Bakım 2 R9 | Bakım 23 İ23-7; **bakım 24 İ24-2** (alışta ay = KDV İndirim Dönemi, boşsa belge ayı; İ23-7'nin susması kalktı) |
| Taksit kartı: Kartı Kapat, kapalı karta tahsilat | Bakım 2 R6; bakım 14 İ8 | K-D 3 KD3-2; bakım 23 İ23-16 (tahsilat reddi); **bakım 25 İ25-5** (kapalı kartın kalanı devirden sonra) |
| Mevcut Borcu Taksitlendir kartı | Bakım 13 Ü21; bakım 14 İ1 – İ3 | — |
| Excel kartı (KG-5), günü ve önceden ödeneni | K-D 2 KD2-4 (Kayıt Tarihi) | Bakım 8 W16'nın yerine geçti; bakım 16 İ16-10, İ16-16; bakım 17 İ17-8; bakım 19 İ19-5; bakım 14 İ9 |
| Karşılıksız evrak | Bakım 2 R20; bakım 3 T1 – T8 | Bakım 4 Y10 – Y12; bakım 5 Z1, Z2 |
| Carisiz evrak | Bakım 8 W6 – W9 | Bakım 8 Q2 (carisiz alınan evrakın karşılıksızı) |
| Şüpheli alacak (128), 120 / 128 payı | Model kapsamı "Şüpheli caride alacak satırları"; bakım 2 R14 | Bakım 4 Y1 – Y7; bakım 5 Z5 – Z7; bakım 6 X1 – X6; bakım 12 Ş13 – Ş15; bakım 13 Ü12 – Ü14, Ü20; **bakım 27 İ27-1 – İ27-5** (aynı gün Al'dan ÖNCE yazılmış faturasız nakit / havale / POS o kaydı kapatmaz; "aynı gün: al → … → alacak satırı" sırası öbür alacak satırlarında sürer); **bakım 28 İ28-1 – İ28-3** (faturaya bağlı ödeme ve eski kaydı kısmen kapatmış ödemenin artanı da; İ27-3 ve İ27-4'ün bu iki sözü kalktı), **İ28-6** (yalnız bu sürümden sonra yazılan kayıt), **İ28-7** (tutarı düzeltilip sığmayan ödemede kural kalkar); **bakım 29 İ29-3, İ29-5, İ29-10, İ29-11** (beklerken en eskiyi tutar; çıkarılan kayıt kendi borcunu döndürür; sığmayan geri yüklenen ödeme şüpheliden; borcu şüphelinin altına indiren düzeltme red) |
| **Değersiz Alacak: kısmi yazım, KDV payı** | **Bakım 23 İ23-12** | **Bakım 24 İ24-4** (Mevcut Borç kartının içindeki faturada pay 0); **bakım 29 İ29-2 – İ29-7, İ29-13** (şüpheliye alınan tutar bir borcun açığına ya da birkaç borcun toplamına tam eşitse Değersiz o borçtan, KDV payı onundur; dağılım yazılırken saklanır) |
| **Değersiz yazılmış borcun silinmesi, azaltılması, iadesi** | **Bakım 29 İ29-8, İ29-9** (`BORC_DEGERSIZ`) | — (iptal: bakım 23 `IPTAL_DEGERSIZ` aynen) |
| **Alacak Yaz'ın nedeni (611 / 770.90)** | **Bakım 23 İ23-10** | **Bakım 29 İ29-1** (taksit indirimi satırı: aynı fiş, kartın taksitlerine bağlı) |
| Gider türü ve hesabı | Bakım 2 R17; bakım 13 Ü3 | Bakım 23 İ23-11 (Diğer Giderler → 770; boş tür AÇIK SORU); **bakım 24 İ24-1** (soru kapandı: alan yazılmazsa 770; gerçekten boş tür 770.90, dilde yok) |
| Gider Ödemesi, Karşılığını Yaz | Bakım 15 İ15-1; ölçü **bakım 26 İ26-1, İ26-3** | **Bakım 25 İ25-6** (borç sırası, alınan para, iade borcu, sonradan işaretleme, cari değişimi); bakım 23 İ23-14'ün ölçüsü yerine; **bakım 26** İ25-6'nın ölçüdeki "netleşme geri alınır" sözünün ve bakım 25'in 2. sorusunun yerine: kapanmış çift açılmaz (İ26-1), deneme gün sonunda (İ26-3), S95 yalnız borcu sonradan silinen ödemede (İ26-4) ve ölçü görünümünde bütün parada (İ26-5), yıl sınırı aynı (İ26-6) |
| Ödeme Hatırlatma, Ödeme Sözü | Bakım 2 R13; bakım 8 W12, W13 | Bakım 9 P1 – P4; K-D KD7 (devir) |
| Açılış eşleştirme, "Açılış Olabilir" (KG-16) | Bakım 2 R18; bakım 8 W1 – W5 | Bakım 13 Ü16; K-D KD3 (devri durdurur) |
| Kasa açılışı ve açılıştan önceki hareket | Bakım 2 R8; bakım 3 T9 – T13 | Bakım 4 Y15 – Y18; bakım 5 Z9; bakım 6 X7 – X13; bakım 12 Ş16 |
| Geri yüklenen kaydın düzeltilmesi (cari, bağ) | Bakım 7 V1 – V10 | Bakım 8 U1, U2, U5 – U7; bakım 9 P5 – P8; bakım 10 L1 – L10; bakım 11 Ö1 – Ö9 (formdaki peşin → FATURA_DUZENLENMELI) |
| Hesapsız banka / kart hareketi, banka transferi | Bakım 12 Ş1, Ş3 – Ş9 | Bakım 13 Ü10, Ü11; bakım 14 İ5 (SUS); bakım 16 İ16-6 (devir) |
| POS valörü, tatil takvimi | Bakım 4 Y19 – Y23 | Bakım 5 Z11, Z12 |
| POS iadesi | K-D 3 KD3-1; bakım 15 İ15-9 | Bakım 18 İ18-1, İ18-5; bakım 19 İ19-1 – İ19-4; bakım 20 İ20-7 |
| KDV mahsubu (V-01) ve KDV İndirim Dönemi | Değişmez (10); bakım 13 Ü8 | Bakım 16 İ16-3; bakım 20 İ20-2; bakım 21 İ21-1, İ21-5; bakım 22 İ22-1 (mahsuptan sonraki azalış) |
| **KDV Özeti** | **Bakım 23 ("KDV Özeti" maddesi, `kdv_ozeti`)** | Bakım 13 Ü9 ve bakım 16 İ16-4'ün "rapor yok" sözü yerine |
| Devirde mahsupsuz KDV ayı | Bakım 16 İ16-1, İ16-2 | Bakım 18 İ18-6; bakım 20 İ20-1, İ20-3; bakım 21 İ21-2, İ21-3; bakım 22 İ22-1 |
| Dönem kilidi, Kilidi Aç | K-D 2 KD2-8; K-D 3 KD3-4 | Bakım 15 İ15-4 |
| Eski sürümde kilitlenmiş dönem (geçiş günü) | Bakım 8 W15; bakım 13 Ü4 – Ü7 | Bakım 13 Ü17 |
| Kural Farkı Düzeltme Fişi | Bakım 8 W18; bakım 12 Ş10 | Bakım 13 Ü15; K-D KD4, K-D 2 KD2-2, KD2-3 (devir); bakım 16 İ16-9 (öneri raporu); bakım 17 İ17-12 |
| **Kural Farkı'nın Bilanço / Gelir Tablosu'ndaki yeri** | **Bakım 23 İ23-15** | **Bakım 25 İ25-3** ("Kural Farkı Düzeltildi" bilgi satırı) |
| **Biten ayın mahsupsuz KDV'si (bilgi satırı)** | Bakım 2 (EK-2 34) | **Bakım 25 İ25-4** (ayın son günü dahil) |
| Cari türü değişikliği | K-D KD21 | Bakım 16 İ16-17; bakım 17 İ17-5 |
| Devir: açık kalemler, cari satırı, açılış | Bakım 2 R7, R10 – R12; K-D KD5, KD6, KD11 | K-D 3 KD3-12; bakım 17 İ17-7; bakım 20 İ20-5, İ20-6; bakım 22 İ22-5; **bakım 27 İ27-6, İ27-7** (Borç / Alacak Toplamı: 120 + 128, Al ve Şüpheliden Çıkar sayılmaz); **bakım 28 İ28-9** (İ27-7'nin yerine: borcunun tamamı şüphelide olan caride de yazılır; kapanmış kalem yoksa yazılmaz) |
| Devir: stok, POS, kredi, evrak, 590 / 591 | K-D KD1, KD2, KD12, KD13; K-D 3 KD3-7, KD3-8 | Bakım 16 İ16-5 – İ16-8; bakım 17 İ17-13; **bakım 24 İ24-5** (fiyatı hiç olmayan ürün); **bakım 25 İ25-7** (son bilinen birim fiyat) |
| **İkinci ve üçüncü yıl devri: geçmiş yılların kârı / zararı** | K-D KD2; EK-1 M4, EK-2 26 (R11) | **Bakım 24 İ24-6** (kural aynı; üçüncü yıl, zarar + kâr, sonucu 0 olan yıl) |
| Devir neden durdu (redler), ikinci devir | K-D 2 KD2-5, KD2-7 | Bakım 16 İ16-1; bakım 20 İ20-3; **bakım 29 İ29-12** (`DEVIR_KDV_MAHSUBU_ESKI`: eskiyen mahsubun farkı yıl içinde tümüyle kullanılmadıysa) |
| Devredilmiş yıla düzeltme, Devri Yenile, Geri Al | K-D KD10, KD23 | Bakım 16 İ16-11; bakım 23 İ23-2 (iptal, "Kod sırasında netleşen") |
| Satış / tahsilat / ödeme toplamları | K-D 3 KD3-3 | Bakım 16 İ16-16 |
| Modelde olmayan / susulan yerler | "DENENMEYEN / BİLİNEN SINIRLAR (modelin)"; her bakımın DENENMEYEN bölümü | Bakım 9 P9; bakım 12 Ş8; bakım 14 İ5 – İ7; bakım 23; bakım 24 ("zincirleme ikinci yıl devri senaryoda yok" sözü s134, s135, s233 – s238 ile geçersiz) |

## Dosyalar
| Dosya | Ne |
|---|---|
| `model.py` | Model: hesap planı (§2 + 671 / 681), olay → madde (§3), mizan, büyük defter, gelir tablosu (MSUGT, 7/A), bilanço (ters bakiye brütleştirme, hesaplanmış satırlar, Kesin Değil), dönem sonu değerleme (§5), **Tek Yükümlülük Kuyruğu** (EK-1 §1: açık kalemler, gecikmiş, hatırlatma, şüpheli kuyruğu), kapanış (Önceki Yıl Sonucu Fişleri + N-01…N-07), devir açılışları (N-09…N-13; M2/M3/M12/M13), Devri Yenile (N-14, M9), Devri Geri Al (N-15), dönem kilidi + 2.4.9 donmuş defter + Kural Farkı Düzeltme Fişi (Ç3, KG-15, M7), KDV dönem etiketi (M8, S4), şüpheli kayıtları (K3), değişmezler; bakım 12: S179 sınırı (`Gecis._s179_sinif`), S168 tek kuyruk görünümü (yalnız susma denetimi — `Dosya.kuyruk(fifo=True)`, çıktı `susmalar`); bakım 14: S200 (Mevcut Borç kartı önce elle borçlar, eksik kısım faturalardan), S210 / S211 (iptalle kapanan kart — `Kaynak.s210`), S213 (Açık Faturalar + şüpheli kalan), S220 (Kartı Kapat'ta önceden gecikmiş kalem kendi vadesinde) |
| `senaryolar_elle.py` | 121 elle doğrulanabilir senaryo (s01…s121, s93 bakım 13'te kalktı; s26 iki seçenekli; bakım 14 itibarıyla); her birinde ELLE hesaplanmış beklenenler ("elle", hesap yorumda) |
| `uretici.py` | Tohumlu rastgele üretici: bir yıl (~800 olay) + K sonrası Ocak (+ zorla S11: K'den önce alınmış evrak 20.01'de karşılıksız) + devir + devirden sonra kayıt + Devri Yenile; tohum 1, 2, 3 |
| `uret_beklenen.py` | `senaryolar/<ad>.json` (kendi kendine yeten senaryo: tanımlar + olaylar + dallar + elle) ve `senaryolar/beklenen/<ad>.json` (her dal için modelin tam çıktısı) yazar / `--denetle` |
| `test_model.py` | 223 test (bakım 14 itibarıyla): yardımcılar, olay → madde birim testleri, 110 elle senaryo (her dal + bütün değişmezler), 3 rastgele tohum (devirli = AYNI kilitli devirsiz dahil), değişmez denetçilerinin dişi, senaryo hijyeni (VUK sıra-tarih, K-14 tarihi, POS valörü iş günü ve belirsiz güne — doğrulanmamış bayram penceresi — düşmez; bakım 4'ten beri sabit resmî tatile düşebilir, model kaydırır; bakım 5'ten beri 28 Ekim yarım gün iş günü), dosya güncelliği |
| `mutasyon.py` | 330 metin mutantı (bakım 14 itibarıyla; model.py kaynağında tek kural bozulur); her biri en az bir testte KIRMIZI olmalı |

## Çalıştırma
```
python3 test/bagimsiz/muhasebe/test_model.py          # modelin kendi testleri
python3 test/bagimsiz/muhasebe/mutasyon.py            # testin dişi (çıkış 0: bütün mutantlar öldü)
python3 test/bagimsiz/muhasebe/uret_beklenen.py       # senaryo + beklenen dosyalarını yeniden yaz (model değişince)
python3 test/bagimsiz/muhasebe/uret_beklenen.py --denetle
python3 test/bagimsiz/muhasebe/uretici.py 2           # tek tohum özeti
# kanıt: node tools/kanit.mjs kos kahin8-test-utc -- python3 -I test/bagimsiz/muhasebe/test_model.py   (TZ=UTC ve TZ=Europe/Istanbul)
#        node tools/kanit.mjs kos kahin8-mutasyon -- python3 -I test/bagimsiz/muhasebe/mutasyon.py
```

## Senaryo dili (sürücü bunu programın API'sine çevirir)
Senaryo: `{ad, aciklama, kapsam[kitap satırları], defter_turu, cariler, bankalar, poslar, kartlar, krediler, urunler, olaylar[], dallar[], elle{}}`.
Tutarlar KURUŞ (100000 = 1.000,00 TL). Cari türü `musteri` → 120, `tedarikci` → 320, `diger` → 336. Alt hesap: banka `102.<banka>`, POS `108.<pos>`,
kart `309.<kart>`, kredi `300.<kredi>`; evrak `101.01/.02`, `121.01/.02`; yoldaki `108.90`; belgesiz `600.90/610.90`; Borç / Alacak Yaz `602.90/770.90`.
Her olay `{tur, tarih, …}`; `id` verilirse sonraki olaylar ona başvurur. Satış faturaları, satıştan iade faturaları (aynı seri) ve e-SMM'ler aynı yıl
içinde tarih sırasıyla girilir (VUK müteselsil sıra-tarih; `SenaryoHijyeni` denetler).

| tur | alanlar | kitap |
|---|---|---|
| kasa_acilis / banka_acilis / kart_acilis / kredi_acilis | tutar; banka / kart / kredi (banka eksi = KMH) | M-01, M-04, M-05, M-06 |
| cari_acilis | cari, yon borc/alacak, tutar, aciklama (açılış İŞARETLİ) | M-02, M-03 |
| stok_acilis | kalemler [urun, miktar, birim_maliyet (kuruş, kesir "10000/3" olabilir)] | M-07 |
| evrak_acilis | evrak, evrak_turu cek/senet, yon alinan/verilen, durum portfoy/tahsilde, tutar, cari, banka | M-08, M-09 |
| taksit_excel | cari, toplam, odenen, taksitler [vade, tutar], yukleme_ani (bakım 8, B5: içe aktarma anı, saat dilimli; K-D 2 (S-KD-3 = B): madde de Kayıt Tarihi'nde — yükleme anı YOK SAYILIR, yalnız hijyen: yükleme günü ≥ Kayıt Tarihi) | H-06, M-10, KG-5, B5, S-KD-3 |
| acilis_eslestir | tarih, satirlar [hesap, borc/alacak] (519 karşı satırı kendiliğinden) | M-11 |
| satis_faturasi | cari, M, K, T, ihracat, vade, kalemler [urun, miktar] | F-01…F-04 |
| alis_faturasi | cari, fatura_turu stok/gider, gider_turu genel/satis/finansman/demirbas/ceza/diger (bakım 23: diger = "Diğer Giderler" → 770; yazılmazsa "seçilmemiş" → 770.90) **[bakım 24 İ24-1: alan yazılmazsa "ekranda dokunulmamış" = diger → 770; tanınmayan değer → 770.90]**, M, K, T, S, indirim_ayi (KG-7; bakım 13: belge ayı … izleyen yılın Aralık'ı, dışı RED `KDV_INDIRIM_DONEMI`), kalemler [urun, miktar, M] | F-05, F-06, S-01, M14 |
| satis_iade_faturasi / alis_iade_faturasi | cari, M, K, asil_fatura, kalemler, (alış iadesinde fatura_turu); K-D 3 (KD3-10): kalemsiz iadede isteğe bağlı miktar (+ urun; yoksa asıl faturanın tek kalemli ürünü) — stoğa döner | F-07, F-08, F-09 |
| esmm / gelen_smm | cari, brut, K, S, T | F-10, F-11 |
| duzenle {kaynak, degisiklik{}} / iptal {kaynak, tarih} / sil / geri_yukle | bakım 23: faturada `tarih` (iptal günü) ZORUNLU — ters kayıt; `iptal {yedekten: true}` = eski sürümde iptal edilmiş fatura (izsiz, tarihsiz). kaydedilmiş fatura Silinenler'den geri yüklenince ETKİSİZ ("İptal Edildi"); öbür kayıtlar ve taslak etkin döner | F-14, F-15, D-03, R-04, C-03, G-7 |
| mahsup | fatura1, fatura2, tutar (madde yok) | F-16 |
| tahsilat | cari, yol nakit/havale/pos/cek/senet/kart, tutar, banka, pos+komisyon+valor (NOMİNAL; etkin = sonraki iş günü, S21), evrak, fatura (+fatura_odemesi = formdaki peşin), taksit_karti, normal_cari ("Normal Cari Hesaba İşle"; `supheliden` geriye uyum için kabul edilir, artık varsayılan) | T-01…T-04, T-10…T-13, H-04, J-03, K3 |
| odeme | cari, yol nakit/havale/kart/cek/senet/ciro, tutar, banka, kart, evrak, fatura (+fatura_odemesi = alış faturası formundaki peşin; bakım 11 S83 / S84), taksit_karti | T-05…T-09, H-05 |
| kayit_tahsilati / kasa_giris / kasa_cikis | tutar | T-14, K-01, K-02 |
| bankadan_kasaya / kasadan_bankaya | banka, tutar | K-03, K-04 |
| banka_transfer | gonderen, alici, tutar, ucret, bsmv, valor (bakım 12, S175 = C: valor bilgi — madde işlem gününde doğrudan alıcıya) | K-05, K-06, K-07 |
| banka_masraf / banka_masraf_faturali / faiz_geliri / faiz_gideri / banka_diger_gelir / banka_diger_gider | banka, tutar (+bsmv) / M, K / brut, stopaj | K-08…K-12 |
| hesapsiz_hareket / kart_borcuna_aktar | cari, yon / kart, tutar, acilistan_once (bakım 12, S179: "açılıştan önce" senaryodan değil, banka / kart açılışlarının EN GEÇ tarihinden türetilir; `acilistan_once` verilirse türetilenle aynı olmalı; hesapsız havale sınırdan sonraysa kâhin susar) | K-14, K-15 |
| pos_aktar {tahsilat} / pos_komisyon_faturasi {K, karsi komisyon/cari} / pos_iade {tahsilat, cari, tutar, komisyon_iadesi} | K-D 3 (S-SUR-1 = B, KD3-1): iade, iade edilen tahsilatın CH kalemini azaltır (fatura kendi vadesiyle açılır; ayrı kalem yok) | D-01, D-02, D-04 |
| kart_harcama / kart_borc_odeme / kart_faiz / kredi_kullan / kredi_odeme | kart, cari ya da urun+miktar, tutar / banka / anapara, faiz | D-05…D-10 |
| evrak_tahsile_ver / evrak_bankadan_geri_al / evrak_tahsil / evrak_karsiliksiz / verilen_evrak_ode / verilen_evrak_geri_al / evrak_islem_geri_al | evrak, banka, yol kasa; evrak_karsiliksiz.cari (bakım 8: carisiz açılış / form evrakında programın sorduğu cari — S48, S66) | Ç-02…Ç-12 |
| taksit_karti / taksit_kapat | cari, kaynak fatura/mevcut_borc/yeni_borc, fatura, toplam, taksitler | H-01, H-02, H-03, H-07, M1d, M1e |
| kdv_mahsup {ay} / kdv_mahsup_geri_al {ay} / fis_ters {fis} | — | V-01, R-03, M8, S4 |
| vergi_odeme / gecikme_zammi | yol, banka, tutar | V-02, V-03, V-04 |
| supheliye_al / karsilik_ayir / degersiz_yaz / supheliden_cikar | bakım 23: degersiz_yaz'da `tutar` (kısmi; yoksa kalanın tamamı) ve `kdv_payi: true` ("Bu Alacağın KDV'sini İndirim Olarak Yaz"); cari, tutar, kayit (supheliye_al olayının kimliği; yazılmazsa: karşılıkta en eski açık kayıt, değersiz / çıkarda bütün açık kayıtlar) | J-01, J-02, J-05, J-06 (J-04 kendiliğinden), K1–K7 |
| stok_giris / stok_cikis_satis / stok_musteri_iadesi / stok_tedarikci_iadesi / stok_duzeltme | urun, miktar, tutar, karsi nakit/havale/cari | S-02…S-06 |
| borc_yaz / alacak_yaz | bakım 23: alacak_yaz'da `neden` indirim ("İndirim / İskonto" → 611) / diger (yalnız müşteri; yazılmazsa diger); cari, tutar, aciklama, acilis (işaret), onay (KG-16 "Açılış Olabilir" onayı), vade | C-01, C-02, KG-16 |
| ters {hedef} | banka işlem kartı → Ters Kaydet (girildiği gün; 191 / 391 satırı kendi ayına etiketlenir, S4) | R-01, R-02 |
| donem_kilitle {tarih, kural: "2.4.9" göç senaryosu} / kural_farki_duzelt {id?} / cari_tur_degistir {cari, yeni_tur} / donem_kilidi_ac {tarih?} (K-D 2: Kilidi Aç — kilit geri, açılan dönemin donmuş satırları kalkar; tarih yoksa kilit kalkar; yeni yılda devir tabanının altına inmez) | — | Ç3, KG-15, M7, N-16, G-2 |
| hesapsiz_pos {cari, tutar} / devir_kapanisi {yol: "pos", pos?} (K-D 3 KD3-17: isteğe bağlı POS hesabı; sınır bütün hesapların en geç günü) | K-D 2 (S184 = A, S215): hesabı atanmamış POS tahsilatı — POS Devir Kapanışı gününden önceyse 519, değilse 108.00 Hesabı Atanmamış | K-14, S179, S184 |
| devir {K, secenek borc_alacak/sadece_bakiye, bugun} / devri_yenile {duzeltmeler[], bugun} / devri_geri_al | K yalnız 31 Aralık (M11); bugun verilirse K < bugun | N-01…N-15, M11 |
| rapor {ad, rapor, dosya canli/arsiv, …} | mizan {bas, son} · gelir_tablosu {bas, son} · bilanco {tarih} · buyuk_defter {hesap, bas, son, cari} · gecikmis {cari, tarih} · gecikmis_tumu {tarih} · hatirlatma {tarih} · acik_faturalar {cari, tarih} · acik_kalemler {cari, tarih} · degerleme {tarih} · yevmiye · kural_farki · kaynak_durumu {kaynak} · supheli_kayitlari {cari} · mutabakat_uyarilari {tarih} · kdv_ozeti {ay} (bakım 23: {ay, hesaplanan, indirilecek} — KDV Özeti) (bakım 4, S20) · acilis_olabilir {tarih} · defter_mutabakati_bilgi {tarih} (bakım 8, S47 / S53) · donem_toplamlari {bas, son} (K-D 3, S-UZ-1 = A) | §4, §7 |
| carisiz_evrak | evrak, evrak_turu cek / senet, yon alinan / verilen, tutar, banka (bakım 8: formdan carisiz, açılış değil) | S49 |
| acilis_onayla {kaynak, karar onay / red} · odeme_sozu {cari, tarih, soz_tarihi} | bakım 8: Açılış Olabilir onayı / reddi (S47, S51); Ödeme Sözü (S52; defter olayı değil) | KG-16, S52 |
| (her kaynak olayı) `yedekten: true` | bakım 4 (S20): kayıt geri yüklenen yedekte / eski sürüm verisinde vardı — S12 ve açılışın R8'i uygulanmaz, veri aynen | G-7 |

Çıktı anahtarları: bilanço kalemleri `I.A … II.D` (aktif), `III.A … III.I`, `V.A, V.D, V.E, V.F (Dönem Net Kârı), V.K (Geçmiş Yıllar — Kapanmamış), V.G (519)`;
ayrıca `gecmis_yillar_kar` / `gecmis_yillar_zarar` (V.K'nın 570 / 580 kısımları, M4). Gelir tablosu `A, B, C, D, BSK, E, FK, F, G, H, OK, I (671 dahil), J (681 dahil), DK, K, DNK`;
mizan satırı `hesap|cari`; tutar işareti borç +. `gecikmis` → {gecikmis, supheli, detay}; `hatirlatma` → {otomatik {cari: tutar}, supheli_etiketli [cari], elle, odeme_sozu_var {cari: tutar} ve kahin_susuyor [{cari, neden}] (bakım 8; yalnız doluysa)};
`buyuk_defter` → ayrıca satir_sayisi. Bakım 12: kök `susmalar` (yalnız doluysa) — [{kural: S168, kaynak, cari, tarih, dosya, pay_m13, pay_tek_kuyruk}]: kâhin listelenen carinin 120 / 128 ayrımında susar (README bakım 12 Ş14); bakım 13: ayrıca [{kural: S192, rapor, cari, tarih, dosya}] — o carinin o kalem raporu karşılaştırılmaz (Ü14). Devir raporu: arsiv_kapanis, yeni_acilis, kapanis {N01 {K yılı}, onceki_yil {Y: {SMM, R}}, R, DSS, sonuc},
acilis {acik_kalemler [cari, k, tur, kalan, vade, belge_tarihi], cariler {bakiye, acilis (= net kalan satırı)}, ekstre {Borç Toplamı, Alacak Toplamı |
Devir Bakiyesi, acik_kalemler, satirlar [tarih, aciklama, borc, alacak, vade, bakiye]}, ekstre_cariler, kartlar {acik_taksitler}, supheli {tutar, kalemler},
stok, eksi_stok, N13 (191 / 391 "hesap@dönem")}, degismezler; Devri Yenile ayrıca fark, gecikmis_degisen {cari: {once, sonra}}, bag_degisen {kayıt: {once, sonra}}, uyarilar.
Kesin Değil kodları: `TAMAMLANMAMIS_ACILIS, SATISLARIN_MALIYETI_TAHMINI, SATISLARIN_MALIYETI_HESAPLANMADI, EKSI_KASA, EKSI_STOK, TERS_BAKIYE:<hesap>,
BORCLU_360, KAPANMAMIS_ONCEKI_YIL, KURAL_DEGISIKLIGI_FARKI, SINIFLANDIRILMAMIS_TAHSILAT, BILGI_AMACLI, AKTIF_PASIF_FARKI, KDV_MAHSUBU_GUNCEL_DEGIL:<ay>,
ARALIK_KDV_MAHSUBU_YAPILMAMIS, ACILIS_OLABILIR_ONAY_BEKLIYOR` (bakım 8, S47). Red kodları (program 4xx): (bakım 23) `IPTAL_KDV_MAHSUPLU, IPTAL_IADELI, IPTAL_DEGERSIZ, FATURA_SIL_IPTAL_EDILMIS, FATURA_SIL_KDV_MAHSUPLU, KART_KAPALI, DEGERSIZ_FAZLA`; `KILITLI_DONEM, KASA_ACILIS_TEKRAR, KASA_ACILIS_SONRA, KASA_ACILIS_ONCE (bakım 3, S12), SUPHELI_FAZLA, KARSILIK_FAZLA,
SUPHELI_YOK, SUPHELI_NORMAL_ASIM, EVRAK_DURUMU, KDV_MAHSUP_TEKRAR, KDV_MAHSUP_BOS, ZATEN_TERS, ESLESTIRME_HESAP, ESLESTIRME_TERS, KG15_B_DUZELTILMEZ,
KURAL_FARKI_YOK, DEVIR_YENILE_CAKISMA, DEVIR_K_31_ARALIK, DEVIR_K_GELECEK, (K-D) DEVIR_ACILIS_OLABILIR, DEVIR_KURAL_FARKI, DEVIR_TABANI, (K-D 2; devir reddi `nedenler` kümesiyle) DEVIR_YIL_DEVREDILDI,
DEVIR_SONRAKI_YIL_DEVREDILDI, DEVIR_KURAL_FARKI_ALT_DEFTER, DEVIR_KURAL_FARKI_YENI_YIL, (K-D 3) KILIDI_AC_DUZELTME_FISI, FATURA_SIL_TAHSILATLI_KART (bakım 2), BAG_KALDIRILMALI (bakım 7, S45; bakım 8 S57 olağan kayıtta da), KURAL_FARKI_ALT_DEFTER (bakım 8, B14), KDV_INDIRIM_DONEMI (bakım 13, KG-7 dönem sınırı), FATURA_DUZENLENMELI (bakım 10, S80; "faturayı düzenleyin"; bakım 11: S83 ödeme yönü, S84 peşinin bağı)` (SUPHELI_NORMAL_ASIM bakım 10'dan beri olağan düzeltmede de — S81; bakım 11'den beri Normal Cari kaydın yalnız tutar / tarih düzeltmesinde ve geri yüklenmiş kayıtta yalnız cari / tutar düzeltmesinde de — S85; SUPHELI_TAHSILAT_FAZLA kalktı: K3'te aşan
kısım 120'ye).

## Model kapsamı
Kural kitabı §3'te 129 olay satırı; 127'si modelde (olay ya da "madde yok" kuralı olarak) ve en az bir testte geçiyor. Modellenmeyen: F-17 (Müşteri Fişi
Olarak Bırak — defter etkisi yok, olay gerekmez), S-08 (aynı mal için stok girişi + alış faturası — bağlama kuralı, arayüz düzeyi).

### Tek Yükümlülük Kuyruğu (EK-1 §1; S1, S2, S3 A)
Her cari için CH hareketleri (128 hariç) kalemlere çevrilir; vade yoksa vade = belge / işlem günü (S1 A). Olaylar tarih → sınıf → gün sırası → giriş sırasıyla işlenir:
bağ (Kapatılacak Fatura, iade → asıl fatura, Mahsup Et, kart tahsilatı) hedefini ÖNCE kapatır, hedefin bağsız kapanmış kısmı geri alınır; bağsız alacak / borç
o anda açık karşı kalemlere vadesi ilk gelenden (eşitse belge tarihi, sonra giriş sırası; S2 A) uygulanır. Taksit kartı alttaki kalemi tüketir, kuyruğa yalnız
taksitler girer (M1e); Kartı Kapat kalanı kapatma tarihli tek kalem (M1d); karşılıksız evrak ayrı borç kalemi (M1c); J-01 açık borçları vade sırasıyla
şüpheli kuyruğuna taşır, J-06 kendi vadeleriyle döndürür (M13). gecikmiş(t) = Σ açık borç kalemi (vade < t; M1f). Otomatik Ödeme Hatırlatma = gecikmiş > 0;
şüpheli tutarı olan cari "Şüpheli alacağı var" etiketiyle ayrı listelenir (S3 A).

### Şüpheli caride alacak satırları (2.3.0 kabul §1 K3; plan §3.11b/2)
Şüpheli kaydı açık müşteride, kayıt tarihinden sonra (aynı gün: al → karşılık → değersiz → alacak satırı → çıkar) gelen alacak satırı (tahsilat — her yol,
alınan evrak dahil; Alacak Yaz; satıştan iade; taksit tahsilatı) ÖNCE şüpheliden düşer (A 128, en eski kayıt önce; aşan A 120). 120'de kalanlar: "Normal Cari
Hesaba İşle", satış faturasının peşini, Kapatılacak Fatura bağlı tahsilat (SINIR: açık kayıt varken 120 bakiyesini aşamaz → SUPHELI_NORMAL_ASIM); taksit
tahsilatı yalnız kart açılış tarihi ≤ kayıt tarihi olan kayıtlardan düşer (Mevcut Borcu Taksitlendir kartı her zaman düşer). Karşılık kayıt başına; K6 (karşılık ≤ kalan → 644).
Bakım 4 (S14 A): faturaya BAĞLI çek / senet bağlı faturanın durduğu hesaptan düşer — faturanın şüpheli kuyruğundaki kısmı 128'den (o kalemi taşıyan kayıttan), kalanı 120; sınır
yalnız 120'ye kalan kısma (README Y1–Y7). Bakım 5 (S25 A): nakit / havale / POS da aynı; kısmen aktarılmış faturada ÖNCE şüpheli kısım; faturanın açık kısmını aşan fazla carinin
bağsız alacağı (120, sınırsız); Kredi Kartına İade ile bağlı tahsilatta kâhin susar (README Z5–Z8). Bakım 6 (S39 A): faturaya bağlı Kredi Kartına İade (T-11) de
S14 / S25 ile aynı — susma kalktı (README X1–X6). Bakım 12 (S181 = B): 120'ye düşen kısım = tutar − 128 payı — faturanın açık kısmını aşan FAZLA da sınıra girer (S25 (b)'nin "sınırsız"ı
kalktı); S168 = B: pay kâhinin TYK'sinden (M13), kararın örneğindeki tek kuyruk görünümü ayrışırsa kâhin susar (README Ş13–Ş15).

## Dallar
Varsayılan bütün maddeler A (ürün sahibi 05.11.2026 17:16 ve 18:55). **B dalları GEÇERSİZ (kullanıcı A seçti)**: ucuz oldukları için duruyor, kanıt sayılmaz.
| Madde | A (varsayılan) | Öbür dal (geçersiz) |
|---|---|---|
| B1 | vadesi geçmiş fatura kalanı gecikmiş (taksitli faturada yalnız taksit) | B: fatura hariç — geçersiz (kullanıcı A seçti) |
| KG-2 | belgesiz gelir 600.90 / 610.90, KDV ayrılmaz | B: iç yüzde KDV — geçersiz (kullanıcı A seçti) |
| KG-3 | ONAYLANAN metin: kayıt tahsilatı 336.90 (gelir değil, Kesin Değil), carisiz Kasa girişi 649.90 | KITAP: kitabın §9 A'sı (ikisi 649.90) — geçersiz; B: ikisi 336.90 — geçersiz. (Eski "SORU" etiketi kalktı; onaylanan metin artık A.) |
| KG-5 | Excel kartı açılış alacağı B CH (T−P) / A 519 | B: yeni satış — geçersiz (kullanıcı A seçti) |
| KG-6 | POS komisyonu satış (çekim) günü, 653 | B: valör günü — geçersiz (kullanıcı A seçti) |
| KG-7 | alış faturasında "KDV İndirim Dönemi" alanı | B: hep belge ayı — geçersiz (kullanıcı A seçti) |
| KG-9 | eksi miktarlı ürün 0 değer + Kesin Değil (miktar eksi dahil devreder, M5) | B: eksi değer — geçersiz (kullanıcı A seçti) |
| KG-11 | satışların maliyeti "Tahmini" — Gelir Tablosu ve Bilanço birlikte | B: "Hesaplanmadı" — geçersiz (kullanıcı A seçti) |
| KG-12 | önceki yıllar yıl yıl, K tarihli Önceki Yıl Sonucu Fişi, 570 / 580 brüt (M4) | B: hepsi 590 / 591 — geçersiz (kullanıcı A seçti) |
| KG-15 | ilk açık güne "Kural Farkı Düzeltme Fişi" (aynı mali yıl: eski hesabın tersi; önceki mali yıl: 671 / 681 — M7) | B: yalnız "Kural Değişikliği Farkı" — geçersiz (kullanıcı A seçti) |
| KG-16 | açıklaması "Açılış" ama işaretsiz kayıt "Açılış Olabilir" listesine; onaylanırsa 519 | B: sessizce 602.90 / 770.90 — geçersiz (kullanıcı A seçti) |
S1–S5 (EK-1 §5) yalnız A olarak kuruldu (B dalı yok). Tek dallı (kitapta öneri / sorulmaz): KG-1 519, KG-4 A, KG-8 A (191), KG-10 A, KG-13 A (vergi karşılığı yok),
KG-14 A (198), KG-17 A (M3), KG-18 A, KG-19 C (kullanıcı kararı S175; kitaptan sapma — BİLİNEN SINIR, 2.5.1'de A'ya geçilebilir; bakım 12 Ş1), KG-20 A (yalnız valörden önce), KG-21 A (659), KG-22 A, KG-23 A, KG-24 A (601), KG-25 A (336); POS komisyonu 653 (760 geçişi 2.5.1, çekirdek §13).
Eski "seçim değişti" maddeleri (EK-1 §0 / §6): M2 (devirde her açık kalem — fatura dışı da — kendi vadesiyle; önceki model net satırı vadesiz taşıyordu), M3 (defterde cari
başına tek net satır; önceki model açık kalem başına ayrı N-10 maddesi yazıyordu), M4 (önceki yıl sonucu K tarihli; önceki model o yılın 31.12'sine değerleme yazıyordu),
M5 (miktar eksi dahil; model zaten öyleydi, değişmez eklendi), M7 (önceki mali yılda 671 / 681), M11 (yıl ortası K reddedilir; önceki model izin veriyordu), M12, M13, S1–S5.

## Değişmezler (her senaryoda, her dalda koşar)
Her madde dengeli ve > 0 · mizan Σ borç = Σ alacak, Σ bakiye = 0 · Aktif = Pasif (tutmazsa fark + Kesin Değil, denkleştirme yok) · Gelir Tablosu
(1 Ocak → t) Dönem Net Kârı = Bilanço hesaplanmış Dönem Net Kârı (kapanmış dosyada = N-07'nin 590/591 tutarı) · modül bakiyeleri (kasa, banka, kart, kredi,
POS bekleyen, yoldaki, cari = CH + 128, evrak portföyü) = defter · büyük defter = mizan (ana hesap).
EK-1 §4 (bakım): (1)–(3) `tyk` — her cari, t ve yılın her ayının 15'inde: 0 ≤ gecikmiş ≤ max(0, CH); Σ açık borç − Σ açık alacak = CH; iki taraf birden açık
değil; şüpheli kuyruğu = 128; hatırlatma = gecikmiş · (8) `tahmini_aylik_toplam` — kapanmamış yılda aylık tahmini SMM toplamı = yıllık · (9)
`kural_farki_yeni_kural` — Kural Farkı Fişi'nden sonra 1–5 sınıfı (59x hariç) = yeni kuralla baştan türetilmiş defter · (10) `kdv_mahsup` — her mahsuptan
hemen sonra dönemi o ay olan 191 ve 391 = 0 (S4 A net hareket) · bakım 12 (S127 = A): `s127_tek_yazim` — Excel kartının maddeleri ya hep donmuş defterden ya hep güncel türetmeden.
Devirde ayrıca: arşivde 6 / 7 sınıfı 0 ve 153 = DSS · her bilanço hesabı (alt hesap ve cari boyutuyla) arşiv K kapanışı = yeni yıl K+1 açılışı · yeni yıl 519 =
arşiv 519 · devir maddeleri 6 / 7'ye dokunmaz · modül bakiyeleri iki dosyada eşit · arşiv ≤ K + yeni yıl > K hareket sayısı = devir öncesi · (4) `m2_gecikmis_ayni`
— her cari ve K+1, açık kalem vadeleri (ve ertesi günleri), son gün için gecikmiş ve açık borç (vade, kalan) listesi devirli = devirsiz (Devri Yenile'de devirsiz
dosya arşiv + yeni yılın kendi kayıtlarından kurulur) · (5) `m3_tek_satir` · (6) `m4_m6_kapanis` — N-07 = devir öncesi hesaplanmış Dönem Net Kârı; Önceki Yıl Sonucu
Fişlerinin 570 / 580'i = devir öncesi bilançonun geçmiş yıllar kâr / zarar kısımları; tahmini SMM (1 Ocak → K) = N-01 · (7) `m5_miktar` · (12) `m12_k_oncesi_satir`
· (13) `m13_ayri` — CH kalemleri (+ kart taksitleri) = CH K bakiyesi, şüpheli kalemleri = 128. (11) M11 olay anında red.
Rastgele tohumlarda ek: devirden önceki canlı Gelir Tablosu (tahmini) = arşivin Gelir Tablosu (kesin); devir öncesi bilanço aktifi = arşiv bilançosu aktifi;
**devir şirketin durumunu değiştirmez** — aynı olaylar devirsiz koşulunca son bilanço aktifi, 1–4 sınıfı bakiyeleri (153 defter değeri hariç) ve her carinin
gecikmiş tutarı (iki tarihte) aynı.

## DENENMEYEN / BİLİNEN SINIRLAR (modelin)
- Programla karşılaştırma (sürücü ayrı ajan). Kod hiç okunmadığı için alan adları / uç noktalar sürücüde eşlenir.
- B dallarının elle değerleri kısmi ve geçersiz; KG-13 B, KG-18 B, KG-19 B, KG-20 (valörden sonra), KG-24 B kurulmadı; S1–S5'in B dalları kurulmadı.
- 2.4.9 donmuş defterinin gerçek 2.4.9 çıktısıyla aynılığı (model 2.4.9'u plan cümlelerinden kurar; 2.4.9'da şüpheli K3 dahil; fark testi eski sürümün gerçek koduyla yapılmalı — ders 17).
- Dosya düzeyi devir mekanizması (kopyada üret + takas, bakım kipi, kalıcı devir yedeği, şema kapısı, arşiv kaydı), e-Belge numara tabanı ve sıra-tarih reddinin
  kendisi (model numara tutmaz; yalnız senaryo hijyeni), gelen kutusu, WhatsApp gönderimi, iki şirket, yetki, Defter Türü ekranı, hacim bütçesi — modelde dosya / süreç yok.
- Zincirleme ikinci yıl devri ve "yalnız EN SON arşiv yenilenir" kuralı senaryoda yok; arşivlenmiş yıldaki kural farkının yeni yıla taşınması (M7 son cümlesi) senaryoda yok.
- Devri Geri Al'ın kesim sonrası kayıtları taşıması 2.5.1 (model: devirden sonraki kayıtlar kaybolur, s29 BİLİNEN SINIR olarak gösterir).
- M8: KDV İndirim Dönemi üst sınırı (KDVK 29/3), M14: KDVK 30 indirilemeyecek KDV, VUK 313 haddi — modellenmedi.
- POS valörü: bakım 4'ten beri MODEL kaydırır (hafta sonu + 2429 tam gün resmî tatil → sonraki iş günü, S21); bakım 5'ten beri yarım gün (28 Ekim) İŞ GÜNÜ (S27); dinî bayram
  pencereleri (arife dahil) belirsiz (kâhin susar; bayram tarihleri resmî kaynaktan DOĞRULANMADI — README Z12); banka transfer valörü kaydırılmaz.
- K3: kabul §2 C / F / G / I–Y satırlarının çoğu (süreç, yetki, istek kimliği, eski sürüm) modelde yok; şüpheli caride borç satırları (ödeme / H-05) K3'e girmez.
- F-17, S-08 modellenmedi (yukarıda).

# BAKIM GEÇMİŞİ
Zaman sırasıyla; hiçbir cümle değiştirilmedi (bakım 23'te yalnız yeri değişti). Bir kuralın bugünkü hâli için önce yukarıdaki GÜNCEL KURALLAR DİZİNİ okunur.

## Kaynaklar (yalnız bunlar okundu)
- `docs/erp/MUHASEBELESTIRME-KURAL-KITABI.md` — ANA KAYNAK (§1 genel kurallar, §2 hesap planı, §3 olay → madde tabloları, §4–§8, §9 KG).
- `docs/erp/MUHASEBELESTIRME-KURAL-KITABI-EK-1.md` (BAKIM 05.11.2026) — §1 Tek Yükümlülük Kuyruğu, M1–M14 öneri (A), §3 E1–E10, §4 13 değişmez.
- `docs/erp/MUHASEBE-CEKIRDEGI-PLANI.md` (§6 Ç5, §7 Ç6, §13, §14), `docs/devir/DEVIR-PLANI.md` (§0, §1, §4, §11, G2, G3, G7, G13, G14),
  `docs/2.5.0-IS-LISTESI.md` (yalnız A, C, D; E okunmadı), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md`, CLAUDE.md.
- Ürün sahibinin kararları (iş listesi D): 05.11 17:16 "hepsi A" (11 para kuralı) ve 05.11 ~18:55 S1–S5 HEPSİ A. KG-3 için kullanıcıya gösterilip
  onaylanan metin AYNEN: "KG-3 kayıt (dosya) tahsilatı gelir değil → 'Sınıflandırılmamış Tahsilatlar' (carisiz Kasa girişi 649'da kalır)".
- Ana oturumun 05.11 ~19:50 ek maddeleri (yalnız önceden yazılmış karar metinleri): `docs/2.3.0-SUPHELI-KABUL.md` §1 K1–K7 ve §2 (kaynağı
  `docs/BANKA-MODULU-PLAN.md` §3.11b), `docs/BANKA-MODULU-PLAN.md` POS valör örnekleri, `docs/GECMIS-KARARLAR.md` "Fatura listesinde SİLME"
  kararı (2.0.17) ve "NUMARA" sıra-tarih kuralı; kitap M-01 / G-7 / R-04.
- Biçim örneği: `test/bagimsiz/ebelge/test_model.py`, `mutasyon.py` (ilk kurulumda). `server/`, `client/`, `tools/` (yalnız `tools/kanit.mjs`
  ÇALIŞTIRILDI), `bulut/`, `packaging/`, öteki `test/` klasörleri (sürücü klasörü `test/bagimsiz/muhasebe-surucu/` ve tutar kâhini dahil),
  `docs/kanit/` (kendi kanıtları dışında) ve git geçmişi OKUNMADI.

## Elle beklenenlerin yazılış sırası (bakım)
- 4315f513: s40–s51 ve s04 / s11 / s22 / s25 / s26 / s27 / s32 güncellemeleri model DEĞİŞTİRİLMEDEN ÖNCE yazıldı ve commit'lendi. Model değiştikten sonra
  ilk koşuda bu değerlerin HİÇBİRİ değişmedi (tek kırmızı, modelin kendi M5 değişmez denetçisindeki hataydı — devir açılışını yeni yılın 1 Ocak hareketleriyle
  karıştırıyordu; düzeltildi, senaryo değeri değil).
- b7fd9e54: ana oturumun ek maddeleri için s52 (K3), s53 (kasa açılışı düzeltmesi, silinen faturanın geri yüklenmesi) ve s11 / s41 / s42 / s46 düzeltmeleri bu
  kurallar modele girmeden ÖNCE yazıldı; ilk koşuda değişmedi. s41'in C3 bölümü (giriş sırası ≠ belge tarihi denemesi) VUK sıra-tarih kuralı yüzünden satış faturası
  yerine seri dışı Borç Yaz ile yeniden kuruldu (elle, aynı hesap); s42'de tahsilata "Normal Cari Hesaba İşle" eklendi (K3 öncesi niyet aynen).
- Sonradan elle eklenen iki birim testi: `test_K3_kabul_E_iki_kayit_en_eskisi_once` (sayılar `docs/2.3.0-SUPHELI-KABUL.md` §2 E'den, plandan önceden yazılmış) ve
  `test_TYK_bag_hedefin_bagsiz_kapanisini_geri_alir` (ilk mutasyon koşusunda N25 sağ kaldı — "bağlar önce" ikinci geçişi hiçbir senaryoda sınanmıyordu;
  beklenen KARAR GEREKİYOR 24'teki okumadan elle). İlk koşuda M54 da sağ kaldı: Excel kartının önceden ödeneni artık modül sayacında değil kuyrukta
  (`kart_ac`) düşülüyor; mutant kuralın yeni yerine taşındı.
- s07'deki kilitli tarihli satış faturası (F5) seri dışı Borç Yaz yapıldı (red kodu VUK sıra-tarihiyle karışmasın); beklenen aynı.
- Kâhin bakımı 2 — 9ab25cd5: s54–s62, değişen eski beklentiler ve yeni birim testleri model DEĞİŞTİRİLMEDEN ÖNCE commit'lendi; eski modelle 114 testten 27'si beklenen
  nedenle kırmızı (`docs/kanit/2026-11-05/kahin2-eski-model-kirmizi.*`). Model değiştikten sonra bir elle değer YANLIŞ çıktı ve elle yeniden hesaplandı: s22
  `mz_arsiv/satirlar/770.90/borc` 0 → 10000 ve `770/borc` 70000 → 60000 (Aralık kasa çıkışı 10000 belgesiz çıkıştır, 770.90'da kalır; ilk hesapta unutulmuştu).
  Öteki yeni değerlerin hiçbiri değişmedi.

## Üretici düzeltmeleri (ana oturum 05.11 ~19:50, K1–K5)
- K1: KDV, tevkifat (5/10, 2/10) ve stopaj tutarı kuruşa YARIM YUKARI (kitap G-1; GİB / UBL-TR satır yuvarlaması) — önce aşağı yuvarlıyordu. Tutar kâhini OKUNMADI
  (bağımsızlık sınırı); kural kitabın G-1'inden.
- K2: satıştan iade asıl faturanın KDV oranıyla (F-09); tevkifatlı fatura iadesi üretilmez.
- K3: POS valörü hafta sonuna düşerse sonraki iş günü (BANKA-MODULU-PLAN POS örnekleri); resmî tatil takvimi YOK.
- K4: s11'de "Hesapsız (Açılıştan Önce)" hareketi banka açılışından önceye alındı (cari açılışıyla birlikte 2025 Aralık).
- K5: Devri Yenile'nin geç gelen Aralık satış faturası K (31.12) tarihli — serinin son tarihinden önce olamaz.

## KARAR GEREKİYOR (kâhinde kesinleştirilmedi; model seçimi yanında — "ÇÖZÜLDÜ" olanlar karar metninden)
1. ~~KG-3 tanım çelişkisi~~ ÇÖZÜLDÜ (onaylanan metin A; EK-2 37: 649.90).
2. ~~B1 ayrıntısı~~ ÇÖZÜLDÜ (EK-1 §1, S1, S2, M1a–M1f).
3. ~~Devirde cari açılış satırının vadesi~~ ÇÖZÜLDÜ (M2).
4. ~~KG-17 net tek madde~~ ÇÖZÜLDÜ (M3).
5. ~~KG-12 önceki yıl değerlemesinin tarihi~~ ÇÖZÜLDÜ (M4).
6. ~~570 / 580 dağıtımı~~ ÇÖZÜLDÜ (M4: yıl yıl brüt).
7. ~~KG-12 B~~ geçersiz (kullanıcı A seçti).
8. ~~KG-9 A sonraki yıl~~ ÇÖZÜLDÜ (M5).
9. ~~KG-11 A ara tarih~~ ÇÖZÜLDÜ (M6; model zaten [1 Ocak, t]).
10. ~~KG-15 A sınıf / hesap~~ ÇÖZÜLDÜ (M7).
11. ~~KG-7 A devirde~~ ÇÖZÜLDÜ (M8 dönem etiketi; S4 net hareket).
12. ~~N-09 "taksit"~~ ÇÖZÜLDÜ (M3 + kart taksitleri cari modülünde).
13. ~~Devri Yenile çakışması~~ ÇÖZÜLDÜ (M9).
14. ~~F-15 bağlı ödemeler~~ ÇÖZÜLDÜ (S5).
15. ~~J-01 ve açık kalem~~ ÇÖZÜLDÜ (M13).
16. POS komisyonu hesabı: 653 (760 geçişi 2.5.1, çekirdek §13) — sürer.
17. D-04 valörden sonra komisyon iadesi — model desteklemez (sürer).
18. ~~Yıl ortası K~~ ÇÖZÜLDÜ (M11).
19. ~~F-06 gider türü~~ ÇÖZÜLDÜ (M14 + EK-2 38 / E17: boş → 770, eşlemede olmayan değer → 770.90).
20. ~~KG-2 B~~ geçersiz.
21. ~~Ekstre~~ ÇÖZÜLDÜ (M12).
22. Kesin Değil metinleri programın; model kod kullanır — sürücü eşlemesi gerekir (sürer).
23. ~~TYK okuması~~ ÇÖZÜLDÜ — karar (1) = A (kendi tarihinde; bakım 2 R1). Eski not: EK-1 §1 adım 4 "bağsız alacak kalemleri havuzlanır … Sonuç: açık borç kümesi, sıralı listenin SONUNDAKİ kalemlerdir" (HAVUZ: as-of-t, ödemeden
    sonra girilen ve vadesi daha önce gelen borç da ödemeyi "alır") ile M2'nin değişmezi "her t ≥ K+1 için gecikmiş devirli = devirsiz" ve S2'nin sorusu ("bağlamadan yapılan
    ödeme önce hangi borcunu kapatsın") iki okumaya izin veriyor. Model ANINDA okuması: ödeme girildiği anda açık olan borçlara S2 sırasıyla (M2 değişmezini her durumda
    yalnız bu okuma sağlıyor — havuz okumasında K'den önceki ödeme K sonrası erken vadeli borca kayabilir). Fark örneği s41 C2: F6 (01.03, vade 30.06), ödeme 01.04 40.000,
    F7 (10.05, vadesiz) → ANINDA: 11.05'te gecikmiş 40.000; HAVUZ: 0 (ödeme F7'ye kayar, F6 açık ama vadesi gelmemiş). Kullanıcıya / baş mimara (para + "kime hatırlatma"; ders 43).
24. ~~"Bağlar önce"~~ ÇÖZÜLDÜ — karar (2) = A (bakım 2 R2: serbest kalan kendi tarihinde; yeniden oynatma). Eski not: bağ (Mahsup Et, Kapatılacak Fatura, iade, kart tahsilatı) hedefi daha önce bağsız bir kalemle kapanmışsa model o bağsız
    kapanışı geri alır (serbest kalan kalem yeniden dağıtılır; s39 Mahsup Et). Metin bunu açıkça yazmıyor; §1 adım 3'ten türetildi.
25. ~~M4 aynı gün sırası~~ ÇÖZÜLDÜ — EK-2 25 / E13 (bakım 2 R10: sınıf 4 "önceki yıl sonucu").
26. ~~570.Y / 580.Y~~ ÇÖZÜLDÜ — EK-2 26 (bakım 2 R11).
27. ~~Devir net kalan satırı~~ ÇÖZÜLDÜ — EK-2 27 KABUL + değişmez `m27_net_satir` (bakım 2 R12).
28. ~~Değişmez (4)'ün sınırı~~ ÇÖZÜLDÜ — karar (3) = A (bakım 2 R3: kilitli kapanış geri alınmaz; devirsiz eş aynı kilitle; M2 istisnasız). Eski not: K sonrası bir bağ, K'de bağsız kapanmış ≤K kaleme yönelirse devirsiz dosyada geri alma yapılır, devirli dosyada G2
    "arşiv başvurusu" ile bağsız kalır. Alacak yönlü bağda (tahsilat → fatura) borç tarafı iki dosyada eşit kalır (serbest kalan = bağsız kalan tutar); borç yönlü bağda
    (alış faturasına bağlı ödeme, K sonrası Mahsup Et) açık borç kalemlerinin vadesi ayrışabilir. Rastgele 3 tohumda görülmedi; elle senaryo yok.
29. ~~S3 kapsamı~~ ÇÖZÜLDÜ — S7 = A (kullanıcı 21:08; bakım 2 R13: cari bazında).
30. ~~K3 + TYK birleşimi~~ ÇÖZÜLDÜ — EK-2 30 KABUL (E23). Eski not: şüpheliden düşen tahsilat CH kuyruğuna girmez → Mevcut Borcu Taksitlendir kartının taksit tahsilatı şüpheliden düşünce kartın CH'deki
    taksiti açık kalır ve gecikmiş olur (s52 C3: 3.000). İki karar metninin (plan §3.11b/2 (c), EK-1 M1e) birleşimi; açıkça yazılmamış.
31. ~~K3 olay dili~~ ÇÖZÜLDÜ — EK-2 31 (bakım 2 R14: kayıt zorunlu). Eski not: karşılık / değersiz / çıkar için kayıt verilmezse model: karşılıkta en eski (karşılık yeri olan) açık kayıt, değersiz ve çıkarda carinin bütün
    açık kayıtları. "Hesapsız (Açılıştan Önce)" tahsilatı ve Kredi Kartına İade (T-11) de "tahsilat" sayıldı (şüpheliden düşer); "kapatılan kartın vazgeçilen kalanı"
    KG-23 A'da madde üretmediği için uygulanmadı.
32. ~~Kart alttaki borçtan büyükse~~ ÇÖZÜLDÜ — EK-2B 32 (a) + karar (4) (bakım 2 R4: kart küçülür, kart_fark yok).
33. ~~Kasa açılışını sonraya düzeltme~~ ÇÖZÜLDÜ — EK-2B 33 (bakım 2 R8: ret).
34. ~~Kesin Değil "Aralık KDV…"~~ ÇÖZÜLDÜ — EK-2 34 (bakım 2 R15: "Önceki Yıl KDV Mahsubu Yapılmamış" + ay).
35. ~~Silinen faturaya bağlı taksit kartı~~ ÇÖZÜLDÜ — EK-2B 35 (bakım 2 R9).

## Kâhin bakımı 2 (05.11.2026, kodu görmeyen ajan; EK-2 / EK-2B + kullanıcı kararları 05.11 21:08 ve 21:30)

### Kaynaklar ve bağımsızlık
- Okunan: `CLAUDE.md`, `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md`, bu klasörün tamamı, `docs/erp/MUHASEBELESTIRME-KURAL-KITABI.md`, `…-EK-1.md`, `…-EK-2.md`,
  `…-EK-2B.md`, `docs/erp/MUHASEBE-CEKIRDEGI-PLANI.md`, `docs/devir/DEVIR-PLANI.md` (G, §0, §1, §4, §11, G14), `docs/2.5.0-IS-LISTESI.md` satır 1–80 ve 129–201 (A, C, D).
- Kural sırası: kullanıcı kararları (iş listesi D, 21:08 S7 / S8 ve 21:30 (1)–(7), AYNEN) → EK-2B (23, 24, 28, 32, 33, 35, K-2, K-3) → EK-2'nin geçerli maddeleri
  (25, 26, 27, 29, 30, 31, 34, 36–40, K-1, E11–E25, §4'ün 15 değişmezi). EK-2'nin 23 / 24 / 28 / 32 / 33 / 35 / K-2 / K-3 metinleri ve onlardan türeyen E11, E12, E18, E20, E24,
  E25 ile §4 (2), (3), (7), (8), (9) değişmezleri EK-2B ve kullanıcı kararlarıyla ÇELİŞTİĞİ yerde EK-2B / karar uygulandı (aşağıda her biri yazılı).
- `server/`, `client/`, `tools/` (yalnız `tools/kanit.mjs kos` ÇALIŞTIRILDI), `bulut/`, `docs/kanit/` (kendi kanıtları dışında), öteki `test/` klasörleri (sürücü dahil), git geçmişi /
  farkı OKUNMADI. Program çalıştırılmadı. Tam okuma / arama listesi ajan raporunda.

### Kural başına yorum (önce yorum, sonra kod)
| # | Kural (kaynak) | Kâhin yorumu | Senaryo / test | Mutant |
|---|---|---|---|---|
| R1 | 23 = A (karar (1); EK-2B 23): bağsız ödeme KENDİ TARİHİNDE (o gün dahil) açık borçlara S2 sırasıyla; sonradan doğan borca kaymaz; aynı gün önce borç kalemleri | Kuyruk olay sırası: tarih → defter sınıfı → K3 gün sınıfı → **taraf sınıfı** (0 borç satırı, 1 kart açılışı, 2 alacak satırı / bağ / Mahsup Et, 3 Kartı Kapat) → giriş sırası. Kart açılışı aynı günün borcundan SONRA, alacağından ÖNCE ("kart açıldığı günkü borcu taksitlendirir", kılavuz; sıra EK-2B'de yazılı değil → yorum) | s54, s41 C2, birim `test_R1_sonradan_dogan_borc_dagitimi_degistirmez` | B01 |
| R2 | 24 = A (karar (2); EK-2B 24): bağ hedefini her durumda kapatır; hedefi önceden kapatmış bağsız ödeme serbest kalır ve KENDİ TARİHİNDE yeniden dağılır | Rezervli yeniden oynatma: bağ (Kapatılacak Fatura, iade → asıl fatura, Mahsup Et, kart tahsilatı, fatura kartı açılışı) hedefinde bağsız kapanmış kısım bulursa o kısım hedefte bağ için AYRILIR ve kuyruk baştan oynatılır; bağsız ödemeler ayrılmış kısmı almaz, kendi günlerinde başka açık borçlara gider (eski model serbest kalanı bağ gününün açık borçlarına dağıtıyordu) | s55, `test_TYK_bag_hedefin_bagsiz_kapanisini_geri_alir`, s39 | B02, N25 |
| R3 | 28 = A (karar (3); EK-2B 28): kilitli / devredilmiş dönemde bağsız ödemeyle kapanmış kalem kilitten sonraki bağla yeniden açılmaz; bağ bağsız gibi dağılır, program kayıtta yazar | Tarihi > L (dosyanın kilidi; devirde K) olan bağ, tahsis tarihi ≤ L olan bağsız kapanışı geri ALMAZ; tahsis tarihi = eşleşmenin olduğu gün (ödemenin tarihi değil). Geri alınamayan kısım `kilit_bag_notu` raporunda. M2 karşılaştırması devirli ↔ AYNI kilitli (L = K) devirsiz dosya (EK-2B §5.3) | s56 (kilitli + devir + açık dönem karşılığı) | B03 |
| R4 | 2B-S3 = A + 32 (a) (karar (4); EK-2B 32): iade borçtan düşülünce / kartın faturası iptal-silinince kart küçülür, vadesi en önce gelen açık taksitten; aşarsa fazlası avans; paralı iadede kart değişmez; "kart_fark" yok | Asıl faturası bir kartça tüketilmiş iade önce faturanın açık kısmını, sonra kartı (en erken açık taksitten) küçültür; Mevcut Borç / fatura kartı alttaki borçtan büyük kalırsa açılışta en erken taksitlerden küçülür. Paralı iade olay dilinde `para_iadesi` (iade + T-09 ödeme tek olay; iade kendi ödeme satırına bağlı) | s57, s58 C2 | B04, B05, B06 |
| R5 | K-2 = A "Bakiyeden Netleşsin" (karar (5); EK-2B K-2) | Kuyrukta alış faturası satış borcuna kendi tarihinde uygulanır (EK-1 §1 aynen; gecikmiş ≤ net borç). **Fatura durumu** (`acik_faturalar`) ayrı görünümle: karşı yönlü iki fatura birbirini bağsız kapatmaz, yalnız Mahsup Et | s59 | B07, B08 |
| R6 | K-3 = A "Borçta Kalsın" (karar (6); EK-2B K-3): Kartı Kapat yalnız planı bitirir, kalan borçta, ertesi gün gecikmiş; önceden kapatılmış kartlar olduğu gibi kalır | Yeni kapama madde yok (M1d aynen). Olay dilinde `eski: true` = 2.5.0'dan önce kapatılmış kart: B 689 / A CH (2.4.9 davranışı, EK-2B'nin aktardığı plan metinlerinden; K3'te önce 128), kalan kuyrukta borç değil. Donmuş 2.4.9 türetmesi bütün kapamaları 689 sayar | s60, s40 | B09 |
| R7 | Devri Yenile (karar (7)): yalnız devrin ürettiği fişler silinip yeniden yazılır; yevmiyede tek açılış fişi | Devrin bütün açılış maddeleri `fis_grubu = devir_acilis:<devir>` taşır; değişmez `tek_acilis_fisi`: yeni yılda devir kaynakları = son üretimin kaynakları, N-13 fişi en çok bir | s28 | B10, M23 |
| R8 | 33 (EK-2B 33): Kasa açılışı ilk Kasa hareketinden sonraya düzeltilemez; aynı gün izinli; öne alma serbest | `duzenle` kasa açılışının tarihini ilk açılış dışı Kasa hareketinden SONRAYA alırsa KASA_ACILIS_SONRA, hiçbir şey değişmez. Değişmez `kasa_acilis_ilk` | s53 | B11 |
| R9 | 35 (EK-2B 35): faturanın kendi kartı faturayla kalkar; silmede tahsilatlı kart engeller; iptalde tahsilat avans; Mevcut Borç kartı dalı R4'e bağlı | Kaynağı silinmiş / iptal edilmiş faturanın kartı hiç kurulmaz; silme FATURA_SIL_TAHSILATLI_KART ile reddedilir; iptalde kart tahsilatının bağı boşa düşer (avans). Rapor `kartlar` | s58 | B12, B13 |
| R10 | 25 (EK-2; E13): K günü sıra Önceki Yıl Sonucu → N-01 → N-02 … | Yeni defter sınıfı kodu **4 = önceki yıl sonucu**, sıra değeri olağan (1) ile dönem sonu (2) arası; Gelir Tablosu dışı. Değişmez: önceki yıl fişlerinden sonra 153 = DSS_(K−1) + K yılı 153 hareketleri; K günü tür sırası | s47 `yevK` | B14 |
| R11 | 26 (EK-2): 570.YYYY / 580.YYYY; eşleştirmede yıl yoksa .0000 | Önceki Yıl Sonucu Fişi `570.<Y>` / `580.<Y>`; Açılış Eşleştirme'de düz "570" / "580" → `.0000`. Değişmez: her 570.Y = R_Y, 580.Y = −R_Y | s47, s25, s31 | B15 |
| R12 | 27 (EK-2): devir net kalan satırının tarih / vade seçimi sonucu değiştirmez | Değişmez `m27_net_satir` (net satır K+1 / en önce sıralanmış hâliyle yeniden kurulan kuyruk aynı gecikmiş ve açık borç listesini verir); ekstre toplam satırları vadesiz | s46, s21 | B16 |
| R13 | 29 + S7 = A (karar 21:08): şüpheli kaydı açık müşteri otomatik hatırlatmaya girmez; etiketle görünür, elle seçilirse şüphelisiz gecikmiş | `hatirlatma`: otomatik yalnız 128 = 0 olan cariler; `supheli_etiketli` liste aynen; yeni `elle` {cari: şüphelisiz gecikmiş}. Açık kayıt = 128 > 0; kapanınca listeye döner | s42 (h1, h3) | N05 yerine B17 |
| R14 | 31 (EK-2): karşılık / değersiz / çıkar kayıt başına; olay dili kaydı taşır; kayıtsız varsayılan kaldırılır | `karsilik_ayir`, `degersiz_yaz`, `supheliden_cikar` olayında `kayit` zorunlu (yoksa senaryo hatası); Hesapsız (Açılıştan Önce) ve Kredi Kartına İade alacak satırıdır (değişmedi) | s15, s27, s42, s50, s52, üretici, birim | B18 |
| R15 | 34 (EK-2; E19): "Önceki Yıl KDV Mahsubu Yapılmamış" + ay listesi; t'nin yılı yalnız bilgi | Kesin Değil kodu `ONCEKI_YIL_KDV_MAHSUBU_YAPILMAMIS:<ay>` (her ay ayrı); bilanço `bilgi` listesinde `KDV_MAHSUBU_YAPILMAMIS:<ay>` (t'nin yılında biten, mahsupsuz ay) | s04 | B19 |
| R16 | 36 (EK-2; E14): 127 "Diğer Ticari Alacaklar", I.C; alacaklı 127 → III.D 340, kart (alt hesap) bazında brüt | Hesap planına 127; TERS 127 → III.D | s62 | B20 |
| R17 | 37, 38 (EK-2; E16, E17): Kasa girişi 649.90; belgeli gider türü boşsa 770, eşlemede olmayan değer 770.90 | `gider_turu` yok / boş → 770; bilinmeyen değer → 770.90 (KARAR GEREKİYOR 19 kapandı) | birim F06, s22 | N26 yerine B21 |
| R18 | 39 (EK-2; E15): hesap adı "Eşleştirilecek Açılış Bakiyeleri" ("(Geçici)" yalnız Bilanço satırında) | HESAPLAR adı düzeltildi; bilanço kalem adı aynen | birim | B22 |
| R19 | 40 (EK-2; kitap N-06): 691 → 692; 692 = 690 − 691 | N-06: B 690 / A 692 (kâr) + 691 ≠ 0 ise B 692 / A 691; N-07 692'nin neti | birim `test_N06_691_692ye_kapanir` | B23 |
| R20 | K-1 + S8 = A (karar 21:08; EK-2 K-1, E22): karşılıksız evrakla yeniden açılan fatura kendi vadesiyle gecikir; taksit kartı tahsilatı olan evrakta M1c | Kuyrukta karşılıksız / iade, evrakın tahsilat (cirodaysa tedarikçideki ciro ödemesi) kalemini geri alır; kapattığı kalemler kendi vadeleriyle açık, öteki bağsız ödemeler kendi günlerinde yeniden dağılır; K3'le 128'e düşen kısım ayrı kalem (vade karşılıksız günü). Taksit kartı tahsilatı evrakta M1c aynen | s61, s40 | B24 |
| R21 | EK-2 §4 değişmezleri | (1) aynı gün yazım sırası karıştırılınca gecikmiş ve vade bazında açık borç aynı (birim); (2) R1 birimi (karar (2) yüzünden "bağ hariç": sonra gelen bağ önceki dağıtımı değiştirebilir); (3) R3 ile M2 istisnasız; (4) R12; (5) R10; (6) tyk; (7) `kart_alttaki_borc` (tyk); (8) `kasa_acilis_ilk`; (9) `kaldirilan_kart` (tyk); (10) R14; (11) R19; (12) R16; (13) R11; (14) R15; (15) s61 | — | — |

### Değişen eski beklentiler (eski → yeni, nedeni)
- `test_F06_M14_gider_turu_esleme`: gider türü yazılmamış 770.90 → 770 (R17). `s22`: `mz_arsiv/satirlar/770.90/borc` 70000 → 0, `770/borc` 0 → 70000 (R17).
- `s04`: `bil_yeni/kesin_degil` "ARALIK_KDV_MAHSUBU_YAPILMAMIS" → "ONCEKI_YIL_KDV_MAHSUBU_YAPILMAMIS:2026-05" (R15); yeni `bil0630/bilgi`.
- `s25`, `s31`, `s47`: 570 / 580 satırları yıl alt hesabına: `570` → `570.2025` (s25, s47), `580` → `580.2024` (s47), eşleştirmedeki `570` → `570.0000` (s31); ana hesap tutarları
  aynı (`mz/ana/570`) (R11).
- `s40`: `g8` (C3, 01.04) 30000 → 0 (çekle kapanan F2 karşılıksızla yeniden açılır, vadesi 30.06; R20); yeni `g8b` (01.07) 30000.
- `s42`: `h1/otomatik` {C1 30000, C3 20000} → {C3 20000}; yeni `h1/elle/C1` 30000, `h3` (R13).
- `s53`: `redler` [KASA_ACILIS_TEKRAR] → [KASA_ACILIS_TEKRAR, KASA_ACILIS_SONRA] (yeni olaylar; R8).
- `s15`, `s27`, `s42`, `s50`, `s52`, `test_J04`: şüpheli olaylarına `id` / `kayit` eklendi; sayılar aynı (R14).
- Tohumlu senaryolar: üretici değişti (kayıt kimliği, devirsiz koşu L = K) → `rastgele-*.json` ve beklenenleri yeniden üretildi (sayı değil, değişmez denetlenir).

### KULLANICIYA SORULMALI / KÂHİN SUSUYOR (kodlanmadı ya da yalnız gözlem)
1. ÇÖZÜLDÜ (kullanıcı 06.11 03:35 S11 = A; bakım 3 T1–T8). **S8 ↔ kilit (KULLANICIYA SORULMALI; para + kime hatırlatma):** çek / senet kilitli (ya da devredilmiş) dönemde faturayı kapattı, kilitten SONRA karşılıksız döndü. A (öneri): karar (3)'ün
   ilkesiyle kilitli dönemdeki kapanış değişmez — fatura yeniden açılmaz, karşılıksız tutar ayrı borç (vade karşılıksız günü, M1c); devirli ve devirsiz dosya aynı sonucu verir. B: S8 harfiyen —
   fatura kendi vadesiyle yeniden açılır; devirli dosyada fatura arşivde olduğu için devir "evrakın kapattığı kalemleri" ayrıca taşımalı (D4'e iş), yoksa M2 bozulur. KÂHİN: bu durumda
   kuyruk ayrı kalem kurar ama sonucu kural saymaz (`kahin_susuyor` listesi, `gecikmis` raporunda); hiçbir senaryo bunu ölçmez.
2. ÇÖZÜLDÜ (kullanıcı 06.11 03:35 S12 = A; bakım 3 T9–T13). **Kasa açılışından ÖNCE tarihli yeni Kasa hareketi (KULLANICIYA SORULMALI; Kasa tutarı):** EK-2B 33 notu "kural metni yok". A (öneri): banka gibi reddedilir. B: bankadaki
   "Hesapsız (Açılıştan Önce)" gibi karşılığı 519. Model reddetmiyor; değişmez `kasa_acilis_ilk` böyle bir hareketi HATA sayar (senaryo yok).
3. **Fatura durumunda Alacak Yaz / Borç Yaz (sunum, baş mimar):** 2.0.17 "borç kaydı ödeme sayılmaz … satış tarafında simetrik" ifadesi Alacak Yaz'ın satış faturasını kapatıp kapatmadığını
   açık bırakıyor. Model: karar (5) yalnız karşı yönlü FATURA eşleşmesini Mahsup Et'e bağladı → Alacak Yaz fatura durumunu kapatır (eski beklentiler korunur). Gecikmişi değiştirmez.
4. **Aynı gün sırası (R1) — kart açılışı / J-01:** EK-2B "aynı gün önce borç kalemleri" der; kart açılışının ve Şüpheliye Al'ın aynı günün ödemesine göre yeri yazılı değil. Model: kart açılışı
   borçtan sonra, alacaktan önce; J-01 (2.3.0 K3 gün sırası) en başta. Ayrışırsa önce hata (ders 6).
5. **Mevcut Borç kartı / J-01'in gelecekteki bir bağa ayrılmış kısmı tüketmesi:** model önce ayrılmamış kısımdan tüketir, yetmezse ayrılmışı da (bağın fazlası bağsız olur). Yazılı kural yok; senaryo yok.
6. Eski kapama (R6 `eski`): kalan = kart toplamı − taksit tahsilatları (Excel'de önceden ödenen dahil); kartın iadeyle küçülmüş kısmı hesaba girmez (2.4.9 kodu görülmedi — DOĞRULANMADI).
7. Sürer: 16 (POS komisyonu 653), 17 (valörden sonra komisyon iadesi), 22 (Kesin Değil metinleri).

### Yeni senaryolar ve mutasyonlar
- Yeni elle senaryolar: s54 (R1), s55 (R2), s56 (R3), s57 (R4), s58 (R9 + R4 Mevcut Borç), s59 (R5), s60 (R6), s61 (R20), s62 (R16). Beklenenler model değiştirilmeden ÖNCE yazıldı
  (ilk commit), hesaplar senaryoda yorum satırında.
- Yeni birim testleri: R1 (2. değişmez), R19 (691), R18 (ad), R14 (kayıtsız olay senaryo hatası), §4 (1) aynı gün karıştırma, değişmez denetçilerinin dişi (tek açılış fişi, m27).
- Mutantlar B01–B24, alt harfli eşleri (B03b, B03c, B05b, B09b, B15b, B19b, B23b, B24b) ve B30 (Mahsup Et'in geri alması) — toplam 33 yeni, liste 126 mutant.
  N05 kaldırıldı (S7 A ile "cari bazında" artık doğru; tersi B17), N26'nın tersi B21; kodu değişen 8 eski mutantın metni (M15, M24, M55, N11, N16, N17, N24, N25)
  yeni koda taşındı. B02 için modelde YALNIZ mutasyonun çağırdığı `Kuyruk._eski_serbest` yardımcısı var (eski "bağ gününde serbest bırak" okuması).
- Elle senaryo değerlerinden sonra eklenen tek araç: `kartlar`, `kilit_bag_notu`, `acilis_fisleri` raporları (beklenenleri ilk commit'te yazıldı).
- DENENMEYEN ek: Stok → Müşteri İadesi'nin `taksit_karti` ile kart küçültmesi (yol kodlandı, elle senaryo yok); fatura düzenlemesiyle küçülen kartın elle senaryosu yok
  (aynı mekanizma s58 C2'de).

### Sürücü için (programla karşılaştırmadan önce)
- Yeni / değişen olay alanları: `satis_iade_faturasi.para_iadesi` ("nakit" | "havale" + `banka`) = iade + müşteriye para iadesi; `stok_musteri_iadesi.taksit_karti` (borçtan düşülen stok
  iadesi kartı küçültür); `taksit_kapat.eski` (2.5.0'dan önce kapatılmış kart — göç verisi); `karsilik_ayir` / `degersiz_yaz` / `supheliden_cikar` için `kayit` ZORUNLU (supheliye_al `id`'si).
- Yeni red kodu `FATURA_SIL_TAHSILATLI_KART` (silme); `KASA_ACILIS_SONRA` artık düzeltmede de.
- Yeni raporlar: `kartlar {cari, tarih}` → {kart: {kapali, taksitler [vade, tutar, kalan]}}; `kilit_bag_notu {cari, tarih}` → [{kaynak, hedef, tutar, tarih}] (programın "Bu fatura kilitli
  dönemde kapanmış…" iletisi); `acilis_fisleri {tarih}` → açılış fiş grupları. `hatirlatma` → ayrıca `elle`. Bilanço → ayrıca `bilgi`.
- Değişen çıktı: yevmiye madde sınıfı `4` = önceki yıl sonucu (sıra: olağan ile dönem sonu arası); devir açılış maddelerinde `fis_grubu`; Kesin Değil `ONCEKI_YIL_KDV_MAHSUBU_YAPILMAMIS:<ay>`;
  570.YYYY / 580.YYYY; satır ekinde `evrak_kaynak`, `kart_tahsilati`, `ciro_kaynak` (kâhin içi; programla eşlenmez).
- Fatura durumu (`acik_faturalar`) gecikmiş kuyruğundan AYRI görünüm (R5); gecikmiş, açık kalemler ve devir yine Tek Yükümlülük Kuyruğu'ndan.
- M2 karşılaştırmasında devirsiz koşu kilitli (L = K) olmalı (R3); tohumlu üreticinin `devirsiz()`'i düzeltmelerden sonra `donem_kilitle K` ekler.

### DENENMEYEN (bu bakım)
- Programla karşılaştırma (sürücü güncellemesi ayrı iş). Gerçek 2.4.9 verisiyle eski kart kapaması (R6 `eski`) ve donmuş 2.4.9 kapama türetmesi.
- Hedefi bağdan SONRA doğan bağ (geriye tarihli fatura): model bağı bağsız sayar; senaryo yok.
- Kilit kaldırma olayı modelde yok (R3'ün "kilit kaldırılınca kural kalkar" kısmı yalnız kilitsiz eş cariyle gösterildi).
- Devri Yenile'nin "tek açılış fişi" kuralı fiş grubu düzeyinde; programın fiş numarası / tek kayıt biçimi sürücüde eşlenir.
- KG-13 B (vergi karşılığı) yok; 691 yalnız birim testinde elle verilen fişle.

## Kâhin bakımı 3 (06.11.2026, kodu görmeyen ajan; kullanıcı kararı 06.11 03:35 UTC S11, S12 — "hepsi A")

### Kaynaklar ve bağımsızlık
- Okunan: `CLAUDE.md`, `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md`, bu klasörün kaynakları (README, `model.py`, `senaryolar_elle.py`, `test_model.py`, `mutasyon.py`,
  `uretici.py`, `uret_beklenen.py`; `senaryolar/` yalnız listelendi — üretilen çıktı), `docs/erp/MUHASEBELESTIRME-KURAL-KITABI.md`, `…-EK-1.md`, `…-EK-2.md`, `…-EK-2B.md`,
  `docs/erp/MUHASEBE-CEKIRDEGI-PLANI.md`, `docs/devir/DEVIR-PLANI.md` (G, §0, §1, §4, §11, G14), `docs/2.5.0-IS-LISTESI.md` A (satır 1–83), C ve D (159–267); B ve E okunmadı.
- Kural sırası: kullanıcı kararı 06.11 03:35 (iş listesi D, AYNEN: S11 = A, S12 = A) → 05.11 21:08 S8 ve 21:30 (3) → EK-2B (28, 33) → EK-2 (K-1, §4 (8), (15)) → EK-1 M1c, S1.
- `server/`, `client/`, `bulut/`, `packaging/`, `tools/` (yalnız `node tools/kanit.mjs kos` ÇALIŞTIRILDI), öteki `test/` klasörleri (sürücü dahil), `docs/kanit/` (kendi kanıtları
  dışında), git geçmişi / farkı OKUNMADI; program çalıştırılmadı. Git: yalnız `git merge --ff-only b12a03d6` (çıktının son üç satırı `test/` ve `tools/` altındaki üç yeni dosyanın
  ADINI gösterdi — açılmadı), `git status -s`, `git branch --show-current`, `git rev-parse HEAD`, bitişte kendi yollarımın `git add` + `git commit`'i.

### Kural başına yorum (önce yorum, sonra kod — ders 40)
Karar metinleri (AYNEN): **S11 = A** "çek / senet faturayı kilitli (ya da devredilmiş) dönemde kapattı, kilitten sonra karşılıksız döndü → kilitli dönemdeki kapanış değişmez, fatura
yeniden açılmaz; karşılıksız tutar ayrı borç (vadesi karşılıksız günü; karar (3)'ün ilkesi; devirli ve devirsiz dosya aynı)". **S12 = A** "Kasa açılışından ÖNCE tarihli yeni Kasa
hareketi bankadaki gibi reddedilir (banka bugün 409 bank-before-opening)". S8 (21:08): karşılıksız evrakla yeniden açılan fatura kendi vadesiyle gecikir. Karar (3) (21:30): kilitli
(ya da devredilmiş) dönemde bağsız ödemeyle kapanmış kalem, kilitten sonraki bağla yeniden açılmaz.

| # | Kural | Kâhin yorumu | Senaryo / test | Mutant |
|---|---|---|---|---|
| T1 | S11 tetiği | L = dosyanın kilidi (devirde L = K; karar (3) / R3 ile aynı: ŞU ANKİ kilit). Tetik: evrakın tahsilat kalemi (cirodaysa tedarikçideki ciro ödemesi) **tarihi ≤ L** ve karşılıksız / iade **tarihi > L** ve evrak L günü sonunda **tamamen dağılmış** (tahsilat kaleminin L'deki açık kalanı 0: bütün kapanışları ≤ L günlerinde). "Kilitli dönemde kapattı" = eşleşme (tahsis) günü ≤ L (R3'ün tahsis tarihi ilkesi); bağlı (Kapatılacak Fatura) ya da bağsız fark etmez — S11 bağ ayrımı yapmaz | s63 C1, C2, C3, T1 | B31 |
| T2 | S11 sonucu | Evrakın tahsilat (ciro ödemesi) kalemi kuyrukta KALIR: kapattığı fatura / kalemler kapalı, yeniden açılmaz. Karşılıksız (Ç-07) satırı evrak tutarının tamamıyla AYRI borç kalemi (tür "karsiliksiz"), belge tarihi = vade = karşılıksız günü (EK-1 M1c; S1 A → ertesi gün gecikmiş). Tedarikçi tarafı (Ç-08 ciro dönüşü): ciro ödemesi kalır, alış faturası kapalı; ciro dönüşü ayrı ALACAK kalemi (vade karşılıksız günü). Tedarikçi tarafı R20'nin S8'i iki tarafa uygulamasından: S11, S8'in kilitli dönem istisnasıdır | s63 C1, T1 | B31c, B32 |
| T3 | S11 ↔ S8 sınırı | S8 aynen: evrak kilitten SONRA alındıysa (tahsilat > L; ör. L+1) ya da karşılıksız da kilitli dönemdeyse (karşılıksız ≤ L, kilitten önce girilmiş) → fatura kendi vadesiyle yeniden açılır, öteki bağsız ödemeler kendi günlerinde dağılır. Kilit günü: tahsilat L günü → S11; tahsilat L+1 → S8; karşılıksız L+1 (ilk açık gün) → S11 olabilir | s63 C2 (L / L+1), C3 (karşılıksız ≤ L) | B31b |
| T4 | S11 ↔ karar (3) | Karar (3) kilitli bağsız kapanışı SONRAKİ BAĞA karşı korur; S11 kilitli kapanışı (bağlı / bağsız) SONRAKİ KARŞILIKSIZA karşı korur. İkisi birlikte: kilitli dönemde evrakla kapanmış fatura ne kilit sonrası bağla ne kilit sonrası karşılıksızla yeniden açılır | (birlikte senaryo yok — DENENMEYEN) | — |
| T5 | "Ayrı borç"un karşılıkları | Cari bakiyesi ve yevmiye S8 ile AYNI (Ç-07 / Ç-08 maddesi değişmez; yalnız kuyruk değişir). Açık kalemler: "karsiliksiz" (ciroda "ciro_donus") kalemi. Gecikmiş: karşılıksızın ertesi günü tutarın tamamı (vade < t; M1f). Fatura durumu: fatura "Ödendi" kalır (`acik_faturalar`'da yok); kısmen kapanmışsa yalnız kapanmamış kalanı açık. Hatırlatma: şüpheli kaydı yoksa otomatik listede tutarın tamamıyla (S7). Devir: K'de açık kalırsa kendi vadesiyle devir açık kalemi (M2); karşılıksız > K ise yeni yılda zaten ayrı kalem. J-01: açık borçlardan vade sırasıyla (ayrı borç dahil, M13) | s63 (gecikmiş, açık kalemler, fatura durumu, hatırlatma, mizan) | — |
| T6 | Devirli = devirsiz | Devirli yeni yıl dosyasında evrakın tahsilatı arşivdedir → kuyrukta geri alınacak tahsilat yok → karşılıksız tam tutar ayrı borç (M1c). Devirsiz dosya AYNI kilitle (L = K; EK-2B §5.3) T1–T2 ile aynı sonucu verir. Değişmez `m2_gecikmis_ayni` + elle değerlerin devirden önce ve sonra AYNI yazılması | s63 (d ekli raporlar), üretici (zorla S11) | B31 |
| T7 | Kısmi | "Kısmi karşılıksız" = evrak faturanın bir KISMINI kilitli dönemde kapattı: kapanan kısım kapalı kalır, faturanın kalanı kendi vadesiyle açık; evrak tutarı ayrı borç. Evrakın KENDİSİNİN kısmen karşılıksız çıkması (tutarın bir kısmı) model dilinde yok (Ç-07 evrak tutarının tamamı) → DENENMEYEN | s63 C3 | B31 |
| T8 | Kâhinin sustuğu (KODLANMADI) | (a) Evrak kilitli dönemde alındı ama L'de tamamen DAĞILMAMIŞTI (avans; kalanı kilitten sonra bir borcu kapattı) → KULLANICIYA SORULMALI 1. Model eski davranışı (bütün tutar ayrı borç) sürdürür, `gecikmis` raporunda `kahin_susuyor` [{neden "S11_AVANS", tutar}] yazar; hiçbir senaryo ölçmez. (b) Kilit karşılıksız gününü de kapsayacak biçimde sonradan ilerletilirse → KULLANICIYA SORULMALI 2 (R3 ile ortak); model şu anki kilidi kullanır, senaryo yok | birim `test_S11_avans_kahin_susar` | B31d |
| T9 | S12 "Kasa hareketi" | 100 Kasa'ya yazan HER kaynak (modelde `("kasa",)` modül hareketi — R8'in KASA_ACILIS_SONRA'sı ve `kasa_acilis_ilk` değişmezi aynı tanımı kullanır): Kasa Giriş / Çıkış, nakit tahsilat / ödeme (taksit tahsilatı dahil), kayıt tahsilatı, Bankadan Kasaya / Kasadan Bankaya, çek / senedin Kasa'dan tahsili, verilen evrakın nakit ödenmesi, nakit vergi ödemesi / gecikme zammı, Kasa'ya yansıyan stok hareketi, nakit para iadeli satış iadesi. Kaydın TAMAMI reddedilir, hiçbir şey yazılmaz (banka: "program kaydetmez"). Kasa'ya dokunmayan kayıt (fatura, çek alma, havale) açılıştan önce de olur | s64 | B33, B33d |
| T10 | S12 "önce" ve aynı gün | Hareket tarihi < Kasa açılış tarihi → red. Aynı gün OLUR (açılış günün başındaki bakiye, G-4 açılış sınıfı; EK-2B 33 "aynı gün olur"). Kasa açılışı = etkin `kasa_acilis` (devirde `devir_kasa`, K+1; yeni yılda hareket zaten > K) | s64 (açılış günü, bir gün önce) | B33b |
| T11 | Açılışsız Kasa | Açılış yoksa "açılıştan önce" yoktur → hareket kabul. Açılış sonradan girilirse ilk Kasa hareketinden SONRA tarihli olamaz (M-01, EK-2B 33 / R8 aynen); aynı gün olur. Açılış girildikten sonra kural işler; açılışı öne almak serbest, kural yeni tarihle işler | s64 (baştaki iki hareket, KASA_ACILIS_SONRA, öne alma) | — |
| T12 | S12 düzeltmede | Mevcut Kasa hareketinin tarihini açılıştan önceye alan (ya da açılıştan önce tarihli bir kaydı Kasa'ya çeviren) düzeltme de reddedilir, kayıt olduğu gibi kalır — TÜRETİLDİ: EK-2 §4 (8) "Kasa açılış tarihi ≤ ilk nakit hareketinin tarihi" (kabul edilmiş değişmez) + "bankadaki gibi" (EK-2B 33'ün aktardığı kılavuz: "Tarih hesapların açılışından önce değilse program kaydetmez" — kaydetme düzeltmeyi de kapsar). İkinci okuma ("yalnız YENİ hareket", düzeltme serbest) kabul edilmiş değişmezi bozar → okuma sayılmadı. Baş mimar bu türetmeyi değerlendirir | s64 (düzenle) | B33c |
| T13 | S12 red kodu | `KASA_ACILIS_ONCE` (program 409; bankadaki `bank-before-opening`'in Kasa karşılığı — ad sürücüde eşlenir) | s64 | — |

### Önceki beklentilerle çelişen yerler (eski → yeni, nedeni)
- `test_kasa_acilis_ilk_hareketten_sonra_yakalanir`: [Kasa açılışı 05.01, Kasa girişi 03.01] → eski: giriş KABUL, değişmez `kasa_acilis_ilk` kırmızı ("KÂHİN SUSUYOR — kural yok");
  yeni: giriş `KASA_ACILIS_ONCE` ile REDDEDİLİR, değişmez temiz (S12 = A). Değişmezin dişi aynı durumun modelin reddi atlanarak (kaynak doğrudan eklenerek) kurulmasıyla sınanır.
- Bakım 2 "KULLANICIYA SORULMALI" 1 (S8 ↔ kilit) ve 2 (Kasa açılışından önce hareket) → kullanıcı yanıtladı (S11, S12 = A); kâhinde kural oldu.
- `gecikmis` raporundaki `kahin_susuyor` neden "S8_KILIT" (bütün kilitli karşılıksızlar) → kalktı; yalnız T8 (a) için "S11_AVANS". Sayısal sonuç (ayrı borç) eski susma yolunun
  sayısıyla aynı: bakım 2 bu durumu M1c ile hesaplıyor ama kural saymıyordu; artık kural (S11) ve elle senaryoyla ölçülüyor.
- Elle senaryolarda (s01–s62) sayısal beklenti DEĞİŞMEZ: S12 bugüne kadarki hiçbir senaryoda tetiklenmez (her senaryoda `kasa_acilis_ilk` değişmezi temizdi), S11'in ölçtüğü durum
  hiçbir eski senaryoda yok (bakım 2 README). Tohumlu senaryolar üretici değiştiği için (zorla S11 karşılıksızı) yeniden üretilir.

### KULLANICIYA SORULMALI / KÂHİN SUSUYOR (kodlanmadı)
1. **S11 — kilitli dönemde alınmış ama L'de tamamen dağılmamış evrak (para + kime hatırlatma; ders 43):** çek kilitli dönemde alındı, o gün açık borç yoktu (ya da çek borçtan büyüktü), kalanı
   avans kaldı ve kilitten sonra yeni bir faturayı kapattı; sonra karşılıksız döndü. A (bütün evrak "kilitli dönemin"): kilitten sonra kapattığı fatura da açılmaz, karşılıksız tutarın tamamı ayrı
   borç (vade karşılıksız günü) — devirli dosya bugünkü haliyle bunu verir (avans devirde net satırla taşınır, evrak bağı kopar). B (S11 yalnız kilitli dönemdeki kapanış için): kilitten SONRAKİ
   kapanış S8'le geri alınır (o fatura kendi vadesiyle açılır), yalnız kilitli dönemde kapanan kısım ayrı borç — devirli dosyada devrin avansı evraka bağlı taşıması gerekir (D4'e iş), yoksa
   devirli ↔ devirsiz ayrışır. Örnek: 10.11 çek 10.000 (açık borç yok, avans) · kilit 31.12 · 05.01 fatura 10.000 vade 31.03 (avansla kapanır) · 10.01 karşılıksız → 11.01'de gecikmiş A: 10.000,
   B: 0 (fatura 31.03'e kadar gecikmemiş). KÂHİN: A'nın sayısını verir, `kahin_susuyor` "S11_AVANS" yazar; sürücü bu caride karşılaştırmayı atlar.
2. **Kilit, karşılıksız gününü de kapsayacak biçimde sonradan ilerletilirse (kime hatırlatma; R3 / karar (3) ile ortak):** kilit 31.12 iken 15.01'de karşılıksız döndü (S11: ayrı borç),
   sonra kilit 31.01'e ilerletildi. Tarihle okuma (modelin bugünkü seçimi, R3 ile aynı): artık karşılıksız da kilitli dönemde → S8, fatura kendi vadesiyle açık görünür (kilit koymak açık kalemi
   ve gecikmişi değiştirir). Kayıt anıyla okuma: karşılıksız girildiğinde kilit 31.12'ydi → S11 kalıcı (kilit girildiği andaki durumu korur). Senaryo yok; model kilit geçmişi tutmaz.
3. **S12 — Silinenler'den geri yükleme (Kasa tutarı):** Kasa hareketi silindi, sonra ondan SONRA tarihli Kasa açılışı girildi, sonra hareket geri yüklendi. G-7 "silinen kayıt geri yüklenince
   maddesi aynen geri gelir" ↔ değişmez (8) "açılış ≤ ilk nakit hareketi". A: geri yükleme reddedilir (önce açılışı öne alın). B: geri yüklenir, açılış uyarı verir. Model reddetmez (geri yükler);
   senaryo yok; değişmez `kasa_acilis_ilk` bu durumu HATA sayar.
4. Kâhinin ölçmediği sunum (para değil, baş mimar): karar (3) "program bunu kayıtta yazar" der; S11 için bir ileti ("Bu fatura kilitli dönemde kapanmış; karşılıksız tutar ayrı borç olarak
   yazıldı") karar metninde yok → kâhin ölçmez (`kilit_bag_notu` yalnız R3'ün bağları).
5. **POS valörü resmî tatile (ya da hafta sonu kaydırması bir tatilin üstünden) denk gelirse (para tarihi: 108 → 102 geçişi, KG-6 komisyon tarihi değişmez):** kitap D-01 ve okunan karar
   metinleri susuyor. A: hafta sonu gibi sonraki iş günü (banka tatil takvimiyle). B: kullanıcının / POS ayarının verdiği valör aynen. Kâhin kural kurmaz; üretici bu günlerden kaçınır
   (E1), hiçbir senaryo ölçmez.

### Ana oturumun ek maddeleri (06.11.2026; yalnız kitap / mevzuat / kapsam dayanaklı)
| # | Madde | Kâhin yorumu | Senaryo / test | Mutant |
|---|---|---|---|---|
| E1 | K3 POS valörü resmî tatile düşebiliyor (ör. rastgele-2'de 2026-04-23) | Kitap D-01 ve kâhinin okuduğu karar metinleri valörün resmî tatilde ne olduğunu SÖYLEMEZ (yalnız ana oturum K3: hafta sonu → sonraki iş günü). Kural UYDURULMAZ: üretici valörü (ve hafta sonu kaydırmasının geçtiği günleri) resmî tatile hiç düşürmez — önce öbür valör seçenekleri (1, 2, 30 gün) denenir, hiçbiri olmazsa o tahsilat POS değil havale (B1) olur. Resmî tatiller (2429 sayılı Kanun): 1 Ocak, 23 Nisan, 1 Mayıs, 19 Mayıs, 15 Temmuz, 30 Ağustos, 28 Ekim (yarım gün) ve 29 Ekim + dinî bayramlar (arife yarım gün dahil). Dinî bayram tarihleri birincil takvimden DOĞRULANMADI (kâhinin bilgisi: Ramazan 2026-03-20..22, Kurban 2026-05-27..30, Ramazan 2027-03-09..11, Kurban 2027-05-16..19) → pencereler arifeden bir gün önce – bayramdan bir gün sonra genişletildi (kaçınma; kural değil). Durum KULLANICIYA SORULMALI 5 | hijyen `test_pos_valoru_resmi_tatile_dusmez` (elle + tohumlu) | — (üretici / hijyen; model değişmedi) |
| E2 | K6 s43 10. olay %24 KDV | Geçerli KDV oranları %0, %1, %10, %20 (KDVK; kâhin mevzuat bilgisi, birincil metin bu turda açılmadı). Olay "mahsubu yapılmış ayın kaydı düzenlendi" uyarısını sınar; amaç korunarak düzeltme faturanın kendi oranıyla (%20): `{"K": 12000}` → `{"M": 60000, "K": 12000}`. Elle beklenen (`bil2/kesin_degil`) DEĞİŞMEZ; beklenen dosyası yeniden üretilir. Bütün elle ve tohumlu senaryolarda K / M taraması: başka geçersiz oran yok | s43 | — |
| E3 | Vade günü sınırı (kapsam) | EK-1 M1f / §1 adım 5: gecikmiş ⇔ vade < bugün — vadesi BUGÜN olan gecikmiş değildir, gecikme ERTESİ GÜN başlar; vadesi DÜN olan gecikmiştir (S1 A: vadesiz kalemde vade = belge günü). Ayrı senaryo: taksit kartının üç taksiti (vade 01.04 / 02.04 / 03.04) ve iki fatura (vade 02.04; yıl dönümü 31.12) — her biri vade günü, ertesi gün ve hatırlatma | s65 | M32 (vadesi bugün olan gecikmiş — zaten vardı), M32b (yeni: vadesi dün olan gecikmiş değil) |

### Elle beklenenlerin yazılış sırası (bakım 3)
- cb57123f: yorum (yukarıdaki T1–T13), s63, s64, `test_S11_avans_kahin_susar` ve `test_kasa_acilis_ilk_hareketten_sonra_yakalanir`'ın yeni beklentisi model DEĞİŞTİRİLMEDEN ÖNCE
  commit'lendi. Eski modelle 117 testten 5'i beklenen nedenle kırmızı (`docs/kanit/2026-11-06/kahin3-eski-model-kirmizi.*`): s63 yalnız `kahin_susuyor` ("S8_KILIT") ile — sayıların
  hepsi elle değerlerle aynıydı (eski modelin susma yolu M1c'yi hesaplıyordu); s64 reddedilmeyen hareketlerle (`EVRAK_DURUMU`, Kasa 17210 ≠ 16250); avans birimi "S8_KILIT" ≠ "S11_AVANS";
  Kasa değişmezi birimi red yok; dosya güncelliği. Model değiştikten sonra hiçbir elle değer değişmedi.

### Yeni senaryolar, testler ve mutasyonlar
- Elle senaryolar: s63 (S11 — C1 iki bağlı çek, biri ciro; C2 kilit günü / L+1; C3 kısmi kapanış + kilitli dönemde dönen çek (S8); T1 ciro dönüşü; devirden önce ve sonra aynı
  değerler), s64 (S12 — açılışsız Kasa, R8, açılış günü, bir gün önce, nakit tahsilat / ödeme, çekin Kasa'dan tahsili, düzeltme, öne alınan açılış).
- Birim: `test_S11_avans_kahin_susar` (yeni), `test_kasa_acilis_ilk_hareketten_sonra_yakalanir` (S12 reddi + değişmezin dişi doğrudan eklemeyle). S11 / S12 için 117 test (114 + s63 + s64 + 1).
- Ana oturumun ek maddeleri (E1–E3): s65 (vade günü), hijyen `test_pos_valoru_resmi_tatile_dusmez`; s43 verisi düzeltildi (elle beklenen aynı). Toplam 119 test. E1'in kırmızı
  kanıtı: yeni hijyen kuralı eski üreticinin (71ee26f) tohumlarında 3 / 3 kırmızı (tohum 1 P132 valör 2026-03-23, tohum 2 P89 2026-04-23 ve P159 2026-06-01 (kaydırma bayramın
  üstünden), tohum 3 P186 2026-05-25; `docs/kanit/2026-11-06/kahin3-pos-tatil-eski-uretici-kirmizi.*`). Üretici değişti → tohumlu senaryolar yeniden üretildi.
- Üretici: her tohumda K'den önce tahsilatla alınmış ilk portföy / tahsilde evrak 20.01'de karşılıksız (tohum 1 C4, 2 C2, 3 C2; üçünde de evrak L'de tamamen dağılmış → S11 kuralı,
  susma yok); devirli (M1c) = devirsiz L = K (S11) `gec_ocak` / `gec_son` ve değişmez m2 ile karşılaştırılır.
- Mutantlar (10 yeni, liste 136): M32b (E3: vadesi dün olan gecikmiş sayılmaz; vadesi bugün olanı gecikmiş sayan M32 zaten vardı), B31 (S11 yok — S8 harfiyen), B31b (kilit günü dahil değil), B31c (tedarikçi tarafı S8'le geri alınır), B31d (avansta susmaz), B32 (M1c ayrı borç hiç
  gecikmez), B33 (S12 yok), B33b (açılış günü de red), B33c (düzeltmede S12 yok), B33d (yalnız Kasa Giriş / Çıkış Kasa hareketi). Kodu değişen eski mutant: B11'in metni (`dg["tarih"]`).

### Sürücü için (programla karşılaştırmadan önce)
- Yeni red kodu `KASA_ACILIS_ONCE`: Kasa'ya yazan bir kaynak (ya da `duzenle`) Kasa açılış tarihinden ÖNCE tarihliyse, kaydın tamamı (program 409; bankanın `bank-before-opening`
  karşılığı — program kodu sürücüde eşlenir). s64'te nakit tahsilat / ödeme cariye de yazılmaz (bakiye 0 / 1000 elle değerde).
- Yeni olay türü / alan YOK. S11 mevcut olaylarla: `donem_kilitle` → kilitten sonra `evrak_karsiliksiz` (ciroda `odeme yol ciro` evrakı). Devirli kontrol: aynı olaylar, `devir`
  karşılıksızlardan SONRA (s56 deseni); devirsiz eş aynı kilitle (L = K).
- `gecikmis.kahin_susuyor`: [{kaynak, evrak_kaynak, neden "S11_AVANS", tutar}] → bu carinin o tarihteki gecikmiş / açık kalem karşılaştırması atlanır (KULLANICIYA SORULMALI 1).
  "S8_KILIT" nedeni kalktı.
- Model dilinde faturanın formdaki peşin ödemesi AYRI tahsilat olayıdır (`fatura_odemesi`); programda tek kayıt olabilir → S12 reddi programda faturanın tamamını, modelde yalnız peşin
  tahsilatını reddeder. Hiçbir senaryo açılıştan önce nakit peşinli fatura girmez; sürücü eşlerken dikkat.
- s64'te banka hesabı kullanılmadı (bankanın kendi açılış reddi kâhinde modellenmez); havale / POS / kart açılıştan önce de kabul sayılmaz — senaryoda yok.

### DENENMEYEN (bu bakım)
- Programla karşılaştırma (sürücü güncellemesi ayrı iş).
- Evrakın kendisinin kısmen karşılıksız çıkması (model dilinde yok); K3 şüpheli caride S11 (128'e düşen evrak tahsilatı); S11 ile karar (3)'ün aynı faturada birlikte işlemesi; taksit kartı
  tahsilatı çekinin kilitten sonra karşılıksızı (M1c zaten; kilitten bağımsız) — elle senaryo yok.
- Kilit ilerletme / kaldırma (KULLANICIYA SORULMALI 2); S12'de geri yükleme (KULLANICIYA SORULMALI 3) ve düzeltmeyle yolun nakde çevrilmesi (model reddeder — T12 — ama senaryo yok);
  Devri Yenile'nin arşivdeki Kasa düzeltmesi (genel kuralla reddedilir, senaryo yok).
- Program iletisi (KULLANICIYA SORULMALI 4) ölçülmez.

## Kâhin bakımı 4 (06.11.2026, kodu görmeyen ajan; kullanıcı kararı 06.11 04:50 UTC S14, S15, S18, S19, S20, S21 — "hepsine A")

### Kaynaklar ve bağımsızlık
- Okunan: `CLAUDE.md`, `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md`, bu klasörün kaynakları (README, `model.py`, `senaryolar_elle.py`, `test_model.py`, `mutasyon.py`, `uretici.py`,
  `uret_beklenen.py`; `senaryolar/` yalnız listelendi), `docs/erp/MUHASEBELESTIRME-KURAL-KITABI.md` (§1 G-1…G-8 ve §3 satırları aranarak), `…-EK-1.md` / `…-EK-2B.md` (aranarak;
  EK-2B 28, 33, 35), `docs/devir/DEVIR-PLANI.md` (G0–G3; §1 / §4 aranarak), `docs/BANKA-MODULU-PLAN.md` YALNIZ §3.11b, `docs/2.5.0-IS-LISTESI.md` A (satır 1–83), C ve D (161–299);
  B ve E okunmadı. Tam liste ajan raporunda.
- `server/`, `client/`, `bulut/`, `packaging/`, `tools/` (yalnız `node tools/kanit.mjs kos` ÇALIŞTIRILDI), öteki `test/` klasörleri (sürücü dahil), `docs/kanit/` (kendi kanıtları
  dışında), git geçmişi / farkı OKUNMADI; program çalıştırılmadı. Git: `git merge --ff-only e6e5610f` (çıktının son üç satırı `test/` ve `tools/` altındaki üç yeni dosyanın ADINI
  gösterdi — açılmadı), `git status -s`, `git branch --show-current`, `git log --oneline -3` (yalnız başlıklar), `git archive e6e5610f test/bagimsiz/muhasebe` (eski kâhin kopyası,
  kırmızı kanıtı için, not defterinde), bitişte kendi yollarımın `git add` + `git commit`'i.
- Birincil kaynak denemesi: `mevzuat.gov.tr` (2429 sayılı Kanun) ve `vakithesaplama.diyanet.gov.tr` (dinî günler) bu oturumun ağ ayarında ERİŞİLEMEDİ (ENOTFOUND) → 2429 metni
  ve dinî bayram tarihleri birincil kaynaktan DOĞRULANMADI; gün listesi kâhinin bilgisi.

### Karar metinleri (AYNEN, iş listesi D "KULLANICI KARARI 06.11 04:50 UTC")
- **S14 = A:** şüpheli alacaklı caride faturaya BAĞLI alınan çek / senet bağlı faturanın durduğu hesaptan düşer (şüpheliye aktarılmış fatura 128, sonradan kesilmiş 120).
- **S15 = A:** taksit kartında tahsilatı olan faturanın İptal Et'i kabul; kart kapanır, kartın tahsilatları carinin avansı olur (S5 / EK-2B 35 ile aynı).
- **S18 = A:** kilitli dönemde alınıp kilit günü sonunda tamamen dağılmamış (avans) çek karşılıksız dönerse çekin TAMAMI ayrı borç.
- **S19 = A:** S11 / R3 kararı karşılıksızın yazıldığı andaki kilide göre bir kez verilir; kilit sonradan ilerletilirse değişmez.
- **S20 = A:** yedekte Kasa açılışından önce tarihli Kasa hareketi varsa geri yükleme veriyi aynen getirir (G-7); S12 kuralı yalnız yeni kayıtta; Mutabakat Testi uyarı verir.
- **S21 = A:** POS valörü resmî tatile düşerse bir sonraki iş gününe kayar.
- Seçeneklerin öbür yüzü (iş listesi C): S14 B "her durumda 128'den"; S15 B "reddedilir, iade faturası kesilir"; S18 B "kilitten sonraki kapanış S8 gibi geri alınır"; S19 B "her
  türetmede güncel kilide göre"; S20 B "geri yükleme reddedilir ya da hareket ayıklanır"; S21 B "verilen valör aynen".

### Kural başına yorum (önce yorum, sonra kod — ders 40)
| # | Karar | Kâhin yorumu | Senaryo / test | Mutant |
|---|---|---|---|---|
| Y1 | S14 kapsam | Çek / senet tahsilatı (`yol` cek / senet), `fatura` bağı (Kapatılacak Fatura ya da formdaki peşin), carinin tahsilat günü AÇIK şüpheli kaydı var (kalan > 0, kayıt tarihi ≤ tahsilat). Açık kayıt yoksa S14'ün konusu yok | s68 | B40 |
| Y2 | S14 "şüpheliye aktarılma anı" | Faturanın durduğu hesap TAHSİLAT ANINDA okunur (aynı gün K3 gün sırası: al → karşılık → değersiz → alacak satırı → çıkar): faturanın açık kısmı şüpheli kuyruğunda mı (J-01 açık borçları vade sırasıyla taşır, M13). Fatura kayıttan SONRA kesildiyse, kayıt tutarı ona yetmediyse ya da Şüpheliden Çıkar ile döndüyse → 120. Değersizle kapanan fatura açık değildir (senaryo yok) | s68 C1, C2 | B40, B40b |
| Y3 | S14 tutar ve kayıt | Şüpheli kuyruğundaki kısım kadar A 128 — o kalemi TAŞIYAN kayıttan (K3'ün "en eski kayıt önce"si burada uygulanmaz: bağ hedefini kapatır, karar (2)); kuyrukta o kalem kapanır. K6 (karşılık > kalan → 644) aynen. Faturanın 120'deki kısmı A 120 bağla kapanır | s68 C1 (644), C2 (iki açık kayıt) | B40d |
| Y4 | S14 sınır | SUPHELI_NORMAL_ASIM yalnız 120'ye kalan (normal) kısma uygulanır: 128'den düşen kısım "normal cari hesaba işlenen" değildir (plan §3.11b/2 sınır cümlesi). Eski kâhinde bağlı çekin tamamı sınıra girdiği için şüpheli faturaya bağlı çeklerin çoğu reddediliyordu | s68 C1, C2, C3 | B40c |
| Y5 | S14 kısmi (KULLANICIYA SORULMALI 2) | Fatura KISMEN aktarılmışsa (bir kısmı 128, bir kısmı 120) ve çek iki kısmın toplamından küçükse hangisi önce kapanır — metin söylemez. Çek iki kısmın toplamı kadar ya da büyükse tek okuma (ikisi de kapanır; s68 C3). Kısmi durumda model şüpheli kısmı önce düşer (K3 "önce şüpheliden") ve `gecikmis.kahin_susuyor` "S14_KISMI" yazar | birim `test_S14_kismi_kahin_susar` | — |
| Y6 | S14 fazla / öbür yollar (KULLANICIYA SORULMALI 2) | Çekin faturanın açık kısımlarını aşan fazlası ve nakit / havale / POS ile bağlı tahsilat karar metninde yok → plan §3.11b/2 (b) aynen (bağlı tahsilat normal, 120; sınırıyla). Senaryo yok | — | — |
| Y7 | S14 karşılıksız | S14 çekinin karşılıksızı R20 aynen (128'e düşen kısım vade karşılıksız günü ayrı kalem) — senaryo yok (DENENMEYEN) | — | — |
| Y8 | S15 = EK-2B 35 (3) + S5 | İptal kabul; faturanın kendi kartının taksitleri kuyruktan çıkar; kart tahsilatlarının bağı çözülür, bağsız alacak olur ve TYK'da KENDİ TARİHİNDE dağılır (karar (1); carinin başka açık borcu varsa onu kapatır, yoksa avans). Formdaki peşin faturayla düşer (S5, F-15). Kısmi taksit tahsilatı aynı. Kilitli dönemdeki fatura iptal edilemez (F-15, G-7: KILITLI_DONEM). Sayısal sonuç bakım 2 R9 ile AYNI — model zaten EK-2B 35 (3) ile böyleydi | s69, s58 | B41, B41b |
| Y9 | S15 "kart kapanır" | Tahsilatı olan kart iptalde KAPALI görünür, açık taksiti yok (`kartlar` raporu {kapali: true, taksitler: []}); tahsilatsız kartlı faturanın silinmesi / iptali EK-2B 35 (1) aynen: kart kalkar (raporda yok). Ayrım karar metninden ("kapanır") ve EK-2B 35 (1)'den ("kalkar") | s69, s58 C3 | B41c |
| Y10 | S18 | S11'in tetiği evrakın L günündeki dağılımına artık BAKMAZ: evrakın tahsilat (ciro ödemesi) kalemi tarihi ≤ L ve karşılıksız > L → tahsilat kalemi kalır (kilitten önce de sonra da kapattığı kalemler kapalı), karşılıksız tutarın TAMAMI ayrı borç (vade karşılıksız günü, M1c). Karşılıksız anında hâlâ dağılmamış kısım (avans) TYK'da bu ayrı borca uygulanır (net). Bakım 3'ün "S11_AVANS" susması kalkar; sayı aynı (model bu sayıyı zaten veriyordu). Devirde avans net satırla taşınır, evraka bağlanmaz → devirli = devirsiz | s66, birim `test_S18_avans_evrak_tamami_ayri_borc` | B34 |
| Y11 | S19 kilit | L = kaydın YAZILDIĞI andaki dosya kilidi (kaynakta saklanır). S11: karşılıksız (ciro dönüşü) kaynağının L'si; kilit sonradan ilerlese de karar değişmez. Kilit KALDIRILIRSA EK-2B 28 ("kural o dönem için kalkar") → etkin L = min(yazılış kilidi, güncel kilit); modelde kilit kaldırma olayı yok (yalnız formül, DENENMEYEN) | s67 C1, C3 | B35 |
| Y12 | S19 ↔ R3 | Karar metni "S11 / R3" der; R3'te karşılıksızın karşılığı BAĞDIR (Kapatılacak Fatura tahsilatı / ödemesi, iade → asıl fatura, kart tahsilatı, fatura kartı açılışı, Mahsup Et): R3 kararı bağın yazıldığı kilide göre. Yazıldığında açık dönemdeki bağsız kapanışı geri almış (karar (2)) bağ, kilit o kapanışı kapsayacak biçimde ilerletilse de geri almış kalır; kilit notu yazılmaz (kâhin yorumu — BAŞ MİMAR değerlendirir) | s67 C2 | B35b |
| Y13 | S19 düzeltme | Düzeltilen kaydın yazılış kilidi değişmez ("bir kez") — senaryo yok | — | — |
| Y14 | S19 × devir (KULLANICIYA SORULMALI 1) | Devirden ÖNCE (kilit < K iken) yazılmış K sonrası kayıt (Ocak'ta girilen Aralık çekinin karşılıksızı, Aralık faturasına Ocak bağı): devirli dosyada evrakın tahsilatı / bağın hedefi arşivde → kendiliğinden M1c / G2; S19 harfiyen ise yazılış anındaki S8 / karar (2) sonucu kalmalı (devir taşımalı, D4'e iş). Kâhin KURAL KURMAZ, bakım 2 / 3 davranışını sürdürür: devir, K sonrası bütün kayıtları K kilidiyle değerlendirir (devirli = aynı K kilidi altında yazılmış devirsiz eş, EK-2B §5.3; S11 "devirli ve devirsiz aynı"). Devir raporu `s19_devir` bu kayıtları listeler | devir raporu, üretici | B35c |
| Y15 | S20 "geri yükleme" | İki yol: (a) Silinenler'den geri yükleme (G-7: "maddesi aynen geri gelir"), (b) yedekten geri yüklenen eski sürüm verisi (olay dilinde `yedekten: true` = kayıt geri yüklenen yedekte / göç verisinde vardı). İkisinde de S12 (KASA_ACILIS_ONCE) ve açılışın ilk girişteki R8'i uygulanmaz; veri aynen | s70 (a), s71 (b) | B42, B42b |
| Y16 | S20 "yalnız yeni kayıtta" | Geri yüklemeden sonra açılıştan önce tarihli YENİ Kasa hareketi yine KASA_ACILIS_ONCE. Açılışın düzeltilmesi R8 aynen (ilk Kasa hareketi — geri yüklenen dahil — sonrasına alınamaz; öne alma serbest, uyarı kalkar) | s70, s71 | — |
| Y17 | S20 ↔ değişmez (8) | Mutabakat Testi uyarısı: yeni rapor `mutabakat_uyarilari {tarih}` → [{kod KASA_ACILIS_ONCESI_HAREKET, kaynak, tarih, acilis}]. Değişmez `kasa_acilis_ilk` (EK-2 §4 (8)) artık yalnız GERİ YÜKLENMEMİŞ kayıtta hata sayar: hareketin kaynağı ya da en erken açılışın kendisi geri yüklendiyse uyarı, hata değil (S20'nin açık istisnası). Geri yüklenmemiş kayıt açılıştan önceye düşerse (modelin reddi atlanırsa) değişmez yine kırmızı | s70, `test_kasa_acilis_ilk_hareketten_sonra_yakalanir` | B42c, B42d |
| Y18 | S20 ↔ T12 (KULLANICIYA SORULMALI 3) | T12 (BAŞ MİMAR KARARI: Kasa hareketini düzeltmeyle açılış öncesine taşıma red) aynen. Geri yüklenmiş açılış öncesi kaydın tarihi değişmeden düzeltilmesi (ör. tutar) bugünkü kâhinde T12 ile reddedilir; "S12 yalnız yeni kayıtta" ifadesi düzeltmeyi serbest de okutabilir → iki okuma; senaryo yok | — | — |
| Y19 | S21 takvim | 2429 sayılı Kanun md. 1–2 (kâhinin bilgisi; birincil metin bu oturumda açılamadı): TAM GÜN 1 Ocak, 23 Nisan, 1 Mayıs, 19 Mayıs, 15 Temmuz, 30 Ağustos, 29 Ekim; YARIM GÜN 28 Ekim (13:00'ten) ve Ramazan / Kurban arifesi (13:00'ten); dinî bayram günleri (Ramazan 3, Kurban 4 gün). Dinî bayram tarihleri DOĞRULANMADI (kâhinin bilgisi: Ramazan 2026-03-20..22, Kurban 2026-05-27..30, Ramazan 2027-03-09..11, Kurban 2027-05-16..19); model arifeden bir gün önce – bayramdan bir gün sonra pencereyi belirsiz sayar. Hafta sonu (Cumartesi, Pazar) iş günü değildir (ana oturum K3) | birim `test_S21_tatil_takvimi` | — |
| Y20 | S21 kural | Etkin valör = nominal valörden (POS'un verdiği valör günü: çekim + gün; olay dilinde `valor`) başlayarak İLK İŞ GÜNÜ (hafta sonu da tam gün resmî tatil de değil); zincir: tatil + hafta sonu (1 Mayıs 2026 Cuma → 4 Mayıs Pazartesi; 1 Ocak 2027 Cuma → 4 Ocak). 108 → 102 etkin valör günü (D-01); KG-6 komisyon tarihi değişmez (çekim günü); POS iadesi "valörden önce mi" etkin valöre göre (D-04); devirde bekleyen POS etkin valöre göre (N-11). Şimdi Aktar (aktarım tarihi, kullanıcı işlemi) kaydırılmaz | s72, s23 | B44, B44b, B44c |
| Y21 | S21 belirsiz günler (KULLANICIYA SORULMALI 4) | Yarım günler (28 Ekim, arife) iş günü mü — metin söylemez; dinî bayramlar doğrulanmadı; bayram takvimi olmayan yıllar (2026–2027 dışı) bilinmez. Kâhin SUSAR: nominal valör ya da kaydırma yolu bu günlere değerse "senaryo hatası" (AssertionError); senaryolar yalnız sabit tatillerle kurulur | birim `test_S21_belirsiz_valor_kahin_susar` | — |
| Y22 | S21 kapsam dışı | Donmuş 2.4.9 türetmesi S21'siz (yalnız hafta sonu; 2.4.9 bu kuralı bilmez). Banka transfer valörü (K-07) kaydırılmaz (karar yalnız POS) | — | — |
| Y23 | S21 üretici | Hafta sonu kaydırması üreticide kalır (senaryo valörü iş günü); sabit resmî tatilden KAÇINMA KALDIRILDI (model kaydırır); belirsiz günlerden kaçınma sürer (rastgele sayı tüketmeden öbür valör seçenekleri, hiçbiri olmazsa havale) | hijyen `test_pos_valoru_belirsiz_gune_dusmez` | — |

### Önceki beklentilerle çelişen yerler (eski → yeni, nedeni)
- `s58` `kt3` (C3: tahsilatlı kartın faturası iptal): `{}` → `{"TK2": {"kapali": true, "taksitler": []}}` — S15 "kart kapanır" (Y9). Sayılar aynı.
- `test_S11_avans_kahin_susar` → `test_S18_avans_evrak_tamami_ayri_borc`: `kahin_susuyor` [("S11_AVANS", 10000)] → yok; gecikmiş (11.01) 10000, açık kalem yalnız karşılıksız (S18, Y10).
- Hijyen `test_pos_valoru_resmi_tatile_dusmez` → `test_pos_valoru_belirsiz_gune_dusmez`: sabit resmî tatile düşen valör artık serbest (S21; model kaydırır), belirsiz güne düşen yasak (Y21, Y23).
- Model POS valörünü hafta sonundan da kaydırır (eski: valör aynen): `s23`'ün 2027-01-02 (Cumartesi) valörü → 2027-01-04; s23'ün elle değerleri (31.01 raporları) DEĞİŞMEZ.
- Mutant B31d (S11 avansında kâhin susmaz) KALDIRILDI (S18 ile susma yok) → B34 (avansta S8). Kodu taşınan mutantların metni yeni koda taşınır: B03, B12, B30, B31, B31b, B31c, B33d,
  M57, N33.
- Üretici `devirsiz()`: kilit (K) eşin SONUNA değil, K sonrası ilk kaydın ÖNÜNE konur, Devri Yenile düzeltmeleri (≤ K) ondan önce. S19 ile sona konan kilit önceki kayıtları kapsamaz;
  devirli dosyanın kayıtları (Y14) K kilidiyle değerlendirildiği için eş de "K kilidi altında yazılmış" olmalı. Aynı tarihli kayıtların göreli sırası değişmez (düzeltmeler ≤ K,
  ötekiler > K).
- Tohumlu senaryolar: üretici değişti (sabit tatil valörü, devirsiz eş) → `rastgele-*.json` ve beklenenleri yeniden üretilir. Devir raporlarına `s19_devir` anahtarı eklenir
  (beklenen dosyaları yeniden üretilir; elle değer değişmez).

### KULLANICIYA SORULMALI / KÂHİN SUSUYOR (kodlanmadı ya da yalnız gözlem; para / kime hatırlatma → ders 43)
1. **S19 × devir (Y14):** Aralık'ta alınıp Aralık faturasını kapatan çek, kilit Kasım'dayken (ya da kilit yokken) Ocak'ta karşılıksız girildi → S19 ile fatura kendi vadesiyle yeniden açıldı
   (S8). Sonra devir yapıldı. A (kâhinin bugünkü davranışı): devir K sonrası kayıtları K kilidiyle değerlendirir → fatura kapalı, karşılıksız tutar ayrı borç (vade karşılıksız günü);
   devirle gecikmiş / hatırlatma değişebilir; D4'e ek iş yok. B (S19 harfiyen): yazılış anındaki S8 sonucu kalır → devir, karşılıksızla yeniden açılmış Aralık faturasını açık kalem olarak
   (kendi vadesiyle) taşır (D4'e iş). Aynı soru Ocak'ta girilip Aralık'taki bağsız kapanışı geri almış (karar (2)) bağ için de geçerli. Örnek: 01.11 F 10.000 vade 31.03 · kilit 30.11 ·
   20.12 çek (F'ye bağlı) · 15.01 karşılıksız · 20.01 devir → 16.01–31.03 arası gecikmiş A: 10.000, B: 0. Kâhin A'nın sayısını verir; devir raporu `s19_devir` bu kayıtları listeler.
2. **S14 ayrıntıları (Y5, Y6):** (a) kısmen aktarılmış faturaya bağlı, faturanın iki kısmının toplamından küçük çek — önce 128 kısmı mı, 120 kısmı mı (kâhin şüpheliyi önce düşer,
   "S14_KISMI" susar); (b) çekin faturanın açık kısımlarını aşan fazlası; (c) nakit / havale / POS ile şüpheliye aktarılmış faturaya bağlı tahsilat (karar yalnız çek / senet; kâhin (b)
   kuralıyla 120 — sınır nedeniyle çoğu reddedilir).
3. **S20 × T12 (Y18):** geri yüklenmiş, açılıştan önce tarihli Kasa kaydının tarihi değişmeden düzeltilmesi: A reddedilir (T12'nin bugünkü okuması), B kabul (S20 "yalnız yeni kayıtta").
4. **S21 yarım gün (Y21):** valör 28 Ekim ya da bayram arifesine (öğleden sonra tatil) düşerse o gün mü, ertesi iş günü mü. Ayrıca dinî bayram tarihleri birincil kaynaktan doğrulanmalı.
5. Sürer: bakım 2 listesinin 3 (fatura durumunda Alacak Yaz), 4 (aynı gün sırası), 5 (Mevcut Borç kartının ayrılmış kısmı), 6 (eski kapama), 7 (16, 17, 22); bakım 3'ün 4'ü (program
   iletisi). Bakım 3'ün 1, 2, 3, 5'i bu bakımda kural oldu (S18, S19, S20, S21).

### Elle beklenenlerin yazılış sırası (bakım 4)
- bd30057e: yorum (Y1–Y23), s66–s72, s58 `kt3` değişikliği, birim testleri (`test_S18_avans_evrak_tamami_ayri_borc`, `test_S14_kismi_kahin_susar`, `test_S21_tatil_takvimi`,
  `test_S21_belirsiz_valor_kahin_susar`) ve hijyen `test_pos_valoru_belirsiz_gune_dusmez` model DEĞİŞTİRİLMEDEN ÖNCE commit'lendi. Eski modelle 129 testten 14'ü beklenen nedenle
  kırmızı (`docs/kanit/2026-11-06/kahin4-eski-model-kirmizi.*`); nedenler ayrı dökümde (`kahin4-eski-model-neden.txt`: eskinin bilmediği `mutabakat_uyarilari` raporu atlanarak
  elle anahtar başına beklenen ↔ eski değer ve eski değişmez hataları — s58 1, s66 3 (S11_AVANS susması), s67 5 (güncel kilit okuması), s68 28 (bağlı çek 120 + üç
  SUPHELI_NORMAL_ASIM), s69 1, s70 3 (değişmez `kasa_acilis_ilk` kırmızı + rapor yok), s71 9 (yedekteki kayıtlar reddedildi), s72 12 (valör tatilde)).
- Model değiştikten sonra ilk koşuda HİÇBİR elle değer değişmedi (tek kırmızı dosya güncelliğiydi; beklenen dosyaları yeniden yazıldı). Eski elle senaryoların beklenen dosyalarında
  fark yalnız s58 `kt3` ve devir raporlarına eklenen `s19_devir` anahtarı (karşılaştırma eski kâhin kopyasının dosyalarıyla, not defterindeki betikle).
- Sonradan elle eklenen tek birim testi: `test_S14_hedef_kalem_kapanir` — mutant tasarımında görüldü: S14'te şüpheli kuyruğunda HANGİ kalemin kapandığını (bağlı fatura mı, vadesi ilk
  gelen mi) hiçbir senaryo ölçmüyordu (B40f sağ kalırdı). Beklenen Y3'ten elle (Şüpheliden Çıkar'dan sonra açık kalem yalnız F4).

### Yeni senaryolar, testler ve mutasyonlar
- Elle senaryolar (7, toplam 73): s66 (S18 — tamamen avans / kısmen dağılmış / karşılıksız anında avansı kalan çek; devirli = devirsiz), s67 (S19 — S8 yazılmış karşılıksız, S11 yazılmış
  karşılıksız, R2 yazılmış bağ; kilit iki kez ilerletilir), s68 (S14 — aktarılmış fatura 128 + K6 644, sonradan kesilmiş fatura 120, kısmen aktarılmış faturanın iki kısmı, Şüpheliden
  Çıkar ile dönmüş fatura 120, iki açık kayıtta kalemi taşıyan kayıt, sınır), s69 (S15 — peşin + kartlı fatura, kısmi kart tahsilatı, iptal, kart kapalı, tahsilatlar F0'ı kendi
  günlerinde kapatır; kilitli dönemde iptal red), s70 (S20 Silinenler'den geri yükleme), s71 (S20 yedekten eski veri; öne alma uyarıyı kaldırır), s72 (S21 — 23 Nisan, 1 Mayıs +
  hafta sonu, 29 Ekim, 1 Ocak + devir; tatil günü POS iadesi).
- Birim (130 test): `test_S18_avans_evrak_tamami_ayri_borc` (eski `test_S11_avans_kahin_susar`'ın yerine), `test_S14_kismi_kahin_susar`, `test_S14_hedef_kalem_kapanir`,
  `test_S21_tatil_takvimi`, `test_S21_belirsiz_valor_kahin_susar`; hijyen `test_pos_valoru_belirsiz_gune_dusmez` (eski `test_pos_valoru_resmi_tatile_dusmez`'in yerine; en az 4 valör
  sabit tatile düşer).
- Üretici: sabit tatilden kaçınma kalktı (tohum 2'de P89 valörü 2026-04-23 → model 24.04'e kaydırır); tohum 2'de S14 yolu da işler (P227 şüpheliye aktarılmış faturaya bağlı çek →
  128); `devirsiz()` kilidi K sonrası ilk kaydın önüne koyar. Rastgele sayı akışı değişmedi.
- Mutantlar: B31d kaldırıldı; 20 yeni (B34, B35, B35b, B35c, B40, B40b, B40c, B40d, B40e, B40f, B41, B41b, B41c, B42, B42b, B42c, B42d, B44, B44b, B44c) → liste 155. Kodu taşınan eski
  mutantların metni yeni koda taşındı (B03, B12, B30, B31, B31b, B31c, B33d, M57, N33; anlamları aynı). Modelde YALNIZ mutasyonun çağırdığı yardımcı: `Dosya.l_sonu_acik`
  (B34; bakım 3'ün eski T1 okuması).

### Sürücü için (programla karşılaştırmadan önce)
- **S14:** yeni olay alanı yok. Şüpheli kaydı açık caride `tahsilat` `yol` cek / senet + `fatura`: 128'den düşen kısım şüpheli kuyruğundaki bağlı fatura kalemi kadar, o kalemi taşıyan
  kayıttan; kalan 120 (bağ). `supheli_kayitlari` raporundaki kayıt kalanları ve 128 / 129 / 644 karşılaştırılır. `gecikmis.kahin_susuyor` "S14_KISMI" → bu carinin o tarihteki 120 /
  128 ayrımı ve gecikmiş karşılaştırması ATLANIR (KULLANICIYA SORULMALI 2). SUPHELI_NORMAL_ASIM yalnız 120'ye kalan kısma.
- **S15:** iptal artık kabul (programın bugünkü reddi B'dir → fark beklenir, Ç7b). `kartlar` raporunda tahsilatlı kartı iptal edilen kart `{kapali: true, taksitler: []}`; tahsilatsız
  kart (iptal ya da silme) raporda YOK. Kart tahsilatları bağsız alacak (TYK'da kendi tarihinde).
- **S18:** `kahin_susuyor` "S11_AVANS" KALKTI (bakım 3'teki atlama listesinden çıkarılır); bu cariler artık karşılaştırılır.
- **S19:** kilit = kaydın yazıldığı andaki kilit. Senaryoda `donem_kilitle` olayının konumu anlamlıdır: kilitten ÖNCE girilen karşılıksız / bağ, kilit sonra ilerlese de eski kilide göre
  değerlendirilir (s67). Sürücü olayları senaryo sırasıyla girmeli. Devir raporu yeni anahtar `s19_devir` = devirden önce (kilit < K iken) yazılmış K sonrası karşılıksız / bağ
  kaynakları — bu kayıtlarla ilgili devirli gecikmiş farkı kural kimliği "S19-DEVIR" ile ayrı listeye alınır (KULLANICIYA SORULMALI 1; G5).
- **S20:** yeni olay alanı `yedekten: true` (herhangi bir kaynak olayında) = kayıt geri yüklenen yedekte / eski sürüm verisinde vardı: sürücü bu kaydı programın YENİ kayıt yolundan değil,
  eski sürümün (v2.4.9) gerçek koduyla üretilmiş veri + yedekten geri yükleme ile kurar (ders 17); kurulamıyorsa senaryo DENENMEYEN. Yeni rapor `mutabakat_uyarilari {tarih}` →
  [{kod KASA_ACILIS_ONCESI_HAREKET, kaynak, tarih, acilis}] (programın Mutabakat Testi uyarısıyla eşlenir; metin / kod sürücüde). Silinenler'den geri yükleme (`geri_yukle`) açılış
  öncesine düşse de kabul.
- **S21:** `valor` = NOMİNAL valör (POS'un verdiği valör günü; çekim + gün sayısı). Program etkin valörü hafta sonu ve tam gün resmî tatilden sonraki iş gününe kaydırmalı. s23'ün
  2027-01-02 (Cumartesi) valörü artık 2027-01-04'te bankaya geçer. Senaryolarda valör hiçbir zaman belirsiz güne (28 Ekim, bayram penceresi) düşmez; düşerse kâhin hata verir.
  Banka transfer valörü (K-07) kaydırılmaz.
- Değişmez: `kasa_acilis_ilk` geri yüklenen kayıtta hata saymaz (programın Mutabakat Testi bunu uyarı vermeli, kırmızı değil).

### DENENMEYEN (bu bakım)
- Programla karşılaştırma (sürücü güncellemesi ayrı iş); S15'te programın bugünkü reddi ve S21'de programın valör kaydırması bilinmiyor (kod okunmadı).
- S14: kısmi aktarılmış faturaya bağlı küçük çek (yalnız susma birimi), çek fazlası, nakit / havale / POS bağlı tahsilat (KULLANICIYA SORULMALI 2), S14 çekinin karşılıksızı, değersizle
  kapanmış faturaya bağ, devirli yeni yılda şüpheliye aktarılmış (devreden) faturaya bağlı çek (yalnız tohum 2'nin arşiv dönemi), formdaki peşinin çek olması.
- S15: çekle alınmış kart tahsilatının iptalden sonra karşılıksız dönmesi (kart_tahsilati işareti); iptal edilen faturanın Mevcut Borç kartının (R4) ayrıca iptali.
- S19: kilit kaldırma olayı (formül var, olay yok); düzeltilen kaydın yazılış kilidi; devir öncesi yazılmış kayıtların S19 okuması (KULLANICIYA SORULMALI 1 — kâhin bakım 2 / 3 davranışında).
- S20: geri yüklenmiş açılış öncesi kaydın düzeltilmesi (KULLANICIYA SORULMALI 3); açılışın kendisinin geri yüklenmesi (değişmez istisnası kodlandı, senaryo yok); şirket düzeyinde yedek
  geri yükleme mekanizması (model olay bayrağıyla temsil eder); Devri Yenile ile birlikte.
- S21: yarım günler ve dinî bayramlar (KULLANICIYA SORULMALI 4, DOĞRULANMADI); 2026–2027 dışı yıllar (kâhin susar); Şimdi Aktar'ın tatil günü; KG-6 B dalında (geçersiz) komisyonun
  kaydırılmış valör günü.

## Kâhin bakımı 5 (06.11.2026, kodu görmeyen ajan; kullanıcı kararı 06.11 06:26 UTC S24, S25, S26, S27 — "a", hepsi A)

### Kaynaklar ve bağımsızlık
- Okunan: `CLAUDE.md`, `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md`, bu klasörün kaynakları (README, `model.py`, `senaryolar_elle.py`, `test_model.py`, `mutasyon.py`, `uretici.py`;
  `senaryolar/` yalnız üretildi / listelendi), `docs/2.5.0-IS-LISTESI.md` A (satır 1–83), C ve D (167–342) — B ve E okunmadı; `docs/erp/MUHASEBELESTIRME-KURAL-KITABI.md`, `…-EK-1.md`,
  `…-EK-2B.md` (aranarak: T-01…T-13, J-01…J-06, Ç-07, D-01, M-01, N-11, KG-6, M1f, madde 33), `docs/devir/DEVIR-PLANI.md` (G0–G2, G7, §1, §4.2). Tam liste ajan raporunda.
- `server/`, `client/`, `bulut/`, `packaging/`, `tools/` (yalnız `node tools/kanit.mjs kos` ÇALIŞTIRILDI), öteki `test/` klasörleri (sürücü dahil), `docs/kanit/` (kendi kanıtları
  dışında), git geçmişi / farkı OKUNMADI; program çalıştırılmadı. Git: `git merge --ff-only e1018cce` (çıktı yalnız dosya adları ve satır sayıları — açılmadı), `git status -s`,
  `git log --oneline -1`, `git archive e1018cce test/bagimsiz/muhasebe` (eski kâhin kopyası, kırmızı kanıtı için, not defterinde), bitişte kendi yollarımın `git add` + `git commit`'i.

### Karar metinleri (AYNEN, iş listesi D "KULLANICI KARARI 06.11 06:26 UTC")
- **S24 = A:** Ocak'ta devirden önce, kilit K'den gerideyken yazılmış karşılıksız / bağ → devir bu kayıtları K kilidiyle değerlendirir; fatura kapalı kalır, karşılıksız ayrı borç; Devir
  Raporu bu kayıtları listeler.
- **S25 = A:** (a) kısmen şüpheliye aktarılmış faturaya küçük çek → önce şüpheli kısım (128), kalan 120; (b) çekin açık kısmı aşan fazlası → carinin bağsız alacağı (avans, 120);
  (c) nakit / havale / POS ile şüpheliye aktarılmış faturaya bağlı tahsilat → S14 ile aynı (şüpheli kısım 128'den düşer).
- **S26 = A:** yedekten geri yüklenmiş, Kasa açılışından önce tarihli Kasa kaydının yalnız tutarı düzeltilirse kabul (tarih değişmiyor; Mutabakat Testi uyarısı sürer).
- **S27 = A:** valör yarım güne (28 Ekim, bayram arifesi) düşerse yarım gün İŞ GÜNÜ, valör kaymaz; dinî bayram günleri tam gün tatil, atlanır (tarihler resmî kaynaktan doğrulanır).
- Seçeneklerin öbür yüzü (iş listesi C): S24 B "S19 harfiyen — yazıldığı andaki sonuç (fatura yeniden açık) kalır, devir açık faturayı taşır"; S25 (a) B "önce 120", (b) B "reddedilir",
  (c) B "bugünkü kural (120)"; S26 B "reddedilir"; S27 B "yarım gün de tatil sayılır, valör sonraki iş gününe kayar".

### Kural başına yorum (önce yorum, sonra kod — ders 40)
| # | Karar | Kâhin yorumu | Senaryo / test | Mutant |
|---|---|---|---|---|
| Z1 | S24 kapsam | "Devirden önce, kilit K'den gerideyken yazılmış" = kaydın tarihi > K, YAZILIŞ kilidi < K ya da kilit yokken (S19, README Y11), devir olayından önce girilmiş. Türler bakım 4 Y14 / `s19_devir` ile aynı: karşılıksız (Ç-07; cirodaysa Ç-08 ciro dönüşü) ve bağ (Kapatılacak Fatura tahsilat / ödeme, iade → asıl fatura, kart tahsilatı, fatura kartı açılışı, Mahsup Et). Kilit = K iken yazılmış K sonrası kayıt zaten K kilidiyle yazılmıştır — listede YOK | s73 C1, C2, C3 | B55b |
| Z2 | S24 sonuç | Devir bu kayıtların S11 / R3 kararını K kilidiyle verir (bakım 4'te susarak sürdürülen davranış artık KURAL): evrakın tahsilatı (ciro ödemesi) ≤ K ise S11 — fatura arşivde kapalı kalır, karşılıksız TAM tutar yeni yılda ayrı borç (vade karşılıksız günü, M1c); bağın hedefindeki ≤ K bağsız kapanış geri alınmaz (karar (3); G2: kapanmış ≤ K faturaya bağ arşiv başvurusu, bağ bağsız gibi kendi gününde dağılır). Devirden ÖNCE canlıda S19 aynen (yazılış kilidi): devir bu kayıtların sonucunu DEĞİŞTİREBİLİR — gecikmiş / hatırlatma iki yönde (s73 C1: 16.01–31.03 arası 0 → 10000; C2: 01.02'de 10000 → 0). Bu, kararın A seçeneğinin açık sonucudur (iş listesi C: "A'da 10.000, B'de 0") | s73 | B55 |
| Z3 | S24 Devir Raporu | Devir raporunun `s19_devir` anahtarı = Z1 kayıtlarının kaynak kimlikleri (sıralı). Devirsiz eş AYNI K kilidiyle yazılmış sayılır (EK-2B §5.3; üretici `devirsiz()` kilidi K sonrası ilk kaydın önüne koyar) → M2 değişmezi istisnasız | s73 (`devir/s19_devir`), tohumlu | B55b, B35c |
| Z4 | S24 devirden sonra | Devirden sonra girilen kayıtlar kilit K ile yazılır (S19 aynen); listede yok. Devri Yenile Z1 kayıtlarını yeniden listelemez (devirden sonra hepsinin kilidi K) — senaryo yok (DENENMEYEN) | — | — |
| Z5 | S25 (a) | Faturanın tahsilat anındaki iki kısmı: şüpheli kuyruğundaki kısım (128; J-01 açık borçları vade sırasıyla taşır, M13) ve CH'deki açık kısım (120). Bağlı tahsilat ÖNCE şüpheli kısmı kapatır (A 128, o kalemi taşıyan kayıttan — aynı faturayı birden çok kayıt taşıyorsa en eski kayıt önce, K3 sırası; bakım 4 Y3), kalanı A 120 bağla faturanın 120 kısmını kapatır. Tahsilat şüpheli kısımdan küçükse hepsi 128; iki kısmın toplamı kadarsa ikisi de kapanır. Bakım 4'ün "S14_KISMI" susması KALKAR (Y5) | s74 C1 (küçük / ortanca), C3 (tam toplam), s75 C2 | B50, B50b |
| Z6 | S25 (b) | "Açık kısım" = şüpheli kısım + bağın 120'de kapatabildiği kısım (karar (2): bağ hedefini her durumda kapatır — hedefin bağsız kapanmış kısmı dahil). FAZLA = tutar − ikisi. Fazla carinin BAĞSIZ alacağıdır: A 120 (K3'le önce şüpheliden DEĞİL — karar metni "avans, 120"); TYK'da kendi gününde açık CH borçlarına S2 sırasıyla (karar (1)), yoksa avans (120 alacaklı → Bilanço 340, §7.3). SUPHELI_NORMAL_ASIM fazlaya UYGULANMAZ (B "reddedilir"in tersi); bağla 120'ye kalan kısma Y4 aynen | s74 C2 (fazla başka faturaya), C3 (fazla avans; eski kâhin reddederdi) | B51, B51b, B51c |
| Z7 | S25 (c) | "Nakit / havale / POS" = `yol` nakit, havale, pos; faturaya bağlı (Kapatılacak Fatura ya da formdaki peşin) + tahsilat günü açık şüpheli kaydı → Z5 / Z6 / Y2–Y4 aynen (S14 ile aynı). POS: brüt tutar (T-03) 128'den çekim günü düşer; komisyon (KG-6) ve valör (D-01, S21 / S27) değişmez. Formdaki peşin: fatura kayıttan sonra kesildiği için (aynı gün K3 sırası: Şüpheliye Al önce) şüpheli kısmı yok → 120 (değişmez) | s75 C1 (havale, karşılık 644), C2 (nakit küçük + ortanca), C3 (POS) | B52, B52b |
| Z8 | S25 kapsam dışı (KULLANICIYA SORULMALI 1) | Kredi Kartına İade (T-11, `yol` kart) ile şüpheli caride faturaya bağlı tahsilat: karar metni yalnız nakit / havale / POS sayar — plan §3.11b/2 (b) (120 + sınır) mı, S14 gibi mi, iki okuma → kâhin SUSAR (senaryo hatası; ret ya da kabul de söylenmez). "Normal Cari Hesaba İşle" ile birlikte faturaya bağlı tahsilat: bakım 4'teki çek davranışı sürer (S14 uygulanır) — senaryo yok (DENENMEYEN) | birim `test_S25_kart_kahin_susar` | — |
| Z9 | S26 | "Yedekten geri yüklenmiş" = kâhin dilinde geri yüklenmiş kayıt: `yedekten: true` (eski sürüm verisi) ve bakım 4 Y15 ile Silinenler'den geri yükleme (S20'de iki yol eşdeğer sayıldı — kaynak artık BAŞ MİMAR KARARI 06.11 07:59, iş listesi D; bakım 6 X12). Kayıt düzeltmeden ÖNCE Kasa açılışından önce tarihli Kasa hareketi; düzeltme tarihi değiştirmiyor (tarih verilmemiş ya da aynı) ve yalnız tutarı değiştiriyor → KABUL, T12 uygulanmaz; kayıt geri yüklenmiş kalır (Mutabakat Testi uyarısı sürer — `mutabakat_uyarilari`'nda aynı kaynak ve tarih; değişmez (8) istisnası sürer). Tarih açılıştan önceki BAŞKA bir güne değişiyorsa T12 aynen RED (KASA_ACILIS_ONCE); açılıştan sonraya alınırsa genel kural (kabul, uyarı kalkar). Geri yüklenmiş ama Kasa'ya yazmayan kaydı açılıştan önce Kasa'ya çeviren düzeltme T12 aynen RED | s76 | B53, B53b, B53c |
| Z10 | S26 kapsam dışı (KULLANICIYA SORULMALI 2) | Geri yüklenmiş, açılıştan önce tarihli Kasa kaydının tarihi değişmeden TUTAR DIŞINDA bir alanının (açıklama, cari, fatura bağı, yol …) düzeltilmesi: karar "yalnız tutarı" der, gerekçesi "tarih değişmiyor" — iki okuma → kâhin SUSAR (senaryo hatası). Kaydın kendisi değil Kasa AÇILIŞI geri yüklendiği için açılıştan önceye düşmüş yeni kaydın tutar düzeltmesi: S26 metni "geri yüklenmiş … kaydın" der → T12 aynen (red); senaryo yok (DENENMEYEN) | birim `test_S26_tutar_disi_alan_kahin_susar` | — |
| Z11 | S27 yarım gün | 2429 sayılı Kanun'un yarım günleri (28 Ekim 13:00'ten; Ramazan / Kurban arifesi 13:00'ten) İŞ GÜNÜ: POS valörü o güne düşerse kaymaz; hafta sonu / tatil kaydırması o güne değerse orada durur. Tam gün tatiller (sabit: 1 Ocak, 23 Nisan, 1 Mayıs, 19 Mayıs, 15 Temmuz, 30 Ağustos, 29 Ekim; dinî bayram günleri) ve hafta sonu atlanır (zincir). Donmuş 2.4.9 türetmesi yalnız hafta sonu (Y22 aynen); banka transfer valörü (K-07), Şimdi Aktar ve vade (M1f) kaydırılmaz | s77, birim `test_S21_tatil_takvimi` | B54, B54b |
| Z12 | S27 dinî bayram | "Tarihler resmî kaynaktan doğrulanır": kâhin yalnız resmî kaynaktan (Diyanet / Resmî Gazete) OKUDUĞU tarihleri tam gün tatil (bayram günleri) ve iş günü (arife) sayar; doğrulanamayan yılın / bayramın penceresi bugünkü gibi "belirsiz" kalır (arifeden bir gün önce – bayramdan bir gün sonra; kâhin susar, senaryo hatası). Haber sitesi tarihleri kâhine GİRMEZ. Bayram takvimi bilinmeyen yıllarda (2026–2027 dışı) sabit tam gün tatil dışındaki her gün belirsiz kalır (28 Ekim dahil — o yıllarda bayram günleri bilinmiyor). Doğrulama sonucu aşağıda "S27 bayram tarihleri" alt başlığında | birim `test_S27_bayram_tarihleri` | B54c |

### S27 bayram tarihleri (birincil kaynak denemesi, 06.11.2026)
- Ana oturum bu bakım için ağ ayarına `vakithesaplama.diyanet.gov.tr`, `www.mevzuat.gov.tr`, `www.resmigazete.gov.tr` ekledi. Sonuç:
  - `https://vakithesaplama.diyanet.gov.tr/dini_gunler.php` → sunucu **403 Forbidden** (Apache "You don't have permission"); başka bir istemci kimliğiyle deneme yapılmadı
    (ortamın erişim kuralı izin vermedi). WebFetch: ENOTFOUND.
  - `https://www.mevzuat.gov.tr/MevzuatMetin/1.5.2429.pdf` (2429 sayılı Kanun) ve `…/mevzuat?MevzuatNo=2429…` → iki denemede **zaman aşımı** (30 / 90 sn, 0 bayt).
  - `https://www.resmigazete.gov.tr/` ana sayfa açıldı (200); günlük fihrist sayfaları (`/eskiler/2026/MM/2026MMDD.htm`) çoğunlukla zaman aşımı / bağlantı sıfırlandı;
    okunabilen günlerde (listesi `docs/kanit/2026-11-06/kahin5-kaynak-denemesi.txt`) bayram / idari izin genelgesi YOK. 2027 bayramları için Resmî Gazete'de henüz metin
    beklenmez (genelgeler bayramdan kısa süre önce yayımlanır).
- Sonuç: dinî bayram tarihleri resmî kaynaktan **DOĞRULANMADI** → kâhin bayram pencerelerini (arife dahil) bugünkü gibi "belirsiz" tutar (Z12); yarım gün kuralı 28 Ekim için
  kodlandı (Z11), sabit tatiller aynen. İş listesi C'deki ana oturum arama tarihleri (haber kaynakları) kâhine GİRMEDİ. 2429 metni de birincil kaynaktan okunamadı (gün
  listesi kâhinin bilgisi; DOĞRULANMADI).

### Önceki beklentilerle çelişen yerler (eski → yeni, nedeni; G3)
- `test_S14_kismi_kahin_susar` → `test_S25_a_kismi_once_supheli`: `kahin_susuyor` [("S14_KISMI", 6000)] → yok; sayılar aynı (128 5000 + 120 1000; S25 (a) A, Z5). Eski kâhin aynı
  sayıyı veriyor ama kural saymıyordu.
- `test_S21_tatil_takvimi`: `tatil_turu("2026-10-28")` "belirsiz" → "yarim" (S27 A, Z11); yeni değerler: 2027-10-28 "yarim", 2028-10-28 "belirsiz" (bayram takvimi bilinmeyen yıl, Z12),
  `pos_etkin_valor` 28 Ekim'de kaymaz, 29.10.2027 → 01.11.2027.
- `test_S21_belirsiz_valor_kahin_susar`: senaryo hatası listesinden "2026-10-28" çıktı (S27: iş günü); yerine bayram penceresinden 2026-05-26, 2027-03-08 ve bilinmeyen yıl
  2028-10-28; `M.kos` örneği 28 Ekim yerine 26.05.2026 (pencere) valörüyle; 28 Ekim valörü artık bankaya o gün geçer (yeni beklenti).
- Hijyen `test_pos_valoru_belirsiz_gune_dusmez`: `U.belirsiz_mi(2026-10-28)` True → False (S27).
- Mutant B40e (S14 kısmi faturada kâhin susmaz) KALDIRILDI — S25 (a) ile susma yok; tersi B50c. Kodu taşınan eski mutantların metni yeni koda taşındı: B40c (`_s14_normal`),
  B44b (yarım gün iş günü koşulu); anlamları aynı.
- Elle senaryolarda (s01–s72) ve tohumlu senaryolarda sayısal beklenti DEĞİŞMEDİ: `uret_beklenen.py` yeniden yazınca s01–s72 ve `rastgele-1/2/3` senaryo + beklenen dosyalarının
  hiçbiri değişmedi (yalnız s73–s77 eklendi) — S25 (c), S26 ve 28 Ekim valörü eski senaryolarda ve tohumlarda tetiklenmiyor; tohum 1'de faturanın açık kısmını aşan
  bağlı şüpheli tahsilatı (S25 (b)) VAR ama eski kâhin de onu sınır içinde kabul ediyordu, sayı aynı (B51 bunu da yakalar: tohum 1 "beklenmeyen red"); S24 A bakım 4'ün davranışı.

### KULLANICIYA SORULMALI / KÂHİN SUSUYOR (kodlanmadı; para / kapama → ders 43)
1. **S25 × Kredi Kartına İade (Z8):** şüpheli alacak kaydı açık caride faturaya bağlı T-11 Kredi Kartına İade (müşteri parayı şirket kartına iade etti). A (öneri): S14 ile aynı (şüpheli kısım
   128'den; karar (c)'nin ilkesi — bağlı tahsilat faturanın durduğu hesaptan düşer). B: plan §3.11b/2 (b) aynen (120 + SUPHELI_NORMAL_ASIM sınırı). Kâhin: senaryo hatası (susar).
2. **S26 × tutar dışı alan (Z10):** geri yüklenmiş, açılıştan önce tarihli Kasa kaydının tarihi değişmeden açıklaması / carisi / fatura bağı düzeltilirse. A (öneri): kabul (S26'nın
   gerekçesi "tarih değişmiyor"; Mutabakat uyarısı sürer). B: T12 aynen red (karar yalnız tutarı saydı). Kâhin: senaryo hatası (susar).
3. **S27 bayram tarihleri:** resmî kaynak (Diyanet 403, Resmî Gazete arşivi zaman aşımı) bu ortamda tarih vermedi; kullanıcıdan / ana oturumdan resmî yayının (Diyanet dinî günler
   takvimi ya da Resmî Gazete genelgesi) metni gelirse kâhine işlenir — o zamana kadar bayram pencereleri belirsiz.
4. Sürer: bakım 2 listesinin 3, 4, 5, 6, 7; bakım 3'ün 4'ü (program iletisi). Bakım 4'ün 1 (S19 × devir → S24), 2 (S14 ayrıntıları → S25), 3 (S20 × T12 → S26), 4 (S21 yarım gün →
   S27) bu bakımda kural oldu.

### Elle beklenenlerin yazılış sırası (bakım 5)
- d6cffd99: yorum (Z1–Z12) — kod, senaryo ve testten önce, AYRI commit (ders 40).
- 816cba04: s73–s77, birim testleri (`test_S25_a_kismi_once_supheli`, `test_S25_kart_kahin_susar`, `test_S26_tutar_disi_alan_kahin_susar`, `test_S27_bayram_tarihleri`) ve değişen
  beklentiler (`test_S21_*`, hijyen) model DEĞİŞTİRİLMEDEN ÖNCE commit'lendi. Eski modelle 138 testten 11'i beklenen nedenle kırmızı (`docs/kanit/2026-11-06/kahin5-eski-model-kirmizi.*`);
  nedenler anahtar başına `kahin5-eski-model-neden.txt`'te: s74 27 anahtar (PB2 SUPHELI_NORMAL_ASIM — S25 (b) fazlası; PA1 / PA2 "S14_KISMI" susması — S25 (a)), s75 34 anahtar
  (PH, PP, PN2 SUPHELI_NORMAL_ASIM ve 120'ye düşen bağlı nakit — S25 (c)), s76 8 anahtar (6 red: tutar düzeltmeleri de T12 ile — S26), s77 koşu hatası (28 Ekim belirsiz — S27),
  `test_S25_kart` (eski kâhin reddediyor, susmuyor), `test_S26_tutar_disi` (eski kâhin reddediyor), `test_S25_a` (S14_KISMI), `test_S21_*` (28 Ekim belirsiz), hijyen (s77 valörü),
  dosya güncelliği. **s73 eski modelde YEŞİL** (0 anahtar farklı): S24 A, bakım 4'te Y14 olarak susarak sürdürülen davranışın KENDİSİ — kâhinde sayı değişmedi, yalnız kural
  oldu; testin dişi B55 / B55b mutantlarıyla gösterildi.
- acefd13a: model (Z1–Z12), mutantlar, üretici yorumu, s73–s77 senaryo / beklenen dosyaları. Model değiştikten sonra ilk koşuda HİÇBİR elle değer değişmedi (tek kırmızı dosya
  güncelliğiydi). Kanıt: `docs/kanit/2026-11-06/kahin5-test-utc.*`, `kahin5-test-istanbul.*` (138/138 iki saat diliminde), `kahin5-mutasyon.*`, `kahin5-mutant-deger.*`.

### Yeni senaryolar, testler ve mutasyonlar
- Elle senaryolar (5, toplam 78): s73 (S24 — iş listesi C örneği aynen; C2 bağ, C3 K kilidiyle yazılmış karşılıksız; devirden önce / sonra gecikmiş, açık kalem, hatırlatma,
  `s19_devir`), s74 (S25 (a) küçük / ortanca / tam toplam; (b) fazla başka açık faturaya ve avansa — Bilanço 340, K6 644), s75 (S25 (c) havale + karşılık, nakit küçük / ortanca,
  POS brüt + komisyon + valör), s76 (S26 Silinenler'den ve yedekten geri yüklenmiş kayıtların tutar düzeltmesi kabul; tarih değişikliği / Kasa'ya çevirme red; Mutabakat uyarısı
  sürer; açılıştan sonraya alınan kayıt uyarıdan çıkar), s77 (S27 28 Ekim 2026 / 2027 yarım gün; 29 Ekim 2027 Cuma + hafta sonu).
- Birim (138 test): `test_S25_a_kismi_once_supheli` (eski `test_S14_kismi_kahin_susar`'ın yerine), `test_S25_kart_kahin_susar`, `test_S26_tutar_disi_alan_kahin_susar`,
  `test_S27_bayram_tarihleri`; `test_S21_tatil_takvimi`, `test_S21_belirsiz_valor_kahin_susar` ve hijyen güncellendi (yukarıda).
- Mutantlar: B40e kaldırıldı; 15 yeni (B50, B50b, B50c, B51, B51c, B52, B52b, B53, B53b, B53c, B54, B54b, B54c, B55, B55b) → liste 169. Her kararın B seçeneği (B50, B51, B52, B53,
  B54, B55) ve en az bir sınır kayması (B50b küçük tahsilat, B51c sınır fazlaya, B52b POS, B53b / B53c tarih, B54b yarım gün bir gün kayık, B55b kilit = K). Yeni mutantların hepsi
  DEĞERLE (elle beklenen / birim değeri) yakalanıyor — yalnız değişmezle yakalanan yok (`docs/kanit/2026-11-06/kahin5-mutant-deger.*`). Modelde YALNIZ mutasyonun çağırdığı
  yardımcı: `Model._s24_harfiyen` (B55; S24 B'nin karşılıksız tarafı).

### Sürücü için (programla karşılaştırmadan önce)
- **S24:** yeni olay / alan yok. Devir Raporu `s19_devir` artık KURAL (bakım 4'te "S19-DEVIR" farkı ayrı listedeydi — G5): devirden önce kilit < K iken yazılmış K sonrası karşılıksız / bağ
  kayıtlarında devirli dosyanın gecikmiş / açık kalem farkı AYRI LİSTEDE DEĞİL, karşılaştırılır (s73).
- **S25:** `gecikmis.kahin_susuyor` "S14_KISMI" KALKTI (bakım 4'teki atlama listesinden çıkarılır). Şüpheli caride faturaya bağlı `tahsilat` yol nakit / havale / POS da S14 gibi
  (128 kısmı + 120); faturanın açık kısmını aşan fazla carinin bağsız alacağı (120) — program SUPHELI_NORMAL_ASIM vermemeli. Yol `kart` + fatura bağı + açık şüpheli kaydı:
  kâhin senaryo hatası verir, senaryo kurulmaz (KULLANICIYA SORULMALI 1). — Bakım 6'da KALKTI (S39 A; s78).
- **S26:** geri yüklenmiş (Silinenler'den ya da yedekten — `yedekten: true` kayıtlar v2.4.9'un gerçek koduyla üretilmiş veri + yedekten geri yükleme ile kurulur, ders 17) ve
  açılıştan önce tarihli Kasa kaydının `duzenle {tutar}` düzeltmesi KABUL; tarih değişikliği KASA_ACILIS_ONCE. Tutar dışı alan: kâhin senaryo hatası (KULLANICIYA SORULMALI 2).
  — Bakım 6'da açıklama ve cari için KALKTI (S40 A; s79); parantez dışı alanlarda daraltılmış susma sürer (bakım 6 X11).
- **S27:** POS valörü 28 Ekim'e düşerse o gün bankaya geçer (program kaydırmamalı). Senaryolarda valör ve kaydırma yolu dinî bayram penceresine (arife dahil) hiçbir zaman düşmez.

### DENENMEYEN (bu bakım)
- Programla karşılaştırma (sürücü güncellemesi ayrı iş).
- S24: Devri Yenile ile Z1 kayıtları (Z4), zincirleme ikinci devir, kilitsizken yazılmış karşılıksız (formül var — `k.kilit is None` listede; elle senaryo yok), ciro dönüşü (Ç-08)
  ve Mahsup Et / iade bağıyla S24 (tür listesi bakım 4 ile aynı; s73 yalnız Kapatılacak Fatura çeki ve bağlı nakit).
- S25: senet ile (b) fazla, iki kaydın taşıdığı aynı faturaya küçük tahsilat (en eski kayıt önce — kâhin yorumu, senaryo yok), hedefin bağsız kapanmış kısmını geri alan (karar (2))
  S14 tahsilatı, formdaki peşinin şüpheli caride (fatura kayıttan sonra kesildiği için 120), "Normal Cari Hesaba İşle" + fatura bağı (Z8), S25 tahsilatının karşılıksızı / iadesi.
- S26: Kasa açılışının kendisi geri yüklendiği için açılıştan önceye düşen yeni kaydın düzeltmesi (Z10; T12 aynen); geri yüklenmiş nakit ödeme (T-05) ve Bankadan Kasaya tutar düzeltmesi
  (aynı yol, elle senaryo yok).
- S27: dinî bayram günleri ve arife (DOĞRULANMADI — belirsiz); 2026–2027 dışı yıllar (kâhin susar); 28 Ekim'in hafta sonuna denk geldiği yıl (2026–2027'de yok).

## Kâhin bakımı 6 (06.11.2026, kodu görmeyen ajan; kullanıcı kararı 06.11 08:06 UTC S39, S40 — "a", ikisi A; BAŞ MİMAR KARARI 06.11 07:59 Z9)

### Kaynaklar ve bağımsızlık
- Okunan: `CLAUDE.md`, `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md`, bu klasörün kaynakları (README tamamı, `model.py`, `senaryolar_elle.py`, `test_model.py`, `mutasyon.py`, `uretici.py`,
  `uret_beklenen.py`; `senaryolar/` yalnız listelendi / üretildi), `docs/2.5.0-IS-LISTESI.md` A (satır 1–83), C ve D (171–418) — B ve E okunmadı; `docs/erp/MUHASEBELESTIRME-KURAL-KITABI.md`
  (§1 G-1…G-8, §3-T, §3-Ş, §3-C, §3-M, §3-R), `…-EK-1.md` (§1 adım 1–3), `…-EK-2.md` (Soru 31), `…-EK-2B.md` (madde 33), `docs/devir/DEVIR-PLANI.md` (G0, G2, G5),
  `docs/erp/MUHASEBE-CEKIRDEGI-PLANI.md` (§6, §14). Tam liste (satır aralıklarıyla) ajan raporunda.
- `server/`, `client/`, `bulut/`, `packaging/`, `tools/` (yalnız `node tools/kanit.mjs kos` ÇALIŞTIRILDI), öteki `test/` klasörleri (sürücü dahil), `docs/kanit/` (kendi kanıtları
  dışında; yalnız `kahin5-*` dosya ADLARI listelendi, açılmadı), git geçmişi / farkı OKUNMADI; program çalıştırılmadı. Git: `git merge --ff-only 7d6c6369` (çıktı yalnız dosya adları),
  `git status -s`, `git log --oneline -3` (başlıklar), `git branch --show-current`, `git archive 7d6c6369 test/bagimsiz/muhasebe` (eski kâhin kopyası, kırmızı kanıtı için, not defterinde),
  bitişte kendi yollarımın `git add` + `git commit`'i.
- Dinî bayram tarihleri bu bakımda ARANMADI (görev metni); bakım 5 Z12 aynen (bayram pencereleri belirsiz).

### Karar metinleri (AYNEN, iş listesi D "KULLANICI KARARI 06.11 08:06 UTC" ve "BAŞ MİMAR KARARI 06.11 07:59")
- **S39 = A:** şüpheli alacaklı caride faturaya bağlı Kredi Kartına İade → S25 / S14 ile aynı (önce şüpheli kısım, kalanı 120).
- **S40 = A:** geri yüklenmiş, Kasa açılışından önce tarihli kaydın tutar dışı alanı (açıklama, cari) tarih değişmeden düzeltilirse kabul; mutabakat uyarısı sürer.
- **Z9 (BAŞ MİMAR KARARI, ders 40):** S26 "yedekten geri yüklenmiş kayıt" Silinenler'den geri alınmış kayda da uygulanır. Gerekçe (iş listesi D): iki yolda da kayıt silinmeden önceki hâliyle
  (tarih, tutar, kimlik) aynen geri gelir; bakım 4 Y15'te kâhin ikisini zaten eşdeğer saydı; yaygın uygulama geri almayı kaydın devamı sayar; para sonucu S26 ile aynı yönde (uyarı sürer).
- Seçeneklerin öbür yüzü (iş listesi C): S39 B "120'ye ve şüpheli-normal aşım sınırına tabi"; S40 B "T12 ile red".

### Kural başına yorum (önce yorum, sonra kod — ders 40)
| # | Karar | Kâhin yorumu | Senaryo / test | Mutant |
|---|---|---|---|---|
| X1 | S39 kapsam | "Kredi Kartına İade" = olay dilinde `tahsilat` `yol: "kart"` (kitap T-11: B 309.NN / A CH; POS satışı oluşmaz). Faturaya bağlı (Kapatılacak Fatura, `fatura`) + carinin işlem günü AÇIK şüpheli kaydı (kalan > 0, kayıt tarihi ≤ işlem; aynı gün K3 gün sırası: al → karşılık → değersiz → alacak satırı → çıkar) → S14 / S25 kuralı (README Y1–Y4, Z5–Z7) AYNEN: kart S14 yollarına girer. Açık kayıt yoksa (ya da Şüpheliden Çıkar ile kapandıysa) bağlı kart iadesi 120'de (plan §3.11b/2 (b) aynen); bağsız kart iadesi K3 genel kuralıyla (EK-2 Soru 31 (b): alacak satırı → önce 128) — ikisi değişmez | s78 C1–C3, birim `test_S39_kart_iade_s25_ile_ayni` | B60 |
| X2 | S39 "önce şüpheli kısım" | Z5 aynen: faturanın şüpheli kuyruğundaki kısmı kadar A 128 — o kalemi TAŞIYAN kayıttan (Y3); kalanı A 120, bağla faturanın 120'deki kısmını kapatır. Küçük iade (< şüpheli kısım) tamamı 128; iki kısmın toplamı kadar iade ikisini de kapatır | s78 C1 (KI1 küçük, KI2 tam toplam) | B60 |
| X3 | S39 fazla ("kalanı 120") | Z6 aynen: faturanın açık kısmını (şüpheli kısım + bağın 120'de kapatabildiği kısım) aşan fazla carinin BAĞSIZ alacağıdır — A 120, TYK'da kendi gününde açık borçlara S2 sırasıyla, yoksa avans (120 alacaklı → Bilanço 340). SUPHELI_NORMAL_ASIM fazlaya uygulanmaz; K6 (karşılık > kalan → B 129 / A 644) aynen | s78 C2 (KI3 fazla başka açık faturaya, karşılık çözülür) | B62 |
| X4 | S39 sınır | SUPHELI_NORMAL_ASIM yalnız bağla 120'ye kalan kısma (Y4) — kart için de. Aynı gün açılan şüpheli kaydı: kayıt önce (K3 gün sırası; Y2), kart iadesi S39 ile 128'den. Kayıttan ÖNCEKİ gün kart iadesi: açık kayıt yok → 120 (bağ) | s78 C3 (KI0 kayıttan önce, KI4 aynı gün) | B61 |
| X5 | S39 defter / modül | Tek madde: B 309.NN (iade tutarının tamamı) / A 128 (şüpheli kısım) / A 120 (kalan); karşılık çözülmesi ayrı madde (J-04). Kart modülünde şirket kartı borcu iade tutarı kadar azalır (bölünmez); cari bakiyesi (120 + 128) iade tutarı kadar azalır | s78 (`yev0513`, `mod`) | — |
| X6 | S39 susma | Bakım 5 Z8 susması ("senaryo hatası", `test_S25_kart_kahin_susar`) KALKAR → `test_S39_kart_iade_s25_ile_ayni` | birim | — |
| X7 | S40 kapsam | "Geri yüklenmiş" = `yedekten: true` (eski sürüm verisi / yedek) ya da Silinenler'den geri yükleme (Z9, BAŞ MİMAR KARARI; S26 ile aynı tanım). Kayıt düzeltmeden ÖNCE Kasa açılışından önce tarihli Kasa hareketi yazıyor; düzeltme tarihi değiştirmiyor (tarih verilmemiş ya da aynı). Düzeltilen alan karar metninin saydığı tutar dışı alanlardan: açıklama (`aciklama`), cari (`cari`) → KABUL, T12 uygulanmaz. Kayıt geri yüklenmiş kalır → Mutabakat Testi uyarısı SÜRER (aynı kaynak, aynı tarih) ve değişmez (8) istisnası sürer (README Y17) | s79 | B63 |
| X8 | S40 açıklama | Kasa kaydının açıklaması defteri ve modülleri değiştirmez (açıklamadan tanıma — KG-16 — yalnız Borç Yaz / Alacak Yaz'da; Kasa kaydı değil) → kabul = red yok, sayılar aynı. Ölçü: `redler` ve uyarı listesi | s79 (KY Kasa Giriş, PY nakit tahsilat) | B63 |
| X9 | S40 cari (görev metninin sorusu: "carinin bakiyesini değiştirir — kaydın para sonucu mu") | Karar metni "cari"yi tutar dışı alan olarak AÇIKÇA sayar (kullanıcıya sorulan metin de "(açıklama, cari)"). Para sonucu: Kasa (100) ve kaydın tutarı DEĞİŞMEZ; kaydın CH satırı eski cariden yeni cariye taşınır — kitap G-7 (açık dönemde düzenlenen kaynağın maddesi yeniden türetilir; F-14 / C-03 ile aynı ilke). Eski carinin Tek Yükümlülük Kuyruğu'nda bu alacak kalemi kalkar (kapattığı kalemler kendi vadeleriyle açık; karar (1) / (2) yeniden oynatma), yeni caride kendi gününde S2 sırasıyla dağılır. Kâhin yorumu: "kabul" bu sonucu ZORUNLU kılar — cari değişip iki carinin bakiyesinin değişmediği bir okuma yok; karar seçenekleri (kabul / T12 red) yalnız düzeltmenin yapılıp yapılmayacağını sordu. Bu yüzden karar metni bu durumu ÇÖZER → kodlandı, KULLANICIYA SORULMALI değil; BAŞ MİMAR değerlendirir. Karar metninin ÇÖZMEDİĞİ alt durumlar X11'de (kodlanmadı) | s79 (PS: Silinenler'den geri yüklenmiş tahsilat C1 → C3) | B64 |
| X10 | S40 birlikte ve tarih | Tutar (S26) + açıklama / cari aynı düzeltmede: her parça kabul edilen alan, tarih değişmiyor → kabul (iki A kararının birleşimi; kâhin yorumu — reddi gerektiren tek parça tarih). Tarih açılıştan önceki BAŞKA bir güne değişiyorsa düzeltmenin TAMAMI T12 ile red (açıklama / cari de yazılmaz; karar "tarih değişmeden"). Açılıştan sonraya alınan düzeltme genel kural (kabul, uyarı kalkar; Z9 aynen — bu bakımda senaryo değişmedi) | s79 (PZ tutar + açıklama; PY açıklama + tarih, PY cari + tarih red) | B65, B66 |
| X11 | S40 kâhinin sustuğu (KODLANMADI) | (a) parantezde sayılmayan tutar dışı alanlar — fatura bağı (`fatura`), taksit kartı bağı (`taksit_karti`), "Normal Cari Hesaba İşle" (`normal_cari`), banka, evrak …: kapama / banka sonucu taşır, karar "(açıklama, cari)" der → iki okuma (parantez örnek mi, tam liste mi) → kâhin SUSAR (senaryo hatası); (b) BAĞLI (Kapatılacak Fatura / taksit kartı) geri yüklenmiş kaydın carisi değişirse bağ ne olur (bağ eski carinin faturasında kalamaz: düşer mi, düzeltme mi reddedilir) — karar söylemez → kâhin SUSAR; (c) carisiz Kasa kaydına (Kasa Giriş / Çıkış, kayıt tahsilatı) cari eklemek kaydın türünü değiştirir (649.90 / 336.90 → CH) — model dilinde yok (senaryo hatası). (a) ve (b) KULLANICIYA SORULMALI 1–2 | birim `test_S40_kapsam_disi_kahin_susar` | — |
| X12 | Z9 (BAŞ MİMAR KARARI 06.11 07:59) | Bakım 5 modeli S26'yı Silinenler'den geri yüklenmiş kayda zaten uyguluyordu (bakım 4 Y15 eşdeğerliği; s76 KG1). Kaynak artık "kâhin yorumu — BAŞ MİMAR değerlendirir" değil BAŞ MİMAR KARARI (README Z9 notu güncellenir). S40 aynı tanımı kullanır (karar metni "geri yüklenmiş"). Değişen sayı yok | s76 (KG1), s79 (PS) | B67 |
| X13 | Kapsam dışı (Z10'un ikinci yarısı aynen) | Kaydın KENDİSİ değil Kasa AÇILIŞI geri yüklendiği için açılıştan önceye düşmüş yeni kaydın açıklama / cari düzeltmesi: S40 metni "geri yüklenmiş … kaydın" der → T12 aynen (red) — bakım 5'in okuması; senaryo yok (DENENMEYEN) | — | — |

### KULLANICIYA SORULMALI / KÂHİN SUSUYOR (kodlanmadı; para / kapama → ders 43)
1. **S40 × parantezde sayılmayan tutar dışı alanlar (X11 a; bakım 7'de KURAL — kullanıcı 06.11 09:09 S44 = A, README V1–V3):** geri yüklenmiş, Kasa açılışından önce tarihli Kasa kaydının tarihi değişmeden fatura bağı ("Kapatılacak Fatura"), taksit kartı bağı ya da
   "Normal Cari Hesaba İşle" seçimi düzeltilirse. A (öneri): kabul (S40 ile aynı gerekçe — tarih değişmiyor; bağ G-7 ile yeniden türetilir, hangi borcun kapandığı değişir; Mutabakat uyarısı sürer).
   B: T12 ile red (karar yalnız açıklama ve cariyi saydı). C (uç durum — geri yüklenmiş + açılış öncesi + bağ düzeltmesi birlikte; SORU DÜZENİ 06.11 09:01): uç durum böyle
   kalsın (BİLİNEN SINIR olarak yazılır; kâhin susmayı sürdürür, sürücü bu durumu kurmaz). Kâhin: senaryo hatası (susar).
2. **Bağlı kaydın carisi (X11 b; geri yüklenmiş kayıtta sorulur, olağan kayıtta da aynı soru; bakım 7'de geri yüklenmiş kayıt için KURAL — S45 = A, README V5–V8;
   olağan kayıt kısmı bakım 7 KULLANICIYA SORULMALI 4):** Kapatılacak Fatura ya da taksit kartıyla bağlı tahsilat / ödemenin carisi düzeltilirse bağ eski carinin
   faturasında / kartında kalamaz. A (öneri): düzeltme nedeni yazılarak reddedilir ("önce fatura / kart bağını kaldırın"; 2.4.4 KAYIT BAĞI kararı: bağ sessizce kopmaz; çıkmaz yok — bağ kaldırılıp
   cari düzeltilebilir). B: bağ düşer, kayıt yeni caride bağsız alacak / borç olur (kendi gününde dağılır). C (geri yüklenmiş açılış öncesi Kasa kaydı için uç durum; SORU DÜZENİ
   06.11 09:01): uç durum böyle kalsın (BİLİNEN SINIR; kâhin susmayı sürdürür) — olağan kayıttaki aynı soru uç değildir, orada A / B seçilmelidir. Kâhin: geri yüklenmiş açılış öncesi Kasa
   kaydında senaryo hatası (susar).
3. Sürer: bakım 5'in 3'ü (dinî bayram tarihleri resmî kaynaktan — bu bakımda aranmadı); bakım 2 listesinin 3, 4, 5, 6, 7; bakım 3'ün 4'ü (program iletisi). Bakım 5'in 1 (S25 × Kredi Kartına İade
   → S39) ve 2 (S26 × tutar dışı alan → S40) bu bakımda kural oldu.

### Önceki beklentilerle çelişen yerler (eski → yeni, nedeni; G3)
- `test_S25_kart_kahin_susar` → `test_S39_kart_iade_s25_ile_ayni`: açık şüpheli kaydında faturaya bağlı Kredi Kartına İade "senaryo hatası (kâhin susar)" → KABUL, A 128 1000 (SB 9000),
  madde B 309.KK1 / A 128 (S39 A; X1–X2). Eski testin ikinci bölümü (açık kayıt yokken bağlı kart iadesi 120, 9000) aynen; yeni üçüncü bölüm (bağsız kart iadesi K3 ile önce 128) eski
  davranıştır (EK-2 Soru 31 (b)) — eski kâhinde de bu bölüm aynı sonucu verir.
- `test_S26_tutar_disi_alan_kahin_susar` → `test_S40_kapsam_disi_kahin_susar`: `{"cari": "C3"}` ve `{"tutar": 600, "aciklama": …}` "senaryo hatası" → KABUL (S40 A; X7–X10). Susma DARALDI:
  parantez dışı alan (`fatura`, `normal_cari` …), bağlı kaydın carisi, carisiz Kasa kaydına cari (X11). Eski testin "yalnız tutar → kabul" bölümü s76'da aynen sınanıyor.
- Elle senaryolarda (s01–s77) ve tohumlu senaryolarda sayısal beklenti DEĞİŞMEDİ: `uret_beklenen.py` yeniden yazınca s01–s77 ve `rastgele-1/2/3` senaryo + beklenen dosyalarının HİÇBİRİ
  değişmedi (`git status`: yalnız s78, s79'un dört dosyası yeni). Üretici faturaya bağlı Kredi Kartına İade (tahsilat yolları nakit / havale / POS / çek / senet) ve düzeltme olayı
  üretmez → tohumlar etkilenmez; `uretici.py` değişmedi.
- Kodu taşınan eski mutantların metni yeni koda taşındı: B52, B52b (`S14_YOLLARI`'na "kart" eklendi; anlamları aynı — kart S39 ile S14 yolu kalır).
- Bakım 5 "Sürücü için" S25 (kart atlaması) ve S26 (tutar dışı alan atlaması) satırlarına "bakım 6'da kalktı" notu düşüldü; Z9 satırının kaynağı BAŞ MİMAR KARARI olarak işaretlendi.

### Elle beklenenlerin yazılış sırası (bakım 6)
- 018ede61: yorum (X1–X13 + KULLANICIYA SORULMALI 1–2) — kod, senaryo ve testten önce, AYRI commit (ders 40).
- c3e50056: s78, s79 ve birim testleri (`test_S39_kart_iade_s25_ile_ayni`, `test_S40_kapsam_disi_kahin_susar`) model DEĞİŞTİRİLMEDEN ÖNCE commit'lendi. Eski modelle (7d6c6369 kâhin kopyası +
  yeni `senaryolar_elle.py` / `test_model.py`, not defterinde) 140 testten 5'i beklenen nedenle kırmızı (`docs/kanit/2026-11-06/kahin6-eski-model-kirmizi.*`, neden dökümü
  `kahin6-eski-model-neden.txt`): s78 ve `test_S39` KI'de bakım 5 Z8 susması ("senaryo hatası: şüpheli caride faturaya bağlı Kredi Kartına İade"), s79 (KY açıklama) ve `test_S40` (PY cari)
  bakım 5 Z10 susması ("tutar dışı alanı düzeltildi … S26 yalnız tutar"), dosya güncelliği (s78 dosyası üretilemiyor — aynı susma). Öbür 135 test eski modelde de yeşil.
- 92d31b35: model (X1–X12), mutantlar (B60–B67, B52 / B52b metni), s78 / s79 senaryo ve beklenen dosyaları. Model değiştikten sonra ilk koşuda HİÇBİR elle değer değişmedi
  (140 testten tek kırmızı dosya güncelliğiydi; dosyalar yeniden yazıldı). Kanıt (commit 92d31b35): `kahin6-test-utc.*`, `kahin6-test-istanbul.*` (140/140 iki saat diliminde),
  `kahin6-mutasyon.*` (177/177 öldü), `kahin6-mutant-deger.*` (10/10 seçili mutant değerle), `kahin6-b-dal-degerleri.txt` (senaryo yorumlarındaki S39 B / S40 B sayılarının denetimi:
  s78 B60 altında 3 SUPHELI_NORMAL_ASIM, 128|C1 15000; s79 B63 altında 6 red, Kasa 1400); betikler `kahin6-*-betik.py.txt`.

### Yeni senaryolar, testler ve mutasyonlar
- Elle senaryolar (2, toplam 80): s78 (S39 — küçük iade tamamı 128 (11.05 ara mizanı ve şüpheli kaydı), tam toplam iki kısmı kapatır, fazla 2000 başka açık faturaya (F22) ve karşılık
  K6 ile 644'e; kayıttan önceki iade 120 (bağ), aynı gün açılan kayıtta 128; madde, kart modülü, hatırlatma), s79 (S40 — yedekten gelen Kasa Giriş ve tahsilatın açıklaması, Silinenler'den
  geri yüklenmiş tahsilatın carisi C1 → C3: iki carinin açık kalemleri ve gecikmişi yeniden dağılır (C1 F1 150 açık, C3 F3 1800), tutar + açıklama birlikte; açıklama + tarih ve cari + tarih
  düzeltmesi T12 ile red; Mutabakat uyarısı dört kaynakta sürer).
- Birim (140 test): `test_S39_kart_iade_s25_ile_ayni` (eski `test_S25_kart_kahin_susar`'ın yerine), `test_S40_kapsam_disi_kahin_susar` (eski `test_S26_tutar_disi_alan_kahin_susar`'ın yerine).
- Mutantlar: 8 yeni (B60–B67) → liste 177. Her kararın B seçeneği (B60 S39 B, B63 S40 B) ve sınır kaymaları (B61 aynı gün açılan kayıt, B62 fazla red, B64 cari red / açıklama kabul,
  B65 tutar + açıklama birlikte red, B66 tarih değişse de kabul) + Z9 için B67 (Silinenler'den geri alınan kayıt S26 / S40 dışı). Yeni ve metni taşınan mutantların (B52, B52b, B60–B67)
  hepsi DEĞERLE yakalanıyor (elle beklenen `redler` / mizan / birim değeri) — yalnız değişmezle yakalanan yok (`kahin6-mutant-deger.*`). Modelde yalnız mutasyon için yardımcı YOK.

### Sürücü için (programla karşılaştırmadan önce)
- **S39:** yeni olay / alan yok. Şüpheli kaydı açık caride `tahsilat` `yol: "kart"` (Kredi Kartına İade, T-11) + `fatura`: S14 / S25 gibi — 128 kısmı (kalemi taşıyan kayıttan) + 120; fazla
  carinin bağsız alacağı; program SUPHELI_NORMAL_ASIM vermemeli (yalnız bağla 120'ye kalan kısım 120 bakiyesini aşarsa). Madde B 309.NN / A 128 / A 120. Bakım 5'teki "kart + fatura bağı
  + açık şüpheli kaydı: senaryo kurulmaz" atlaması KALKTI.
- **S40:** geri yüklenmiş (yedekten — `yedekten: true` kayıtlar v2.4.9'un gerçek koduyla üretilmiş veri + yedekten geri yükleme ile kurulur, ders 17 — ya da Silinenler'den) ve açılıştan
  önce tarihli Kasa kaydının `duzenle {aciklama}`, `{cari}`, `{tutar, aciklama}` düzeltmeleri KABUL; tarih açılıştan önceki başka güne değişirse KASA_ACILIS_ONCE (düzeltmenin tamamı).
  Cari değişince kaydın cari satırı yeni cariye geçer (iki carinin bakiye / açık kalem / gecikmiş / hatırlatma); Mutabakat Testi uyarısı aynı kaynak ve tarihle sürer.
- `aciklama` modelde Kasa kaydının sayılarını değiştirmez; kâhin yalnız "red yok + sayılar aynı + uyarı sürer"i ölçer — açıklamanın gerçekten kaydedildiğini sürücü kaydı okuyarak ayrıca
  denetleyebilir (ders 3).
- Kâhinin senaryo hatası verdiği (senaryo KURULMAZ) durumlar: parantez dışı alan (fatura / taksit kartı bağı, Normal Cari Hesaba İşle, banka, evrak …), BAĞLI kaydın carisi, carisiz Kasa
  kaydına cari (KULLANICIYA SORULMALI 1–2). — Bakım 7'de DARALDI: fatura / taksit kartı bağı ve Normal Cari kabul (S44), bağlı kaydın carisi BAG_KALDIRILMALI ile red (S45); kalan
  susmalar bakım 7 "Sürücü için"de.

### DENENMEYEN (bu bakım)
- Programla karşılaştırma (sürücü güncellemesi ayrı iş).
- S39: iki kaydın taşıdığı aynı faturaya küçük kart iadesi (en eski kayıt önce — Z5 yorumu); hedefin bağsız kapanmış kısmını geri alan (karar (2)) kart iadesi; bağla 120'ye kalan kısmın
  120 bakiyesini aştığı SUPHELI_NORMAL_ASIM durumu (Y4 kodlu, kart için elle senaryo yok); "Normal Cari Hesaba İşle" + fatura bağıyla kart iadesi; kart iadesinin silinmesi / düzeltilmesi /
  iptali; devirli yeni yılda devreden şüpheli faturaya kart iadesi; değersizle kapanmış faturaya bağ.
- S40: Kasa açılışının kendisi geri yüklendiği için açılıştan önceye düşen YENİ kaydın açıklama / cari düzeltmesi (X13; T12 aynen); cari değişikliğinde yeni carinin açık şüpheli kaydı
  (K3 ile 128 — G-7 türetmesiyle olur, senaryo yok) ve cari TÜRÜ farklı cariye (tedarikçi 320) taşıma; geri yüklenmiş nakit ÖDEME (T-05), Bankadan Kasaya / Kasadan Bankaya, evrakın
  Kasa'dan tahsili kayıtlarında açıklama / cari düzeltmesi (aynı yol, elle senaryo yok); düzeltmeyle birlikte açılıştan sonraya alınan cari değişikliği (genel kural); Devri Yenile ile
  birlikte.
- Olağan (geri yüklenmemiş) kayıtta bağlı tahsilatın carisinin düzeltilmesi: modelin bugünkü davranışı kural sayılmaz (DOĞRULANMADI; KULLANICIYA SORULMALI 2), senaryo yok.
- Dinî bayram tarihleri (bu bakımda aranmadı; DOĞRULANMADI — Z12 aynen).

## Kâhin bakımı 7 (06.11.2026, kodu görmeyen ajan; kullanıcı kararı 06.11 09:09 UTC S44, S45 — "hepsi a", ikisi A)

### Kaynaklar ve bağımsızlık
- Okunan: `CLAUDE.md`, `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md`, bu klasörün kaynakları (README tamamı; `model.py`, `senaryolar_elle.py`, `test_model.py`, `mutasyon.py` ilgili bölümleri;
  `senaryolar/` yalnız listelendi / üretildi), `docs/2.5.0-IS-LISTESI.md` A (satır 1–83), C (171–289) ve D (290–451) — B ve E okunmadı; `docs/erp/MUHASEBELESTIRME-KURAL-KITABI.md`
  (§1 G-1…G-8, §3-T, §3-H, §3-R), `…-EK-2.md` (Soru 23 / 24, satır 64–85), `…-EK-2B.md` (madde 24 ve 28'in başı, satır 82–101), `docs/devir/DEVIR-PLANI.md` (G0–G2, G5–G7),
  `docs/erp/MUHASEBE-CEKIRDEGI-PLANI.md` (§6). Tam liste (satır aralıklarıyla) ajan raporunda.
- `server/`, `client/`, `bulut/`, `packaging/`, `tools/` (yalnız `node tools/kanit.mjs kos` ÇALIŞTIRILDI), öteki `test/` klasörleri (sürücü dahil), `docs/kanit/` (kendi kanıtları
  dışında), git geçmişi / farkı OKUNMADI; program çalıştırılmadı. Git: `git merge --ff-only 06e9debf` (ileri sarılamadı; dalda kendi commit'im yoktu → `git reset --hard 06e9debf`),
  `git status -s`, `git log --oneline -3` (başlıklar), `git archive 06e9debf test/bagimsiz/muhasebe` (eski kâhin kopyası, kırmızı kanıtı için, not defterinde), bitişte kendi yollarımın
  `git add` + `git commit`'i.
- Dinî bayram tarihleri bu bakımda ARANMADI (görev metni); bakım 5 Z12 aynen (bayram pencereleri belirsiz).

### Karar metinleri (AYNEN, iş listesi D "KULLANICI KARARI 06.11 09:09 UTC")
- **S44 = A:** geri yüklenmiş, Kasa açılışından önce tarihli kaydın fatura bağı / taksit kartı bağı / "Normal Cari Hesaba İşle" seçimi düzeltmesi KABUL edilir (S40 gerekçesi).
- **S45 = A:** böyle bir kayıt Kapatılacak Fatura ya da taksit kartıyla bağlıysa carisinin düzeltilmesi "önce bağı kaldırın" nedeniyle REDDEDİLİR (bağ sessizce kopmaz).
- Seçeneklerin öbür yüzü (iş listesi C): S44 B "T12 ile red", C "uç durum böyle kalsın (BİLİNEN SINIR)"; S45 B "bağ düşer, kayıt yeni caride bağsız", C "uç durum böyle kalsın (BİLİNEN SINIR)".
- Bakım 6'nın X11 (a) (parantezde sayılmayan alan) ve X11 (b) (bağlı kaydın carisi) susmaları bu kararlarla KALKAR; X11 (c) (carisiz Kasa kaydına cari) kararların dışında — SÜRER.

### Kural başına yorum (önce yorum, sonra kod — ders 40)
| # | Karar | Kâhin yorumu | Senaryo / test | Mutant |
|---|---|---|---|---|
| V1 | S44 kapsam | "Geri yüklenmiş" = `yedekten: true` (eski sürüm verisi / yedek) ya da Silinenler'den geri yükleme (Z9 BAŞ MİMAR KARARI; S26 / S40 ile aynı tanım, X7). Kayıt düzeltmeden ÖNCE Kasa açılışından önce tarihli Kasa hareketi yazıyor; düzeltme tarihi değiştirmiyor (tarih verilmemiş ya da aynı). Düzeltilen alan karar metninin saydığı üç alandan: `fatura` (Kapatılacak Fatura bağı — ekleme: belge kimliği; kaldırma: `null`; başka faturaya: başka kimlik), `taksit_karti` (taksit kartı bağı — aynı üç biçim), `normal_cari` ("Normal Cari Hesaba İşle" seçimi `true` / `false`) → KABUL, T12 uygulanmaz. Tek tek ya da birbirleriyle, S26'nın tutarıyla, S40'ın açıklama / carisiyle birlikte kabul (X10 ilkesi: her parça kabul edilen alan; reddi gerektiren tek parça tarih). Kayıt geri yüklenmiş kalır | s80, s81, birim `test_S40_S44_S45_kapsam_ve_susma` | B70, B72, B76, B77 |
| V2 | S44 para sonucu ("kabul" ne demek) | Kayıt KENDİ TARİHİNDE yeni alanlarıyla yeniden türetilir: kitap G-7 ("açık dönemde kaynak kayıt düzenlenirse türetilmiş madde de yeniden türetilir"), EK-2 Soru 23 A tanımı ("geriye tarihli kayıt girilir / düzeltilir / silinirse kuyruk o günden yeniden kurulur"), EK-2 Soru 24 ("ilk ödemenin başka belge için olduğunu söylüyorsa yol o ödemeyi düzenleyip bağlamaktır (çıkmaz yok)") ve kararlar (1), (2), M1e, K3 AYNEN. (a) Bağ eklenince kayıt bağdır: hedefini her durumda kapatır; hedefi önceden bağsız kapatmış ödeme serbest kalır ve kendi tarihinde yeniden dağılır (karar (2)); kaydın önceden bağsız kapattığı kalemler kendi vadeleriyle açılır. (b) Bağ kaldırılınca kayıt bağsızdır: kendi tarihinde açık borçlara S2 sırasıyla (karar (1)); eski hedef kendi vadesiyle açılır. (c) Başka faturaya / karta = (b) + (a). (d) Taksit kartı bağı = kart tahsilatı (kartın vadesi en önce gelen açık taksiti; M1e, bağ); kart modülünde ödenen tutar değişir; bağ kaldırılınca bağsız tahsilat S2 sırasıyla o kartın taksitini de kapatabilir (kural gereği). (e) Normal Cari Hesaba İşle: carinin kaydın günü açık şüpheli kaydı varken (kayıt tarihi ≤ kaydın günü) `true` → A 120 (CH kuyruğunda bağsız alacak), `false` → önce 128 (en eski kayıt; K6 aynen); 120 / 128 ayrımı ve gecikmiş değişir, carinin toplamı (120 + 128) ve Kasa değişmez; açık kayıt yoksa seçim sonucu değiştirmez. Defter: T-01 "Fatura / taksit bağı defteri değiştirmez" → şüphesiz caride bağ düzeltmesi mizanı DEĞİŞTİRMEZ (yalnız kuyruk: gecikmiş, açık kalemler, fatura durumu, hatırlatma, kart taksitleri); şüpheli caride 120 / 128 ayrımı S14 / S25 / K3 ile değişir. Kâhin yorumu: kararın seçenekleri (kabul / T12 red) düzeltmenin yapılıp yapılmayacağını sordu; "kabul"den sonra kaydın yeni hâlinin bugünkü kurallarla türetilmesinden başka bir okuma yok (ileriye dönük — yalnız düzeltme gününden — bir türetme hiçbir karar metninde yok; G-7 ve Soru 23 "o günden yeniden kurulur" der) → para sonucu tek anlamlı, KODLANDI (BAŞ MİMAR değerlendirir). Karar metninin ÇÖZMEDİĞİ alt durumlar V3 (c), (d)'de (kodlanmadı) | s80 (C1 ekleme, C2 başka faturaya + karar (2), C3 kaldırma, T1 ödeme), s81 (taksit kartı ekleme / başka kart / kaldırma; Normal Cari aç / kapa) | B70, B72, B77 |
| V3 | S44 sınırlar | (a) Tarih değişirse: açılıştan önceki başka bir güne → düzeltmenin TAMAMI T12 ile red (bağ da değişmez; X10 aynen — görev metni "tarih de değişirse red"); açılıştan sonraya → genel kural (kabul, uyarı kalkar; Z9 / X10 aynen). (b) Kilitli dönem: KILITLI_DONEM aynen; kaydın yazılış kilidi (S19) düzeltmeyle değişmez (Y13). (c) Bağın hedefi: düzeltmeden SONRAKİ carinin etkin satış faturası (tahsilatta) / alış faturası (ödemede) ya da etkin taksit kartı (yalnız tahsilatta). Başka carinin / türün belgesi, iptal edilmiş / silinmiş belge, ödemede taksit kartı → model dilinde yok (senaryo hatası; program büyük olasılıkla reddeder — DENENMEYEN). Hedef kaydın kendisinden SONRA tarihli (fatura / kart; geri yüklenmiş eski kayıtta sık durum) → bağın hangi gün uygulanacağı karar metninde yok → KULLANICIYA SORULMALI 2 (senaryo hatası). (d) plan §3.11b/2 SINIR: açık şüpheli kaydı varken düzeltmeyle 120'ye yazılacak kısım (Normal Cari Hesaba İşle'de tutarın tamamı; fatura bağında S14 / S25 ile 120'de kapanan kısım) kaydın günündeki 120 bakiyesini (kayıt hariç) AŞIYORSA sınırın düzeltmeye uygulanıp uygulanmadığı karar metninde yok → KULLANICIYA SORULMALI 3 (senaryo hatası); EŞİTSE kabul (sınır "aşamaz" der). (e) Formdaki peşin (`fatura_odemesi`): faturanın parçası, bağı / carisi faturanın düzenlenmesidir (F-14) → kararın konusu değil, senaryo hatası (DENENMEYEN). (f) `normal_cari` yalnız tahsilatta anlamlı (T-13); ödemede ya da tahsilat / ödeme dışı kayıtta (Kasa'ya yazan stok / evrak / iade kayıtları) S44 alanı → senaryo hatası. (g) Değeri aynı yazılan alan (ör. zaten bağsız kayda `fatura: null`) düzeltme değildir | s80, s81 (tarih red), birim | B71, B78 |
| V4 | S44 ↔ S20 / Y17 | Düzeltilen kayıt geri yüklenmiş kalır; Kasa hareketi değişmediği için Mutabakat Testi uyarısı aynı kaynak ve tarihle SÜRER (Kasa'yı değiştiren tutar düzeltmesinde S26 aynen); değişmez (8) istisnası sürer | s80, s81, s82 (`mutabakat_uyarilari`) | — |
| V5 | S45 kapsam ve sonuç | "Böyle bir kayıt" = S44'ün konusu (V1: geri yüklenmiş + düzeltmeden önce açılış öncesi Kasa hareketi + tarih değişmiyor). "Bağlı" = düzeltmeden ÖNCE kayıtta Kapatılacak Fatura (`fatura`) ya da taksit kartı (`taksit_karti`) var. Cari BAŞKA bir cariye değişiyorsa → RED, kod `BAG_KALDIRILMALI` (program 4xx; neden "önce bağı kaldırın"; ad / kod sürücüde eşlenir). Düzeltmenin TAMAMI reddedilir: aynı düzeltmedeki tutar / açıklama da yazılmaz, hiçbir şey değişmez (X10'un "düzeltmenin tamamı" ilkesi; bağ sessizce kopmaz, kayıt sessizce yarım değişmez). Aynı carinin yeniden yazılması cari düzeltmesi değildir (B53c'nin tarih için ilkesi) → kabul | s82 (Kapatılacak Fatura bağlı, taksit kartı bağlı, tutar + cari, aynı cari) | B73, B74, B75, B79 |
| V6 | S45 bağ kaldırılınca | Önce AYRI düzeltmeyle bağ kaldırılır (S44 A: `{fatura: null}` / `{taksit_karti: null}` — KABUL, kayıt kendi gününde bağsız dağılır, V2 (b)), sonra ayrı düzeltmeyle cari (S40 A: KABUL; X9 — CH satırı yeni cariye geçer, iki carinin kuyruğu yeniden kurulur). Çıkmaz yok | s82 | B73 |
| V7 | S45 × aynı düzeltmede bağ + cari (KULLANICIYA SORULMALI 1) | Bağlı kaydın carisi değişirken AYNI düzeltme bağı da kaldırıyor (`fatura: null`) ya da yeni carinin belgesine bağlıyor: "önce bağı kaldırın" ayrı bir adım mı ister (kayıt düzeltmeden önce bağlı → red), yoksa bağ açıkça değiştiği için "sessizce kopmuyor" mu (kabul) — iki okuma → kâhin SUSAR (senaryo hatası) | birim | — |
| V8 | S45 ↔ tarih | Tarih açılıştan önceki başka bir güne değişiyorsa T12 ÖNCE: KASA_ACILIS_ONCE (düzeltmenin tamamı; X10 sırası). Tarih açılıştan sonraya değişip bağlı kaydın carisi de değişiyorsa düzeltmeden sonraki kayıt olağan kayıttır → V9 (KULLANICIYA SORULMALI 4); kâhin bugünkü olağan düzeltme yolunu sürdürür, senaryo yok (DENENMEYEN) | s82 (KASA_ACILIS_ONCE) | — |
| V9 | S45 kapsam dışı (KULLANICIYA SORULMALI 4) | Geri yüklenmemiş (ya da açılıştan sonra tarihli) bağlı kaydın carisi: karar "böyle bir kayıt" der → kâhinde KURAL DEĞİL. Modelin bugünkü olağan düzeltme yolu (kabul; bağ yeni caride hedef bulamaz → bağsız) S45'in B'sine denk düşer, DOĞRULANMADI — sürücü bu durumu karşılaştırmaz | — | — |
| V10 | X11 susmalarının yeni hâli | X11 (a): S44'ün saydığı üç alan için KALKTI; kalan alanlar (banka, evrak, yol, kart, `fatura_odemesi` …) senaryo hatası SÜRER. X11 (b): KALKTI → S45 red (V5); yerine daha dar susma V7. X11 (c) (carisiz Kasa kaydına cari) SÜRER — aynı aileden carisiz kayda S44 alanı (bağ / Normal Cari) da senaryo hatası (kaydın türü değişir; model dilinde yok) | birim | — |

### KULLANICIYA SORULMALI / KÂHİN SUSUYOR (kodlanmadı; para / kapama → ders 43; SORU DÜZENİ 06.11 09:01: uç durumda üçüncü seçenek)
- Bakım 8'de 1–4 KURAL oldu (kullanıcı 06.11 12:06 S54–S57 = A; README "Kâhin bakımı 8" U1–U8).
1. **S45 × aynı düzeltmede bağ + cari (V7):** geri yüklenmiş, açılış öncesi Kasa kaydı Kapatılacak Fatura / taksit kartıyla bağlı; kullanıcı TEK düzeltmede hem bağı kaldırıyor (ya da yeni
   carinin faturasına bağlıyor) hem carisini değiştiriyor. A (öneri): kabul — bağ açıkça kaldırıldığı / değiştirildiği için sessizce kopmuyor; sonuç iki adımlı yolla (önce bağı kaldır,
   sonra cari) aynı. B: red "önce bağı kaldırın" (karar metninin harfiyen okuması: kayıt düzeltmeden önce bağlı; bağ ayrı bir düzeltmeyle kaldırılır). C (uç durum — geri yüklenmiş +
   açılış öncesi + bağlı + aynı düzeltmede iki değişiklik): uç durum böyle kalsın (BİLİNEN SINIR; kâhin susmayı sürdürür, sürücü bu durumu kurmaz).
2. **S44 × bağ hedefi kayıttan SONRA tarihli (V3 (c)):** geri yüklenmiş 10.01 tarihli nakit tahsilat, 20.01 tarihli faturaya (ya da 20.01'de açılmış taksit kartına) bağlanıyor. Örnek: F1 05.01
   1.000 (vade 15.01) · geri yüklenmiş tahsilat 10.01 1.000 (bağsız, F1'i kapatır) · F2 20.01 1.000 (vade 31.03) · düzeltme "Kapatılacak Fatura: F2". A (öneri): bağ hedefin doğduğu gün
   uygulanır, o güne kadar bağlı tutar başka borca gitmez (EK-2 Soru 24'ün metni: "Hedef taşıyıcıdan sonra doğuyorsa bağ hedefin gününde uygulanır") → F1 kendi vadesiyle açık: gecikmiş
   16.01'de ve 01.02'de 1.000. B: bağ hedefsiz sayılır, tutar kendi gününde bağsız dağılır (modelin olağan kayıttaki bugünkü davranışı; bakım 2 DENENMEYEN) → F1 kapalı, gecikmiş 0, F2 31.03'e
   kadar gecikmemiş. C (uç durum): böyle kalsın (BİLİNEN SINIR; kâhin susar). NOT: aynı soru geri yüklenmemiş kayıtta da (geriye tarihli tahsilatın sonradan kesilmiş faturaya bağlanması)
   açık — bakım 2 "Hedefi bağdan SONRA doğan bağ" DENENMEYEN; A / B seçimi ikisine birden uygulanabilir.
3. **S44 × şüpheli-normal aşım sınırı (V3 (d)):** geri yüklenmiş tahsilat şüpheli kaydı açık caride; düzeltmeyle "Normal Cari Hesaba İşle" seçilince (ya da faturaya bağlanınca) 120'ye yazılacak
   kısım kaydın günündeki 120 bakiyesini aşıyor. Örnek: F4 10.000 · Şüpheliye Al 9.000 · geri yüklenmiş tahsilat 10.01 3.000 (bugün 128'den düşüyor) · düzeltme "Normal Cari Hesaba İşle". A (öneri):
   red SUPHELI_NORMAL_ASIM (sınır her kayıtta geçerli — düzeltme kaydın yeni hâliyle kaydedilir; yol: tutarı düzelt ya da seçimi yapma). B: kabul (S20 / S44: geri yüklenmiş kayıt; 120 −2.000
   alacaklı, 128 9.000). C (uç durum): böyle kalsın (BİLİNEN SINIR; kâhin susar). Eşit tutar (3.000 yerine 1.000) iki okumada da kabul — kodlandı.
4. **Olağan (geri yüklenmemiş ya da açılıştan sonra tarihli) bağlı kaydın carisi (V8, V9; bakım 6 KULLANICIYA SORULMALI 2'nin uç OLMAYAN kısmı — S45 yalnız "böyle bir kayıt" der):**
   Kapatılacak Fatura ya da taksit kartıyla bağlı tahsilat / ödemenin carisi düzeltilirse. A (öneri): S45 ile aynı — "önce bağı kaldırın" nedeniyle red (bağ sessizce kopmaz). B: bağ düşer,
   kayıt yeni caride bağsız alacak / borç olur (modelin bugünkü davranışına denk; DOĞRULANMADI). Uç durum DEĞİL (her gün olabilir) → C yok.
5. Sürer: bakım 5'in 3'ü (dinî bayram tarihleri resmî kaynaktan — bu bakımda aranmadı); bakım 2 listesinin 3, 4, 5, 6, 7; bakım 3'ün 4'ü (program iletisi). Bakım 6'nın 1 (S40 × parantez dışı
   alan → S44) ve 2'nin uç kısmı (bağlı kaydın carisi → S45) bu bakımda kural oldu.

### Önceki beklentilerle çelişen yerler (eski → yeni, nedeni; G3)
- `test_S40_kapsam_disi_kahin_susar` → `test_S40_S44_S45_kapsam_ve_susma`: PY `{"fatura": "F1"}` ve PY `{"normal_cari": True}` "senaryo hatası" → KABUL (S44 A; V1–V2); bağlı PB'nin
  `{"cari": "C3"}`'ü "senaryo hatası" → RED `BAG_KALDIRILMALI` (S45 A; V5); KY `{"cari": "C1"}` senaryo hatası AYNEN (X11 (c)). Eski testin kabul bölümü (PY cari C3, KY açıklama, PB tutar +
  açıklama → Kasa 11100, 120|C1 600, 120|C3 −500, uyarı KY / PY / PB) eski veriyle AYNEN; tarih reddi aynen. Susma listesi daraldı, yeni susmalar eklendi (V3 (c)–(e), V7, V10).
- Elle senaryolarda (s01–s79) ve tohumlu senaryolarda sayısal beklenti DEĞİŞMEDİ: `uret_beklenen.py` yeniden yazınca s01–s79 ve `rastgele-1/2/3` senaryo + beklenen dosyalarının HİÇBİRİ
  değişmedi (`git status`: yalnız s80–s82'nin altı dosyası yeni). Üretici düzeltme olayı üretmez → tohumlar etkilenmez; `uretici.py` değişmedi.
- Modelden bakım 6'nın X11 (b) iletisi (bağlı kaydın carisinde senaryo hatası) kalktı → S45 reddi (V5); X11 (a) iletisi S40 + S44 alanları dışına daraldı.
- Kodu taşınan eski mutant YOK: B53–B53c, B63–B67'nin parçaları (`self._s40_kapsam(k, dg)` satırı, `yeni_t == k.tarih` koşulu, `geri_yukle`'deki `k.geri`) aynen duruyor; anlamları
  aynı (B63 — S40 B — artık S44 alanlarını da T12'ye götürür; B70 ile aynı yön).
- Bakım 6 "Sürücü için"in son maddesine ve KULLANICIYA SORULMALI 1–2'ye "bakım 7'de kural oldu / daraldı" notu düşüldü.

### Elle beklenenlerin yazılış sırası (bakım 7)
- 9a8a4caf: yorum (V1–V10 + KULLANICIYA SORULMALI 1–4) — kod, senaryo ve testten önce, AYRI commit (ders 40).
- f306026d: s80–s82 ve `test_S40_S44_S45_kapsam_ve_susma` model DEĞİŞTİRİLMEDEN ÖNCE commit'lendi. Eski modelle (06e9debf kâhin kopyası + yeni `senaryolar_elle.py` / `test_model.py`, not
  defterinde) 143 testten 6'sı beklenen nedenle kırmızı (`docs/kanit/2026-11-06/kahin7-eski-model-kirmizi.*`, neden dökümü `kahin7-eski-model-neden.txt`): s80, s81 ve birim testi X11 (a)
  susmasıyla ("karar metninde sayılmayan alanı düzeltildi (['fatura'] / ['taksit_karti'])"), s82 X11 (b) susmasıyla ("bağlı … kaydın carisi düzeltildi"), EK-2 §4 (1) aynı gün testi ve dosya
  güncelliği (s80 eski kâhinde kurulamıyor — aynı neden). Öbür 137 test eski modelde de yeşil.
- 39110142: model (V1–V10), mutantlar (B70–B79), s80–s82 senaryo ve beklenen dosyaları. Model değiştikten sonra ilk koşuda BİR elle değer YANLIŞ çıktı ve elle yeniden hesaplandı:
  s80 `mz0/toplam/borc`, `mz0/toplam/alacak` (ve `mz/…`) 18000 → 23600 — mizanın "toplam"ı HAREKET toplamıdır (s01'deki 340000 gibi), ilk hesapta bakiye toplamı yazılmıştı (borç: KA 10000 +
  7 satış 7000 + A1 / A2 2000 + Alacak Yaz karşılığı 600 + üç tahsilat 3000 + ödeme 1000). Kural farkı değil; satır bakiyelerinin hiçbiri değişmedi. Öbür yeni değerlerin hiçbiri değişmedi
  (ilk koşuda tek öbür kırmızı dosya güncelliğiydi; dosyalar yeniden yazıldı).
- Kanıt (commit 39110142): `kahin7-test-utc.*`, `kahin7-test-istanbul.*` (143/143 iki saat diliminde), `kahin7-mutasyon.*` (187/187 öldü), `kahin7-mutant-deger.*` (yeni 10 mutantın 9'u
  DEĞERLE — elle beklenen `redler` / mizan / birim değeri; B78 — V3 (d) susma sınırının kâhin içi eşitlik kayması — yalnız "beklenen kabul yerine susma" ile, etkisi susmanın kendisi),
  betik `kahin7-mutant-deger-betik.py.txt`.

### Yeni senaryolar, testler ve mutasyonlar
- Elle senaryolar (3, toplam 83): s80 (S44 Kapatılacak Fatura bağı — C1 ekleme: PA F2'ye, F1 kendi vadesiyle açılır, 01.02'de gecikmiş 0 → 1000; C2 başka faturaya + karar (2): PC F5 → F6,
  F6'yı bağsız kapatmış Alacak Yaz serbest kalır ve kendi gününde F5'e gider, 16.01'de gecikmiş 400 → 0; C3 kaldırma (Silinenler'den, Z9): F3 kapanır, gecikmiş 1000 → 0; T1 ödemenin alış
  faturası bağı A2 → A1; tarih de değişirse T12 red; mizan önce = sonra; Mutabakat uyarısı dört kaynakta sürer), s81 (S44 taksit kartı bağı ekleme: TK1'in 01.02 taksiti kapanır, F2 açılır;
  başka karta (Silinenler'den): TK2 → TK3, kart modülünde ödenen yer değiştirir; kaldırma: bağsız tahsilat S2 ile TK2'nin 01.02 taksitini kapatır, kart ödeneni 0; Normal Cari Hesaba İşle
  seçildi (PN 128'den 120'ye) ve kaldırıldı (PM 120'den 128'e) → 128 / 120: 5000 / 6000 → 7000 / 4000, 01.02'de gecikmiş 1000 → 0; tarih de değişirse red), s82 (S45: Kapatılacak Fatura bağlı
  PB ve taksit kartı bağlı PT'nin carisi `BAG_KALDIRILMALI`; tutar + cari de red, Kasa 12000 kalır; tarih de değişirse KASA_ACILIS_ONCE; aynı cari kabul; bağ ayrı düzeltmeyle kaldırılınca iki
  kaydın carisi değişir, C1 / C2 / C3 kuyrukları yeniden kurulur).
- Birim (143 test): `test_S40_S44_S45_kapsam_ve_susma` (eski `test_S40_kapsam_disi_kahin_susar`'ın yerine; 11 susma, S44 kabul, S45 red, aynı cari, bağsız kayıtta cari + yeni carinin faturası,
  tarih reddi, açılıştan sonraya alınan bağ (genel kural), SINIR eşitliği kabul / aşımı susma).
- Mutantlar: 10 yeni (B70–B79) → liste 187. Her kararın B seçeneği (B70 S44 B, B73 S45 B) ve sınır kaymaları (B71 tarih değişse de kabul, B72 yalnız fatura bağı kabul, B74 yalnız fatura
  bağlı kayıt reddedilir, B75 kısmi red — tutar / açıklama yazılır, B76 Silinenler'den geri alınan kayıtta S44 yok, B77 kaldırma reddedilir, B78 SINIR'da eşitlik de aşım, B79 aynı cari de
  red). Modelde YALNIZ mutasyon için yardımcı YOK.

### Sürücü için (programla karşılaştırmadan önce)
- **S44:** `duzenle {degisiklik}` içinde `fatura` (belge kimliği ya da `null`), `taksit_karti` (kart kimliği ya da `null`), `normal_cari` (`true` / `false`): geri yüklenmiş (yedekten —
  `yedekten: true` kayıtlar v2.4.9'un gerçek koduyla üretilmiş veri + yedekten geri yükleme ile kurulur, ders 17 — ya da Silinenler'den) ve açılış öncesi tarihli Kasa kaydında KABUL.
  Programdaki karşılıkları: tahsilat / ödeme düzenlemesinin Kapatılacak Fatura alanı, taksit kartı seçimi, "Normal Cari Hesaba İşle" seçimi (ad / alan sürücüde eşlenir). Karşılaştırılan: red
  yok, mizan (şüphesiz caride önce = sonra), açık kalemler, fatura durumu, gecikmiş, hatırlatma, kart taksitleri (`kartlar`), kart modülünde ödenen (`moduller` `taksit_odenen|<kart>`),
  şüpheli kayıt kalanı, Mutabakat uyarısı (aynı kaynak, aynı tarih).
- **S45:** yeni red kodu `BAG_KALDIRILMALI` (program 4xx, "önce bağı kaldırın"; kod sürücüde eşlenir): düzeltmenin TAMAMI reddedilir — aynı düzeltmedeki tutar / açıklama yazılmamalı
  (s82 `mz1`: Kasa 12000). Aynı carinin yeniden yazılması kabul. Tarih de değişirse KASA_ACILIS_ONCE önce.
- Senaryo KURULMAYAN (kâhin senaryo hatası verir) durumlar: aynı düzeltmede bağ + cari (KULLANICIYA SORULMALI 1), bağ hedefi / kart kayıttan SONRA tarihli (KS 2), şüpheli-normal aşım
  sınırını aşan düzeltme (KS 3; eşitlik kabul), başka carinin / türün belgesi ya da kartı, iptal / silinmiş belge, formdaki peşin (`fatura_odemesi`), ödemede taksit kartı / Normal Cari,
  tahsilat / ödeme dışı kayıtta S44 alanı, carisiz kayda cari / bağ, X11 (a)'nın kalan alanları (banka, evrak, yol, kart …).
- Olağan (geri yüklenmemiş ya da açılıştan sonra tarihli) bağlı kaydın carisi: kâhinde kural değil (V9, KS 4) — karşılaştırılmaz.
- Yeni olay türü ya da rapor YOK.

### DENENMEYEN (bu bakım)
- Programla karşılaştırma (sürücü güncellemesi ayrı iş).
- S44: şüpheli caride faturaya bağ ekleme / kaldırma (S14 / S25 ile 128 / 120 ayrımının yeniden kurulması — yol kodlandı, elle senaryo yok); Excel kartına (`taksit_excel`) ve kapatılmış
  karta bağ; kilitli dönemle birlikte (karar (3) / S19 — kaydın yazılış kilidi düzeltmeyle değişmez, Y13); bağ düzeltmesiyle aynı anda tutar düzeltmesi (X10 ilkesiyle kabul — elle senaryo
  yok); bağsız kayıtta cari + bağ (yalnız birim); ödemede bağ kaldırma; Devri Yenile / devirle birlikte; aynı faturayı başka bir bağlı kaydın da kapattığı hedefe bağ (bağın fazlası bağsız
  alacak — kural EK-2B 24, elle senaryo yok).
- S45: yeni carinin türü farklı (tedarikçi 320); formdaki peşin (susar); olağan bağlı kayıt (KS 4); tarih açılıştan sonraya + cari + bağlı (V8).
- KULLANICIYA SORULMALI 1–3'ün durumları (kâhin susar).
- Dinî bayram tarihleri (bu bakımda aranmadı; DOĞRULANMADI — Z12 aynen).

## Kâhin bakımı 8 (06.11.2026, kodu görmeyen ajan; kullanıcı kararı 06.11 10:57 UTC S47–S53 — "önerilerini uygula", hepsi A; BAŞ MİMAR KARARLARI 06.11 10:53 B5, B6, B11, B14)

### Kaynaklar ve bağımsızlık
- Okunan: `CLAUDE.md`, `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md`, bu klasörün README'si (tamamı) ve kaynakları (`model.py`, `senaryolar_elle.py`, `test_model.py`, `mutasyon.py`,
  `uret_beklenen.py` ilgili bölümleri; `senaryolar/` yalnız listelendi / üretildi), `docs/2.5.0-IS-LISTESI.md` A (satır 1–83), C ve D (173–471) — B ve E okunmadı;
  `docs/erp/MUHASEBELESTIRME-KURAL-KITABI.md` (§1 G-1…G-8, §3-T…§3-M, §7, §8, §9), `…-EK-1.md` (§1, M1), `…-EK-2.md` / `…-EK-2B.md` (yalnız başlık araması),
  `docs/erp/C5-ACILIS-TASARIM.md` (§0, §2, §3, §8, §9, §10 — yalnız kural metni; §1 "Koddan bugünkü durum" OKUNMADI, öbür bölümlerdeki dosya:satır alıntıları beklenen için
  KULLANILMADI), `docs/erp/MUHASEBE-CEKIRDEGI-PLANI.md` (§6), `docs/devir/DEVIR-PLANI.md` (G0, "Ek — Açılış kayıtları düzeni"). Tam liste (satır aralıklarıyla) ajan raporunda.
- `server/`, `client/`, `bulut/`, `packaging/`, `tools/` (yalnız `node tools/kanit.mjs kos` ÇALIŞTIRILDI), öteki `test/` klasörleri (sürücü dahil), `docs/kanit/` (kendi kanıtları
  dışında), git geçmişi / farkı OKUNMADI; program çalıştırılmadı. Git: `git merge --ff-only f5903164` (ileri sarılamadı; dalda kendi commit'im yoktu → `git reset --hard f5903164`),
  `git status -s`, `git log --oneline -3` (başlıklar), `git archive f5903164 test/bagimsiz/muhasebe` (eski kâhin kopyası, kırmızı kanıtı için, not defterinde), bitişte kendi yollarımın
  `git add` + `git commit`'i.
- Dinî bayram tarihleri bu bakımda ARANMADI (görev metni); bakım 5 Z12 aynen (bayram pencereleri belirsiz).
- Kâhin bakımı 7'nin KULLANICIYA SORULMALI 1–4'ü kullanıcıya soruluyor (S54–S57): o durumlar bu bakımda da SUSAR, kodlanmadı.

### Karar metinleri (AYNEN, iş listesi D "KULLANICI KARARI 06.11 10:57 UTC" ve "BAŞ MİMAR KARARLARI 06.11 10:53")
- **S47 = A:** "Açılış Olabilir" listesindeki eski kayıt onaya kadar 519'da; Bilanço "Kesin Değil — Onay Bekliyor".
- **S48 = A:** karşılıksız dönen carisiz açılış evrakı → program cariyi sorar; seçilirse cari borçlanır, seçilmezse B 519 / A 101 (açılış geri alınmış).
- **S49 = A:** formdan carisiz evrak (açılış değil) → alınan 649.90, verilen 770.90.
- **S50 = A:** kart seçilmeden alınan tahsilat ayrı taksit kartının vadesi gelmiş taksitini de kapatır (tek yükümlülük kuyruğu); Taksitler, zil ve takvim bunu gösterir.
- **S51 = A:** Silinenler'den geri alınan açılış (cari başka açılışla) "Açılış Olabilir" listesine girer.
- **S52 = A:** vadesi geçmiş borca ileri tarihli Ödeme Sözü → borç gecikmiş sayılır, söz tarihine kadar otomatik hatırlatmaya girmez ("Ödeme Sözü Var").
- **S53 = A:** kilitsiz şirkette geçmiş yıl defteri yeni kuralla değişir; güncelleme notu + Defter Mutabakatı'nda bilgi + "yılı kilitleyin" önerisi.
- **B5:** KG-5 tarihi plan_imports.created_at yerel günü (ekstre ↔ defter tarih ayrışması BİLİNEN SINIR). **B6:** KG-16 Türkçe küçük harf + ç/ı/ş katlama, "Devir"/"Devreden" girmez.
  **B11:** Kasa açılışından önceye alınan düzeltme de red (T12). **B14:** alt defter hesabında kural farkı (120 ↔ 128) fişle düzeltilmez, Kilidi Aç → Yeniden Kilitle; BİLİNEN SINIR.
- Seçeneklerin öbür yüzü (iş listesi C): S47 B "onaya kadar sıradan Borç / Alacak Yaz (gelir / gider)"; S48 B "gider 770.90 'Sınıflandırılmamış'", C "uç durum böyle kalsın";
  S49 B "bütün cariye işlenmemiş evrak 519'a", C "bugünkü gibi 602 / 770"; S50 B "hayır, kart taksiti yalnız kart tahsilatıyla"; S51 B "geri alma reddedilir", C "uç durum böyle kalsın";
  S52 B "söz tarihine kadar gecikmiş de sayılmaz", C "söz hatırlatmayı değiştirmez"; S53 B "göçte son tamamlanmış yılın 31 Aralık'ına kendiliğinden kilit + eski kuralla dondurma",
  C "uç durum böyle kalsın, bilgi satırı da olmasın".

### Kural başına yorum (önce yorum, sonra kod — ders 40)
| # | Karar | Kâhin yorumu | Senaryo / test | Mutant |
|---|---|---|---|---|
| W1 | S47 kapsam ("listedeki eski kayıt") | KG-16 adayı = Borç Yaz / Alacak Yaz (C-01 / C-02 türü), açılış işareti YOK, açıklaması W5 ile "Açılış…" ve ESKİ kayıt — göç anında veride olan: kâhin dilinde `yedekten: true` (eski sürüm verisi; bakım 4 Y15 tanımı "geri yüklenen yedekte / göç verisinde vardı"). Dayanak: KG-16 A (kullanıcı 05.11 17:16 "(11) KG-16 **göçte** 'Açılış Olabilir' listesi"), S47 "listedeki **eski** kayıt", kitap M-02 "açıklamadan değil, açılış işaretinden tanınır". Göçten SONRA (2.5.0'da) yazılmış "Açılış…" açıklamalı Borç / Alacak Yaz aday DEĞİLDİR: C-01 / C-02 (602.90 / 770.90), listede yok. Silinenler'den geri alınan 2.5.0 kaydı da aday olmaz (B8 yalnız "2.4.x yükü"; S51 yalnız açılış — W10). Bakım 1–7 her böyle kaydı aday sayıyordu (göç kâhin dilinde ayrı değildi) → G3: s17 ve s30'daki aday kayıtlara `yedekten: true` eklenir (senaryoların niyeti göç verisi; sayıları S47 değiştirir). Kâhin yorumu — BAŞ MİMAR değerlendirir | s83, s17, s30 | B82 |
| W2 | S47 bekleme ("onaya kadar 519'da") | Aday onay ya da red gelene kadar madde M-02 / M-03 gibi: borçlu B CH / A 519, alacaklı B 519 / A CH; açılış sınıfı (G-4; onaylı adayla aynı — bakım 1'den beri); şüpheli caride K3 (Alacak Yaz önce 128'den) uygulanmaz (açılış gibi). Onay → aynı madde (519) kalır; red → C-01 / C-02 (602.90 / 770.90; Alacak Yaz'da K3 aynen). Tutar, tarih, yön, cari ve Tek Yükümlülük Kuyruğu (CH satırı) onaydan bağımsız — gecikmiş değişmez. Yeni olay `acilis_onayla {kaynak, karar: "onay" \| "red"}` (Açılış Olabilir Kayıtlar ekranı); eski `onay: true` alanı (kayıt anında onaylı) geriye uyumla aynen, `onay: false` = red | s83, s87 | B80, B80b, M28 |
| W3 | S47 "Kesin Değil — Onay Bekliyor" | Bilanço(t) Kesin Değil kodu `ACILIS_OLABILIR_ONAY_BEKLIYOR`: t'de etkin, tarihi ≤ t, onay / red bekleyen en az bir aday varsa. 519 ≠ 0 olduğu için TAMAMLANMAMIS_ACILIS ayrı neden olarak görünür (kitap §7.4); onay ya da redden sonra bekleyen kalmazsa kod düşer (eşleştirme yapılmadıysa TAMAMLANMAMIS_ACILIS kalır). Gelir Tablosu'na Kesin Değil eklenmez (karar Bilanço der). Yeni rapor `acilis_olabilir {tarih}` → [{kaynak, cari, yon, tutar, tarih, durum: bekliyor / onaylandi / reddedildi}] (tarih, giriş sırası); kökteki `acilis_olabilir` listesi aynen (bütün adaylar) | s83, s87, s89, s90 | B81 |
| W4 | S47 × kilit | Göçte 2.4.9 kuralıyla donan (`donem_kilitle kural 2.4.9`) dönemdeki adayın onayı / reddi KABUL: donmuş satır değişmez (Ç3; 2.4.9 açıklamadan → 500), yalnız güncel türetme değişir (Kural Farkı'na yansır). Dayanak B16 metni (D, 10:53): "kilitli dönemde onay bekleyen KG-16 adayı varken Kural Farkı fişi pasif" — liste kilitli dönemde de tamamlanabilmeli. B16'nın kendisi (fiş düğmesinin pasifliği, fazla fişe ters kayıt önerisi) kâhine VERİLMEDİ, modellenmez; senaryolar B16 sırasına uyar (kilitli adaylar fişten ÖNCE onaylanır / reddedilir — s30). 2.5.0'da konmuş kilidin (kâhinde donmuş kopya yok) içindeki adayın onayı / reddi → kâhin SUSAR (senaryo hatası; DENENMEYEN) | s30, birim | — |
| W5 | B6 eşleşme | Açıklamanın başındaki boşluk atılır, Türkçe küçük harfe çevrilir (İ → i, I → ı), ç → c, ı → i, ş → s katlanır; sonuç "acilis" ile BAŞLIYORSA aday. Girer: "AÇILIŞ", "Açilis farkı", "ACILIS", "  açılış", "Açılışlar"; girmez: "Devir bakiyesi", "Devreden", "Yeniden açılış", "Kapanış". Yalnız KG-16 adayı için; donmuş 2.4.9 türetmesinin kendi "açıklamadan açılış" tanıması (eski `acilis_aciklamasi`) aynen kalır (2.4.9'un gerçek eşleşmesi kâhinde DOĞRULANMADI) | s83, birim | B83, B83b, B83c |
| W6 | S48 kapsam | "Carisiz açılış evrakı" = `evrak_acilis` (M-08, alınan) `cari` alanı YOK (kitap M-08 "cariye işlenmemiş"). `cari` alanı dolu açılış evrakı (keşideci tek cariyle eşleşmiş) Ç-07 aynen (C5 §2.5: yeni kural yok). "Program cariyi sorar": `evrak_karsiliksiz {evrak, cari}` — `cari` verilirse SEÇİLDİ, verilmezse SEÇİLMEDİ. Portföydeki ve bankada tahsildeki evrak aynı (A 101.01 / 101.02 / 121.0x). Devirle gelen evrak kaydı açılış işaretini taşır (devir şirketin durumunu değiştirmez) | s84 | — |
| W7 | S48 sonuç | SEÇİLDİ → Ç-07 aynen: B CH (seçilen cari) / A 101.0x — cari borçlanır; Tek Yükümlülük Kuyruğu'nda AYRI borç kalemi (M1c; geri alınacak tahsilat yok), vade = karşılıksız günü (S1 A → ertesi gün gecikmiş, hatırlatma); Ç-07 borç satırıdır, K3'e girmez. SEÇİLMEDİ → B 519 / A 101.0x ("açılış geri alınmış"; olağan sınıf, işlem tarihi); gelir / gider yazılmaz (B'nin 770.90'ı değil); 519 ≠ 0 → TAMAMLANMAMIS_ACILIS (kitap M-11 "G ≠ 0 iken Kesin Değil" — eşleştirme yeniden gerekir). Donmuş 2.4.9 türetmesi: B 770 / A 101 (iş listesi A Ç5 EK: "karşılıksız açılış çeki (bugün 770, müşteriye borç yok)"). Kâhinin sustuğu (senaryo hatası): ciro edilmiş carisiz açılış evrakının geri gelmesi (Ç-08) — KULLANICIYA SORULMALI 3; carili evrakta BAŞKA cari seçilmesi (model dilinde yok) | s84, birim | B84, B84b, B84c |
| W8 | S49 | "Formdan carisiz evrak" = yeni olay `carisiz_evrak {evrak, evrak_turu cek / senet, yon alinan / verilen, tutar, banka}` (cari seçilmeden, yalnız keşideci / lehtar adıyla; açılış DEĞİL; evrak tarihi, olağan sınıf). Alınan: B 101.01 / 121.01 / A 649.90 (KG-3 A'nın carisiz Kasa girişi ailesi; GT F, ayrı alt satır); verilen: B 770.90 / A 103 / 321 (K-02 ailesi; GT E 632). Donmuş 2.4.9 türetmesi: alınan A 602, verilen B 770 (C seçeneği "bugünkü gibi 602 / 770"; DEVIR-PLANI Ek "carisiz / açılış portföyü alınan 101 / 602, verilen 770 / 103"). Cari gerektirmeyen sonraki işlemler aynen: Bankaya Tahsile Ver / Geri Al / Tahsil Et (Ç-02…Ç-05), Ciro Et (Ç-06, tedarikçiye), verilenin Ödeme Yap'ı (Ç-10) | s85, birim | B85, B85b, B85c |
| W9 | S49 kapsam dışı | Cari gerektiren sonraki işlemler — formdan carisiz alınan evrakın karşılıksız / iade dönmesi (Ç-07), cirodan geri gelmesi (Ç-08), verilenin ödenmeden geri alınması (Ç-11): karar metni yok → kâhin SUSAR (senaryo hatası); KULLANICIYA SORULMALI 4 | birim | — |
| W10 | S51 | "Silinenler'den geri alınan açılış" = işaretli `cari_acilis` (M-02 / M-03) `sil` → `geri_yukle`; "cari başka açılışla" = geri alma ANINDA aynı carinin ETKİN başka `cari_acilis` kaydı var. → kayıt KG-16 adayı olur (W2 / W3: onaya kadar 519 + Kesin Değil; onay → 519; red → C-01 / C-02). Başka açılış yoksa G-7 aynen (açılış olarak döner, aday değil). Aday olması geri alma anında bir kez verilir (öbür açılış sonradan silinse de aday kalır — para sonucu ikisinde de 519; yalnız liste / Kesin Değil — sunum). Geri alınan 2.5.0 Borç / Alacak Yaz'ı ("Açılış…" açıklamalı da olsa) aday olmaz (W1); yedekten gelen eski kayıt zaten W1 adayıdır (B8) | s87 | B87, B87b, B87c, B87d |
| W11 | S50 | Kart seçilmeden (`taksit_karti` ve `fatura` yok) alınan tahsilat bağsız alacaktır: KENDİ tarihinde açık borç kalemlerine S2 sırasıyla (vadesi önce gelen → eşitse belge tarihi → giriş sırası, ders 31). Taksit kartlarının taksitleri (H-03 Yeni Borç, KG-5 Excel kartı, H-02 Mevcut Borç kartı, H-01 fatura kartı) bu kalemlerdendir (M1a BAŞ MİMAR KARARI + S2 kullanıcı kararı; C'deki A metni "vadesi önce gelen borç hangisiyse (fatura ya da taksit) o kapanır"). "Vadesi gelmiş" kararın örnek durumudur: tek kuyrukta vadesi HENÜZ gelmemiş taksit de vadesi en önce gelen açık kalemse kapanır (S2 vadeye göre sıralar, "vadesi gelmiş" koşulu koymaz) — kâhin yorumu, BAŞ MİMAR değerlendirir. Birden çok kartın aynı vadeli taksitleri belge (kart) tarihi, sonra giriş sırasıyla. Kart tahsilatı (bağ) o kartın vadesi ilk gelen AÇIK taksitini kapatır (M1e aynen). Taksitler / zil / takvim = `kartlar` raporunun taksit `kalan`ı ve `acik_kalemler` (kart:<id> kalemleri), ikisi de kuyruktan; kart modülündeki `taksit_odenen` yalnız karta bağlı tahsilat sayacı kalır (programın kart "Ödenen" sayacının cari tahsilatını içerip içermediği karar metninde yok — DOĞRULANMADI). Model DEĞİŞMEZ: bakım 1'den beri böyle (s82 PT, s81 kaldırma bu kuralla); S50 kesinleştirir; eski beklenti değişmez | s86 | B86, B86b, B86c |
| W12 | S52 olay | Yeni olay `odeme_sozu {cari, tarih, soz_tarihi}`: tarih = sözün girildiği gün, `soz_tarihi` > tarih ("ileri tarihli"; değilse senaryo hatası). Defter olayı DEĞİL (kitap G-5 "Beklenen Ödeme Tarihi … defter olayı DEĞİLDİR"): madde, modül, gecikmiş değişmez. Carinin geçerli sözü = tarihi ≤ t olan EN SON girilmiş söz (yeni söz öncekinin yerine) | s88, birim | B88g |
| W13 | S52 hatırlatma | Söz ETKİN = sözün tarihi ≤ t < soz_tarihi. Etkin söz varken gecikmiş > 0 olan cari otomatik Ödeme Hatırlatma listesine GİRMEZ; "Ödeme Sözü Var" etiketiyle `hatirlatma.odeme_sozu_var` {cari: gecikmiş} (istenirse elle seçilir — C5 S-Ç5-6 A metni). t > soz_tarihi (söz geçti) → olağan (S7 dışında otomatik). "Borç gecikmiş sayılır" → `gecikmis` raporu, açık kalemler, devir ve TYK değişmezleri aynen; değişmez "hatırlatma = gecikmiş" söz etkin carilerde otomatik 0 bekler. Şüpheli kaydı açık cari S7 ile zaten otomatik dışında ("Şüpheli Alacağı Var"); orada söz değerlendirilmez | s88 | B88, B88b, B88e |
| W14 | S52 kâhinin sustuğu (KODLANMADI) | **Bakım 9: İKİ SUSMA DA KALKTI (S72 = A, S73 = A — P1, P2).** (a) t = soz_tarihi (SÖZ GÜNÜ): "söz tarihine kadar" söz gününü kapsar mı — iki okuma → `hatirlatma.kahin_susuyor` [{cari, neden "S52_SOZ_GUNU"}]; cari ne otomatik ne etiket listesinde; KULLANICIYA SORULMALI 1. (b) söz etkinken, söz verildiği gün vadesi GEÇMEMİŞ (vade ≥ sözün tarihi) bir kalem gecikmişe girdi: karar "vadesi geçmiş borca" der, sözün sonradan geciken kalemi kapsayıp kapsamadığı yok → `kahin_susuyor` "S52_YENI_GECIKME"; KULLANICIYA SORULMALI 2. Söz verildiğinde hiç gecikmiş yoksa (b) ile aynı. Sürücü bu cari / tarihte hatırlatmayı karşılaştırmaz | s88 | B88c, B88d, B88f |
| W15 | S53 | Defter: kâhin bakım 1'den beri kilitsiz (ya da kilidi o yılın sonundan önce olan) dönemin tamamını güncel kuralla türetir (G-7); donmuş kopya yalnız göçteki kilit (`donem_kilitle kural 2.4.9`) ile; 2.5.0'da konan kilit o anki güncel kuralla donar (kâhinde kural değişmediği için ayrı kopya gerekmez) → "geçmiş yıl defteri yeni kuralla değişir" model DEĞİŞMEDEN sağlanır. Bilgi: yeni rapor `defter_mutabakati_bilgi {tarih}` → {bilgi [{kod "KILITSIZ_GECMIS_YIL_YENI_KURAL", yil, oneri "YILI_KILITLEYIN"}], olculmeyen [yil]}: yıl < yil(t) ve o yılın KİLİTSİZ kısmında (tarih > kilit) güncel türetme ile 2.4.9 kuralının türetmesi en az bir (hesap, cari) bakiyesinde ayrışıyorsa bilgi VAR; kilitli yıl (31.12 ≤ kilit) ve t'nin yılı bilgi vermez. Kayıt var ama iki kural aynı sonucu veriyorsa bilginin çıkıp çıkmadığı karar metninden tek anlamlı değil ("değişir" — yalnız değişen yıl mı, her kilitsiz geçmiş yıl mı) → `olculmeyen` (sunum, para değil — BAŞ MİMAR değerlendirir; sürücü karşılaştırmaz). "Güncelleme notu" kâhinde yok (dosya / süreç yok). Karşılaştırma kâhinin bildiği 2.4.9 farklarıyla (açılış 500, açılış evrakı 602 / 770, açıklamadan açılış, S14, POS tatili, eski kapama); 2.4.9'un Excel kartı (KG-5) maddesi kâhinde YOK (DOĞRULANMADI) | s89, s90 | B89, B89b, B89c, B89d |
| W16 | B5 | `taksit_excel` yeni alanı `yukleme_ani` (içe aktarma anı, saat dilimli ISO: "2026-03-09T22:30:00Z"): KG-5 maddesinin (A: B CH (T − P) / A 519, açılış sınıfı) tarihi = yükleme anının Europe/Istanbul YEREL günü (kâhin süreç saat diliminden bağımsız hesaplar; TZ=UTC ve TZ=Europe/Istanbul aynı sonuç). Kartın `tarih`i (Kayıt Tarihi) cari modülünde (ekstre) ve kart kaydında kalır. `yukleme_ani` yoksa yükleme günü = `tarih` (eski senaryolar aynen). Yükleme günü < Kayıt Tarihi → senaryo hatası (G-4 ileri tarih yok). BİLİNEN SINIR (B5): Kayıt Tarihi < yükleme günü ise aradaki tarihlerde cari modülü (ekstre) ≠ defter; değişmez `modul_defter` bu pencerede kartın T − P'sini hata saymaz, tüm zaman eşit. Tek Yükümlülük Kuyruğu CH satırlarından (EK-1 §1) kurulduğu için kart kuyruğa yükleme gününde girer; pencere içi gecikmiş / ödeme senaryosu kurulmaz (DENENMEYEN) | s91, birim | B90, B90b, B90c |
| W17 | B11 | T12 (bakım 3: BAŞ MİMAR değerlendirir) artık BAŞ MİMAR KARARI B11: Kasa hareketinin tarihini açılıştan önceye alan ya da açılıştan önce tarihli kaydı Kasa'ya çeviren düzeltme KASA_ACILIS_ONCE (kaydın tamamı); açılış GÜNÜNE alma kabul (açılış günün başı); geri yüklenmiş ve tarihi değişmeyen düzeltme S26 / S40 / S44 aynen (X10 sırası). Model DEĞİŞMEZ; yeni senaryo sınırlarla | s92 | B33b, B33c |
| W18 | B14 | Kural Farkı Düzeltme Fişi (KG-15 A, M7) ALT DEFTER hesaplarına satır YAZMAZ. Kâhinin alt defter hesapları = bakiyesi modülle eşleşen hesaplar (değişmez `modul_defter`) + karşılık: 100, 101, 102, 103, 108, 120, 121, 128, 129, 300, 309, 320, 321, 336 (alt hesaplarıyla). Bu hesaplardaki kural farkı (S14 ailesi: 2.4.9'da şüpheli caride faturaya bağlı çek 120'den, güncel kuralda faturanın şüpheli kısmı 128'den) fişten SONRA da kalır: `kural_farki` raporu kalan alt defter farkını gösterir, Bilanço KURAL_DEGISIKLIGI_FARKI sürer (BİLİNEN SINIR; çözüm Kilidi Aç → Yeniden Kilitle — kâhinde kilit açma olayı yok, DENENMEYEN). Fark YALNIZ alt defter hesaplarındaysa fiş yazılmaz: red `KURAL_FARKI_ALT_DEFTER`. Değişmez (9) `kural_farki_yeni_kural` alt defter hesaplarını dışarıda bırakır; yerine her carinin CH + 128 toplamı yeni kuralla aynı olmalı (cari bakiyesi değişmez, fark yalnız sınıflama) | s93, birim | B91, B91b, B91c |
| W19 | B14 kâhinin sustuğu (KODLANMADI) | Kural farkı alt defter ile alt defter DIŞI hesap arasında (fişin alt defter dışı satırları kendi içinde dengesiz) — ör. S14 + karşılık (2.4.9: bağlı çek 120, karşılık çözülmez; güncel: 128'den düşer, B 129 / A 644): fiş 644'ü yalnız 129 karşılığıyla düzeltebilir → kâhin SUSAR (senaryo hatası); KULLANICIYA SORULMALI 5 | birim | — |

### KULLANICIYA SORULMALI / KÂHİN SUSUYOR (kodlanmadı; para / kapama / "kime" → ders 43, 45; SORU DÜZENİ 06.11 09:01: uç durumda üçüncü seçenek)
1. **[bakım 9: S72 = A, kural oldu — P1]** **S52 × söz günü (W14 a):** müşteri 20.03'te ödeyeceğini söyledi (söz 10.03'te girildi); 20.03 günü otomatik Ödeme Hatırlatma listesine girer mi? A (öneri): söz günü de GİRMEZ, ertesi gün (21.03)
   girer — vade günüyle aynı ilke (M1f: vade günü gecikmiş değil; müşterinin o gün ödeme hakkı var; tahsilat uygulamasında söz "tutulmadı" ertesi gün sayılır). B: söz günü GİRER ("söz tarihine kadar" =
   söz gününden önceki günler). Uç durum değil (her sözde olur) → C yok. Örnek: F1 1.000 vade 01.03 · söz 10.03 → 20.03 · 20.03'te A: liste dışı ("Ödeme Sözü Var"), B: listede 1.000.
2. **[bakım 9: S73 = A, kural oldu — P2]** **S52 × söz süresinde yeni geciken kalem (W14 b):** söz verildiğinde gecikmiş olan borç dışında, söz tarihinden önce yeni bir kalem (taksit / fatura) gecikirse. A (öneri): söz carinin bütün gecikmiş
   borcu içindir — söz tarihine kadar cari otomatik listeye hiç girmez; söz geçince bütün gecikmiş borçla girer ("Ödeme Sözü Var" cari düzeyinde tek etiket; müşteri söz verdiği tarihe kadar
   rahatsız edilmez — "kime kaç kez"te şüphede gönderilmeyen yön). B: söz yalnız söz anındaki gecikmiş borç içindir — yeni geciken kalem olunca cari listeye girer, iletideki tutar yalnız söz
   sonrası geciken kalemler (karar metninin "vadesi geçmiş borca" sözünün harfiyen okuması). Örnek: F3 500 vade 15.02 · söz 10.03 → 10.04 · F4 300 vade 25.03 · 26.03'te A: liste dışı, B: listede 300.
3. **[S74 = C, BİLİNEN SINIR — bakım 9 P9]** **S48 × ciro edilmiş carisiz açılış evrakının geri gelmesi (W7; UÇ):** carisiz açılış çeki tedarikçiye ciro edildi, karşılıksız geri geldi (Ç-08). A (öneri): S48 ile aynı — program cariyi sorar;
   seçilirse B CH (müşteri) / A CH (tedarikçi), seçilmezse B 519 / A CH (tedarikçi) (açılış geri alınmış; tedarikçiye borç geri gelir). B: seçilmezse gider (B 770.90 / A CH tedarikçi).
   C: uç durum böyle kalsın (BİLİNEN SINIR; kâhin susar, sürücü kurmaz).
4. **[alınan evrakın karşılıksızı S66 = A; ciro dönüşü S74 = C, verilenin geri alınması S75 = C, BİLİNEN SINIR — bakım 9 P9]** **S49 × cari gerektiren sonraki işlemler (W9; UÇ):** formdan carisiz alınan evrak karşılıksız / iade döndü ya da cirodan geri geldi; formdan carisiz verilen evrak ödenmeden geri alındı. A (öneri):
   S48'in ilkesi — program cariyi sorar; seçilirse cari borçlanır (Ç-07 / Ç-08) ya da alacaklanır (Ç-11); seçilmezse girişin tersi (alınan: B 649.90 / A 101 — yazılan gelir geri alınır; verilen:
   B 103 / A 770.90 — yazılan gider geri alınır). B: seçilmezse karşılıksız alınan evrak gider (B 770.90 / A 101), geri alınan verilen evrak gelir (B 103 / A 649.90). C: uç durum böyle kalsın
   (BİLİNEN SINIR; kâhin susar).
5. **[S76 = C, BİLİNEN SINIR — bakım 9 P9]** **B14 × alt defter ile alt defter dışı arasında kural farkı (W19; UÇ):** göçte 2.4.9 kuralıyla donan dönemde şüpheli kaydı ve karşılığı olan caride faturaya bağlı çek (güncel kuralda 128'den düşer ve
   karşılığın fazlası B 129 / A 644 ile çözülür; 2.4.9'da 120'den, çözülme yok). A (öneri): S14 ailesinin bütün farkı (644 dahil) fişle düzeltilmez; Bilanço "Kural Değişikliği Farkı" kalır, çözüm Kilidi
   Aç → Yeniden Kilitle (B14'ün ilkesi; 644'ün karşılığı alt defterdeki 129). B: fiş 644'ü 129 ile düzeltir (129 karşılık hesabı fişle yazılabilir sayılır). C: uç durum böyle kalsın (BİLİNEN SINIR;
   kâhin susar).
6. Sürer: bakım 7'nin 1–4'ü (S54–S57 olarak soruluyor; susma aynen), bakım 5'in 3'ü (dinî bayram tarihleri — bu bakımda aranmadı), bakım 2 listesinin 3, 4, 5, 6, 7; bakım 3'ün 4'ü (program iletisi).
- BAŞ MİMAR değerlendirir (kâhin yorumu, kodlandı): W1 (KG-16 adayı yalnız eski kayıt — `yedekten`), W4 (göçte donan dönemde onay kabul), W11 ("vadesi gelmiş" örnek; vadesi gelmemiş taksit de
  S2 ile kapanır), W15 (farksız kilitsiz geçmiş yıl ölçülmez), W18 (alt defter hesap listesi).

### Ek kapsam (ana oturum iletisi): kullanıcı kararı 06.11 12:06 UTC S54–S57 — "ÖNERİLERİNİ UYGULA", hepsi A
- Kaynak: `git show eaa29f94:docs/2.5.0-IS-LISTESI.md` (çalışma dalı ucu, yalnız belge; not defterine çıkarıldı) — D bölümü satır 313–326 ve C bölümünde S54–S57 satırları (301–304; başlık
  aramasıyla görüldü). Başka bir şey okunmadı. Bakım 7'nin V7 / V3 (c) / V3 (d) / V9 susmaları bu kararlarla KALKAR.
- Karar metinleri (AYNEN, D): **S54 = A:** geri yüklenmiş, Kasa açılışından önce tarihli kayıtta aynı düzeltmede bağ + cari → kabul; bağ yeni carinin belgesine / kartına.
  **S55 = A:** düzeltmeyle bağlanan fatura / taksit kartı kayıttan sonra tarihliyse bağ hedefin doğduğu gün uygulanır (olağan kayıtta da). **S56 = A:** S44 düzeltmesi şüpheli caride
  "Normal Cari" sınırını aşarsa SUPHELI_NORMAL_ASIM ile red. **S57 = A:** OLAĞAN kayıt Kapatılacak Fatura / taksit kartıyla bağlıyken carisi düzeltilirse "önce bağı kaldırın" ile red
  (S45 ile aynı).
- Seçeneklerin öbür yüzü (C, satır 301–304): S54 B "red 'önce bağı kaldırın'", C "uç durum böyle kalsın"; S55 B "bağ hedefsiz sayılır, tutar bağsız dağılır", C "uç durum böyle
  kalsın"; S56 B "kabul", C "uç durum böyle kalsın"; S57 B "bağ düşer, kayıt yeni caride bağsız".

| # | Karar | Kâhin yorumu | Senaryo / test | Mutant |
|---|---|---|---|---|
| U1 | S54 kapsam | "Geri yüklenmiş, Kasa açılışından önce tarihli kayıt" = S44 / S45 kapsamı (V1, V5; Z9: yedekten ya da Silinenler'den). Düzeltmeden ÖNCE bağlı (Kapatılacak Fatura `fatura` ya da taksit kartı `taksit_karti`) kaydın AYNI düzeltmede carisi BAŞKA cariye ve bağı değişiyor ("bağ değişiyor" = `fatura` / `taksit_karti` alanlarından en az biri öncekinden farklı: kaldırma `null` ya da başka belge / kart) → KABUL (V7 susması kalkar). Kaldırma da kapsamda: kararın cevapladığı soru (bakım 7 KULLANICIYA SORULMALI 1) "bağı kaldırıyor (ya da yeni carinin faturasına bağlıyor)" ikisini birlikte sordu; D metninin "bağ yeni carinin belgesine / kartına"sı bağ kurulduğunda yerini söyler | s94, birim | B95, B95b |
| U2 | S54 sonuç ve sınırlar | Kayıt KENDİ gününde yeni carisi ve yeni bağıyla yeniden türetilir (V2, X9 aynen): CH satırı yeni cariye geçer, eski carinin kuyruğunda kaydın kapattığı kalemler kendi vadeleriyle açılır (karar (1) / (2) yeniden oynatma); yeni bağ yeni carinin belgesini / kartını kapatır (karar (2)), fazlası bağsız (S2); kaldırmada kayıt bağsızdır. Yeni bağın hedefi düzeltmeden SONRAKİ carinin ETKİN belgesi / kartı olmalı: eski carinin ya da başka bir carinin belgesi / kartı → model dilinde yok, SUSAR (V3 (c) aynen). Bağ değişmeden (aynı belge yeniden yazılarak) cari değişirse S45 aynen (BAG_KALDIRILMALI). Tutar / açıklama da aynı düzeltmede → kabul (X10 ilkesi). Tarih açılıştan önceki başka güne → T12 / B11 ÖNCE (KASA_ACILIS_ONCE) | s94, birim | B95 |
| U3 | S55 | "Bağlanan fatura / taksit kartı kayıttan SONRA tarihli" → bağ hedefin DOĞDUĞU gün uygulanır. "(Olağan kayıtta da)": geri yüklenmiş açılış öncesi Kasa kaydının S44 düzeltmesi (V3 (c) susması kalkar) VE olağan kayıt (bakım 2 DENENMEYEN "Hedefi bağdan SONRA doğan bağ": geriye tarihli tahsilat / ödemenin sonradan tarihli faturaya ya da karta bağlanması — kâhin türetmesi G-7 ile girişi ve düzeltmeyi ayırmaz, ikisi aynı kural). Hedefin doğduğu gün: fatura belge tarihi; taksit kartının kuyruğa girdiği gün (Yeni Borç / fatura / Mevcut Borç kartı kart tarihi; Excel kartı B5 yükleme günü). O gün hedef kalemi kuyruğa girer girmez bağ uygulanır (aynı günün bağsız dağılımından ÖNCE; karar (2): bağ hedefini her durumda kapatır). Hedef doğduktan sonraki her tarih için sonuç tek anlamlı: hedef taşıyıcının tutarıyla kapanır, taşıyıcının tutarı başka borçta DEĞİLDİR. Önceki model (bakım 2–7): bağ hedefsiz sayılır, tutar kendi gününde bağsız dağılır (= S55 B) | s95, birim | B96, B96b |
| U4 | S55 kâhinin sustuğu (KODLANMADI) | (a) taşıyıcının günüyle hedefin doğduğu gün ARASINDAKİ tarihlerde gecikmiş: bakım 7 KULLANICIYA SORULMALI 2'nin A metni "o güne kadar bağlı tutar başka borca gitmez … gecikmiş 16.01'de … 1.000" der; bu karar (5)'in "gecikmiş tutar carinin net borcunu aşmaz" kuralıyla ve EK-1 §4 değişmezi (i) ile ÇELİŞİR (örnekte 16.01'de net borç 0, gecikmiş 1.000); D metni (12:06) aradaki dönemi söylemez → `gecikmis.kahin_susuyor` [{neden "S55_BEKLEYEN_BAG", kaynak, tutar}] (hatırlatmada da susar), TYK değişmezlerinin (i) ve "iki taraf birden açık" denetimi o cari / tarihte atlanır; KULLANICIYA SORULMALI 6. Kâhin içeride tutarı bekletir (başka borca vermez) ama bu tarihlerin sayısı ölçülmez. (b) taşıyıcının tutarı hedefin doğduğu gün açık kısmını AŞARSA fazlanın hangi gün dağıldığı (karar (1) "kendi tarihinde": taşıyıcının günü mü, bağın uygulandığı gün mü) → `kahin_susuyor` "S55_FAZLA"; KULLANICIYA SORULMALI 7. (c) Hedef doğmadan iptal / silinirse (hedef hiç doğmaz): bugünkü gibi hedefsiz → bağsız (S5 / S15 ailesi) — senaryo yok | s95, birim | B96c |
| U5 | S56 | **[bakım 10: olağan düzeltmede sınır S81 = A ile kural oldu — L5–L7]** Bakım 7 V3 (d) susması kalkar → `SUPHELI_NORMAL_ASIM` ile RED; düzeltmenin TAMAMI reddedilir, kayıt olduğu gibi kalır (X10 / V5 "düzeltmenin tamamı"). Sınır V3 (d) aynen: kaydın günündeki 120 bakiyesi (kayıt hariç); EŞİTLİK kabul ("aşamaz"). "Normal Cari" sınırı = plan §3.11b/2 SINIR: "Normal Cari Hesaba İşle" seçimiyle 120'ye yazılan tutar ve fatura bağıyla 120'de kapanan kısım (S14 / S25; aynı kural, aynı red kodu — V3 (d) ikisini birlikte sordu). Olağan kaydın düzeltmesinde aynı sınır: karar yalnız S44 der → DENENMEYEN (kâhin olağan düzeltmeyi bugünkü gibi denetlemez) | s96, birim | B97, B97b |
| U6 | S57 | "OLAĞAN kayıt" = S44 / S45 kapsamı DIŞINDAKİ her kayıt — geri yüklenmemiş ya da geri yüklenmiş ama düzeltmeden önce Kasa açılışından önce tarihli Kasa hareketi yazmayan, ya da tarihi açılıştan sonraya alınan (bakım 7 V8 / V9 ve KULLANICIYA SORULMALI 4'ün tanımı "olağan (geri yüklenmemiş ya da açılıştan sonra tarihli)"). Kapatılacak Fatura ya da taksit kartıyla bağlı (düzeltmeden ÖNCE) kaydın carisi BAŞKA cariye düzeltilirse RED `BAG_KALDIRILMALI`, düzeltmenin TAMAMI (S45 ile aynı; V5). Aynı cari düzeltme değil → kabul. Önce ayrı düzeltmeyle bağ kaldırılır (olağan düzeltme, G-7), sonra cari → kabul (V6 ile aynı yol; çıkmaz yok). Kasa kaydının tarihi açılıştan önceye değişiyorsa T12 / B11 ÖNCE. Önceki model (bakım 1–7): kabul, bağ yeni caride hedef bulamaz → bağsız (= S57 B) | s97 | B98, B98b |
| U7 | S57 kâhinin sustuğu (KODLANMADI) | (a) **bakım 9: KALKTI (S79 = A — P5)** olağan bağlı kayıtta AYNI düzeltmede bağ + cari: S57 "S45 ile aynı" der; S45'in bu durumu (geri yüklenmiş kayıtta) S54 ile KABUL oldu — S57'nin S54'ü de içerip içermediği (kabul) ya da harfiyen "bağlıyken carisi düzeltilirse red" (red) — iki okuma → SUSAR (senaryo hatası); KULLANICIYA SORULMALI 8. (b) **[bakım 10: tahsilatta KALKTI (S80 = A — L1, L2); bakım 11: ödeme yönü de KALKTI (S83 = A — Ö1)]** formdaki peşin (`fatura_odemesi`) ödemenin carisi — faturanın düzenlenmesidir (F-14) → SUSAR (V3 (e) aynen) | birim | — |
| U8 | G3 (bakım 7 testi) | `test_S40_S44_S45_kapsam_ve_susma`: PB {cari, fatura: null} ve PB {cari, fatura: F3} senaryo hatası → KABUL (S54); PY {fatura: F9} ve PY {taksit_karti: TK9} (hedef kayıttan sonra) senaryo hatası → KABUL (S55); V3 (d) aşımı senaryo hatası → RED SUPHELI_NORMAL_ASIM (S56). Susma kalanı aynen: X11 (a) banka, X11 (c), V10, V3 (c) başka carinin belgesi / kartı, V3 (e); yeni susma örneği PB {cari: C3, fatura: F5} (yeni bağ eski carinin belgesine). Eski elle senaryolarda olağan bağlı kaydın carisi düzeltilmiyor ve hedefi sonra doğan bağ yoksa sayılar değişmez — model değişince `uret_beklenen` ile denetlenir | birim | — |

KULLANICIYA SORULMALI (S54–S57 eki; SORU DÜZENİ 06.11 09:01):
6. **[S77 = C, BİLİNEN SINIR — bakım 9 P9]** **S55 × taşıyıcının günüyle hedefin doğduğu gün arası (U4 a; UÇ — yalnız geçmiş tarihli rapor):** 10.01 tahsilat 1.000, 20.01 tarihli F2'ye bağlandı; F1 1.000 vade 15.01 açık. 16.01 için
   gecikmiş? A (öneri): hedef doğana kadar tutar bağsız gibi dağılır (F1 kapanır; karar (5) ve EK-1 değişmezi korunur — gecikmiş net borcu aşmaz), hedef doğduğu gün bağ F2'yi kapatır, F1 kendi
   vadesiyle yeniden açılır (karar (2)'deki "serbest kalan" mekanizmasıyla aynı) → 16.01'de 0, 21.01'de 1.000. B: hedef doğana kadar tutar bekler, başka borcu kapatmaz (bakım 7'nin A metni
   "o güne kadar başka borca gitmez") → 16.01'de 1.000 (net borç 0 iken). C: uç durum böyle kalsın (BİLİNEN SINIR; kâhin susar). Hedef doğduktan sonraki tarihler iki seçenekte de aynı.
7. **[S78 = C, BİLİNEN SINIR — bakım 9 P9]** **S55 × bağın fazlası (U4 b; UÇ):** taşıyıcının tutarı hedefin doğduğu gün açık kısmını aşıyor. A (öneri): fazla taşıyıcının KENDİ gününde bağsız dağılır (karar (1); S25 (b)'deki fazla gibi carinin
   bağsız alacağı). B: fazla bağın uygulandığı gün (hedefin doğduğu gün) dağılır. C: uç durum böyle kalsın (BİLİNEN SINIR; kâhin susar).
8. **[bakım 9: S79 = A, kural oldu — P5, P6]** **S57 × olağan kayıtta aynı düzeltmede bağ + cari (U7 a):** olağan tahsilat F1'e bağlı; kullanıcı TEK düzeltmede carisini C3 yapıp F3'e (C3'ün faturası) bağlıyor ya da bağı kaldırıyor. A (öneri):
   S54 ile aynı — kabul (bağ açıkça değiştiği için sessizce kopmuyor; aynı işlem geri yüklenmiş kayıtta kabul, olağanda red olmasın). B: red "önce bağı kaldırın" (S57'nin harfiyen okuması).
   Uç durum değil (tek formda iki alan) → C yok.

### İkinci ek kapsam (ana oturum iletisi): kullanıcı kararı 06.11 12:16 UTC S65–S68 — "önerilerini uygula", hepsi A
- Kaynak: `git show a4ef1268:docs/2.5.0-IS-LISTESI.md` (çalışma dalı ucu, yalnız belge; not defterine çıkarıldı) — D bölümü satır 317–324 (324 başka işin baş mimar kararı, kullanılmadı)
  ve C'de S65–S68 satırları (312–315; başlık aramasıyla görüldü). Başka bir şey okunmadı.
- Karar metinleri (AYNEN, D): **S65 = A:** "Açılış Olabilir" listesine yalnız açıklaması "Açılış…" ile BAŞLAYAN eski kayıt girer; ortada geçen girmez. **S66 = A:** formdan carisiz (açılış değil)
  alınan evrak karşılıksız dönerse program cariyi sorar; seçilirse cari borçlanır, seçilmezse B 649.90 / A 101 (S49 geliri geri alınır). **S67 = A:** vadesi geçmiş borca ileri tarihli Ödeme
  Sözü varken takvim kalemi söz gününde durur, durumu "Gecikmiş", gün sayısı vadeden. **S68 = A:** bizim bağlamadan yaptığımız ödeme (tedarikçiye, iade bedeli, ciro) vadesi en önce gelen
  kalemi kapatır (S2'nin simetriği; tek yükümlülük kuyruğu iki yönde).
- Seçeneklerin öbür yüzü (C): S65 B "içinde geçen de girer", C "uç durum böyle kalsın"; S66 B "seçilmezse 770.90 gider", C "uç durum böyle kalsın"; S67 B "bugünkü gibi söz tarihine göre",
  C "uç durum böyle kalsın"; S68 B "bugünkü gibi kayıt tarihi + yazım sırası".

| # | Karar | Kâhin yorumu | Senaryo / test | Mutant |
|---|---|---|---|---|
| Q1 | S65 | W5 (B6) aynen: eşleşme "acilis" ile BAŞLAMA sınamasıdır; "2025 açılış farkı", "Yeniden açılış" gibi ortada geçen açıklama aday DEĞİL (C-01 / C-02, listede yok). Model DEĞİŞMEZ (bakım 8 temelinde zaten böyle) — S65 kesinleştirir; yeni senaryo + mutant (S65 B "içinde geçen de girer") | s98, birim | B99 |
| Q2 | S66 kapsam ve sonuç | "Formdan carisiz (açılış değil) alınan evrak" = `carisiz_evrak` (yon alinan; W8). Karşılıksız / iade (Ç-07) olayında "program cariyi sorar" S48 ile aynı dil: `evrak_karsiliksiz {evrak, cari}`. SEÇİLDİ → Ç-07 aynen (B CH / A 101.0x; ayrı borç kalemi M1c, vade karşılıksız günü — W7 ile aynı). SEÇİLMEDİ → B 649.90 / A 101.0x ("S49 geliri geri alınır"; olağan sınıf, işlem tarihi; GT F azalır). Portföy ve tahsilde aynı. W9 susmasının bu kısmı ve KULLANICIYA SORULMALI 4'ün "alınan evrak karşılıksız" kısmı KALKAR. Sürer (karar dışı): cirodan geri gelme (Ç-08; KULLANICIYA SORULMALI 3'ün ailesi — S48 ve S66 için aynı soru), formdan carisiz VERİLEN evrakın ödenmeden geri alınması (Ç-11; KULLANICIYA SORULMALI 4'ün kalanı). Donmuş 2.4.9 türetmesi: B 770 / A 101 (2.4.9'un carisiz evrak karşılıksızında gidere yazdığı — iş listesi A Ç5 EK'in açılış evrakı için söylediğiyle aynı kabul; DOĞRULANMADI) | s99, birim | B100, B100b |
| Q3 | S67 | KÂHİN DİLİNDE YOK: kâhinin takvim / Vade Takip / zil raporu yok (kalemin takvimde hangi günde durduğu, "Gecikmiş" durumu, gün sayısı — temel takvim davranışı da hiçbir karar metninde kâhine verilmedi). Kâhinin ölçtüğü ilgili sayılar aynen: `gecikmis` (söz varken de gecikmiş sayılır — S52 W13) ve açık kalemin `vade`si (gün sayısı vadeden). Sürücü / Ç5-B testi takvimi kendisi ölçer; kâhin karşılaştırmaz | — | — |
| Q4 | S68 | Bizim bağlamadan yaptığımız ödeme (tedarikçiye ödeme T-05 / T-06 / T-07, müşteriye iade bedeli T-09, ciro T-08) carinin kuyruğunda BORÇ yönlü bağsız kalemdir; KENDİ tarihinde açık ALACAK kalemlerine (alış faturası, Alacak Yaz, avans, iade alacağı …) S2 sırasıyla uygulanır: vadesi önce gelen → eşitse belge tarihi → giriş sırası. Kâhinin Tek Yükümlülük Kuyruğu bakım 1'den beri iki yönde aynı kuralla (EK-1 §1 "bağsız alacak / borç … vadesi ilk gelenden") — model DEĞİŞMEZ; S68 kesinleştirir. Karar (5) aynen (alış faturası satış borcuna netleşir; fatura durumu ayrı görünüm, R5). Yeni senaryo + mutant (S68 B "kayıt tarihi + yazım sırası") | s100 | B101 |
| Q5 | G3 | `test_S48_S49_kapsam_susma`: formdan carisiz alınan evrakın cari seçilerek karşılıksızı senaryo hatası → KABUL (S66; s99'da ölçülür); öbür dört susma aynen. Eski elle senaryolarda carisiz form evrakının karşılıksızı yok → sayı değişmez | birim | — |

### Önceki beklentilerle çelişen yerler (eski → yeni, nedeni; G3)
- `s17` (S47 + W1): KG-16 adayları BY3 / BY4 / AY2'ye `yedekten: true` (göç verisi — "göçte" / "eski kayıt"); onay bekleyen BY4 602.90 → 519 (S47): `mz/519` −205000 → −245000, `mz/602.90` −90000 →
  −50000, `gt/A` 90000 → 50000, `gt/DNK` 80000 → 40000. KG16=B dalı aynen.
- `s30` (S47 + W1 + W4): BY2'ye `yedekten: true`; kilitli (göçte 2.4.9 kuralıyla donan) adayın onayı fişten ÖNCE (`acilis_onayla BY2 onay` — B16 sırası); BY2 güncel türetmede 519: `fark/519`
  −150000 → −200000, `fark/602.90` −10000 → +40000, `mz/519` −150000 → −200000, `mz/602.90` −50000 → 0, `gt/A` ve `gt/DNK` 200000 → 150000, `bil/V.G` 150000 → 200000. KG15=B dalı aynen.
- `test_S40_S44_S45_kapsam_ve_susma` (U8): PB {cari, fatura: null} ve {cari, fatura: F3} senaryo hatası → KABUL (S54); PY {fatura: F9} ve {taksit_karti: TK9} senaryo hatası → KABUL (S55; TK9'da tutar
  100'e düzeltildi — fazla susmasından kaçınmak için); V3 (d) aşımı senaryo hatası → RED SUPHELI_NORMAL_ASIM (S56); yeni susma PB {cari: C3, fatura: F5}.
- `test_S48_S49_kapsam_susma` (Q5): formdan carisiz alınan evrakın cari seçilerek karşılıksızı senaryo hatası → KABUL (S66).
- `test_B6_kg16_eslesmesi`: "2025 açılış farkı" girmez (S65; W5 ile zaten böyleydi).
- Model: `acilis_aciklamasi` (2.4.9 tanıması) aynen; KG-16 için yeni `kg16_aciklamasi` (B6). Kural Farkı fişi (B14) ve TYK değişmezleri (B14 128 farkı, S52 söz, S55 bekleyen bağ) yukarıdaki
  yorumlarla. Bakım 7'nin KULLANICIYA SORULMALI 1–4'ü (S54–S57) ve bakım 8'in 4'ünün "alınan evrak karşılıksız" kısmı (S66) kural oldu.
- Elle senaryolarda s01–s82'nin (s17, s30 dışında) ve `rastgele-1/2/3`'ün senaryo + beklenen dosyalarının HİÇBİRİ değişmedi (her model adımından sonra `uret_beklenen.py` +
  `git status`: yalnız s17, s30 ve yeni s83–s100 dosyaları).

### Elle beklenenlerin yazılış sırası (bakım 8)
- 76a02563: yorum W1–W19 + KULLANICIYA SORULMALI 1–5 — kod, senaryo ve testten önce, AYRI commit (ders 40).
- 58908daa: s83–s93, birim testleri ve G3 (s17, s30) model DEĞİŞTİRİLMEDEN ÖNCE. Eski kâhin (f5903164 kopyası + yeni dosyalar) 162 testten 21'i kırmızı
  (`kahin8-eski-model-kirmizi.*`); NEDEN dökümü `kahin8-eski-model-neden.txt` (1. bölüm): eskinin bilmediği olay / rapor (acilis_onayla, carisiz_evrak, odeme_sozu, acilis_olabilir,
  defter_mutabakati_bilgi) ve atlanarak koşulduğunda değer farkları — s17 4 anahtar (bekleyen aday 602.90), s30 7, s83 20 (bekleyen 602.90, B6 eşleşmesi yok, 2.5.0 kaydı aday), s85 23
  (olay yok), s87 12, s88 6, s89 7, s90 2, s91 4 (KG-5 maddesi Kayıt Tarihi'nde), s93 8 (fiş alt defteri de düzeltiyor; TYK değişmezi kırmızı), s84 eski modelde KeyError (carisiz evrakta cari
  yok). **s86 (S50) ve s92 (B11) eski modelde YEŞİL** (0 anahtar farklı): kural bakım 1 / bakım 3'ten beri modelde, karar kesinleştirdi — dişi mutantlarla (B86–B86c, B33b, B33c).
- ad59f99f: model (W1–W19). İlk koşuda BİR elle değer yanlış yazılmış çıktı: s85 `mz0/satirlar/519/bakiye` 0 — mizan bakiyesi devri içerir (01.01 banka açılışı); niyet "dönemde 519 hareketi
  yok" → `mz0/satirlar/519/alacak` 0 (yazım hatası, kural farkı değil). Öbür değerlerin hiçbiri değişmedi.
- f610cd19: yorum U1–U8 + KULLANICIYA SORULMALI 6–8 (S54–S57) — ayrı commit.
- b4fca61b: s94–s97 + test G3 (U8) model değişmeden önce. ad59f99f modeli 167 testten 8'i kırmızı (`kahin8-s54-s57-temel-model-kirmizi.*`): bakım 7'nin V7 / V3 (c) / V3 (d) susmaları
  (senaryo hatası iletileri) ve s97'de S57 reddi yok (10 anahtar; dökümün 2. bölümü).
- f81de45d: model (U1–U8). İlk koşuda elle değerlerin hiçbiri değişmedi.
- 04c233d3: yorum Q1–Q5 (S65–S68) — ayrı commit. 8ee8ef14: s98–s100 + test G3 (Q5). f81de45d modeli 170 testten 2'si kırmızı (`kahin8-s65-s68-onceki-model-kirmizi.*`): s99 ve dosya
  güncelliği W9 susmasıyla. **s98 (S65) ve s100 (S68) önceki modelde YEŞİL** (kural zaten modelde) — dişi B99 ve B101.
- 61bc1fc2: model (S66). 5530e0e5: mutantlar.
- Kanıt (commit 5530e0e5; `docs/kanit/2026-11-06/kahin8-*`): `kahin8-test-utc.*`, `kahin8-test-istanbul.*` (170/170 iki saat diliminde), `kahin8-mutasyon.*` (241/241 öldü; temel 164 test
  yeşil; koşu sırasında yalnız README değişmişti — kanıt aracının "+1 değişmiş dosya" notu), üç eski model kırmızı kaydı ve `kahin8-eski-model-neden.txt` + betiği. Yeni 54 mutantın
  hepsi en az bir elle senaryonun ya da birim testinin DEĞERİYLE yakalanıyor (öldüren testlerin listesi mutasyon kaydında; yalnız değişmezle ölen yeni mutant yok). İlk mutasyon
  denemesi arka plan süre sınırına takılmasın diye ~15 dk'da durduruldu (o ana kadar sağ kalan yoktu) ve 2 saatlik sınırla bir kez baştan koşuldu.

### Yeni senaryolar, testler ve mutasyonlar
- Elle senaryolar (18, toplam 101): s83 (S47 + B6), s84 (S48), s85 (S49), s86 (S50), s87 (S51 + B8), s88 (S52), s89 / s90 (S53 kilitsiz / kilitli), s91 (B5), s92 (B11), s93 (B14), s94 (S54),
  s95 (S55), s96 (S56), s97 (S57), s98 (S65), s99 (S66), s100 (S68).
- Birim (170 test): `test_B6_kg16_eslesmesi`, `test_S47_W4_onay_kapsami`, `test_S48_S49_donmus_2_4_9`, `test_S48_S49_kapsam_susma`, `test_S52_soz_kapsami`, `test_B5_yerel_gun`,
  `test_B5_pencere_modul_defter`, `test_B14_yalniz_alt_defter_red_ve_kesisen_susar`, `test_S57_olagan_kayit_susma`; `test_S40_S44_S45_kapsam_ve_susma` güncellendi (G3).
- Mutantlar: 54 yeni (B80–B101 aileleri; README tablolarındaki Mutant sütunu) → liste 241. Her kararın B (ve varsa C) seçeneği ve en az bir sınır kayması. Metni yeni koda taşınan: M28, M31, N24
  (anlamları aynı), B78'in adı (S56 eşitlik sınırı). Modelde YALNIZ mutasyon için: `S53_OTO_KILIT` bayrağı + `Model._s53_oto_kilit` (B89; S53 B'nin otomatik kilidi).

### Sürücü için (programla karşılaştırmadan önce)
- **S47 / S51 / B6:** KG-16 adayı yalnız `yedekten: true` (göç verisi) Borç / Alacak Yaz — sürücü bu kayıtları v2.4.9'un gerçek koduyla üretip göçle açar (ders 17); 2.5.0'da girilen "Açılış…"
  Borç Yaz aday DEĞİL. Yeni olay `acilis_onayla {kaynak, karar}` (Cariler → Açılış Olabilir Kayıtlar), yeni rapor `acilis_olabilir {tarih}`, Bilanço Kesin Değil `ACILIS_OLABILIR_ONAY_BEKLIYOR`
  (programın "Kesin Değil — Onay Bekliyor" metniyle eşlenir). S51: Silinenler'den geri alınan cari açılışı, carinin başka etkin açılışı varken aday. B16 (fiş düğmesi pasif) kâhinde YOK —
  senaryolar kilitli adayı fişten önce onaylar.
- **S48 / S66:** `evrak_karsiliksiz.cari` = programın sorduğu cari (verilmezse seçilmedi). Carisiz açılış evrakı → B 519 / A 101; formdan carisiz evrak → B 649.90 / A 101; seçilirse Ç-07 + ayrı
  borç kalemi. Ciro dönüşü ve carisiz verilen evrakın geri alınması kâhinde senaryo hatası (kurulmaz).
- **S49:** yeni olay `carisiz_evrak` (formdan, cari seçilmeden) → alınan 649.90, verilen 770.90.
- **S50 / S68:** model değişmedi; Taksitler / zil / takvim karşılaştırması `kartlar` raporunun taksit `kalan`ı ve `acik_kalemler` ile; `moduller.taksit_odenen` yalnız karta bağlı tahsilat.
- **S52:** yeni olay `odeme_sozu {cari, tarih, soz_tarihi}`; `hatirlatma.odeme_sozu_var` ve `hatirlatma.kahin_susuyor` (S52_SOZ_GUNU, S52_YENI_GECIKME; S55_BEKLEYEN_BAG, S55_FAZLA) — susulan
  cari / tarihte hatırlatma karşılaştırılmaz. Program Ödeme Sözü'nü kalem düzeyinde tutuyorsa eşleme sürücüde; ayrışırsa önce hata (ders 6).
- **S53:** yeni rapor `defter_mutabakati_bilgi {tarih}` → {bilgi, olculmeyen}; `olculmeyen` yıllar karşılaştırılmaz. "Güncelleme notu" kâhinde yok.
- **B5:** `taksit_excel.yukleme_ani` — sürücü içe aktarmayı sahte saatle (`config.now`) bu ana denk getirir; madde İstanbul yerel gününde, cari modülü Kayıt Tarihi'nde (pencerede ekstre ↔ defter farkı
  BİLİNEN SINIR). Pencere içi gecikmiş / ödeme kurulmaz.
- **B14:** red `KURAL_FARKI_ALT_DEFTER`; fişten sonra `kural_farki` raporu alt defter farkını gösterir, Bilanço KURAL_DEGISIKLIGI_FARKI sürer.
- **S54–S57:** S54 kabul (bağ yeni carinin belgesine / kartına ya da kaldırılır); S55 bağ hedefin doğduğu gün (olağan kayıtta da — geriye tarihli tahsilatı sonradan tarihli faturaya bağlama);
  aradaki dönem ve fazla `gecikmis.kahin_susuyor` ile susar (sürücü o tarih / cariyi karşılaştırmaz); S56 `SUPHELI_NORMAL_ASIM`; S57 olağan bağlı kaydın carisi `BAG_KALDIRILMALI`. Senaryo
  kurulmayan: olağan kayıtta aynı düzeltmede bağ + cari (KULLANICIYA SORULMALI 8), formdaki peşinin carisi, yeni bağın başka carinin belgesine yönelmesi.
- **S67:** kâhin dilinde YOK (takvim raporu yok) — karşılaştırılmaz.

### DENENMEYEN (bu bakım)
- Programla karşılaştırma (sürücü güncellemesi ayrı iş).
- S47: devirle birlikte bekleyen aday; 2.5.0 kilidi içindeki adayın onayı (W4; susar); kilitli dönemde bekleyen adayla Kural Farkı fişi (B16 kâhinde yok); şüpheli caride alacaklı aday (K3).
- S48 / S66: devirle gelen carisiz evrakın karşılıksızı (açılış işareti taşınır — senaryo yok); ciro dönüşü (KS 3); carisiz verilen evrakın geri alınması (KS 4); 2.4.9'un form evrakı karşılıksızı
  (770 — DOĞRULANMADI).
- S52: devir / yedek geri yüklemede söz kayıtları; şüpheli + söz birlikte (S7 önce gelir — yalnız birim); WhatsApp (Ç5-C, WK kâhininin işi).
- S53: Excel kartının (KG-5) 2.4.9 maddesi kâhinde yok (DOĞRULANMADI) → bu fark bilgiyi tetiklemez; yıl içinde kısmi kilit.
- B5: Kayıt Tarihi ile yükleme günü arasındaki tarihlerde gecikmiş / ödeme; devirle birlikte.
- B14: kilit açma olayı (Kilidi Aç → Yeniden Kilitle yolu); kesişen fark (W19; susar).
- S55: şüpheli caride sonradan doğan hedefe bağ (S14 ölçümü), devir K'yi aşan bekleyen bağ, hedef doğmadan iptal / silme.
- S56: fatura bağıyla sınır aşımı (yalnız Normal Cari senaryosu); olağan kaydın düzeltmesinde sınır.
- Dinî bayram tarihleri (bu bakımda aranmadı; DOĞRULANMADI — Z12 aynen).

## Kâhin bakımı 9 (06.11.2026, kodu görmeyen ajan; kullanıcı kararı 06.11 13:41 UTC S72–S79 — "uç durumlar böyle kalsın, diğerlerinde önerilerini yap": S72 = A, S73 = A, S79 = A, S74–S78 = C)

### Kaynaklar ve bağımsızlık
- Okunan: `CLAUDE.md` (oturum bağlamında; ana ağaçtakiyle `cmp` aynı), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (tamamı), bu README'nin "Kâhin bakımı 8" bölümü (921–1121) +
  başlık listesi + satır 83 / 97. İş listesi: çalışma dalının (5502508a) kopyasında S72–S79 yoktu → ana ağaçtaki güncel `docs/2.5.0-IS-LISTESI.md`'nin YALNIZ C ve D bölümleri
  (satır 320–345: C S71–S79, D 13:41 kararı ve 13:38 / 13:33 / 13:09 baş mimar kararları; arama çıktısıyla C / D'deki S45, S52, S54, S57, S67, S69 satırları ve D'deki 12:09 baş
  mimar kararı). A, B ve E okunmadı (bir arama çıktısı B'nin satır 175'inin ilk 200 karakterini gösterdi — S74–S78'in BİLİNEN SINIR kaydı; kullanılmadı). D'deki 12:09 kararının
  koddan alıntıları (dosya / işlev adları) beklenen için KULLANILMADI; yalnız karar kısmı ("S57 kapsamı KAYIT (cari hareketi) düzeyi").
- Kâhin kaynakları: `model.py`, `senaryolar_elle.py`, `test_model.py`, `mutasyon.py`, `uret_beklenen.py` ilgili bölümleri (satır aralıkları ajan raporunda). `server/`, `client/`,
  `bulut/`, `packaging/`, `tools/` (yalnız `node tools/kanit.mjs kos` ÇALIŞTIRILDI), öteki `test/` klasörleri (sürücü dahil), `docs/kanit/` (kendi kanıtları dışında), `docs/erp/`, depo
  geçmişi / farkı OKUNMADI; program çalıştırılmadı. Depo işlemleri: `merge --ff-only 5502508a` (ileri sarılamadı; dalda kendi commit'im yoktu → `reset --hard 5502508a`), `status -s`,
  `log --oneline -3`, `archive 5502508a test/bagimsiz/muhasebe` (eski kâhin kopyası, not defterinde), bitişte kendi yollarımın `add` + `commit`'i.

### Karar metinleri (AYNEN, iş listesi D "KULLANICI KARARI 06.11 13:41 UTC")
- **S72 = A:** Ödeme Sözü'nün günü de cari otomatik hatırlatma listesine girmez; söz geçince girer.
- **S73 = A:** söz carinin bütün borcunu kapsar; söz sürerken başka kalemi gecikse de cari listeye girmez.
- **S74 = C, S75 = C, S76 = C, S77 = C, S78 = C** (UÇ DURUM böyle kalsın — BİLİNEN SINIR; kâhin bu durumlarda susar, kod bugünkü davranışını korur; B bölümüne yazıldı).
- **S79 = A:** olağan bağlı kayıtta aynı düzeltmede bağ + cari değişirse S54 gibi kabul (bağ kaldırılır ya da yeni carinin belgesine / kartına bağlanır).
- Seçeneklerin öbür yüzü (C): S72 B "söz günü girer"; S73 B "söz yalnız söz anındaki borcu kapsar, yeni geciken kalemle cari listeye girer"; S79 B "red ('önce bağı kaldırın')".
- Gecikmiş TUTAR değişmez (S52 "borç gecikmiş sayılır"); kararlar yalnız otomatik hatırlatma listesine girişi belirler.

### Kural başına yorum (önce yorum, sonra kod — ders 40)
| # | Karar | Kâhin yorumu | Senaryo / test | Mutant |
|---|---|---|---|---|
| P1 | S72 | Söz ETKİN = sözün girildiği gün ≤ t ≤ söz tarihi (söz günü DAHİL). t = söz tarihi: cari otomatik listeye girmez, "Ödeme Sözü Var" (`hatirlatma.odeme_sozu_var` {cari: gecikmiş}); bakım 8 W14 (a) susması (`S52_SOZ_GUNU`) KALKAR. "Söz geçince girer" = t > söz tarihi, yani söz tarihinin ertesi takvim günü (vade günü ilkesiyle aynı, M1f: "vade < t gecikmiş"; karar metni iş günü demiyor — hafta sonu / tatil kaydırması yok). Söz girildiği gün söz etkindir (W13 aynen). Geçerli söz W12 aynen (tarihi ≤ t olan EN SON girilen); söz geçtikten sonra girilen yeni söz girildiği günden etkin. `gecikmis` raporu söz günü de aynen (S52) | s101, s88 (G3) | B102, B102b, B102c, B102d |
| P2 | S73 | Etkin söz carinin BÜTÜN borcunu kapsar: söz anında gecikmiş olan ile söz süresinde yeni geciken kalem AYRILMAZ — cari söz geçene kadar otomatik listeye girmez; `odeme_sozu_var` tutarı o günkü BÜTÜN gecikmiş (yeni geciken kalem dahil; S52 tutar değişmez). Bakım 8 W14 (b) susması (`S52_YENI_GECIKME`) KALKAR. Söz geçince (P1) cari bütün gecikmiş borcuyla (söz öncesi, söz sırasında ve sonrasında geciken) otomatik listeye girer. Söz anındaki gecikmiş borç söz sürerken ödenip yalnız yeni geciken kalem kalsa da söz sürer (söz cari düzeyinde) | s102, s88 (G3) | B103, B103b |
| P3 | S73 kapsam | Söz girildiği gün carinin hiç gecikmiş borcu yoksa (bakım 8 W14: "(b) ile aynı") da söz carinin bütün borcunu kapsar → söz süresinde geciken kalem cariyi listeye sokmaz. Dayanak: S73 "bütün borcunu" — vadesi gelmemiş borç da borçtur; karar S52'nin "vadesi geçmiş borca" sözünü sözün kapsamına sınır koymuyor. Kâhin yorumu — BAŞ MİMAR değerlendirir. Elle senaryoda YOK (programın gecikmişsiz cariye Ödeme Sözü girdirip girdirmediği bilinmiyor); yalnız birim testi | birim `test_S72_S73_soz_kapsami` | B103 |
| P4 | S72 / S73 × öbür kurallar | W13 / U4 aynen: şüpheli kaydı açık cari S7 ile önce ("Şüpheli Alacağı Var"; söz değerlendirilmez); S55 susması (`S55_BEKLEYEN_BAG`, `S55_FAZLA`) sözden önce. Söz defter olayı değil (G-5): mizan, bilanço, devir, TYK değişmez; değişmez "hatırlatma = gecikmiş" söz etkin carilerde otomatik 0 bekler | s101, s102 | B88b |
| P5 | S79 kapsam | "Olağan bağlı kayıt" = bakım 8 U6 tanımı aynen: S44 / S45 kapsamı dışındaki her kayıt (geri yüklenmemiş; geri yüklenmiş ama düzeltmeden önce Kasa açılışından önce tarihli Kasa hareketi yazmayan; tarihi açılıştan sonraya alınan). KAYIT (cari hareketi) düzeyi — taksit kartının kendi carisinin değişmesi kapsam dışı (BAŞ MİMAR KARARI 06.11 12:09'un S57 kapsamı). "Aynı düzeltmede bağ + cari" = U1 tanımı aynen: düzeltmeden ÖNCE bağlı (Kapatılacak Fatura `fatura` ya da taksit kartı `taksit_karti`) kaydın carisi BAŞKA cariye ve bağ alanlarından en az biri öncekinden farklı (kaldırma `null` ya da başka belge / kart) → KABUL; bakım 8 U7 (a) susması KALKAR. Bağ değişmeden (aynı belge yeniden yazılarak) cari değişirse S57 red aynen (`BAG_KALDIRILMALI`). Tahsilat ve ödeme (bizim ödememiz: yeni bağ = yeni carinin etkin alış faturası) | s103, birim | B104, B104b, B104d |
| P6 | S79 sonuç | "S54 gibi" = U2 aynen: kayıt KENDİ gününde yeni carisi ve bağıyla yeniden türetilir (G-7); CH satırı yeni cariye geçer; eski carinin kuyruğunda kaydın kapattığı kalemler kendi vadeleriyle açılır (taksit dahil); yeni bağ yeni carinin belgesini / kartını kapatır (karar (2), M1e), fazlası bağsız (S2); kaldırmada kayıt yeni caride bağsız (S2 sırası). Hedef kayıttan sonra doğuyorsa S55 aynen ("olağan kayıtta da"; aradaki dönem / fazla U4 aynen susar — S77 / S78 = C). Tutar / açıklama da aynı düzeltmede → kabul (X10 ilkesi; U2). Tarih de aynı düzeltmede → olağan tarih düzeltmesi (G-7; kilit ve T12 / B11 `KASA_ACILIS_ONCE` önce) — S79 ayrıca kısıt koymaz | s103 | B104c |
| P7 | S79 kâhinin sustuğu (KODLANMADI) | **[bakım 10: (c) tahsilatta ve (d) KALKTI (S80 = A, S81 = A — L1–L7); bakım 11: (c)'nin ödeme yönü de KALKTI (S83 = A — Ö1)]** (a) yeni bağın hedefi yeni carinin ETKİN belgesi / kartı değil (eski carinin ya da üçüncü bir carinin belgesi / kartı; tahsilatta alış faturası …) — U2 / V3 (c) aynen; (b) ödemede taksit kartı, kayıt tahsilat / ödeme değil (V3 (f) aynen; model dilinde yok); (c) formdaki peşin (`fatura_odemesi`) — S79 "bağlı kayıt" der, formdaki peşinin carisi faturanın düzenlenmesidir (F-14); karar metninden tek anlamlı türemez → U7 (b) / V3 (e) aynen SUSAR, KULLANICIYA SORULMALI 1; (d) yeni carinin açık şüpheli kaydı varken yeni hâl 120'ye yazıyor (fatura bağı ya da Normal Cari) ve plan §3.11b/2 sınırı (S56'nın sınırı) aşılıyor: "S54 gibi"nin S56'yı da (S54 bir S44 düzeltmesidir, sınır orada geçerli) içerip içermediği iki okumalı ve olağan düzeltmede sınır bakım 8 U5'te DENENMEYEN → SUSAR, KULLANICIYA SORULMALI 2 (sınır aşılmıyorsa iki okuma aynı sonucu verir → kabul) | birim `test_S79_olagan_kayit_bag_cari` | B104e |
| P8 | S79 × S54 | Aynı düzeltme olağan kayıtta ve geri yüklenmiş açılış öncesi Kasa kaydında (S54) AYNI cari / kuyruk / kart / hatırlatma / mizan sonucunu verir; fark yalnız Mutabakat Testi uyarısı (S20 / S40: geri yüklenmiş açılış öncesi kayıtta sürer) | birim `test_S79_S54_ile_ayni` | — |
| P9 | S74–S78 = C | **BİLİNEN SINIR — kâhin SUSMAYA DEVAM EDER** (kodlanmadı, senaryo yok, susma kodları / senaryo hatası iletileri aynen): **S74 = C, BİLİNEN SINIR** (bakım 8 KULLANICIYA SORULMALI 3, W7 / Q2: carisiz açılış ya da form evrakının ciro sonrası karşılıksız / cirodan geri gelmesi — Ç-08); **S75 = C, BİLİNEN SINIR** (KS 4'ün kalanı, W9 / Q2: formdan carisiz VERİLEN evrakın ödenmeden geri alınması — Ç-11); **S76 = C, BİLİNEN SINIR** (KS 5, W19: Kural Farkı fişinde alt defter ile alt defter dışı arası fark); **S77 = C, BİLİNEN SINIR** (KS 6, U4 (a): `S55_BEKLEYEN_BAG`); **S78 = C, BİLİNEN SINIR** (KS 7, U4 (b): `S55_FAZLA`). Sürücü bu durumları kurmaz / karşılaştırmaz | — | — |

### KULLANICIYA SORULMALI / KÂHİN SUSUYOR (kodlanmadı; SORU DÜZENİ 06.11 09:01: uç durumda üçüncü seçenek)
1. **[bakım 10: S80 = A, kural oldu — L1–L3; ödeme yönü bakım 10 KS 1]** **S79 × formdaki peşin (P7 c; UÇ):** satış faturası formunda alınan peşin tahsilat (fatura ile birlikte kaydedilen) sonradan kayıt olarak açılıp carisi (ve bağı) düzeltilmek isteniyor.
   A (öneri): peşin faturanın parçasıdır — carisi tek başına düzeltilmez, red ("faturayı düzenleyin"; cari değişikliği yalnız faturanın düzenlenmesiyle, fatura ve peşini birlikte; 2.4.4 "bağ sessizce
   kopmaz"). B: S79 gibi kabul (peşin yeni cariye geçer; bağ kaldırılır ya da yeni carinin faturasına bağlanır). C: uç durum böyle kalsın (BİLİNEN SINIR; kâhin susar).
2. **[bakım 10: S81 = A, kural oldu — L5–L7]** **S79 × S56 sınırı (P7 d; UÇ; bakım 8 U5'in olağan düzeltme DENENMEYEN'ini de kapsar):** olağan tahsilat aynı düzeltmede şüpheli kaydı açık bir carinin faturasına bağlanıyor (ya da "Normal
   Cari Hesaba İşle" seçiliyor) ve 120'ye yazılacak kısım carinin 120 bakiyesini aşıyor (örnek: C2'nin 1.000 faturasının 900'ü şüpheliye alınmış, 120'de 100; C1'in F1'e bağlı 400'lük
   olağan tahsilatı tek düzeltmede bağı kaldırılıp C2'ye "Normal Cari Hesaba İşle" ile alınıyor — 400 > 100; fatura bağında yalnız S14 / S25 ile 120'de kapanan kısım sayılır). A (öneri): S56 ile aynı — `SUPHELI_NORMAL_ASIM` ile red, düzeltmenin tamamı (aynı tahsilat girişte de reddedilirdi; plan §3.11b/2 sınırı her yolda). B: sınır yalnız
   geri yüklenmiş kaydın (S44) düzeltmesinde — olağan düzeltme kabul. C: uç durum böyle kalsın (BİLİNEN SINIR; kâhin susar).
3. Sürer: bakım 8'in 6 / 7'si artık S77 / S78 = C (BİLİNEN SINIR), 3 / 4 / 5'i S74 / S75 / S76 = C (BİLİNEN SINIR); bakım 8'in 1 / 2 / 8'i kural oldu (S72 / S73 / S79 = A);
   bakım 7 ve öncesinin kalanları aynen (bakım 8 KS 6. madde).
- BAŞ MİMAR değerlendirir (kâhin yorumu, kodlandı): P1 ("söz geçince" = ertesi takvim günü), P3 (gecikmişsiz verilen söz de bütün borcu kapsar), P6 (tarih de aynı düzeltmede — olağan tarih
  düzeltmesi, S79 kısıt koymaz).

### Önceki beklentilerle çelişen yerler (eski → yeni, nedeni; G3)
- `s88` — S72 A: `hat3` (20.03, C1'in söz günü) `kahin_susuyor` [C1 `S52_SOZ_GUNU`] → `odeme_sozu_var` {C1: 600, C3: 500}. S73 A: `hat5` (26.03, C3'te söz sırasında F4
  gecikti) `kahin_susuyor` [C3 `S52_YENI_GECIKME`] → `odeme_sozu_var` {C3: 800}; `hat6` (28.03) `kahin_susuyor` [C3 …] → `odeme_sozu_var` {C1: 600, C3: 800}. Olaylar, gecikmiş
  tutarları, değişmezler ve öbür anahtarlar aynen; senaryo dosyasında açıklama ve kapsam (+ S72, S73, P1, P2). Beklenen dosyasında yalnız bu üç raporun iki alanı değişti.
- `test_S57_olagan_kayit_susma` → `test_S79_olagan_kayit_bag_cari` (S79 A): PB {cari C3, fatura F3} ve PB {cari C3, fatura null} senaryo hatası → KABUL; PP {cari C1} (formdaki peşin) susma
  aynen; kabul / red / susma vakaları genişletildi (P5–P7).
- Mutantlar: B88c ve B88f kaldırıldı (S72 / S73 A ile modelin KENDİSİ oldular); B88d ("söz günü girer") S72'nin B'si → B102; B98'in parçası `_s57_kapsam(d, k, dg)` imzasına taşındı
  (anlamı aynı).
- Model: `soz_durumu` yalnız None / "soz" döner; `hatirlatma.kahin_susuyor` artık yalnız S55 nedenleri (`S52_SOZ_GUNU`, `S52_YENI_GECIKME` YOK); `_s57_kapsam` S79 kabulünü
  `_s79_hedef` ile yapar (hedef denetimi + P7 susmaları).
- Elle senaryolarda s01–s100'ün (s88 dışında) ve `rastgele-1/2/3`'ün senaryo + beklenen dosyalarının HİÇBİRİ değişmedi (model adımından sonra `uret_beklenen.py` + durum: yalnız s88
  ve yeni s101–s103 dosyaları).

### Elle beklenenlerin yazılış sırası (bakım 9)
- b0f3ae4e: yorum P1–P9 + KULLANICIYA SORULMALI 1–2 + bakım 8 satırlarına işaretler — kod, senaryo ve testten önce, AYRI commit (ders 40).
- 0783375f: s101–s103, birim testleri ve G3 (s88, S57 testi) model DEĞİŞTİRİLMEDEN ÖNCE. Eski kâhin (5502508a kopyası + yeni dosyalar) 175 testten 9'u kırmızı
  (`kahin9-eski-model-kirmizi.*`); NEDEN dökümü `kahin9-eski-model-neden.*` (betiği `kahin9-eski-model-neden.py`): s88 3 anahtar (hat3 `S52_SOZ_GUNU`, hat5 / hat6 `S52_YENI_GECIKME`),
  s101 3 (h20 / h21 / h31 `S52_SOZ_GUNU`), s102 5 (h12 / h16 / h20 / h21 `S52_YENI_GECIKME`, h20 / h31 `S52_SOZ_GUNU`), s103 senaryo hatası (bakım 8 U7 (a) susması); birim
  `test_S72_S73_soz_kapsami` (`S52_YENI_GECIKME`), `test_S79_olagan_kayit_bag_cari` ve `test_S79_S54_ile_ayni` (U7 (a)), `test_EK2_4_1_ayni_gun_yazim_sirasi_sonucu_degistirmez`
  (bütün elle senaryoları koşar → s103'te U7 (a)), `Dosyalar` (s88 ve yeni dosyalar henüz yazılmamıştı). Hepsi beklenen nedenle; eski modelde YEŞİL kalan yeni senaryo / test yok.
- a94f1a45: model (P1–P7) + mutantlar. İlk koşuda elle değerlerin HİÇBİRİ değişmedi (174/175; tek kırmızı dosya güncelliği → `uret_beklenen.py`). Aynı commit'te README KULLANICIYA
  SORULMALI 2'nin ÖRNEĞİ düzeltildi (fatura bağında S14 / S25 (a) ile önce 128'den düşüldüğü için örnek sınırı aşmıyordu → "Normal Cari Hesaba İşle" örneği; soru ve seçenekler aynen).
- Kanıt (`docs/kanit/2026-11-06/kahin9-*`): `kahin9-test-utc.*`, `kahin9-test-istanbul.*` (175/175 iki saat diliminde), `kahin9-mutasyon.*` (250/250 öldü; temel 169 test yeşil; ölçülen commit a94f1a45), yeni mutantların öldüren testleri `kahin9-yeni-mutantlar-oldurenler.txt` (betiği `kahin9-yeni-mutantlar.py`), eski model kayıtları.

### Yeni senaryolar, testler ve mutasyonlar
- Elle senaryolar (3, toplam 104): s101 (S72: söz dün / bugün / yarın, söz girildiği gün, söz bitişinin ertesi günü, söz geçtikten sonra yeni söz, ay sonu sözü ve ay dönümü), s102 (S73: söz
  öncesi / sırasında / sonrasında geciken kalem; söz anındaki borç ödenince yalnız yeni geciken kalemle söz sürer; söz bitince bütün gecikmiş), s103 (S79: bağ yeni carinin vadesi sonra
  gelen faturasına / kartına / kaldırılır; kart bağından faturaya; tutar + açıklama aynı düzeltmede; geri yüklenmiş ama açılıştan sonra tarihli kayıt; ödemede alış faturası; bağ
  değişmeden cari → S57 red).
- Birim (175 test): `test_S72_S73_soz_kapsami` (P1, P3), `test_S79_olagan_kayit_bag_cari` (P5–P7: kabul / red / susma), `test_S79_S54_ile_ayni` (P8).
- Mutantlar: 12 yeni, 3 kalktı → liste 250. Öldüren testler (ayrı koşu, not defteri `kahin9-betik/yeni_mutantlar.py`): B102 / B102b / B102c — s101, s102, s88 ve birim; B102d — s101
  (yalnız değerle); B103 / B103b — s102, s88 ve birim; B104 / B104b / B104c — s103 ve iki birim; B104d — s103 ve birim; B104e, B104f — birim (susma dişi). Her kararın B seçeneği ve
  sınır kayması en az bir elle senaryonun DEĞERİYLE yakalanıyor.

### Sürücü için (programla karşılaştırmadan önce)
- **S72 / S73:** `hatirlatma.odeme_sozu_var` artık söz GÜNÜNDE ve söz süresinde yeni geciken kalemi olan caride de dolu (tutar o günkü bütün gecikmiş); `hatirlatma.kahin_susuyor` yalnız
  S55 nedenleri — sürücü söz günü ve söz süresinde de hatırlatmayı KARŞILAŞTIRIR. "Söz geçince" = söz tarihinin ertesi takvim günü. P3 (gecikmişsiz verilen söz) elle senaryoda yok.
  Program Ödeme Sözü'nü kalem düzeyinde tutuyorsa (karar cari düzeyi der) eşleme sürücüde; ayrışırsa önce hata (ders 6).
- **S79:** olağan bağlı kaydın aynı düzeltmede cari + bağı (kaldırma / yeni carinin faturası / kartı; ödemede alış faturası) KABUL; kayıt kendi gününde yeni caride yeniden türetilir. s103'te
  PK geri yüklenmiş ama açılıştan sonra tarihli (s97 PK gibi; sürücü v2.4.9 yedeğinden üretir, ders 17). Senaryo kurulmayan (kâhin susar): yeni bağ başka carinin belgesi / kartı,
  ödemede taksit kartı, formdaki peşin (KS 1), S56 sınırı aşımı (KS 2).
- **S74–S78 = C:** BİLİNEN SINIR — senaryo yok, karşılaştırılmaz (bakım 8'in susma kodları / senaryo hatası iletileri aynen).

### DENENMEYEN (bu bakım)
- Programla karşılaştırma (sürücü güncellemesi ayrı iş; kod Ç5-B).
- S72: hafta sonu / tatile denk gelen söz günü (takvim günü varsayıldı — P1, BAŞ MİMAR değerlendirir; ayrı senaryo yok); devir / yedek geri yüklemede söz kaydı; şüpheli + söz yalnız birim (bakım 8).
- S73: P3 yalnız birim; kalem düzeyinde söz (model dilinde yok).
- S79: hedefi kayıttan SONRA doğan yeni bağ (S55 ile; aradaki dönem S77 = C); tarih + cari + bağ aynı düzeltmede ve şüpheli yeni cariye sınır aşmayan bağ yalnız birimde (red yok; değer
  ölçülmedi); çek / senetle alınmış bağlı tahsilatın carisi (evrakın carisi); Excel kartına (`taksit_excel`) bağ; kilitli dönem; devirle gelen kayıt.
- S74–S78 (C — BİLİNEN SINIR).
- Dinî bayram tarihleri (bu bakımda aranmadı; Z12 aynen).

## Kâhin bakımı 10 (06.11.2026, kodu görmeyen ajan; kullanıcı kararı 06.11 15:01 UTC S80, S81 — "önerilerini uygula", ikisi A)

### Kaynaklar ve bağımsızlık
- Okunan: `CLAUDE.md` (oturum bağlamında; çalışma ağacındakinin ders bölümü ana ağaçtakiyle `diff` aynı), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (tamamı), bu README'nin satır 1–121
  (kaynaklar, dosyalar, senaryo dili, şüpheli caride alacak satırları) ve "Kâhin bakımı 8" + "Kâhin bakımı 9" bölümleri. İş listesi: çalışma dalının kopyasında S80–S81 yoktu → ana ağaçtaki
  güncel `docs/2.5.0-IS-LISTESI.md`'nin YALNIZ C ve D bölümleri (C S54–S81 + D'nin 15:01 kararı ve 14:59 baş mimar kararı K9-1..K9-3; arama çıktısıyla C / D'deki S56 satırları). A, B ve E
  okunmadı. D'deki 12:09 baş mimar kararının arama çıktısında görünen koddan alıntıları (dosya / işlev adları) beklenen için KULLANILMADI. Kural kitabında yalnız "peşin" araması
  (`docs/erp/MUHASEBELESTIRME-KURAL-KITABI.md` F-12, T-12, T-13 satırları).
- Kâhin kaynakları: `model.py`, `senaryolar_elle.py`, `test_model.py`, `mutasyon.py`, `uret_beklenen.py` ilgili bölümleri (satır aralıkları ajan raporunda). `server/`, `client/`, `bulut/`,
  `packaging/`, `tools/` (yalnız `node tools/kanit.mjs kos` ÇALIŞTIRILDI), öteki `test/` klasörleri (sürücü dahil), `docs/kanit/` (kendi kanıtları dışında), `docs/erp/C5-ACILIS-TASARIM.md`,
  depo geçmişi / farkı OKUNMADI; program çalıştırılmadı. Depo işlemleri: `merge --ff-only c076e9c0` (ileri sarılamadı; dalda kendi commit'im yoktu → `reset --hard c076e9c0`), `status -s`,
  `log --oneline -3`, `branch`, `archive c076e9c0 test/bagimsiz/muhasebe` (eski kâhin kopyası, not defterinde), bitişte kendi yollarımın `add` + `commit`'i.

### Karar metinleri (AYNEN, iş listesi D "KULLANICI KARARI 06.11 15:01 UTC")
- **S80 = A:** fatura formunda alınan peşin tahsilatın carisi düzeltmeyle değiştirilemez; red, "faturayı düzenleyin".
- **S81 = A:** olağan tahsilat aynı düzeltmede şüpheli kaydı açık bir cariye alınıp 120 bakiyesini aşarsa S56 gibi red (SUPHELI_NORMAL_ASIM).
- Soruların metni (C, AYNEN): S80 "fatura FORMUNDA alınan peşin tahsilatın carisi düzeltilmek istenirse — A öneri: red, 'faturayı düzenleyin' / B: S79 gibi kabul / C: uç durum böyle kalsın
  (BİLİNEN SINIR)"; S81 "olağan tahsilat aynı düzeltmede şüpheli kaydı açık bir cariye ('Normal Cari Hesaba İşle' ya da o carinin faturasına) alınıyor ve 120 bakiyesini aşıyorsa — A öneri:
  S56 gibi red (SUPHELI_NORMAL_ASIM) / B: kabul / C: uç durum böyle kalsın (BİLİNEN SINIR)". Kaynak soru: bakım 9 KULLANICIYA SORULMALI 1 ve 2.
- S56 (AYNEN, D 12:06): "S44 düzeltmesi şüpheli caride 'Normal Cari' sınırını aşarsa SUPHELI_NORMAL_ASIM ile red." BAŞ MİMAR K9-1..K9-3 (D 14:59) değişmez; K9-3: "S79 düzeltmesinde tarih de
  değişirse o kısım sıradan tarih düzeltmesi kurallarıyla (B11 / T12 dahil) işlenir".

### Kural başına yorum (önce yorum, sonra kod — ders 40)
| # | Karar | Kâhin yorumu | Senaryo / test | Mutant |
|---|---|---|---|---|
| L1 | S80 kapsam | "Fatura formunda alınan peşin tahsilat" = kâhin dilinde `tahsilat {fatura, fatura_odemesi: true}` (kitap F-12 "Faturanın peşin / sonradan ödemesi — ödeme satırının tarihi, T-01…T-08"; satış faturası formunun ödeme alanı; bakım 7 V3 (e), bakım 8 U7 (b), bakım 9 P7 (c)'nin konusu). "Carisi düzeltmeyle değiştirilemez" = `duzenle.degisiklik.cari` kaydın carisinden FARKLI; aynı carinin yeniden yazılması cari düzeltmesi değildir (S45 / S57 / U6 ile aynı). Karar yol ayırmıyor ("düzeltmeyle") → olağan kayıtta da geri yüklenmiş, açılıştan önce tarihli Kasa kaydında da (S26 / S40 / S44 yolu) aynı. Üç susmanın tahsilattaki cari kısmı KALKAR | s104, birim | B105, B105b, B105d |
| L2 | S80 sonuç | RED, yeni kod **`FATURA_DUZENLENMELI`** (program iletisi "faturayı düzenleyin"; `BAG_KALDIRILMALI` "önce bağı kaldırın"ın eşi). Düzeltmenin TAMAMI reddedilir: aynı düzeltmedeki tutar / açıklama / bağ / tarih de yazılmaz, kayıt olduğu gibi kalır (X10 / V5 / U6 "tamamı" ilkesi; karar "değiştirilemez; red"). S79 (aynı düzeltmede bağ + cari kabul) formdaki peşine UYGULANMAZ: yeni carinin faturasına bağlansa da, bağı kaldırılsa da red (S80 formdaki peşin için özel kural; P7 (c) bu ayrım yüzünden susuyordu). Red sırası: KILITLI_DONEM → T12 / B11 `KASA_ACILIS_ONCE` (aynı düzeltme kaydın tarihini Kasa açılışından önceki başka güne alıyorsa — U6 ve K9-3'teki sıra) → `FATURA_DUZENLENMELI` → S45 / S57 `BAG_KALDIRILMALI`. Sıra kâhin yorumu — BAŞ MİMAR değerlendirir (yalnız hangi kodun döndüğü; iki sırada da kayıt değişmez) | s104, birim | B105c, B105e |
| L3 | S80 × tutar / açıklama | **[bakım 11: peşinin BAĞI S84 = A ile kural oldu — Ö4, Ö5; tutar / açıklama / tarih aynen]** Karar yalnız cariyi söyler → carisi DEĞİŞMEYEN peşinin tutarı ve / veya açıklaması bugünkü kuralla: olağan kayıtta G-7 (kabul; kayıt kendi gününde yeni tutarıyla yeniden türetilir, faturanın açığı yeni tutara göre), geri yüklenmiş açılış öncesi Kasa kaydında S26 / S40 (kabul; Mutabakat Testi uyarısı sürer). Model DEĞİŞMEZ. Carisi aynı peşinin TARİHİ bugünkü kural (G-7; T12 / B11). Carisi aynı peşinin BAĞI (başka faturaya ya da kaldırma) karar dışı → KULLANICIYA SORULMALI 2 (kâhin bugünkü davranışını korur: olağan kayıtta kabul, S44 yolunda V3 (e) susar; senaryo kurulmaz) | s104, birim | B105f |
| L4 | S80 × ödeme yönü (KODLANMADI) | **[bakım 11: KALKTI — S83 = A, alış faturası formundaki peşin ödeme de FATURA_DUZENLENMELI (Ö1, Ö2); satış iade formundaki ödeme Ö3 susar]** Karar "alınan peşin TAHSİLAT" der; alış faturası formunda yapılan peşin ÖDEME (F-12'nin T-05…T-08 tarafı; kâhin dilinde `odeme {fatura, fatura_odemesi: true}`) karar metninde yok. İki okuma farklı sonuç verir: (a) S80 ile aynı red (F-12 tek satır, gerekçe "faturayı düzenleyin" aynı); (b) olağan bağlı ödeme kuralları (S79: bağ + cari aynı düzeltmede kabul; bağ değişmeden S57 red) → yeni carinin alış faturasına bağlanan ödemede red ↔ kabul. Kâhin SUSAR (senaryo hatası; V3 (e) / P7 (c)'nin ödeme kısmı aynen); KULLANICIYA SORULMALI 1 | birim | B105g |
| L5 | S81 kapsam | "Olağan tahsilat" = bakım 8 U6 tanımı (S44 / S45 / S54 yolu dışındaki tahsilat). "Aynı düzeltmede şüpheli kaydı açık bir cariye ('Normal Cari Hesaba İşle' ya da o carinin faturasına) alınıp" = düzeltmeden SONRAKİ hâlde: (1) kaydın carisi (yeni ya da aynı), kaydın düzeltme sonrası gününde açık şüpheli kaydı olan cari (128 > 0, kayıt hariç — S56 / V3 (d) tanımı); (2) kayıt "Normal Cari Hesaba İşle" (`normal_cari`) ya da Kapatılacak Fatura (`fatura`) ile 120'ye yazıyor; (3) düzeltme bunu getiren alanlardan en az birini değiştiriyor: cari ya da bağ / Normal Cari (`fatura`, `taksit_karti`, `normal_cari` — S44 alanları). Üç yol: (i) S79 düzeltmesi (cari + bağ; bakım 9 P7 (d) susması KALKAR); (ii) bağsız, Normal Cari seçili kaydın yalnız carisi şüpheli cariye (S57 bağsız kayda uygulanmaz; harfiyen "Normal Cari Hesaba İşle ile şüpheli cariye alınıyor"); (iii) carisi aynı kalan, şüpheli kaydı açık carinin kendi tahsilatında "Normal Cari Hesaba İşle" seçilmesi ya da faturasına bağlanması — bakım 8 U5'in "olağan kaydın düzeltmesinde sınır DENENMEYEN" boşluğu (dayanak: bakım 9 KS 2'nin başlığı "bakım 8 U5'in olağan düzeltme DENENMEYEN'ini de kapsar" ve A gerekçesi "aynı tahsilat girişte de reddedilirdi; plan §3.11b/2 sınırı her yolda"; görev metni). (iii) kâhin yorumu — BAŞ MİMAR değerlendirir. Taksit kartı bağı sınıra GİRMEZ (K3: taksit tahsilatı şüpheliden düşer; plan §3.11b/2'nin saydıkları Normal Cari, satış faturasının peşini, Kapatılacak Fatura) | s105, birim | B106, B106c, B106f |
| L6 | S81 sınır ve sonuç | "S56 gibi" = bakım 8 U5 aynen: 120'ye yazılacak kısım (Normal Cari: tutarın tamamı; fatura bağı: S14 / S25 ile bağın faturanın 120'deki kısmını kapattığı tutar — 128'den düşen kısım ve faturanın açığını aşan fazla sayılmaz) > kaydın günündeki 120 bakiyesi (kayıt hariç) → RED `SUPHELI_NORMAL_ASIM`, düzeltmenin TAMAMI (aynı düzeltmedeki tutar / açıklama / bağ / tarih yazılmaz); EŞİTLİK KABUL ("aşarsa"; S56 ile aynı sınır), bir kuruş altı kabul, bir kuruş üstü red. Red sırası: KILITLI_DONEM → `KASA_ACILIS_ONCE` → `FATURA_DUZENLENMELI` (L2) → `BAG_KALDIRILMALI` (S57) → P7 (a) / (b) susmaları (yeni bağın hedefi) → `SUPHELI_NORMAL_ASIM` | s105, birim | B106b, B106e (B78 S56 ile ortak) |
| L7 | S81 × tarih | Aynı düzeltmede tarih de değişirse (K9-3: tarih kısmı sıradan tarih düzeltmesi) sınır kaydın YENİ gününde ölçülür (o günün 120 / 128 bakiyesi, kayıt hariç) — kayıt düzeltmeden sonra o günde durur; girişteki denetimle aynı ölçü ("aynı tahsilat girişte de reddedilirdi"). Bakım 9'un "tarih de değişiyorsa sınır yeni günde ölçülemez → susar"ı (modelin ölçüm sınırlaması, kural değil) KALKAR. Kâhin yorumu — BAŞ MİMAR değerlendirir | birim | B106d |
| L8 | S81 dışı (KODLANMADI; bugünkü davranış korunur) | **[bakım 11: (a)'nın Normal Cari kısmı ve (b) KALKTI — S85 = A (Ö7–Ö10); fatura bağlı, Normal Cari seçilmemiş kaydın yalnız tutar / tarihi Ö7 (iki okuma aynı sonuç, L9)]** (a) cari ve bağ / Normal Cari DEĞİŞMEDEN yalnız tutar, tarih ya da açıklama düzeltmesi Normal Cari / bağlı kaydın 120'ye yazdığını sınırın üstüne çıkarıyor: karar "alınıp" der (düzeltmenin kaydı 120'ye alması), bu düzeltmeler bir yere almıyor → bugünkü gibi denetlenmez (olağan G-7 kabul; S44 yolunda S26 kabul — S56 da yalnız S44 düzeltmesi der). (b) geri yüklenmiş, açılış öncesi Kasa kaydında yalnız cari (S40) düzeltmesi Normal Cari seçili bağsız kaydı şüpheli cariye alıyor: S56 "S44 düzeltmesi", S81 "olağan" der → bugünkü gibi denetlenmez (L5 (ii)'nin S44 yolu karşılığı; olağan kayıtta red, burada kabul — iki karar arasında boşluk). İkisi de KULLANICIYA SORULMALI 3; sürücü kurmaz / karşılaştırmaz | — | — |
| L9 | S81 × fatura bağı yolu (gözlem) | Kâhinin Tek Yükümlülük Kuyruğu'nda bir faturanın 120'deki açık kısmı carinin 120 bakiyesini aşamaz (EK-1 §4 "iki taraf birden açık" değişmezi: açık borç kalemiyle açık alacak kalemi birlikte durmaz). Fatura bağıyla 120'ye yazılan kısım faturanın 120'deki açığını geçemediği için fatura bağı yolu sınırı en çok EŞİTLİKTE tutar, AŞAMAZ; bu yolda red kâhinin ölçmediği bir durumda (S55 bekleyen bağı — S77 = C) doğabilir. s105 fatura bağı yolunu eşitlik ve "128'den düşen kısım sayılmaz" ile ölçer; red Normal Cari yoluyla ölçülür (bakım 9 KS 2'nin örneği de aynı nedenle Normal Cari'ye çevrilmişti) | s105 | B106e |
| L10 | S81 × S56 | Aynı düzeltme (cari + bağ / Normal Cari) olağan kayıtta (S81) ve geri yüklenmiş, açılıştan önce tarihli Kasa kaydında (S54 + S56) AYNI red / kabul ve aynı sayıları verir; fark yalnız Mutabakat Testi uyarısı (bakım 9 P8 ilkesi). S56'nın S44 yolundaki ölçüsü değişmez | birim `test_S81_S56_ile_ayni` | — |

### KULLANICIYA SORULMALI / KÂHİN SUSUYOR (kodlanmadı; SORU DÜZENİ 06.11 09:01: uç durumda üçüncü seçenek)
1. **[bakım 11: S83 = A, kural oldu — Ö1, Ö2]** **S80 × alış faturası formundaki peşin ÖDEME (L4; UÇ):** alış faturası formunda tedarikçiye peşin ödeme yapıldı; ödemenin carisi sonradan düzeltilmek isteniyor. A (öneri): S80 ile aynı — red
   "faturayı düzenleyin" (F-12 satış ve alış için tek kural; peşin faturanın parçası). B: olağan bağlı ödeme kuralları — aynı düzeltmede bağ da değişirse S79 gibi kabul, bağ değişmeden S57 red.
   C: uç durum böyle kalsın (BİLİNEN SINIR; kâhin susar). Örnek: A1 (T1) formunda 200 peşin; ödeme T2'ye alınıp T2'nin A3'üne bağlanıyor — A: red, A1 açığı 800 kalır; B: kabul, A1 1.000 açık,
   A3'ten 200 kapanır. (BAŞ MİMAR F-12'yi tek anlamlı sayarsa A'yı BAŞ MİMAR KARARI olarak da verebilir; kâhin o zaman L4'ü L2'ye bağlar — bir satır + mutant.)
2. **[bakım 11: S84 = A, kural oldu — Ö4, Ö5]** **S80 × formdaki peşinin BAĞI, cari aynı (L3; UÇ):** peşin başka bir faturaya bağlanıyor ya da bağı kaldırılıyor. A (öneri): S80 gibi red "faturayı düzenleyin" (bağın değişmesi peşini faturadan
   koparır; 2.4.4 "bağ sessizce kopmaz"). B: kabul — olağan bağ düzeltmesi (bugünkü kâhin olağan kayıtta böyle; geri yüklenmiş açılış öncesi kayıtta V3 (e) susar). C: uç durum böyle kalsın
   (BİLİNEN SINIR).
3. **[bakım 11: S85 = A, kural oldu — Ö7–Ö10]** **S81 / S56 × sınır yalnız cari / bağ / Normal Cari değişince mi (L8; UÇ):** (a) Normal Cari ya da faturaya bağlı tahsilatın yalnız TUTARI artırılıyor ya da TARİHİ 120'nin daha küçük olduğu
   güne alınıyor; (b) geri yüklenmiş açılış öncesi Kasa kaydında yalnız CARİSİ (S40) Normal Cari seçili kaydı şüpheli cariye alıyor — ikisinde de 120'ye yazılan sınırı aşıyor. A (öneri): S56 / S81 gibi
   `SUPHELI_NORMAL_ASIM` ile red (plan §3.11b/2 sınırı her yolda; aynı kayıt girişte reddedilirdi). B: kabul (bugünkü kâhin; sınır yalnız cari / bağ / Normal Cari düzeltmesinde). C: uç durum böyle kalsın
   (BİLİNEN SINIR). Örnek (a): C2'de 120 100, 128 900; C2'nin Normal Cari tahsilatı 50 → tutar 150'ye düzeltiliyor — A: red; B: kabul, 120 −50 (şüpheli kaydı açıkken).
4. Sürer: bakım 9'un KS 3'ü (bakım 8'in 3–8'i ve öncesi); bakım 9'un 1 / 2'si kural oldu (S80 / S81 = A).
- BAŞ MİMAR değerlendirir (kâhin yorumu, kodlandı): L2 (red sırası), L5 (iii) (aynı carinin kendi tahsilatı — U5 boşluğu), L7 (tarih de değişirse sınır yeni günde).

### Önceki beklentilerle çelişen yerler (eski → yeni, nedeni; G3)
- `test_S40_S44_S45_kapsam_ve_susma`: PP {cari C3} (geri yüklenmiş açılış öncesi formdaki peşin) senaryo hatası (V3 (e)) → RED `FATURA_DUZENLENMELI` (S80; L1), 120|C1 1000 / 120|C3 600
  değişmez. PP {fatura: null} susması aynen (KS 2).
- `test_S79_olagan_kayit_bag_cari`: PP {cari C1} ve PP {cari C1, fatura F1} (P7 (c)) senaryo hatası → RED `FATURA_DUZENLENMELI` (S80); PB {cari C2, fatura null, normal_cari} (P7 (d); 400 > C2'nin
  120 bakiyesi 100) senaryo hatası → RED `SUPHELI_NORMAL_ASIM` (S81). P7 (a) / (b) susmaları aynen.
- Model: `_s57_kapsam`'daki formdaki peşin susması → `_s80_pesin` (tahsilatta red, ödemede susma — L4); `_s40_kapsam`'ın V3 (e) susması yalnız BAĞ düzeltmesinde (cari kısmı `_s80_pesin`'e);
  `_s79_hedef`'in P7 (d) sınır / susma bloğu → `_s81_sinir` (S57 / S79 denetiminden SONRA); `_s44_sinir` kaydın düzeltme sonrası gününü (`gun`) alır (S44 yolunda tarih değişmez → aynı).
  Bilinçli davranış değişikliği (elle senaryoların hiçbirinde yoktu): olağan kayıtta bağsız Normal Cari kaydın carisi şüpheli cariye ve aynı carinin kendi tahsilatında Normal Cari / bağ
  seçimi sınırı aşınca bakım 9'da KABUL ediliyordu (120 eksiye, şüpheli kaydı açıkken) → RED (L5 (ii), (iii)).
- Mutantlar: B104e (P7 (d) susma dişi) KALKTI — susma S81 ile kural oldu. B78 (S56 eşitlik kayması) ve B97 (S56 B) ortak `_s44_sinir` üzerinden artık S81'i de bozar; ikisini s105 de değerle öldürür.
- Elle senaryolarda s01–s103'ün ve `rastgele-1/2/3`'ün senaryo + beklenen dosyalarının HİÇBİRİ değişmedi (model adımından sonra `uret_beklenen.py` + `git status`: yalnız yeni s104 / s105
  dosyaları).

### Elle beklenenlerin yazılış sırası (bakım 10)
- 31bddfbc: yorum L1–L10 + KULLANICIYA SORULMALI 1–3 + bakım 8 / 9 satırlarına işaretler + red kodu listesi — kod, senaryo ve testten önce, AYRI commit (ders 40).
- ac6c8eaf: s104–s105, birim testleri (`test_S80_formdaki_pesin_cari`, `test_S81_olagan_duzeltme_siniri`, `test_S81_S56_ile_ayni`) ve G3 model DEĞİŞTİRİLMEDEN ÖNCE. Eski kâhin (c076e9c0
  kopyası + yeni dosyalar) 180 testten 9'u kırmızı (`kahin10-eski-model-kirmizi.*`), hepsi beklenen nedenle: s104 ve `test_S80`, `test_S79`, `test_EK2_4_1` (bütün elle senaryoları koşar →
  s104) U7 (b) / P7 (c) susması; `test_S40_S44_S45` V3 (e) susması; s105, `test_S81_olagan_duzeltme_siniri` ve `test_S81_S56_ile_ayni` P7 (d) susması; `Dosyalar` (yeni dosyalar yazılmamıştı).
  NEDEN dökümü `kahin10-eski-model-neden.txt` (betiği `kahin10-eski-model-neden.py`): susan düzeltmeler atlanınca s104'te 1 anahtar (redler — 8 FATURA_DUZENLENMELI yok), s105'te 7 anahtar
  (redler; PN ve PK eski modelde KABUL — 120|C2 −800, 128|C2 9000, 120|C1 29999, açık kalemde iki avans). Eski modelde YEŞİL kalan yeni senaryo / test yok.
- 90a3a44e: model (L1–L9) + mutantlar. İlk koşuda elle değerlerin HİÇBİRİ değişmedi (179/180; tek kırmızı dosya güncelliği → `uret_beklenen.py`). Aynı commit'te `test_S81_olagan_duzeltme_siniri`'ye
  iki sıra denetimi eklendi (PP2 150 formdaki peşin → FATURA_DUZENLENMELI, PB {cari, tutar 150} → BAG_KALDIRILMALI; 150 > 100 olsa da L6'nın sırası) — beklenen L6 metninden; B106g'nin dişi.
- Kanıt (`docs/kanit/2026-11-06/kahin10-*`; ölçülen commit 90a3a44e, kirli 0): `kahin10-test-utc.*`, `kahin10-test-istanbul.*` (180/180 iki saat diliminde), `kahin10-mutasyon.*` (263/263 öldü;
  temel 174 test yeşil; `flock -s scratchpad/olcum.lock`, `timeout 7000`, 1009 sn), yeni mutantların öldürenleri, eski model kırmızı kaydı + neden dökümü ve betikleri.

### Yeni senaryolar, testler ve mutasyonlar
- Elle senaryolar (2, toplam 106): s104 (S80: olağan peşinin carisi tek başına / tutarla / yeni carinin faturasına / bağ kaldırılarak / tarihle → red; geri yüklenmiş açılış öncesi peşin →
  red, tarih açılıştan önceki başka güne → KASA_ACILIS_ONCE, açılıştan sonraya → red; carisi aynı peşinin tutar + açıklaması, S26 tutarı, aynı cari → kabul), s105 (S81: S79 düzeltmesinde
  10001 / 9999 / 1 — bir kuruş üstü red, altı ve eşit kabul; düzeltmenin tamamı; S57 önce; fatura bağında 128'den düşen 4000 sayılmaz, 120'de kapanan 1000 = 1000 kabul; bağsız Normal Cari
  kaydın carisi ve aynı carinin kendi tahsilatı → red).
- Birim (180 test): `test_S80_formdaki_pesin_cari` (L1–L4: iki yol, kilit önce, T12 önce, kabul vakaları, ödeme yönü susar, peşinin bağı V3 (e) aynen), `test_S81_olagan_duzeltme_siniri` (L5–L7:
  üç yol, eşitlik, fatura bağı, şüphelisiz cari, tarih iki yönde, S57 / S80 sırası), `test_S81_S56_ile_ayni` (L10).
- Mutantlar: 14 yeni, 1 kalktı → liste 263. Öldüren testler (`kahin10-yeni-mutantlar-oldurenler.txt`, betiği `kahin10-yeni-mutantlar.py`): B105 / B105b / B105c / B105d / B105e / B105f — s104 ve birim;
  B106 / B106b / B106c / B106e / B106f — s105 ve birim; B105g (ödeme yönü susma dişi), B106d (L7 tarih), B106g (L6 sırası) — yalnız birim (değerle: red kodu + bakiye). Her kararın B seçeneği
  (B105, B106) ve sınır kayması (B105c / B105d; B106b, B78) en az bir elle senaryonun DEĞERİYLE yakalanıyor.

### Sürücü için (programla karşılaştırmadan önce)
- **S80:** yeni red kodu `FATURA_DUZENLENMELI` (programın "faturayı düzenleyin" 4xx iletisiyle eşlenir). Formdaki peşinin (satış faturası formunda alınan tahsilat) carisi düzeltilince — olağan
  kayıtta ve geri yüklenmiş, açılıştan önce tarihli Kasa kaydında — düzeltmenin tamamı red; tutar / açıklama kabul. Kurulmayan (kâhin susar ya da karar dışı): alış faturası formundaki peşin
  ödemenin carisi (KS 1), formdaki peşinin bağının değişmesi (KS 2). "Faturayı düzenleyin" yolunun kendisi (faturanın carisi değişince peşinin de geçmesi) kâhinde modellenmedi.
- **S81:** olağan düzeltmede `SUPHELI_NORMAL_ASIM` (S56 ile aynı sınır, eşitlik kabul). s105: PA 10001 / PB 9999 / PC 1 (üstü / altı / eşit), PD fatura bağı (eşitlik; 128'den düşen sayılmaz), PN (bağsız
  Normal Cari kaydın carisi), PK (aynı carinin kendi tahsilatı). Tarih de değişirse sınır yeni günde (L7). Kurulmayan: KS 3 durumları.

### DENENMEYEN (bu bakım)
- Programla karşılaştırma (sürücü güncellemesi ayrı iş; kod Ç5-B).
- S80: iptal edilmiş ya da silinmiş faturanın peşini (F-15: ödemeleri yok sayılır); faturanın düzenlenmesiyle cari değişimi (peşin birlikte — kâhinde modellenmedi); devirle gelen peşin; satış
  iade faturası formundaki ödeme; ödeme yönü (L4 susar) ve peşinin bağı (KS 2) yalnız susma / bugünkü davranış olarak.
- S81: fatura bağının hedefi kayıttan sonra doğuyorsa (S55 × S81; aradaki dönem S77 = C); karşılığı ayrılmış şüpheli kayıt; iki şüpheli kaydı olan cari; POS / çek / senet / Kredi Kartına İade
  yolları (S14 yolları aynı formül, ayrı senaryo yok); kilitli dönem; devirle gelen kayıt; L7 (tarih) yalnız birimde; fatura bağı yolunda red (L9: kâhinde oluşmaz); KS 3 durumları.
- Dinî bayram tarihleri (bu bakımda aranmadı; Z12 aynen).

## Kâhin bakımı 11 (06.11.2026, kodu görmeyen ajan; kullanıcı kararı 06.11 16:18 UTC S83, S84, S85 — "hepsi a", üçü A)

### Kaynaklar ve bağımsızlık
- Okunan: `CLAUDE.md` (çalışma ağacındaki, satır 1–150; kalanı oturum bağlamında), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (tamamı), bu README'nin satır 1–185, bakım 3 T12
  (satır 368), bakım 6 X10 (726), bakım 7 V1–V5 (825–829), bakım 8 W10–W19 ve Q1–Q5 satırları (arama çıktısı), bakım 8 "Ek kapsam" S54–S57 (U1–U8, KULLANICIYA SORULMALI 6–8;
  997–1028), "Kâhin bakımı 9" ve "Kâhin bakımı 10" (1123–1322). İş listesi: çalışma dalının (d83ccf1c) kopyasında S83–S85 yoktu → ana ağaçtaki güncel `docs/2.5.0-IS-LISTESI.md`'nin
  YALNIZ C ve D bölümlerinden satır 332–341 (C S79–S85), 346–349 (D 16:18 kararı), 353 (D 15:59 baş mimar kararı K10-1..K10-3) ve arama çıktıları (C / D'deki S56, S79–S86,
  K9-x, K10-x satırlarının ilk 200–300 karakteri). A, B ve E okunmadı. Arama çıktılarında görünen koddan alıntılar (D 12:09 kararındaki dosya / işlev adı, S86 iş atamasındaki modül
  adı) beklenen için KULLANILMADI.
- Kâhin kaynakları: `model.py`, `senaryolar_elle.py`, `test_model.py`, `mutasyon.py`, `uret_beklenen.py` ilgili bölümleri (satır aralıkları ajan raporunda). SAPMA (bildirilir): yeni neden
  dökümü betiğinin biçimi için `docs/kanit/2026-11-06/kahin10-eski-model-neden.py` (bakım 10 ajanının kâhin tarafı betiği; program kodu ya da program çıktısı içermez) açıldı; görev metni
  başka ajanların kanıt dosyalarını yasaklıyordu. `server/`, `client/`, `bulut/`, `packaging/`, `tools/` (yalnız `node tools/kanit.mjs kos` ÇALIŞTIRILDI), öteki `test/` klasörleri (sürücü
  dahil), `docs/kanit/` (kendi kanıtlarım ve yukarıdaki betik dışında), `docs/erp/`, depo geçmişi / farkı OKUNMADI; program çalıştırılmadı. Depo işlemleri: `merge --ff-only d83ccf1c`
  (ileri sarılamadı; dalda kendi commit'im yoktu → `reset --hard d83ccf1c`), `status -s`, `log --oneline`, `branch --show-current`, `cat-file -t`, `archive d83ccf1c test/bagimsiz/muhasebe`
  (eski kâhin kopyası, not defterinde), bitişte kendi yollarımın `add` + `commit`'i.

### Karar metinleri (AYNEN, iş listesi D "KULLANICI KARARI 06.11 16:18 UTC")
- **S83 = A:** alış faturası formunda yapılan peşin ödemenin carisi düzeltmeyle değişmez; S80 ile aynı red ("faturayı düzenleyin").
- **S84 = A:** formdaki peşinin carisi aynı kalıp BAĞI değiştirilmek istenirse red, "faturayı düzenleyin".
- **S85 = A:** şüpheli kaydı açık caride "Normal Cari Hesaba İşle"li kaydın yalnız tutarı / tarihi düzeltilip 120 bakiyesi aşılırsa (ya da geri yüklenmiş kayıtta yalnız cari düzeltmesiyle,
  S40) red (SUPHELI_NORMAL_ASIM).
- Soruların metni (C, AYNEN): S83 "ALIŞ faturası formunda yapılan peşin ÖDEMENİN carisi düzeltilmek istenirse — A öneri: S80 ile aynı red ('faturayı düzenleyin') / B: S79 / S57 kuralları /
  C: uç durum …"; S84 "formdaki peşinin carisi AYNI kalıp BAĞI (Kapatılacak Fatura) değiştirilmek istenirse — A öneri: red, 'faturayı düzenleyin' / B: kabul / C: uç durum böyle kalsın
  (BİL…"; S85 "şüpheli kaydı açık caride 'Normal Cari Hesaba İşle'li kaydın yalnız TUTARI / TARİHİ düzeltilip 120 bakiyesi aşılırsa (ya da geri yüklenmiş kayıtta yalnız cari düzeltmesiyle,
  S40) — A öneri: red (SUPHELI_NORMAL_ASIM) / B: kabul (bugünkü) / C: uç durum böyle kalsın (BİLİNEN SINIR)". Kaynak sorular: bakım 10 KULLANICIYA SORULMALI 1, 2, 3.
- Değişmeyenler (D 15:59, BAŞ MİMAR): K10-1 red sırası KILITLI_DONEM → KASA_ACILIS_ONCE (T12 / B11) → FATURA_DUZENLENMELI → BAG_KALDIRILMALI → SUPHELI_NORMAL_ASIM; K10-2 carisi aynı
  kalan kayıtta Normal Cari seçmek / bağ kurmak da S81 sınırına tabi; K10-3 düzeltmede tarih de değişirse sınır kaydın YENİ gününde. S56 (D 12:06, AYNEN): "S44 düzeltmesi şüpheli caride
  'Normal Cari' sınırını aşarsa SUPHELI_NORMAL_ASIM ile red."

### Kural başına yorum (önce yorum, sonra kod — ders 40)
| # | Karar | Kâhin yorumu | Senaryo / test | Mutant |
|---|---|---|---|---|
| Ö1 | S83 kapsam | "Alış faturası formunda yapılan peşin ödeme" = kâhin dilinde `odeme {fatura: <alış faturası>, fatura_odemesi: true}` (kitap F-12'nin alış tarafı, T-05…T-08; bakım 10 L4'ün konusu). "Carisi düzeltmeyle değişmez" = `duzenle.degisiklik.cari` kaydın carisinden FARKLI; aynı carinin yeniden yazılması cari düzeltmesi değildir (L1 / S45 / S57 ile aynı). Karar yol ayırmıyor ("düzeltmeyle") → olağan kayıtta da, geri yüklenmiş, Kasa açılışından önce tarihli Kasa kaydında da (S40 yolu; nakit peşin ödeme Kasa çıkışıdır). Bakım 10 L4 susması (`odeme` + `fatura_odemesi` carisi → senaryo hatası) KALKAR | s106, birim | B107, B107b, B107c |
| Ö2 | S83 sonuç | "S80 ile aynı red" = L2 aynen: RED **`FATURA_DUZENLENMELI`**, düzeltmenin TAMAMI (aynı düzeltmedeki tutar / açıklama / bağ / tarih yazılmaz, kayıt olduğu gibi kalır). S79 formdaki peşin ödemeye UYGULANMAZ: yeni carinin alış faturasına bağlansa da, bağı kaldırılsa da red (S83'ün B'si "S79 / S57 kuralları" idi). Red sırası K10-1 aynen: kilit → `KASA_ACILIS_ONCE` (aynı düzeltme kaydın tarihini Kasa açılışından önceki başka güne alıyorsa) → `FATURA_DUZENLENMELI`. Carisi aynı peşin ödemenin tutarı / açıklaması / tarihi bugünkü kural (L3 aynen: olağan kayıtta G-7 kabul, geri yüklenmiş açılış öncesi kayıtta S26 / S40 kabul — Mutabakat Testi uyarısı sürer) | s106, birim | B107 |
| Ö3 | S83 dışı (KODLANMADI) | Karar "ALIŞ faturası formunda" der; S80 "fatura formunda alınan peşin TAHSİLAT" (her fatura formu — satış faturası, alış iade faturası) der. Başka bir fatura formundaki peşin ÖDEME (satış iade faturası formunda müşteriye ödenen iade bedeli — kitap F-12 "T-01…T-08" sayar, T-09 yok; programda böyle bir yol olup olmadığı bilinmiyor) ikisinde de yok → carisi düzeltilince kâhin SUSAR (senaryo hatası; bakım 10 L4'ün kalanı); KULLANICIYA SORULMALI 1 | birim | B107d |
| Ö4 | S84 kapsam | "Formdaki peşin" = `fatura_odemesi` kaydı, İKİ YÖNDE: satış faturası formunda alınan tahsilat (S80) ve alış faturası formunda yapılan ödeme (S83). Dayanak: kâhin dilinde ve önceki bakımlarda "formdaki peşin" iki yön için aynı ad (bakım 7 V3 (e), bakım 8 U7 (b)); S83 alış formundaki peşini S80 ile aynı kurala bağladı; S84'ün A gerekçesi (bağın değişmesi peşini faturadan koparır; 2.4.4 "bağ sessizce kopmaz") yön ayırmaz. Kâhin yorumu — BAŞ MİMAR değerlendirir. "Carisi AYNI kalıp" = degisiklik'te `cari` yok ya da kaydın carisiyle aynı (cari de değişiyorsa S80 / S83). "BAĞI değiştirilmek" = U1 / P5'teki "bağ değişiyor" tanımı aynen: `fatura` ya da `taksit_karti` alanlarından en az biri öncekinden FARKLI — başka faturaya (aynı carinin başka faturası), kaldırma (`null`), taksit kartına çevirme. Aynı değerin yeniden yazılması (V3 (g)) değişiklik değildir. "Olağan ve geri yüklenmiş kayıtta aynı" (görev metni; bakım 10 KS 2'nin B'si iki yolu birlikte saydı) → S44 yolunda V3 (e)'nin BAĞ kısmı (senaryo hatası) KALKAR | s107, birim | B108, B108b, B108c, B108d |
| Ö5 | S84 sonuç | RED **`FATURA_DUZENLENMELI`** ("faturayı düzenleyin"), düzeltmenin TAMAMI (aynı düzeltmedeki tutar / açıklama / tarih yazılmaz; L2 / X10 ilkesi). Red sırası K10-1 aynen (FATURA_DUZENLENMELI'nin yeri): kilit → `KASA_ACILIS_ONCE` (nakit peşinin tarihi açılıştan önceki başka güne) → `FATURA_DUZENLENMELI`. Ödemede taksit kartı / Normal Cari model dilinde yok (V3 (f)) → senaryo hatası (S84'ten önce). Bağ değişmeden tutar / açıklama / tarih bugünkü kural (L3 aynen) | s107, birim | B108 |
| Ö6 | S84 dışı (KODLANMADI; bugünkü korunur) | Formdaki peşinde bağ değişmeden yalnız "Normal Cari Hesaba İşle" seçiminin (`normal_cari`) değişmesi: bağ değil (S84 "BAĞI (Kapatılacak Fatura)" der); faturaya bağlı tahsilat zaten 120'de kalır (K3), seçim para sonucunu değiştirmez — fark yalnız red / kabul. Bugünkü kâhin: olağan kayıtta kabul (sonuç değişmez), S44 yolunda V3 (e)'nin bu kısmı SUSAR (senaryo hatası). KULLANICIYA SORULMALI 2; sürücü kurmaz | — | — |
| Ö7 | S85 kapsam (a) | "Şüpheli kaydı açık caride" = kaydın düzeltme SONRASI gününde carinin 128'i > 0 (kayıt hariç; S56 / V3 (d) / L5 tanımı aynen). "'Normal Cari Hesaba İşle'li kayıt" = düzeltme sonrası hâlde `normal_cari: true` olan TAHSİLAT (bağsız: 120'ye yazılan tutarın tamamı; bağlı Normal Cari kaydında S14 / S25 ile 120'de kapanan kısım — L6 ölçüsü). "Yalnız tutarı / tarihi düzeltilip" = düzeltme cari / bağ / Normal Cari alanlarını değiştirmiyor (onlar S81 / S56 — L5; birlikte değişiyorsa sonuç aynı ölçüyle zaten S81 / S56) ve tutar ve / veya tarih değişiyor; aynı düzeltmede açıklama da olabilir (X10 ilkesi: açıklama para sonucunu değiştirmez — kâhin yorumu). Karar yol ayırmıyor → olağan kayıtta tutar ya da tarih; geri yüklenmiş, açılış öncesi Kasa kaydında tutar (S26; bu yolda tarih değişmez — değişirse T12 ya da olağan yol). Bakım 10 L8 (a)'nın Normal Cari kısmı KALKAR. Faturaya bağlı ama Normal Cari seçilmemiş kaydın yalnız tutar / tarih düzeltmesi karar metninde yok; L9 gereği fatura bağıyla 120'de kapanan kısım sınırı AŞAMAZ → "denetlenir" ve "denetlenmez" okumaları kâhinde aynı sonucu verir; model denetlemez (bugünkü), senaryo kurulmaz. Kâhin yorumu (açıklama birlikte; S26 tutarı da) — BAŞ MİMAR değerlendirir | s108, s109, birim | B109, B109d, B109e, B109f, B109g |
| Ö8 | S85 kapsam (b) | "Geri yüklenmiş kayıtta yalnız cari düzeltmesiyle (S40)" = S44 / S45 yolu (V1: geri yüklenmiş, düzeltmeden önce Kasa açılışından önce tarihli Kasa hareketi, tarih değişmiyor); bağsız, Normal Cari seçili kaydın carisi (S40) şüpheli kaydı açık bir cariye → sınır (L8 (b) KALKAR; olağan karşılığı L5 (ii) — iki yol artık aynı, L10 / P8 ilkesi). Aynı düzeltmede tutar (S26) ya da açıklama da varsa ölçü düzeltme sonrası hâl (yeni tutar). Bağlı kaydın carisi S45 `BAG_KALDIRILMALI` önce (değişmez) | s109, birim | B109b |
| Ö9 | S85 sınır ve sonuç | "S56 ölçüsü" (görev metni) = U5 / L6 aynen: 120'ye yazılacak kısım (Ö7) > kaydın düzeltme sonrası günündeki 120 bakiyesi (kayıt hariç) → RED **`SUPHELI_NORMAL_ASIM`**, düzeltmenin TAMAMI (aynı düzeltmedeki açıklama da yazılmaz); EŞİTLİK KABUL ("aşılırsa"), bir kuruş altı kabul, bir kuruş üstü red. Tarih değişirse sınır YENİ günde (K10-3): geri (120'nin daha küçük olduğu güne) de ileri (sonraki tahsilatların 120'yi azalttığı güne) de red olabilir; aradaki uygun güne alma kabul. Ölçü her zaman düzeltme sonrası hâl: tutar AZALTMA da aynı ölçüyle (girişte kabul edilmiş kayıtta azaltma sınırı aşamaz → kabul). Red sırası K10-1 aynen: kilit → `KASA_ACILIS_ONCE` → `FATURA_DUZENLENMELI` → `BAG_KALDIRILMALI` → `SUPHELI_NORMAL_ASIM` (son). Kâhin yorumu (ölçü düzeltme sonrası hâl, azaltma) — BAŞ MİMAR değerlendirir | s108, s109, birim | B109c (B78, B106b, B106d ortak) |
| Ö10 | S85 × S81 / S56 | Aynı düzeltme (Normal Cari kaydın tutarı) olağan kayıtta ve geri yüklenmiş açılış öncesi Kasa kaydında AYNI red / kabul ve aynı sayıları verir; fark yalnız Mutabakat Testi uyarısı (L10 / P8 ilkesi). Sınırın kaydın KENDİ gününde ölçülmesi (S56 / L6 aynen) sonraki günlerdeki Normal Cari kayıtlarını hesaba katmaz — kâhin değiştirmez (BİLİNEN: S56'nın ölçüsü), senaryolarda Normal Cari kaydı carinin son Normal Cari kaydıdır | birim `test_S85_iki_yolda_ayni` | — |

### KULLANICIYA SORULMALI / KÂHİN SUSUYOR (kodlanmadı; SORU DÜZENİ 06.11 09:01: uç durumda üçüncü seçenek)
1. **S83 × satış iade faturası formundaki peşin ödeme (Ö3; UÇ — programda bu yol yoksa soru düşer, sürücü önce bakar):** müşteriye satış iade faturası formunda iade bedeli ödendi; ödemenin
   carisi sonradan düzeltilmek isteniyor. A (öneri): S80 / S83 ile aynı — red "faturayı düzenleyin" (peşin faturanın parçası; F-12 tek kural). B: olağan bağlı ödeme kuralları (aynı düzeltmede
   bağ da değişirse S79 gibi kabul, bağ değişmeden S57 red). C: uç durum böyle kalsın (BİLİNEN SINIR; kâhin susar).
2. **S84 × formdaki peşinde yalnız "Normal Cari Hesaba İşle" seçimi (Ö6; UÇ; para etkisi yok):** formdaki peşin tahsilatın bağı aynı kalıp "Normal Cari Hesaba İşle" işaretleniyor ya da
   kaldırılıyor. A (öneri): red "faturayı düzenleyin" (peşinin bağ alanlarından biri; olağan ve geri yüklenmiş kayıtta aynı). B: kabul (faturaya bağlı peşin zaten 120'de — para sonucu değişmez).
   C: uç durum böyle kalsın (BİLİNEN SINIR; bugünkü kâhin olağan kayıtta kabul, geri yüklenmiş açılış öncesi kayıtta susar).
3. Sürer: bakım 10'un 1 / 2 / 3'ü kural oldu (S83 / S84 / S85 = A); bakım 9'un KS 3'ü ve öncesi aynen.
- BAŞ MİMAR değerlendirir (kâhin yorumu, kodlandı): Ö4 (S84 iki yönde — alış formundaki peşin ödemenin bağı da red), Ö7 (S85'te açıklama da aynı düzeltmede olabilir; geri yüklenmiş kayıtta
  S26 tutarı da S85'in konusu), Ö9 (ölçü düzeltme sonrası hâl; tutar azaltma da aynı ölçüyle).

### Önceki beklentilerle çelişen yerler (eski → yeni, nedeni; G3)
- `test_S80_formdaki_pesin_cari`: O1 {cari T2}, {cari T2, fatura A3}, {cari T2, fatura null} (alış faturası formundaki peşin ödeme) senaryo hatası (L4) → RED `FATURA_DUZENLENMELI`
  (S83; Ö1, Ö2), 102.B1 100 / 120|C1 700 / 120|C3 500 değişmez. P2 {fatura: null} (geri yüklenmiş açılış öncesi formdaki peşinin bağı) senaryo hatası (V3 (e), bakım 10 KS 2) → RED
  `FATURA_DUZENLENMELI` (S84; Ö4, Ö5), Kasa 1200 / 120|C1 800 / 120|C3 500 değişmez, uyarı [P2] sürer.
- `test_S40_S44_S45_kapsam_ve_susma`: PP {fatura: null} (V3 (e), bakım 10 KS 2) senaryo hatası listesinden çıktı → RED `FATURA_DUZENLENMELI` (S84); aynı denetime PP {fatura: F1} (başka faturaya)
  eklendi; PP {cari: C3} (bakım 10 G3) aynen. 120|C1 1000 / 120|C3 600 değişmez.
- Model: `_s80_pesin` ödeme yönünde de red (S83; L4 susması kalktı) ve carisi aynı peşinin bağında red (S84); satış iade formundaki ödemenin carisi `_s83_susma`'da susar (Ö3);
  `_s40_kapsam`'ın V3 (e) susması yalnız Normal Cari seçiminde (Ö6); `_s81_sinir` S85 tetiğiyle (`_s85_tetik`: Normal Cari kaydın tutarı / tarihi); `_s44_kapsam` S44 alanı değişmeyen
  düzeltmede Normal Cari kaydın carisi / tutarı için sınır (S85 (b)). Tahsilattaki S80 iletisi metni aynen korundu (s104 beklenen dosyası bayt bayt aynı).
- Mutantlar: B105g (L4 ödeme yönü susma dişi) KALKTI — S83 A ile modelin kendisi oldu. Metni değişen (anlam aynı): B105 (tahsilat iletisi ayrı satırda), B105c / B105d / B105f (`cari` /
  `bag` değişkenleri), B106c / B106f (satırın başına S85 tetiği). B105b'nin anlamı genişledi (aynı satır: geri yüklenmiş açılış öncesi kayıtta S80 / S83 / S84 yok). B78 / B106b / B106d
  ortak `_s44_sinir` / `_s81_sinir` üzerinden artık S85'i de bozar; s108 / s109 ikisini de değerle öldürür.
- Elle senaryolarda s01–s105'in ve `rastgele-1/2/3`'ün senaryo + beklenen dosyalarının HİÇBİRİ değişmedi (model adımından sonra `uret_beklenen.py` + `git status`: yalnız yeni s106–s109
  dosyaları; ilk denemede s104 beklenen dosyasında yalnız red İLETİSİ metni değişmişti — kod ve değerler aynı — ileti eski metnine döndürüldü).

### Elle beklenenlerin yazılış sırası (bakım 11)
- 00ed5d2b: yorum Ö1–Ö10 + KULLANICIYA SORULMALI 1–2 + bakım 8 / 9 / 10 satırlarına işaretler + red kodu listesi — kod, senaryo ve testten önce, AYRI commit (ders 40).
- 1a847417: s106–s109, birim testleri (`test_S83_S84_formdaki_pesin`, `test_S85_tutar_tarih_siniri`, `test_S85_iki_yolda_ayni`) ve G3 model DEĞİŞTİRİLMEDEN ÖNCE. 7f0aa5e7: s108'e ara mizanlar
  (mza, mzb, mzc) — eski kâhinle ilk neden dökümünde s108'in S85 redleri yalnız `redler` anahtarında ayrışıyordu (sonraki kabul düzeltmeleri kaydın son hâlini aynı yapıyor); değerler elle,
  model yine değişmemişti. Eski kâhin (d83ccf1c kopyası + yeni dosyalar) 187 testten 11'i kırmızı (`kahin11-eski-model-kirmizi.*`), hepsi beklenen nedenle: s106, `test_S80`, `test_S83_S84`,
  `test_EK2_4_1` (bütün elle senaryoları koşar → s106) ve `Dosyalar` (üretici s106'da düşer) L4 susması ("ödeme yönü karar metninde yok"); s107 ve `test_S40_S44_S45` V3 (e) bağ susması;
  s108, s109, `test_S85_tutar_tarih_siniri`, `test_S85_iki_yolda_ayni` S85 yokluğu (beklenen red yerine kabul). NEDEN dökümü `kahin11-eski-model-neden.txt` (betiği `kahin11-eski-model-neden.py`):
  susan düzeltmeler atlanınca s106'da 1 anahtar (redler; 8 FATURA_DUZENLENMELI yok), s107'de 10 (redler; P1'in bağları kabul → 120|C1 1850, 102.B1 250, gecikmiş 1850 / 1700, açık kalemler;
  P2'nin iki bağ düzeltmesi susar → uyarı listesi boş), s108'de 7 (redler; mza 120|C2 −1, mzb 120|C3 200, mzc 120|C3 500 ve 102.B1'ler), s109'da 8 (redler; 120|C2 −1, 120|C3 −10 / −95,
  120|C1, Kasa, gecikmiş). Düzeltme ÖNCESİ raporlarda (mz0, ak1a, g1a) fark 0 — değişmeyen kurallar için elle hesap eski kâhinle aynı. Eski modelde YEŞİL kalan yeni senaryo / test yok.
- Model + mutantlar (bu bölümle aynı commit): ilk koşuda elle değerlerin HİÇBİRİ değişmedi (186/187; tek kırmızı dosya güncelliği → `uret_beklenen.py`). İlk yeni mutant koşusunda B108 ve
  B105b s107'yi değerle değil `_s40_kapsam`'ın artık V3 (e) susmasıyla düşürüyordu; o denetim yalnız Normal Cari seçimine daraltıldı (A modelinde davranış aynı: bağ değişimi önce red) —
  ikisi artık s107'nin DEĞERİYLE ölüyor.
- Kanıt (`docs/kanit/2026-11-06/kahin11-*`; ölçülen commit e0d6cf53, kirli 0): `kahin11-test-utc.*`, `kahin11-test-istanbul.*` (187/187 iki saat diliminde), `kahin11-mutasyon.*` (277/277 öldü;
  temel 181 test yeşil; `flock -s scratchpad/olcum.lock`, `timeout 7000`, 1736 sn, makine başka ajanlarla yüklüydü), yeni mutantların öldürenleri (`kahin11-yeni-mutantlar-oldurenler.txt`, betiği
  `kahin11-yeni-mutantlar.py`), eski model kırmızı kaydı (`kahin11-eski-model-kirmizi.*`, ölçülen commit 7f0aa5e7: d83ccf1c kâhini + yeni senaryo / test dosyaları; 176/187, 11 kırmızı) ve neden
  dökümü (`kahin11-eski-model-neden.*`).

### Yeni senaryolar, testler ve mutasyonlar
- Elle senaryolar (4, toplam 110): s106 (S83: alış formundaki peşin ödemenin carisi tek başına / tutarla / yeni carinin alış faturasına / bağ kaldırılarak / tarihle → red; geri yüklenmiş
  açılış öncesi peşin ödeme → red, açıklamayla red, tarih açılıştan önceki başka güne → KASA_ACILIS_ONCE, açılıştan sonraya → red; carisi aynı tutar + açıklama, S26 tutarı, aynı cari → kabul),
  s107 (S84: olağan peşin başka faturaya / kaldırma / taksit kartına / tutar + açıklamayla / cari aynı yazılmış / tarihle → red; geri yüklenmiş açılış öncesi peşin başka faturaya / kaldırma → red,
  tarih açılıştan önceye → KASA_ACILIS_ONCE, sonraya → red; alış formundaki peşin ödemenin bağı → red; aynı bağın yeniden yazılması + açıklama / S26 tutarı / tutar → kabul), s108 (S85 olağan:
  tutar 101 / 99 / 100 — bir kuruş üstü red, altı ve eşit kabul; Normal Cari olmayan K3 tahsilatının ve şüphelisiz carinin tutarı kabul; tarih geri 10.01 ve ileri 19.01 red, 13.01 kabul,
  19.01 + 250 yeni günde eşit kabul), s109 (S85 geri yüklenmiş: S26 tutarı 101 red, 99 / 100 kabul; S40 yalnız cari 90 > 80 red, 80 = 80 kabul; açıklama birlikte red; uyarılar sürer).
- Birim (187 test): `test_S83_S84_formdaki_pesin` (Ö1–Ö6: iki yol, iki yön, kilit önce, T12 önce, aynı değer kabul, Ö3 / V3 (f) susar, Ö6 bugünkü), `test_S85_tutar_tarih_siniri` (Ö7, Ö9:
  üstü / eşit / altı / azaltma, T12 önce, yeni günde kabul ve red), `test_S85_iki_yolda_ayni` (Ö10).
- Mutantlar: 15 yeni, 1 kalktı → liste 277. Öldüren testler (`kahin11-yeni-mutantlar-oldurenler.txt`, betiği `kahin11-yeni-mutantlar.py`): B107 / B107b / B107c — s106 ve birim; B107d (Ö3 susma
  dişi) — yalnız birim; B108 / B108c / B108d — s107 ve birim; B108b — s107 ve birim (susma); B109 / B109d / B109e / B109f — s108 (ve birim); B109b / B109c / B109g — s109 (ve birim).
  Her kararın B seçeneği (B107, B108, B109 / B109b) ve sınır kayması (B107b, B108d; S85 eşitlik B109c, B78, B106b) en az bir elle senaryonun DEĞERİYLE yakalanıyor.

### Sürücü için (programla karşılaştırmadan önce)
- **S83:** alış faturası formunda yapılan peşin ödemenin carisi düzeltilince — olağan kayıtta ve geri yüklenmiş, Kasa açılışından önce tarihli Kasa kaydında — `FATURA_DUZENLENMELI`
  (S80'in kodu), düzeltmenin tamamı; carisi aynı tutar / açıklama kabul. Kurulmayan: satış iade faturası formundaki ödemenin carisi (KS 1; program bu yolu sunmuyorsa soru düşer).
- **S84:** formdaki peşinin (tahsilat VE alış formundaki ödeme — Ö4, BAŞ MİMAR değerlendirir) carisi aynı kalıp bağı (başka fatura, kaldırma, taksit kartı) değiştirilince `FATURA_DUZENLENMELI`,
  iki yolda. Program yalnız tahsilatta reddediyorsa fark önce hatadır (ders 6), sonra Ö4 kullanıcıya gösterilir. Kurulmayan: formdaki peşinde yalnız "Normal Cari Hesaba İşle" seçimi (KS 2).
- **S85:** `SUPHELI_NORMAL_ASIM` Normal Cari kaydın yalnız tutar / tarih düzeltmesinde (olağan) ve geri yüklenmiş açılış öncesi Kasa kaydında S26 tutarı / S40 yalnız cari düzeltmesinde;
  sınır kaydın düzeltme SONRASI gününde (kayıt hariç), eşitlik kabul. s108 PKT kart tahsilatı (kart SB'den sonra açıldı → 120'den; taksidi aşan 50 avans) ileri tarihin reddini kurar.
  Kurulmayan: faturaya bağlı ama Normal Cari seçilmemiş kaydın yalnız tutar / tarihi (Ö7: iki okuma aynı sonuç).

### DENENMEYEN (bu bakım)
- Programla karşılaştırma (sürücü güncellemesi ayrı iş; kod Ç5-B).
- S83 / S84: iptal edilmiş ya da silinmiş faturanın peşini (F-15); faturanın düzenlenmesiyle cari / bağ değişimi (peşin birlikte — kâhinde modellenmedi); devirle gelen peşin; çek / senet / POS
  ile alınmış peşin (yol `havale` / `nakit` denendi); alış iade faturası formundaki tahsilat (S80'in "her form"u; senaryo yok); KS 1 / KS 2 durumları yalnız susma / bugünkü davranış olarak.
- S85: karşılığı ayrılmış şüpheli kayıt; iki şüpheli kaydı olan cari; bağlı Normal Cari kaydının tutar düzeltmesi (S14 / S25 payı; L9 gereği aşılamaz); tutar azaltma yalnız birimde; şüpheli
  kaydından ÖNCEKİ güne alınan Normal Cari kaydı (yeniden türetmede şüpheliye alma tutarı carinin bakiyesini aşabilir — kurulmadı); kilitli dönem; devirle gelen kayıt; sınırın yalnız kaydın
  KENDİ gününde ölçülmesi yüzünden sonraki günlerde 120'nin eksiye düşmesi (Ö10; S56 ölçüsü — senaryolar kurmaz).
- Dinî bayram tarihleri (bu bakımda aranmadı; Z12 aynen).

## Kâhin bakımı 12 (14.11.2026, `date -u` 11:45; kodu görmeyen ajan; TOPLU KÂHİN BAKIMI — Ç5-A (Kural Farkı Düzeltme Fişi, şüpheli ↔ kuyruk defter kuralı) + Ç7a (banka türetme kuralları KG-6, KG-19, K-14 / K-15) kararları; cari kâhini bakımı 20 ile aynı bakım)

### Kaynaklar ve bağımsızlık
- Tek karar kaynağı: ana oturumun girdi dosyası `scratchpad/kahin-muh12-kararlar.md` (A1–A9 bu kâhin, B1 cari kâhini). OKUMA KURALI uygulandı: soru metinlerindeki "program bugün" / "koşuldu" / "test"
  sözleri ve oradaki sayılar (ör. "102.00 / 108.00", "602 700") kural kaynağı SAYILMADI; kural yalnız KARAR satırları (seçilen seçeneğin metni) ve girdinin KAPSAM satırlarıdır. Kararın
  söylemediği alt durumda kâhin SUSAR ve soru aşağıda "KULLANICIYA SORULMALI"dadır (ders 40, 43).
- Okunan: `CLAUDE.md` (oturum bağlamında), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (tamamı), girdi dosyası (tamamı), bu README'nin satır 1–246 ve bakım 10 + 11 bölümleri (tamamı), arama çıktılarıyla
  KG-6 / KG-19 / K-07 / K-14 / K-15 / D-01 / R8 / Y15 satırları; kural kitabından yalnız K-07, K-14, K-15, D-01, D-02, D-04, N-11, N-16, KG-6, KG-15, KG-19, KG-20 satırları ve 653 hesap satırı; EK-1 §1
  (TYK) ve M7 / M13 satırları + "M13" bölümü. Kâhin kaynakları: `model.py`, `senaryolar_elle.py`, `test_model.py`, `mutasyon.py`, `uretici.py` ilgili bölümleri (satır aralıkları ajan raporunda).
  `server/`, `client/`, `bulut/`, `packaging/`, `tools/` (yalnız `node tools/kanit.mjs kos` ÇALIŞTIRILDI), `docs/devir/**`, `docs/2.5.0-IS-LISTESI*.md`, kâhinin kaynak listesinde olmayan
  `docs/erp/` dosyaları, sürücü klasörü ve öbür `test/` klasörleri, başka ajanların `docs/kanit/**` dosyaları, depo geçmişi / farkı OKUNMADI; program çalıştırılmadı.

### Karar metinleri (girdiden; etiketleri AYNEN)
- **S175 = C (KULLANICI KARARI 14.11 06:31 — "bana sorun varsa önerilerini uygula"):** "bugünkü gibi kalsın — çıkış gününde doğrudan alıcı hesaba, 108.90 yok (kural kitabından sapma BİLİNEN SINIR olarak
  yazılır; 2.5.1'de A'ya geçilebilir)".
- **S177 = A (KULLANICI KARARI, aynı ileti):** "değişikliğin / valörün gününe (bugünkü gibi; kilitli satış günü değişmez)". **S178 = A (KULLANICI KARARI, aynı ileti):** "satış gününe alma yalnız BSMV /
  vergisiz kipte; KDV kipinde kesinti bugünkü gibi valör gününde (sağlayıcı carisinin ekstresi değişmez)".
- **S179 = A (KULLANICI KARARI, aynı ileti):** "tarih, o yolun (havale → banka hesapları, kurumsal kart → kart hesapları) EN GEÇ açılış tarihinden ya da Devir Kapanışı gününden önceyse 519; değilse
  bugünkü 'Hesabı Atanmamış' kovası (ekrandaki kova bakiyesi de aynı satırları düşer)".
- **S182 = C, S183 = A, S184 = A (KULLANICI KURALIYLA ÖNERİ UYGULANDI 14.11 10:17):** S182 "uç durum böyle kalsın (BİLİNEN SINIR)"; S183 "böyle kalsın (BİLİNEN SINIR)"; S184 "bugünkü gibi (S179'un
  metnine uygun)" — "açılıştan önceki hesapsız POS tahsilatı yalnız Devir Kapanışı yapılmışsa 519'a geçer"; 'Bankaya Geçmiş Say' sınır sayılmaz.
- **S174 = A (5 DK YETKİSİYLE UYGULANDI 14.11 05:40 — KULLANICI KARARI DEĞİL; değiştirilebilir):** "yazılmış düzeltme fişi KENDİ yılında düzeltilmiş sayılır; kilit yıl sonunu aşınca yeni fiş ÖNERİLMEZ;
  ön izleme ile Yönetim satırı aynı yıl kuralını kullanır". **S180 = A (KULLANICI KURALIYLA ÖNERİ UYGULANDI 14.11 06:52):** "ters kayıt ASIL fişin yılına sayılır, uyarı yok".
- **S185 = A (KULLANICI KURALIYLA ÖNERİ UYGULANDI 14.11 11:28):** "sonraki yılın fişi de KENDİ yılında düzeltilmiş sayılır (S174 = A'nın 'kendi yılında' kuralı iki yönde) — kilit geri alınınca kilitli döneme
  yeni fiş ÖNERİLMEZ".
- **S127 = A (KULLANICI KARARI 11.11 13:29):** "bir olay tek kez yazılır: kilitli yılın donmuş defterinde zaten yazılı olan Excel taksit kartı açık dönemde yeni kuralla ikinci kez yazılmaz … mizan 120 = cari
  toplamı". **BAŞ MİMAR YORUMU 11.11 16:12 (ters yön):** "… ne çift ne EKSİK yazılır". **BAŞ MİMAR KARARI 13.11 19:07:** 2.4.9 yapısı kâhine öğretilmez; kurulacak tek şey değişmez.
- **S14 = A, S25 = A (önceki kararlar; bakım 4 / 5'te işlendi), S155 = A (TOPLAM ölçü), S168 = B (KULLANICI KARARI 13.11 20:15):** "faturaya bağlı tahsilat … faturanın kuyrukta şüpheli sayılan kısmını
  ÖNCE şüpheli alacaktan (128) düşer, kalanı normal alacaktan (120); defterin 120 / 128 ayrımı kuyruğun dağılımını izler … S14 = A'nın 'sonradan kesilmiş fatura 120' sözü, faturanın kuyrukta şüpheli sayılan
  kısmı YOKSA geçerlidir. Örnek: Fatura 1 1.000 → şüpheliye alma 1.000 → Fatura 2 500 (kayıttan sonra) → 400 nakit 'Normal Cari Hesaba İşle' (120 = 100, 128 = 1.000; şüpheli dağılımı Fatura 1 600 +
  Fatura 2 400) → Fatura 2'ye bağlı 300 tahsilat (çek de nakit de) KABUL, 128 = 700, 120 = 100". **S181 = B (KULLANICI KURALIYLA ÖNERİ UYGULANDI 14.11 09:00):** "fazla 120'ye; 120 eksiye düşerse işlem
  reddedilir (S155 = A'nın açık sözü …) — örnekte ret" (örnek: F1 1.000 → şüpheliye alma 1.000 → F2 500 → F2'ye bağlı çek 900).
- **S87 = A (KULLANICI KARARI 06.11 17:00):** "Silinenler'den geri alınan Kasa açılışı ilk nakit hareketinden sonraya düşüyorsa bugünkü gibi red (R8 geri almada da geçerli)".
- **D-07 (BİLGİ):** değişiklik beklenmez.

### Kural başına yorum (önce yorum, sonra kod — ders 40)
| # | Karar | Kâhin yorumu | Senaryo / test | Mutant |
|---|---|---|---|---|
| Ş1 | S175 = C (KG-19 / K-07) | Valörlü `banka_transfer` (kendi iki banka hesabı) İŞLEM gününde tek madde B 102.alıcı / A 102.gönderen; banka modülünde alıcı hesabın girişi de işlem gününde (modül ↔ defter değişmezi). 108.90 Yoldaki Transferler HİÇBİR senaryoda oluşmaz: çıkış / valör maddesi yok, `yoldaki` modül hareketi yok, devirde "valörü K'den sonraya kalan transfer" açılışı (eski N-13 `devir_yoldaki`) yok. `valor` alanı dilde kalır (bilgi; defter tarihini değiştirmez). Seçim tablosunda KG-19: "C (kullanıcı kararı S175; kitaptan sapma — BİLİNEN SINIR, 2.5.1'de A'ya geçilebilir)"; sonuç kitabın KG-19 B sütunuyla ("Çıkış günü doğrudan alıcı hesaba") aynı. Donmuş 2.4.9 türetmesi de aynı (karar "bugünkü gibi kalsın"; kâhinin 2.4.9 modeli bu satırda ayrışmaz — kâhin yorumu). Dayanak: kararın metni "çıkış gününde doğrudan alıcı hesaba, 108.90 yok" | s12, s27, rastgele 1/2/3, birim | B110, B110b |
| Ş2 | S177 = A, S178 = A (KG-6) | Kâhinin olay dili POS'un VERGİ KİPİNİ taşımıyor (POS tanımı yalnız ad + banka; tahsilatta `komisyon` tutarı; D-02 yalnız komisyon faturası olayı) → dilin POS'u BSMV / vergisiz kiptir (komisyon gider, 653) ve KG-6 A (komisyon satış / çekim günü) AYNEN. (a) S178 KDV kipi (kesinti sağlayıcıya borç, valör gününde): dil taşımıyor → SUS + DENENMEYEN (yeni alan EKLENMEDİ). (b) S177 komisyon farkı (oran / kip sonradan değişirse, valörde gelen net farklıysa): dilde olay yok → SUS + DENENMEYEN (yeni olay EKLENMEDİ). Hiçbir beklenen değişmez | — | — |
| Ş3 | S179 = A (1) — K-14 hesapsız havale | `hesapsiz_hareket` (cari, yön; banka alanı YOK = hesabı atanmamış satır): sınır = etkin `banka_acilis` kaynaklarının EN GEÇ tarihi ("havale → banka hesapları"). Hareketin tarihi sınırdan ÖNCEYSE (kesin küçük) madde kitap K-14 aynen: banka tarafı yerine G (519) (tahsilatta A CH, ödemede ters; K3 şüpheliden düşme aynen). Değilse "Hesabı Atanmamış" kovası: kitapta bu kovanın hesabı YOK (K-14 yalnız "Açılıştan Önce" satırı; soru metnindeki hesap kodu kural kaynağı değil) → kâhin SUSAR (senaryo hatası). Banka açılışı hiç yoksa "en geç açılış" yoktur → "önce" değil → SUSAR. Alanın anlamı değişti: önceki dilde "tarihi banka açılışından ÖNCE" senaryonun koşuluydu (hijyen testi), artık model açılışlardan türetir | s11, s110 (B1 / B2), birim | B111, B111b |
| Ş4 | S179 = A (1) — K-15 kurumsal kart | `kart_borcuna_aktar` (cari, kart): sınır = etkin `kart_acilis` kaynaklarının EN GEÇ tarihi ("kurumsal kart → kart hesapları"); önceyse G (519, kitap K-15 "Açılıştan önceyse 309 yerine G"), değilse 309.<kart> (kitap K-15; olay kartı taşıyor). `acilistan_once` alanı artık senaryodan değil açılışlardan TÜRETİLİR; verilmişse ve türetilenle çelişiyorsa senaryo hatası. İKİ OKUMA: S179'un sınırı BÜTÜN kart hesaplarının en geç açılışı; kitap K-15'in "açılıştan önce"si olayın KENDİ kartının açılışı (S179'un dayanağı "satırda hangi hesaba ait olduğu saklı değil" — kâhinin K-15 olayında kart belli). İki okuma ayrışırsa (birden çok kart, farklı açılış günleri ve hareket aralarında) kâhin SUSAR — KULLANICIYA SORULMALI 1 | s37, s110 (KK1 / KK2), birim | B111c |
| Ş5 | S179 × aynı gün | Hareketin tarihi = sınır günü: kararın sözü "önceyse" (kesin küçük) ama girdi aynı gün açılışını kararın söylemediği örnekler arasında sayıyor → kural UYDURULMAZ: kâhin SUSAR (iki yolda da) — KULLANICIYA SORULMALI 2 | birim | B111d |
| Ş6 | S179 × silinmiş / iptal açılış | Aynı yolun silinmiş / iptal edilmiş bir açılış kaynağı hareketin tarihinden SONRA tarihliyse (etkin olsaydı sınırı değiştirebilirdi) kâhin SUSAR — KULLANICIYA SORULMALI 3. Hesabın pasif olması dilde yok (DENENMEYEN) | birim | — |
| Ş7 | S179 (Devir Kapanışı kolu), S184 = A | Kâhinin dilinde "Devir Kapanışı" olayı YOK (kâhinin `devir`i yıl sonu devri N-01…N-15; banka modülünün Devir Kapanışı ile aynı sayılması kural uydurmak olurdu) → (1)'in yalnız "en geç açılış" kolu kuruldu, Devir Kapanışı kolu DENENMEYEN. S184: dilde hesapsız POS tahsilatı ve 'Bankaya Geçmiş Say' YOK → DENENMEYEN (yeni olay EKLENMEDİ). Mutant "POS'ta Bankaya Geçmiş Say da sınır" bu yüzden kurulamadı | — | — |
| Ş8 | S182 = C | Hesapsız POS İADESİ ve kurumsal karta gelen hesapsız İADE dilde YOK → kâhin bu alanda SUSAR (senaryo kurulmaz); BİLİNEN SINIR | — | — |
| Ş9 | S183 = A | Sonradan açılan hesap en geç açılış tarihini ileri alınca daha önceki hesapsız satırlar sınırın öncesine düşer (açık dönemde: madde yeni sınıfıyla, kendi gününde — Ş3 / Ş4 aynen). KİLİTLİ dönemde: kâhin 2.5.0 kilidinde donmuş kopya tutmaz (kilitli dönem güncel kuralla türetilir; "Kural Değişikliği Farkı" kâhinde yalnız 2.4.9 donmuş defterinde var) ve 2.4.9 kilidinde fark alt defter (309 / 102) ile 519 arasında karışık olur (bakım 8 W19, KULLANICIYA SORULMALI 5 susması; modül ↔ defter değişmezi donmuş alt defter satırını tutar) → kilit sırasında yazılmış bir hareketin sınıfını kilitten SONRA yazılan bir açılış değiştiriyorsa kâhin SUSAR. W18 (alt defter farkı fişe yazılmaz) aynen; yeni kural yok | s110 (açık dönem), birim (kilitli → SUS) | B111e |
| Ş10 | S174 = A, S180 = A (KG-15 / M7) | Kâhinin kuralı bu kararları ZATEN söylüyor (bakım 8 W18): Kural Farkı Düzeltme Fişi yazıldıktan sonra `kural_farki` yalnız alt defter farkını gösterir, ikinci `kural_farki_duzelt` KURAL_FARKI_YOK. (a) S174: fiş kendi yılında düzeltilmiş sayılır — kilit sonradan yıl sonunu aşınca yeni fiş yok, "kalan fark" 0, sonraki yılın mizanında 602.90 / 671 hareketi yok. (b) S180: fişin sonraki yılda TERSİ (`fis_ters`) farkı asıl fişin yılına sayar — kural farkı yeniden açılmaz, uyarı / ikinci fiş yok (ters kayıt defterde kendi yılında durur). Model DEĞİŞMEZ; yalnız senaryo + mutantlar | s111 | B112, B112b |
| Ş11 | S185 = A | Kâhinin dili kilidi GERİ alamaz (`donem_kilitle` kilidi yalnız ileri götürür; kilit kaldırma olayı yok) → SUS + DENENMEYEN; yeni olay EKLENMEDİ. A4'ün "kendi yılında" kuralı (Ş10) ileri yönde aynen | — | — |
| Ş12 | S127 = A + ters yön (BAŞ MİMAR YORUMU) | 2.4.9'un Excel kartı yapısı kâhine ÖĞRETİLMEZ (BAŞ MİMAR KARARI 13.11 19:07). Kâhinin donmuş 2.4.9 türetmesi Excel kartını da B5'teki gibi yükleme gününe yazar → "kilitli yıla kayıtlı kart + kilitten sonra yükleme" sırası kâhinde çift ya da eksik yazım ÜRETEMEZ (iki kural aynı günü verir) → o sıra DENENMEYEN. Kurulan DEĞİŞMEZ `s127_tek_yazim`: her Excel kartının maddeleri etkin defterde YA hep donmuş defterden YA hep güncel türetmeden gelir (açık dönemde ikinci yazım yok); "mizanda alıcılar (120 + 128) = cari toplamı" mevcut modül ↔ defter değişmezi (`cari:<c>` = CH + 128) ile her senaryoda zaten denetleniyor. Değişmezin dişi birim testte (donmuş deftere elle Excel maddesi konarak) | her senaryo, birim | B113 |
| Ş13 | S181 = B (S155 = A) | Faturaya BAĞLI tahsilat / evrak (S14 yolları: nakit, havale, POS, çek, senet, Kredi Kartına İade): SUPHELI_NORMAL_ASIM sınırına giren kısım = tutar − 128'den düşen pay (S14 / S25 (a) payı). S25 (b)'nin "faturanın açık kısmını aşan fazla carinin bağsız alacağı (120, SINIRSIZ)" istisnası KALKAR — fazla artık sınıra girer. Red: bu kısım > kaydın günündeki 120 bakiyesi (kayıt hariç; L6 / U5 ölçüsü aynen) → işlemin tamamı RED, hiçbir şey yazılmaz; eşitlik KABUL (120 = 0). Kabulde madde aynen (pay 128'den, kalanı 120'den; fazlası 120'de bağsız alacak). Ölçü: S155 = A "TOPLAM ölçü" der, kâhinin sınırı kaydın günündeki 120'dir (S56 / S81 / S85 bakımları); bağlı tahsilatta iki ölçü farklı sonuç verirse (kayıttan sonra tarihli borç / alacak varken) kâhin SUSAR — KULLANICIYA SORULMALI 4. "Normal Cari Hesaba İşle" yolunun ölçüsü bu bakımda DEĞİŞMEZ | s75, s112, birim | B114, B114b |
| Ş14 | S168 = B (S14 = A, S25 = A) | "Faturanın kuyrukta şüpheli sayılan kısmı" = girdinin KAPSAM'ı gereği kâhinin KENDİ TYK'si (EK-1 §1 + M13): J-01 açık borç kalemlerini vade sırasıyla AYRI şüpheli kuyruğuna taşır; CH'ye yazılan alacak CH kalemlerini kapatır. Pay = faturanın şüpheli kuyruğundaki açık kalanı (bakım 4 Y2 / bakım 5 Z5 ölçümü AYNEN — kâhin bu kuralı bakım 4'ten beri uyguluyor; S168 bunu "sonradan kesilmiş" faturaya da genişletir; kâhinin M13'ünde sonradan kesilen fatura şüpheli kuyruğuna girmediğinden payı 0 → 120, S14'ün sözü). **KARARIN ÖRNEĞİ BU TYK İLE AYRIŞIYOR:** kâhinde 400 'Normal Cari Hesaba İşle' Fatura 2'nin CH kalemini kapatır (Fatura 2 açık 100, şüpheli kuyruğu Fatura 1 1.000) → Fatura 2'nin payı 0 → 300 bağlı tahsilatın 120 kısmı 300 > 120 bakiyesi 100 → Ş13 ile RET (128 1.000, 120 100); kararın örneği KABUL der (dağılım Fatura 1 600 + Fatura 2 400; 128 700, 120 100) — ödemeyi eskiden yeniye bütün kalemlere sayan tek kuyruk görünümü. Kural UYDURULMAZ: iki görünümün ayrışabildiği her durumda kâhin SUSAR — KULLANICIYA SORULMALI 5. SUS koşulu (bağlı tahsilatın anında carinin şüpheli kuyruğunda açık kalem varken): (i) daha önce CH'ye BAĞSIZ uygulanan alacak olmuşsa (Normal Cari bağsız tahsilat, bağlı tahsilatın fazlası, …) — o sırada şüpheli kuyruğunda açık kalem vardıysa; (ii) şüpheli kuyruğu açıkken taksit kartı açılıp alttaki borcu tükettiyse; (iii) Şüpheliden Çıkar olduysa; (iv) açık bir CH borç kalemi açık bir şüpheli kalemden vade sırasında (S2: vade → belge → giriş) ÖNCE geliyorsa. Hiçbiri yoksa iki görünüm aynı payı verir (gerekçe: iki görünümde kalemlerin açık tutarlarını ya da sırasını farklı değiştiren yalnız bu dört yol var — K3 serbest tahsilatı iki görünümde de en eski kalemi, yani şüpheli kuyruğunun başını kapatır) → DEĞER. Kâhinin bugünkü "Kapatılacak Fatura bağlı tahsilat 120 istisnası" bakım 4 (Y1–Y7) / 5 (Z5–Z8) / 6 (X1–X6) ile zaten "pay 128'den, kalanı 120'den" kuralına dönmüştü; bu bakımda değişen Ş13 (fazla) ve bu SUS'tur | s112, birim | B115 |
| Ş15 | S181 × S159 (cari kâhini kararı) | Bağlı tahsilatın 128 payı carinin AÇIK şüpheli tutarının TAMAMINI kapatıyor ve 120'ye düşen kısım 120'yi eksiye indiriyorsa: S181 = B'nin metni "120 eksiye düşerse reddedilir"; aynı alanda cari kâhininin S159 = A'sı "adımdan sonra açık şüpheli kalmadıysa kural bağlamaz, fazlası avans (kabul)". İki karar ayrışıyor → kâhin SUSAR — KULLANICIYA SORULMALI 6 | birim | — |
| Ş16 | S87 = A (R8, Y15) | Silinenler'den geri yüklenen (geri alınan) Kasa AÇILIŞI ilk açılış dışı Kasa hareketinden (T9 tanımı — Kasa'ya yazan her kaynak) SONRA tarihliyse RED `KASA_ACILIS_SONRA`, açılış silinmiş kalır, hiçbir şey değişmez; aynı gün ve öncesi kabul. Bakım 4 Y15 (a)'nın "açılışın R8'i uygulanmaz"ı yalnız Kasa açılışının KENDİ geri yüklemesinde kalkar (kararın sözü "R8 geri almada da geçerli"); geri yüklenen öbür kayıtlar (S12 uygulanmaz) ve (b) yedekten gelen eski sürüm verisi AYNEN (karar "Silinenler'den" der) | s113 | B116 |
| Ş17 | D-07 (BİLGİ) | Değişmez; s13 (D-07 kart faizi) G3'te aynen | — | — |

### KULLANICIYA SORULMALI / KÂHİN SUSUYOR (kodlanmadı; SORU DÜZENİ 06.11 09:01: uç durumda üçüncü seçenek)
1. **K-15: kartı belli olan eski kart hareketinde sınır hangi kartın açılışı (Ş4; UÇ):** iki kurumsal kart; KK1 01.02, KK2 01.04'te açıldı; 10.03'te KK1'e ait eski hareket tedarikçi T1'in borcuna aktarılıyor (20.000).
   (a) S179'un harfi — bütün kart hesaplarının en geç açılışı (01.04): hareket öncesine düşer → B 320|T1 20.000 / A 519 20.000; KK1 kart borcu (309.KK1) değişmez. (b) Kitap K-15 — olayın kendi kartının
   açılışı (01.02): hareket sonrasında → B 320|T1 20.000 / A 309.KK1 20.000; KK1 borcu 20.000 artar. Öneri (b) (kart belli; S179'un dayanağı "satırda hangi hesaba ait olduğu saklı değil" bu olayda yok;
   kart borcu ekstreyle eşleşir). C: uç durum böyle kalsın (BİLİNEN SINIR; kâhin susar).
2. **S179: hareket açılışla AYNI gün (Ş5; UÇ):** banka hesabı 15.01'de açıldı (en geç açılış), hesabı atanmamış havale de 15.01 tarihli (C1'den 7.000). (a) "önceyse" kesin küçük → aynı gün açılıştan önce
   değil → Hesabı Atanmamış (519'a gitmez); (b) açılış günü dahil → 519 (B 519 … / A 120|C1 7.000 yerine banka tarafı G). Öneri (a) (kararın sözü; Kasa açılışında da "aynı gün açılıştan önce sayılmaz",
   T9 / T11). C: uç durum böyle kalsın.
3. **S179: silinmiş / iptal edilmiş hesabın açılışı (Ş6; UÇ):** B2 01.03'te açılmış, sonra silinmiş; en geç etkin açılış B1 01.01; hesapsız havale 15.02. (a) silinen hesap sayılmaz → sınır 01.01 → Hesabı
   Atanmamış; (b) sayılır → sınır 01.03 → 519. Öneri (a). C: uç durum böyle kalsın.
4. **Bağlı tahsilatın sınırında ölçü: kaydın günündeki 120 mı, S155'in TOPLAM ölçüsü mü (Ş13):** C1: F1 1.000 → şüpheliye alma 1.000 (01.03) → F2 500 (05.03) → 10.03'te F2'ye bağlı 600 nakit (120'ye
   düşen 600) — ama 20.03 tarihli F3 300 bağlı tahsilattan ÖNCE yazılmış. Gün ölçüsü: 10.03'te 120 = 500 < 600 → RED (bakiye 1.800, 128 1.000, 120 800). Toplam ölçü: 120 = 800 ≥ 600 → KABUL (bakiye 1.200,
   128 1.000, 120 200). Öneri: toplam (S155 = A'nın kararı; cari kâhini aynı ölçüyle). Not: "Normal Cari Hesaba İşle" yolunun (S56 / S81 / S85) gün ölçüsü de aynı sorunun parçasıdır — yanıt toplam
   olursa o yollar da ayrı bakımda bu ölçüye geçer.
5. **S168'in örneği ile kâhinin kuyruk modeli (M13) ayrışıyor (Ş14; UÇ DEĞİL — şüpheli kaydından sonra Normal Cari tahsilat alan her caride):** kararın örneği AYNEN: Fatura 1 1.000 → şüpheliye alma
   1.000 → Fatura 2 500 → 400 nakit 'Normal Cari Hesaba İşle' → Fatura 2'ye bağlı 300 tahsilat. (a) Kararın örneğindeki tek kuyruk (ödeme eskiden yeniye Fatura 1'e; şüpheli dağılımı F1 600 + F2 400):
   KABUL, 128 = 700, 120 = 100, bakiye 800. (b) Kural kitabı EK-1 M13 (şüpheliye alınan kalem ayrı kuyrukta; Normal Cari ödeme CH'deki Fatura 2'yi kapatır; Fatura 2'nin şüpheli payı 0): 300'ün tamamı
   120'ye → 120 eksiye → S181 = B ile RET, 128 = 1.000, 120 = 100, bakiye 1.100. Kararın metni (a)'yı söylüyor; kâhinin TYK'si (b)'yi veriyor. Soru: defterin 120 / 128 ayrımında "kuyruk" kararın
   örneğindeki tek kuyruk mu (o zaman EK-1 M13'ün 'Normal Cari ödeme CH kalemini kapatır' okuması bu alanda değişir — kâhin bakımı), yoksa M13 mü (o zaman kararın örneği RED olur)? Öneri (a) (kararın kendi
   örneği; ekrandaki kalem görünümüyle aynı kaynak). Kâhin o zamana kadar iki görünümün ayrıştığı yerde SUSAR (kod sırasında kesinleşen ölçü:
   "Yorumun kod sırasında düzeltilen yeri"). Aynı sorunun iki kolu (UÇ DEĞİL — rastgele tohumlarda da görüldü): (i) şüpheliye alınan kayıttan SONRA kesilen faturanın vadesi şüpheli kalemlerden ÖNCE
   (M13: payı 0; tek kuyruk: vade sırasıyla payı var — kabul / ret değişmez, yalnız 120 / 128 ayrımı); (ii) Şüpheliden Çıkar'dan dönen fatura (M13: kaydın kendi kalemi döner; tek kuyruk: en yeni kalemden
   çıkar — s68 C2). Öneri yine (a).
6. **S181 ile S159 (cari kâhini) aynı alanda ayrışıyor (Ş15; UÇ):** C1: F1 1.000 → şüpheliye alma 1.000 → F1'e bağlı 1.200 tahsilat (128'den 1.000, 120'ye 200; 120 = 0 → −200). (a) S181 = B'nin harfi: 120 eksiye
   → RED, bakiye 1.000, 128 1.000. (b) S159 = A gibi: açık şüpheli kalmadı → kural bağlamaz, 200 avans → KABUL, bakiye −200, 128 0. Öneri (b) (S181'in konusu açık şüpheli kalırken 120'nin eksiye
   düşmesi; şüpheli kapanınca fazla olağan avanstır). C: uç durum böyle kalsın.
7. Sürer: bakım 11'in KS 1 / 2'si ve öncesi aynen.
- BAŞ MİMAR değerlendirir (kâhin yorumu, kodlandı): Ş1 (2.4.9 donmuş türetmesi de doğrudan), Ş3 (açılışsız dosyada sınır yok → SUS), Ş9 (kilitli dönemde SUS), Ş13 (gün ölçüsü korundu, ayrışınca SUS),
  Ş14 (SUS'un dört koşulu), Ş16 (yedekten gelen veri kapsam dışı).

### Yorumun kod sırasında düzeltilen yeri (yorum commit'inden SONRA — açıkça)
- **Ş14 (S168) susma koşulu:** yorum commit'inde dört "ayrışabilir" koşulu (bağsız alacak, kart tüketimi, Şüpheliden Çıkar, vade sırası) SUS diye yazılmıştı. İlk koşuda bu sezgisel koşul s52, s68, s74,
  `test_S81_S56_ile_ayni` ve rastgele tohum 1 / 2'yi bütünüyle susturdu — çoğunda iki görünümün payı aslında AYNIYDI. Okuma aynı (karar metni değişmedi), ölçü KESİNLEŞTİ: kâhin kararın örneğindeki tek kuyruk
  görünümünü (J-01 kalemleri taşımaz; şüpheliden düşen tahsilat / Değersiz de tek kuyrukta bağsız ya da hedefine bağlı alacak; açık şüpheli tutar R açık borç kalemlerine S2 sırasıyla en eskiden dağılır;
  devirle gelen şüpheli kalemler kuyrukta kendi vade / belge / sırasıyla) YALNIZ SUSMA DENETİMİ için ayrıca kurar (`Dosya.kuyruk(..., fifo=True)`) ve bağlı tahsilatın anında iki payı karşılaştırır:
  (a) pay aynı → DEĞER (M13); (b) pay farklı ama kabul / ret iki görünümde AYNI → DEĞER (M13) + çıktıda `susmalar` kaydı (kâhin o carinin 120 / 128 ayrımında susar — sürücü karşılaştırmaz); (c) kabul /
  ret ayrışıyor (kararın örneği: M13 RET ↔ tek kuyruk KABUL) → senaryo hatası (kâhin susar). Tek kuyruk görünümü kural DEĞİLDİR (kâhinin değerleri M13'ten); yalnız iki okumanın ayrıştığı yeri bulur.
  Gerekçe: girdinin KAPSAM'ı "kalem görünümü = kâhinin TYK'si (M13)" der, kararın örneği tek kuyruğu gösterir — iki kaynak ayrıştığı her yerde kural uydurulmaz (ders 40, 43); ayrışmayan yerde susmak gereksiz
  kapsam kaybıdır. Görülen ayrışma türleri: kararın örneği (bağsız Normal Cari ödemesi — c), Şüpheliden Çıkar'dan dönen faturanın payı (s68 C2 — b), şüpheliden sonra kesilen faturanın vadesi şüpheli
  kalemden önce (rastgele 1 C4, rastgele 2 C3 — b). KULLANICIYA SORULMALI 5 bu üç türü kapsar.

### Önceki beklentilerle çelişen yerler (eski → yeni, nedeni; G3 — `docs/kanit/2026-11-14/kahinmuh12-g3-*`, betiği `kahinmuh12-arac/g3-muh.py`)
- Karşılaştırma: eski kâhinin (bakım 11, `kahin-muh12-taban` = 807c70f6 kopyası) `senaryolar/` (senaryo + beklenen) ↔ yeni kâhininki, anahtar anahtar. BEKLENMEYEN 0 (sınıflar aşağıda; her sınıf bir girdi maddesi).
- **A5 (Ş12) — 156 anahtar, her senaryonun her dalı:** `degismezler/*/s127_tek_yazim: []` YENİ değişmez anahtarı (değer boş — her senaryoda tuttu). Başka değişiklik yok.
- **A1 (Ş1, S175 = C) — 37 anahtar:** `s12` elle `bil/detay/I.A/102.B2` 278500 → 328500, `…/108.90` 50000 → 0 (beklenen dosyada 108.90 satırı kalktı); açıklama. `s27` elle `devir/arsiv_kapanis/108.90` ve
  `devir/yeni_acilis/108.90` 100000 → 0, yeni `devir/arsiv_kapanis/102.B2` / `devir/yeni_acilis/102.B2` 100000 (31.12 transferi doğrudan B2'ye; yoldaki devri yok). `rastgele-1 / 2 / 3`: arşiv / yeni yıl
  mizanında `108.90` satırı (borç = alacak, bakiye 0) KALKTI, `ana/108` ve `toplam` borç / alacak aynı tutarda azaldı (8'er anahtar; bakiyeler, bilanço, gelir tablosu, cari ve değişmezler AYNI).
  `test_K02_K14_K07`: transfer maddesi `{108.90: 500, 102.B1: −500}, {102.B2: 500, 108.90: −500}` → `{102.B2: 500, 102.B1: −500}` (ve S179 için banka açılışı 15.01 eklendi — aşağıda).
- **A3 (Ş3, Ş4, S179):** elle senaryolarda değer DEĞİŞMEDİ (s11 hareketi 20.12.2025 < en geç açılış 01.01.2026 → 519 aynen; s37 01.15 < 02.01 → G, 02.10 → 309 aynen). Değişen testler: `test_K02_K14_K07`
  (hesapsız hareketin karşılığı artık açılıştan türetilir: dosyaya 15.01 banka açılışı eklendi — eski testte banka açılışı yoktu, yeni kuralda "en geç açılış" olmadan kâhin susar); hijyen testi
  `test_hesapsiz_hareket_banka_acilisindan_once` en ERKEN açılış yerine EN GEÇ açılışı denetler ve açılışsız dosyada hesapsız hareketi yasaklar. `acilistan_once` alanı artık türetilir (s37'deki `True` türetilenle aynı).
- **A6 — S181 (Ş13, Ş15) — 45 anahtar, yalnız `s74`:** PB2 (C3, F31'e bağlı çek) 13000 → 10000. Eski hâlinde 3000 fazla 120'yi eksiye indiriyor ve açık şüpheliyi sıfırlıyordu (bakım 5: kabul, avans
  −3000) — bu alan artık S181 = B ↔ S159 ayrışması (KULLANICIYA SORULMALI 6; kâhin susar). Değişen elle değerler: `mz/satirlar/120|C3/bakiye` −3000 → 0, `ak3` [PB2 −3000] → [], `yevPB2/0/satirlar/0/b` 13000 →
  10000, `yevPB2/0/satirlar/2/*` (120 satırı) kalktı, `mz/satirlar/101.01/bakiye` 34000 → 31000, `bil/pasif/III.D` 3000 → 0, `bil/aktif/I.A` 34000 → 31000; beklenen dosyada ayrıca `mz/ana/120`, `mz/ana/101`, `mz/toplam`,
  `bil/aktif_toplam` / `pasif_toplam` (−3000), `bil/detay/III.D/120|C3` kalktı. C1 / C2 değerleri, karşılık çözülmesi (644 −6000) ve hatırlatma AYNEN. **KALKAN (SUS'a dönen) alan:** "çekin faturanın açık kısmını
  aşan fazlası, açık borç yokken avans" (s74 PB2'nin eski 3000'i) — madde A6 (S181 ↔ S159).
- **A6 — S168 (Ş14) — 28 anahtar, `susmalar` çıktısı (yeni anahtar):** `s68` (C2 P4 — Şüpheliden Çıkar ile dönen F7: M13 payı 0, tek kuyruk 2000), `rastgele-1` (arşivde C4 P308 / P386), `rastgele-2` (arşivde C3
  P253). Değerler M13'le AYNEN (kabul / ret aynı). **SUS'a dönen anahtarlar (sürücü karşılaştırmaz; elle değer kâhinin M13 değeri olarak kaldı):** s68 — `mz/satirlar/120|C2/bakiye`, `mz/satirlar/128|C2/bakiye`,
  `g2/gecikmis`, `g2/supheli`, `sk2/0/kalan`, `sk2/1/kalan`, `sk2/2/kalan` (ve `sk2/*/id` sırası), `hat/*`'ın C2 kısmı; rastgele 1 / 2 — susmalar'daki carinin arşiv ve yeni yıl 120 / 128 ayrımı, 128 kayıt
  kalanları, gecikmiş / şüpheli raporları. Carinin toplamı (120 + 128) ve öbür bütün anahtarlar karşılaştırılır.
- **YENİ:** s110–s113 (senaryo + beklenen).
- Mutantlar: M42 (yoldaki devri) KALKTI — kural yok (S175 = C; beklenen bedel). B51c (fazla sınıra girer) KURAL OLDU (S181 = B) — tersi B114. Metni yeni koda taşınan (anlam aynı): N33 (Normal Cari sınırı),
  B40c (pay yok sayılır), B51 (fazla red), B62 (kart iadesinin fazlası red). Mutasyon harness'ına `Bakim12` sınıfı eklendi.

### Elle beklenenlerin yazılış sırası (bakım 12)
- 77d42a88: yorum Ş1–Ş17 + KULLANICIYA SORULMALI 1–6 + seçim tablosunda KG-19 → C — kod, senaryo ve testten önce, AYRI commit (ders 40).
- c3676a18: s110–s113, `Bakim12` birim testleri, `test_K02_K14_K07` ve hijyen testinin yeni beklentisi model DEĞİŞTİRİLMEDEN ÖNCE. İlk eski kâhin koşusunda s111'in iki elle değeri YANLIŞ el hesabıydı
  (`mz27/satirlar/602.90/bakiye` 0 yazılmıştı — kâhinin mizanı kapanış yapılmamış dosyada birikimli bakiye verir, 2026'nın −70000'i 2027'de "devir" sütunundadır): commit'ten önce düzeltildi —
  2027'nin hareketi `borc` / `alacak` sütunlarıyla (0 / 0), `devir` −70000; model değişmemişti. Eski kâhin (807c70f6 kopyası + yeni senaryo / test dosyaları) 198 testten 13'ü kırmızı (`kahinmuh12-eski-kirmizi-*`),
  hepsi beklenen nedenle: s110 (K-15 eski bayrakla 309 — `mz2/519` −30000 ≠ −60000), s112 (S181 yok — T1 kabul, `120|C1` −40000), s113 (R8 geri almada yok — `redler` []), `test_K02_K14_K07` ve
  `test_S175_…` (108.90 maddesi), `test_S179_*` (dört test — sınır / susma yok), `test_S181_S168_…` (S181 yok, S168 / S159 / S155 susmaları yok), `test_S183_…` (susma yok), `test_S127_…` (değişmez anahtarı
  yok — KeyError), `Dosyalar` (yeni dosyalar yazılmamıştı). **s111 eski kâhinde YEŞİL** (S174 / S180 kâhinin bakım 8 W18 kuralıyla zaten böyleydi — Ş10: model değişmedi; dişi B112 / B112b mutantları).
- 33b01a59: model + mutantlar. İlk koşuda yeni senaryoların elle değerlerinin HİÇBİRİ değişmedi (s110–s113 ve `Bakim12` ilk koşuda yeşil — Ş14 düzeltmesinden sonra `test_S181_S168_…`'nin "vade" alt
  durumu SUS beklentisinden `susmalar` beklentisine çevrildi, yukarıda). Eski senaryolardan s12, s27 (A1) ve s74 (A6) elle değerleri MODEL DEĞİŞTİKTEN SONRA, ilk koşunun kırmızısı üzerine yeniden ELLE
  hesaplandı (karar gereği değişen alanlar; hesap senaryo yorumlarında).

- Kanıt (`docs/kanit/2026-11-14/kahinmuh12-*`; ölçülen commit eab3aedc, kirli 0; koşu betiği `kahinmuh12-arac/kos.sh`, çıktılar `kahinmuh12-kos-utc.txt` / `-ist.txt`): `kahinmuh12-muh-test-utc / -ist`
  (198/198 iki saat diliminde), `kahinmuh12-muh-mutasyon-*` (293/293 öldü; `flock -s` ölçüm kilidi), `kahinmuh12-muh-eski-kirmizi-*` (eski kâhin + yeni dosyalar: 198'den 14 kırmızı — yukarıdaki 13'e ek olarak
  model commit'inde güncellenen s12 ve s27 (108.90), `Dosyalar` dahil; s74'ün yeni hâli (PB2 10000 — fazla yok) eski kâhinde de yeşil; s111 yeşil), `kahinmuh12-muh-g3-*` (60.948/60.948, BEKLENMEYEN 0;
  döküm `kahinmuh12-muh-g3-dokum-*.json` — iki saat diliminde bayt bayt aynı), `kahinmuh12-muh-yeni-mutantlar-*` (22 yeni / taşınan mutantın öldürenleri; kanıt aracı özet satırı tanımadı — "BELİRSİZ"
  yazar, ham çıktıda 22 ÖLDÜ). UTC ve Europe/Istanbul özet satırları aynı.

### Yeni senaryolar, testler ve mutasyonlar
- Elle senaryolar (4, toplam 114): s110 (S179: iki banka hesabı, hesapsız havale en geç açılıştan önce → 519; kart açılışı yokken eski kart hareketi 309, kart sonradan açılınca 519 — S183 açık dönem),
  s111 (S174: fiş 06.10.2026, kilit 31.12.2026 → ikinci düzeltme KURAL_FARKI_YOK, 2027 mizanında 602.90 / 671 hareketi yok; S180: fişin 15.01.2027 tersi → yine KURAL_FARKI_YOK, ters kayıt 2027'de), s112 (S181:
  kararın örneği 900 RET, eşitlik KABUL, kapanmış faturaya 1 kuruş RET; M13 payı 20000 olan faturaya 60000 RET, 50000 eşit KABUL), s113 (S87: Silinenler'den geri alınan Kasa açılışı ilk Kasa hareketinden
  sonra → KASA_ACILIS_SONRA; hareket açılış gününe alınınca KABUL).
- Birim (198 test): `Bakim12` sınıfı — `test_S175_KG19_valorlu_transfer_islem_gunu`, `test_S179_K14_sinir_en_gec_banka_acilisi` (öncesi değer; sonrası, aynı gün, açılışsız dosya → susar),
  `test_S179_silinmis_acilis_susar`, `test_S179_K15_iki_okuma`, `test_S183_kilitten_sonra_acilis_susar` (2.5.0 ve 2.4.9 kilidi), `test_S127_tek_yazim_degismezi` (dişi: donmuş deftere elle konan Excel maddesi),
  `test_S181_S168_bagli_tahsilat` (S181 örneği, S168 örneği çek / nakit → susar, vade ayrışması → `susmalar`, S159 ↔ S181 → susar, S155 gün ↔ toplam → susar).
- Mutantlar: 18 yeni, 2 kalktı → liste 293. B110 / B110b (KG-19 A / B) — s12, s27 ve birim; B111 (en erken açılış) — s110 ve birim; B111b (K-14 sınırsız), B111c (K-15 iki okuma), B111d (aynı gün),
  B111e (S183) — birim (susma dişleri); B111f (K-15 sınırsız) — s37, s110 ve birim; B112 / B112b (S174 B / S180 B) — s111; B113 (S127 değişmezi) — birim; B114 (fazla sınırsız, bakım 11) — s112 ve birim;
  B114b (eşitlik red) — s112 ve 12 test; B114c / B114d / B115 / B115b (S155 / S159 / S168 susmaları, `susmalar`) — birim; B116 (R8 geri almada yok) — s113. Öldürenler: `kahinmuh12-yeni-mutantlar.*`.

### Sürücü için (programla karşılaştırmadan önce)
- **KG-19 (S175 = C):** valörlü kendi-hesap transferi (`banka_transfer {valor}`) işlem gününde doğrudan alıcı hesaba; `valor` bilgi. 108.90 hiçbir beklenende yok; devirde yoldaki transfer açılışı yok.
- **K-14 / K-15 (S179) — ALANIN ANLAMI DEĞİŞTİ:** (1) `hesapsiz_hareket` — eskiden "tarihi banka açılışından ÖNCE" senaryonun koşuluydu; artık kâhin "açılıştan önce"yi senaryodaki banka açılışlarının
  (`banka_acilis`) EN GEÇ tarihinden türetir; sürücü programda kâhinin tanımındaki ama açılış olayı olmayan banka hesabını AÇMAMALI ya da açılış tarihini sınırı değiştirmeyecek biçimde kurmalı (programın
  "en geç açılış"ı kâhininkiyle aynı olmalı). Sınırdan sonraki hesapsız hareket kâhinde yok (Hesabı Atanmamış — kitapta hesap yok). (2) `kart_borcuna_aktar.acilistan_once` — artık kâhin kart açılışlarından
  (`kart_acilis`) türetir; alan verilmişse türetilenle aynı olmak zorunda (s37'de aynı). Sürücünün bu alanı eşlemesi gerekmez; programda eski kart hareketinin "açılıştan önce" sayılması kartın açılışlarından gelir.
  (3) Hesapsız POS tahsilatı / iadesi, 'Bankaya Geçmiş Say', Devir Kapanışı kâhin dilinde YOK (DENENMEYEN).
- **S181 (`SUPHELI_NORMAL_ASIM`):** faturaya bağlı tahsilat / evrakta 120'ye düşen kısım = tutar − 128 payı; fazla dahil. s112.
- **S168 — YENİ ÇIKTI `susmalar`:** beklenen dosyada (yalnız doluysa) `[{kural: "S168", kaynak, cari, tarih, dosya (canli | arsiv-<yıl>), pay_m13, pay_tek_kuyruk}]`. Listelenen carinin o tahsilattan sonraki
  120 / 128 ayrımı (mizan satırları, bilanço kalemleri, 128 / 129 kayıt kalanları, karşılık çözülmesi, gecikmiş / şüpheli / hatırlatma raporları; devirde ve yeni yılda da) KARŞILAŞTIRILMAZ; carinin toplamı
  (120 + 128) ve öbür bütün anahtarlar karşılaştırılır. Şu an: s68 (C2), rastgele-1 (C4, arşiv), rastgele-2 (C3, arşiv).
- **S87 (R8 geri almada):** `geri_yukle {kaynak: <Kasa açılışı>}` → `KASA_ACILIS_SONRA` (s113).
- **S111'de `fis_ters {fis: "fis2"}`:** "fis2" kâhinin bu senaryodaki Kural Farkı Düzeltme Fişi kimliğidir (sayaç sırası); sürücü programdaki karşılığı (senaryonun tek düzeltme fişi) ile eşler.
- **KG-6 (S177 / S178):** kâhinin POS'ları BSMV / vergisiz kiptir (komisyon gider 653); sürücü kâhin POS'larını programda bu kipte kurar. KDV kipi ve komisyon farkı kâhinde yok.
- Değişmedi: öbür bütün olay alanları ve çıktı anahtarları (yeni `degismezler/*/s127_tek_yazim` kâhinin kendi değişmezidir — sürücü karşılaştırmaz).

### DENENMEYEN (bu bakım)
- Programla karşılaştırma (sürücü güncellemesi ana oturumun işi).
- KG-6: KDV kipi (S178) ve komisyon farkı (S177) — dil taşımıyor. K-14 / K-15: Devir Kapanışı kolu, hesapsız POS tahsilatı / 'Bankaya Geçmiş Say' (S184), hesapsız POS iadesi / karta gelen hesapsız iade (S182),
  hesabın pasif olması, kilitli dönemde sonradan açılan hesap (S183 — SUS), Hesabı Atanmamış kovasının kendisi (kitapta hesap yok — SUS).
- S185: kilidin geri alınması (dil kuramıyor). S127: kilitli yıla kayıtlı kart + kilitten sonra yükleme (kâhinin 2.4.9 türetmesi ayrışmıyor). S168: Ş14'ün dört koşulu (SUS).
- Dinî bayram tarihleri (Z12 aynen).

## Kâhin bakımı 13 (19.11.2026; kodu görmeyen ajan; TOPLU KÂHİN BAKIMI — Ç7b (kitabın fatura / KDV / kayıt türetme kuralları, kural geçiş günü, KDV İndirim Dönemi) + bakım 12'nin ve sürücü bakımı 3'ün yanıtlanan soruları + sürücünün "kâhin şüphesi" listesi; defter kâhini bakımı 4 ile aynı bakım)

### Kaynaklar ve bağımsızlık
- Tek karar kaynağı: ana oturumun girdi dosyası `scratchpad/kahin-muh13-kararlar.md` (A1–A7 bu kâhin, B1 defter kâhini). OKUMA KURALI uygulandı: soru metinlerindeki "program bugün", "koşuldu", "tur …", "test",
  "mutant", "kod değişmez" sözleri ve oradaki sayılar (ör. s93'teki "sürücünün GERÇEK v2.4.9 koşusu … B 101 / A 128") KURAL KAYNAĞI SAYILMADI; kural yalnız KARAR satırları, kitap satırları ve
  girdinin KAPSAM satırlarıdır. Kararın söylemediği alt durumda kâhin SUSAR ve soru aşağıda "KULLANICIYA SORULMALI"dadır (ders 40, 43).
- Okunan: `CLAUDE.md` (oturum bağlamında), girdi dosyası (tamamı), bu README'nin satır 1–246 ve bakım 11 + 12 bölümleri (tamamı) ve aramayla KG-7 / indirim_ayi / 2.4.9 satırları; kural kitabından §3
  başlığı + 3-F (F-01…F-17), §1 G-6…G-8, §9 KG tablosu ve arama satırları (F-08, KG-3, KG-8, T-14, K-01, C-01, M-08, 602 hesap satırı); EK-1 M8 bölümü ve arama satırları; EK-2 37 satırı ve 188–189 (arama);
  `docs/erp/MUHASEBE-CEKIRDEGI-PLANI.md` yalnız başlık listesi ve bir arama (§1'in iki satırı ve §6'nın bir satırı ekrana geldi — KULLANILMADI); defter kâhininin `KARARLAR.md`'si (tamamı). Kâhin
  kaynakları: `model.py`, `senaryolar_elle.py`, `test_model.py`, `mutasyon.py` ilgili bölümleri (satır aralıkları ajan raporunda). `server/`, `client/`, `bulut/`, `packaging/`, `tools/` (yalnız
  `node tools/kanit.mjs kos` ÇALIŞTIRILDI), `docs/devir/**`, `docs/2.5.0-IS-LISTESI*.md`, kaynak listesinde olmayan `docs/erp/` dosyaları, sürücü klasörü ve öbür `test/` klasörleri, başka ajanların
  `docs/kanit/**` dosyaları, depo geçmişi / farkı OKUNMADI; program çalıştırılmadı.

### Karar metinleri (girdiden; etiketleri AYNEN — tam metin girdide)
- **A1:** kitap KG-2, KG-3, KG-4, KG-7, KG-8, KG-24, F-06, F-08, M14 satırları; KULLANICI KARARI 05.11 17:16 "hepsi A" ((2) KG-2, (3) KG-3 "kayıt (dosya) tahsilatı gelir değil → 'Sınıflandırılmamış
  Tahsilatlar' (carisiz Kasa girişi 649'da kalır)", (6) KG-7); S49 = A; **BAŞ MİMAR KARARI 19.11 (sınıflama):** "carisiz Kasa girişi 649.90 'Sınıflandırılmamış' alt hesabına yazılır".
- **A2 (KULLANICI KURALIYLA ÖNERİ UYGULANDI, BAŞ MİMAR KARARI 19.11):** "bu ÜÇ kuralın yeni yönü KURAL GEÇİŞ GÜNÜ'nden sonraki kayıtlara uygulanır — geçiş günü güncellemedeki kilit tarihi (kilitsiz
  dosyada geçiş yok, hepsi yeni kural); geçişten önceki kayıtlar ESKİ yönde kalır (kilit sonradan açılıp kapansa da — belirleyici, tek tanım)" · B-6 "KDV mahsubu bu güncellemeden ÖNCE yazılmış (ters
  kaydedilmemiş) ayların iade KDV'si ESKİ yönle türetilir; yeni yön … ilk mahsupsuz aydan ve mahsubu ters kaydedilip yeniden yazılan aydan başlar" · "KG-2, KG-24 ve .90 alt hesapları (alt defter dışı)
  Kural Farkı Düzeltme Fişi'yle eskisi gibi düzeltilir" · BİLİNEN SINIR "geçişten önceki kilitli kayıt tahsilatları 602'de, iade KDV'leri eski yönde kalır".
- **A3 (KULLANICI KARARI 05.11 'hepsi A'; KDV Özeti BAŞ MİMAR KARARI 19.11):** KG-7 A; B-11 = A (KDV Özeti alış satırlarını KDV İndirim Dönemi'ne göre gruplar) ve gün yorumu (dönem ayının ilk günü).
- **A4 (KULLANICI KURALIYLA ÖNERİ UYGULANDI 14.11 13:12):** S189 = A "sayılmaz — 519'a gitmez (açılış günü sınırın içinde)"; S190 = A "değiştirmez (silinen hesap sayılmaz)".
- **A5 (KULLANICI KURALIYLA ÖNERİ UYGULANDI 14.11 13:12):** S192 = A "kararın kendi örneği geçerli (tek kuyruk …) → kâhinin M13 okuması … bu örneğe hizalanır".
- **A6 (KULLANICI KURALIYLA ÖNERİ UYGULANDI 19.11 06:41):** S197 = B "fark yeniden önerilir ve 671'e yazılır, 2027'de 500 = 0, 671 alacak 700"; S198 = A "127 … eşleştirmede hedef olamaz".
- **A7:** sürücünün kâhin şüpheleri (s93, s78, s104, s108, s42, s51) + İLGİLİ KARARLAR S155 = A ("TOPLAM ölçü kalsın — tek kural, bütün kayıt türlerinde (tahsilat, çek, alacak, iade, silme, geri yükleme)
  aynı"), S120 = A ("kart yalnız ELLE borçları eskiden yeniye içine alır, faturalar kendi vadesiyle ayrı kalır"); P1-b ("müşteride 'Kredi Kartına İade' kutusu yalnız caride kartla Ödeme varsa").

### Kural başına yorum (önce yorum, sonra kod — ders 40)
| # | Karar | Kâhin yorumu | Senaryo / test | Mutant |
|---|---|---|---|---|
| Ü1 | A1 — KG-8 / F-07, F-08 | Kâhin bakım 1'den beri kitabın kararlı sütununda: satıştan iade B 610 / **B 191** K / A CH (F-07, KG-8 A); alıştan iade B CH / A 153 (gider alışında gider türü hesabı) / **A 391** K (F-08). Model DEĞİŞMEZ (geçiş günü dışında — Ü4). Eksik olan: s05'in elle değerleri yalnız mahsup SONRASINI (191 = 391 = 0, 360) denetliyordu — mahsup sonucu iki dalda aynı olduğundan yön elle değerde görünmüyordu → yeni birim testi mahsuptan ÖNCE madde satırlarını ve mizanı denetler | s05, birim `test_A1_iade_kdv_yonu` | B117, B117b |
| Ü2 | A1 — KG-3, K-01, S49, BAŞ MİMAR 19.11 | Kâhin bakım 2'den beri: kayıt tahsilatı (T-14) B 100 / A **336.90** (gelir değil; Kesin Değil SINIFLANDIRILMAMIS_TAHSILAT), carisiz Kasa girişi (K-01) A **649.90**, formdan carisiz alınan evrak A 649.90 (S49). 19.11 kararı kâhinin seçimiyle AYNI (EK-2 37 / E16 ile de aynı) → değişmez | s11, s99 | (eski B dalları) |
| Ü3 | A1 — KG-2, KG-4, KG-24, F-06, M14 | Kâhinde zaten kararlı sütun: belgesiz satış / iade 600.90 / 610.90 KDV ayrılmaz (test_S03), Borç Yaz 602.90 / Alacak Yaz 770.90 (test_C01_C02), ihracat 601 (s02), gider türü 760 / 770 / 780 / 255 / 689, boş → 770, tanınmayan → 770.90 (test_F06_M14; F-08 gider alışının iadesi aynı eşlemeyle). Gider türü ve istisna (ihracat) dilde VAR. Değişen yok | s02, birim | (eski) |
| Ü4 | A2 — "üç kural" ve eski yön | "Üç kural" = KG-3 (kayıt tahsilatının karşılığı), KG-8 (satıştan iade KDV'si), F-08 (alıştan iade KDV'si). ESKİ yön (kitapta "bugün" sütunu YOK — KG tablosu A / B / öneri sütunlarından oluşur; okunan sütunlar): KG-8 → kitabın **KG-8 B sütunu** "B 391 (hesaplananı azaltır)"; F-08 → aynı B okumasının alış tarafı (iade, indirilen KDV'yi azaltır) **A 191** (F-08'in kitapta B sütunu yok; KG-8 B'nin "kendi tarafını azaltır" ilkesinin aynası — kâhin yorumu, BAŞ MİMAR değerlendirir); KG-3 → girdinin BİLİNEN SINIR satırı "kayıt tahsilatları **602**'de" (kitabın KG-3 A'sı 649.90 değil; karar metni 602 der) — alt hesap kitabın G-8'inden **602.90** ("hesap eşlemesi kesin olmayan olay … SINIFLANDIRILMAMIŞ alt hesabıyla (ör. 602.90)"; §2 "602 Diğer Gelirler (.90 Sınıflandırılmamış)") — kâhin yorumu, BAŞ MİMAR değerlendirir. Carisiz Kasa girişi (K-01) üç kuralın İÇİNDE DEĞİL (kararın "kayıt tahsilatları" sözü; Kasa girişi hep 649.90) | s114, birim | B118, B118b, B118c |
| Ü5 | A2 — geçiş günü | Kâhinin dilinde "eski sürümde kilitlenmiş veri + güncelleme" = `donem_kilitle {kural: "2.4.9"}` olayı (bakım 8 W1: göçteki kilit 2.4.9 kuralıyla donar). **Geçiş günü = bu olayın tarihi** (ilk 2.4.9 kilidi); olayın listedeki YERİ güncelleme anıdır: ondan önceki olaylar 2.4.9 programında girilmiştir. Senaryoda 2.4.9 kilidi yoksa geçiş YOK (kilitsiz güncelleme ya da hep 2.5.0) — bütün kayıtlar yeni yön. Sonraki 2.5.0 kilidi (`donem_kilitle` kuralsız, ileri) geçiş gününü DEĞİŞTİRMEZ ("kilit sonradan açılıp kapansa da"); kilit geri alma dilde yok. Kural: kaydın TARİHİ ≤ geçiş günü → eski yön (donmuş 2.4.9 türetmesi de eski yön → iki türetme aynı → bu üç kuralda Kural Farkı YOK, "kilitli aylarda 191 / 391 kural farkı çıkmaz"); > geçiş günü → yeni yön (G-7: açık dönemin kaydı güncel kuralla yeniden türetilir — güncellemeden önce girilmiş olsa da) | s114, birim | B118 |
| Ü6 | A2 — B-6 KDV mahsubu kolu | Güncellemeden önce yazılmış (listede 2.4.9 kilidinden ÖNCE gelen) ve ters kaydedilmemiş `kdv_mahsup`'un AYINDAKİ iade KDV'si (satıştan ve alıştan iade; ay = belge ayı — iade satırı M8'de belge ayıyla etiketlenir) geçiş gününden sonra tarihli olsa da ESKİ yön; o mahsup ters kaydedilince (`kdv_mahsup_geri_al` / `fis_ters`) ay yeni yöne geçer (mahsup yeniden yazılınca yeni yönle). Güncellemeden önce yazılan mahsubun TUTARLARI 2.4.9'un türettiği gibidir: kâhin güncellemeden önceki dönemde üç kuralı her kayıtta eski yönle türetir (2.4.9 programı) — böylece eski ayın 191 / 391'i güncellemeden sonra da 0 kalır ("eski aylar 'Güncel Değil' olmaz"). KG-3'te mahsup kolu yok (KDV değil). Göçten ÖNCEKİ raporlar karşılaştırılmaz (kâhin güncelleme öncesini yalnız mahsup tutarları ve donmuş defter için kurar — öbür 2.4.9 farkları orada da 2.5.0 kuralıyla; senaryolar göçten önce rapor almaz) | s114, birim | B118d, B118e |
| Ü7 | A2 — KG-2, KG-24, .90 | Geçiş YOK: kilitli dönemde kural farkı + Kural Farkı Düzeltme Fişi (KG-15 / M7 düzeni AYNEN). Kâhinin 2.4.9 türetmesi bu üç kuralda güncel kuralla aynıdır (2.4.9'un KG-2 / KG-24 / .90 davranışı kâhinin hiçbir kaynağında yazılı değil — DOĞRULANMADI) → bu kurallarda kural farkı ÜRETİLEMEZ; düzen değişmedi, yeni senaryo kurulmadı (DENENMEYEN) | — | — |
| Ü8 | A3 — KG-7 alanı | Alan dilde VAR (`alis_faturasi.indirim_ayi`, YYYY-AA; bakım 1'den beri — bu bakımda dil eki GEREKMEDİ; aynı alan `gelen_smm`, `banka_masraf_faturali`, `pos_komisyon_faturasi`'nda da). Kural (EK-1 M8 1.1, AYNEN kâhinde): 191 satırının KDV dönemi = alan (boşsa belge ayı); V-01 satırları dönem etiketiyle seçer. Madde TARİHİ belge tarihidir (kitap F-05 / F-06 "Tarih: belge tarihi"; 191 o gün borçlanır) — yalnız hangi ayın mahsubu kapattığı değişir (kitapla ayrışma YOK). YENİ (KAPSAM + EK-1 M8 1.1 "Alanın üst sınırı belgenin takvim yılını izleyen yılın Aralık'ı"): dönem belge ayından ÖNCE ya da izleyen yılın Aralık'ından SONRA olamaz → olay **RED `KDV_INDIRIM_DONEMI`** (kayıt yazılmaz; alanı taşıyan her olay türünde). Red kodu adı kâhinin (sürücü eşler). Faturayı Düzenle ile dönemin değiştirilmesi bu bakımda kurulmadı (DENENMEYEN) | s115, birim | B119, B119b, B119c |
| Ü9 | A3 — KDV Özeti (B-11, gün yorumu) | Kâhinin çıktısında KDV Özeti (Beyanname Hazırlığı) raporu YOK → SUS + DENENMEYEN | — | — |
| Ü10 | A4 — S189 | K-15 (`kart_borcuna_aktar`): hareket kart hesaplarının en geç açılışıyla AYNI gün → sınırın İÇİ (açılıştan önce DEĞİL) → kitap K-15 309.<kart> (519 değil). K-14 (`hesapsiz_hareket`): aynı gün → açılıştan önce değil → "Hesabı Atanmamış" kovası — kitapta hesabı yok → kâhin Ş3 ile SUSAR (bakım 12'nin Ş5 susması kalkar, Ş3'ün susması kalır; 519 yazılmaz). Ş4'ün iki okuması (bütün kartlar ↔ olayın kendi kartı) aynen | s116, birim | B120 |
| Ü11 | A4 — S190 | Silinmiş / iptal edilmiş açılış kaynağı "en geç açılış"a SAYILMAZ (dilde hesap silme yok; hesabın silinmesi = açılış kaydının Silinenler'e gitmesi — kâhin okuması; iki okumada da silinen açılış sayılmaz). Bakım 12 Ş6 susması KALKAR | s116, birim | B120b |
| Ü12 | A5 — S192 kapsamı (defter 120 / 128) | Faturaya bağlı tahsilatın şüpheli PAYI (128'den düşen) kararın örneğindeki TEK KUYRUK görünümünden alınır (bakım 12'de yalnız susma denetimi için kurulan `fifo` görünümü: J-01 kalem taşımaz; ödemeler bütün kalemlere S2 sırasıyla; açık şüpheli tutar açık borç kalemlerine S2 sırasıyla en eskiden dağılır; fatura payı = o faturaya düşen kısım). Kararın örneği: KABUL, 128 = 700, 120 = 100, bakiye 800. SUPHELI_NORMAL_ASIM sınırına giren kısım = tutar − tek kuyruk payı. Bakım 12 Ş14'ün kararın örneği sınıfındaki susması KALKAR | s117, birim | B121 |
| Ü13 | A5 — S192 sınırı (kararın örneğinden çıkmayan) | Tek kuyruğun ne dediği kâhinin kitabından kurulamayan alt durumlarda SUS SÜRER (bakım 12'nin düzeniyle: kabul / ret iki görünümde aynıysa M13 değeri + `susmalar`, ayrışıyorsa senaryo hatası): (i) şüpheliye almadan sonra kesilen faturanın vadesi şüpheli kalemlerden önce — tek kuyrukta şüpheli tutarın dağılım sırası vade (S2) mı belge mi (kararın örneğinde vade = belge; "eskiden yeniye" iki okumaya izin veriyor) — ölçü: iki sırayla pay farklıysa SUS; (ii) Şüpheliden Çıkar'dan dönen fatura — tek kuyrukta hangi kalemin şüpheliden çıktığı kitapta yok — ölçü: bağlı tahsilattan önce carinin Şüpheliden Çıkar'ı varsa SUS; (iii) şüpheli kuyruğu açıkken açılmış taksit kartı (alttaki kalemi tüketir — tek kuyrukta tüketimin şüpheli kısma etkisi kitapta yok) — ölçü: tahsilattan önce carinin taksit kartı varsa SUS. KULLANICIYA SORULMALI 4, 5 | s68, rastgele, birim | B121b |
| Ü14 | A5 / A7 s42 — kalem raporları | S192'nin metni 120 / 128 ayrımını ve kabul / ret'i söylüyor; açık fatura / açık kalem / gecikmiş / şüpheli kayıt kalanları / hatırlatma raporlarında tek kuyruk ile M13 kalem dağılımı ayrışabilir (s42: Normal Cari 30.000 tek kuyrukta F1'e, M13'te CH'deki F2'ye) → kâhin bu raporları M13 ile üretir ve iki görünümün kalem başına (CH ve şüpheli kalanı) ayrıştığı carinin raporunu `susmalar`'a yazar (kural "S192", rapor adı) — sürücü o raporu karşılaştırmaz. s42 şüphesi BÖYLE çözülür (kendiliğinden değil). KULLANICIYA SORULMALI 3 | s42, birim | B121c |
| Ü15 | A6 — S197 = B | Kural Farkı Düzeltme Fişi ters kaydedilince (`fis_ters`) fark YENİDEN AÇILIR: `kural_farki` raporu farkı yeniden gösterir, `kural_farki_duzelt` yeni fişi yazar — tarihi ilk açık gün (kilit + 1), M7 aynen (farkın yılı fişin yılından küçükse sonuç hesabı 671 / 681). Kararın örneği (s111): 2026'nın fişi (B 500 / A 602.90 700) 2027'de ters → yeni fiş 01.01.2027 B 500 / A 671 700 → 2027'de 500 = 0, 671 alacak 700. Bakım 12 Ş10'un (b) okuması (S180: "fark yeniden açılmaz") DEĞİŞİR — S180'in "ters kayıt asıl fişin yılına sayılır, uyarı yok"u ters kaydın kendisi için aynen (uyarı yok; ters kayıt kendi gününde). S174 (ters YOKKEN kilit yıl sonunu aşınca yeni fiş önerilmez) AYNEN | s111, birim | B122 |
| Ü16 | A6 — S198 = A | `acilis_eslestir` satırında hesap 127 (ve alt hesapları) → RED `ESLESTIRME_HESAP`. Carisiz Excel kartı (127'ye açılış) kâhinin dilinde YOK (`taksit_excel` carili) → kartlı senaryo DENENMEYEN; red birim testte | birim | B123 |
| Ü17 | A7 s93 — 2.4.9 modeli ↔ gerçek v2.4.9 | Kâhinin donmuş 2.4.9 türetmesinde şüpheli caride faturaya bağlı tahsilat (S14 ailesi) 120'den düşer — kaynağı bir PLAN metni (2.3.0 kabul §1 K3 "120'de kalanlar: … Kapatılacak Fatura bağlı tahsilat"), eski sürümün gerçek kodu DEĞİL (README "2.4.9'un gerçek eşleşmesi DOĞRULANMADI"). Girdideki "gerçek v2.4.9 koşusu" cümlesi bir koşu bilgisidir (OKUMA KURALI — kural kaynağı değil) ve yalnız tek örnek verir (kısmi / fazla / karşılıklı durumlar yok) → HİZALANMAZ; 2.4.9 kuralıyla DONAN dönemde S14 adayı (şüpheli caride faturaya bağlı tahsilat) varsa kâhin SUSAR (senaryo hatası). s93 elle senaryo listesinden çıkar (olayları birim testte susma dişi); B14'ün (alt defter farkı fişe yazılmaz) dişi birim testte donmuş deftere elle konan farkla (test_S127 düzeni). BAŞ MİMAR için: eski sürümün gerçek çıktısı ham dosya olarak kâhin kaynağına verilirse 2.4.9 S14 hizalanabilir | birim | B124 |
| Ü18 | A7 s78 — P1-b | Karar "müşteride 'Kredi Kartına İade' kutusu yalnız caride kartla Ödeme varsa" → kart ödemesi olmayan müşteride `tahsilat {yol: "kart"}` KURULAMAZ giriş: kâhin SUSAR (senaryo hatası; ÖK-1 düzeni). "Varsa" = aynı carinin daha önce girilmiş, etkin `odeme {yol: "kart"}` kaydı (kâhin okuması). s78'e her müşteri için önceden kart ödemesi ve aynı gün eşit havale tahsilatı eklenir (CH net 0 — S39'un denediği kuyruk değişmez); bakım 6'nın kuralı (S39) değişmez | s78, birim | B125 |
| Ü19 | A7 s104 — sıra | Formdaki peşin (`fatura_odemesi`) faturayla aynı anda girilir → senaryoda faturasının hemen ardından gelir. s104'te P2 (yedekten) F2'nin hemen ardına alınır; P2 Kasa açılışından önce tarihli Kasa hareketi olduğundan Kasa açılışı (KA) da aynı yedekten gelir (`yedekten: true` — R8 yedekten gelen veride uygulanmaz, bakım 4 Y15 (b)); F2 de yedekten. Kural değişmez; değerler aynı kalmalı | s104 | — |
| Ü20 | A7 s108 — S155 = A × taksit tahsilatı | S155 = A "bütün kayıt türlerinde" → şüpheli kaydı açık caride taksit kartı tahsilatının 120'ye düşen kısmı (K3 kart kapısıyla şüpheliden düşmeyen) da SUPHELI_NORMAL_ASIM sınırına girer; ölçü bakım 12 Ş13'le aynı (kaydın günündeki 120, kayıt hariç; toplam ölçüyle ayrışırsa SUS — bakım 12 KULLANICIYA SORULMALI 4 sürer); red → kaydın tamamı. Öbür kayıt türlerinde (geriye tarihli serbest tahsilat, Alacak Yaz, satıştan iade, silme, geri yükleme) S155 bu bakımda kurulmadı: kâhin o kayıttan sonra şüpheli açık carinin TOPLAM 120'si eksiye inerse SUSAR (senaryo hatası; değer üretmez). s108'in PKT'si (kart SB'den sonra açıldı, 250 > 120 bakiyesi 200) artık RED; s108'in "ileri tarih reddi" alt durumu bu kuralla kurulamaz (sonraki gündeki 120 azaltıcı da sınırlı) → kalkar | s108, birim | B126 |
| Ü21 | A7 s51 — S120 = A | Carinin Mevcut Borcu kartı (`taksit_karti {kaynak: "mevcut_borc"}`): (1) S110 — karta EŞİT tek bir elle borç kalemi varsa o; (2) S120 = A — kartın açıldığı anda açık borç kart tutarından FAZLA ise kart yalnız ELLE borçları (fatura OLMAYAN: Borç Yaz — C-01) eskiden yeniye (belge tarihi → giriş sırası) tüketir, faturalar kendi vadesiyle ayrı kalır; (3) açık borç ≤ kart: M1e aynen (hepsi, S2 sırası; karar (4) küçülme). SUS: elle borçlar toplamı kart tutarından az (s51'in eski hâli — KULLANICIYA SORULMALI 1), elle borç dışında fatura olmayan başka borç kalemi (açılış, karşılıksız evrak, ödeme, devir kalemi) ya da karta eşit birden çok elle kalem (S120 (d) — KULLANICIYA SORULMALI 2). s51 S120 (a) düzenine çevrilir (BY1 70.000) | s51, birim | B127 |

### KULLANICIYA SORULMALI / KÂHİN SUSUYOR (kodlanmadı; SORU DÜZENİ 06.11 09:01: uç durumda üçüncü seçenek)
1. **S120 — kart tutarı elle borçların toplamından büyük (Ü21; UÇ DEĞİL — s51'in eski hâli):** C1: F1 50.000 (fatura, vade 10.02), BY1 30.000 (Borç Yaz, vade 15.03); 01.02'de Mevcut Borç kartı 60.000 (taksitler 01.03
   ve 01.04, 30.000'er). (a) Elle borçlar önce, eksik kısım faturalardan vadesi ilk gelenden: kart BY1 30.000 + F1'in 30.000'i; açık F1 20.000 (vade 10.02) → 16.02'de gecikmiş 20.000, 02.03'te 50.000 (F1 20.000 +
   ilk taksit). (b) Kart elle borçların toplamına küçülür (karar (4) "kart alttaki borçtan büyük kalmaz"): kart 30.000 (fark en erken taksitten düşer → ilk taksit 0, ikinci 30.000); F1 50.000 kendi vadesiyle →
   16.02'de gecikmiş 50.000, 02.03'te 50.000. Bakiye her iki okumada 80.000; değişen: hangi kalemin hangi vadeyle geciktiği (16.02'de 20.000 ↔ 50.000) ve kartın kalanı. Öneri (a) (S120'nin "ELLE borçları içine alır" sözü eksik kalan kısmı
   söylemiyor; kart tutarı kullanıcının girdiği tutar — yaygın programlarda nasıl: doğrulanmış dayanak yok). C: uç durum böyle kalsın (BİLİNEN SINIR; kâhin susar).
2. **S120 — "elle borç" kapsamı ve karta eşit birden çok kalem (Ü21; UÇ):** kart açıldığında carinin açık borcunda Borç Yaz dışında fatura olmayan kalem (cari açılış bakiyesi, karşılıksız çek borcu, müşteriye ödeme,
   devir açık kalemi) varsa ya da karta eşit birden çok elle kalem varsa. (a) Fatura olmayan her borç kalemi "elle" sayılır; eşitlerden en eskisi (S110). (b) Yalnız Borç Yaz elle sayılır; öbürleri fatura gibi
   kendi vadesiyle kalır. Bakiye aynı; gecikmiş dağılımı değişir. Öneri (a). C: uç durum böyle kalsın (BİLİNEN SINIR; kâhin susar).
3. **S192 — tek kuyruk kalem raporlarında da mı (Ü14; UÇ DEĞİL — şüpheli kaydından sonra Normal Cari tahsilat alan her caride):** s42: F1 100.000 (vade 10.02), F2 50.000 (vade 20.03), şüpheliye alma 120.000
   (01.04), 10.04'te 30.000 Normal Cari, 01.05'te Şüpheliden Çıkar. (a) Kalem raporları da tek kuyruk: 01.05'te açık F1 70.000 + F2 50.000 (ödeme en eski faturaya). (b) Kalem raporları M13 (şüpheliye alınan
   kalemler ayrı kuyrukta; Normal Cari CH'deki F2'yi kapatır): açık F1 100.000 + F2 20.000. Toplam borç ve bakiye 120.000 (aynı); değişen: fatura başına kalan, gecikmiş kalem dağılımı (vadeler farklıysa gecikmiş
   tutar ve hatırlatma da). Öneri (a) (S192 = A kararın örneğini "tek kuyruk" diye adlandırıyor; ekran görünümü tek kaynaktan). Kâhin o zamana kadar iki görünümün kalem başına ayrıştığı carinin kalem
   raporlarında susar (`susmalar`).
4. **S192 (i) — şüpheliye almadan sonra kesilen, vadesi şüpheli kalemden önce gelen fatura (Ü13; UÇ DEĞİL — rastgele tohumlarda da var):** F1 1.000 (vade 30.06) → şüpheliye alma 1.000 (01.02) → F2 500 (10.02,
   vade 01.03) → F2'ye bağlı 300 nakit (15.02). (a) Tek kuyrukta şüpheli tutar vade sırasıyla dağılır (S2 — F2 önce): F2'nin payı 300 → 128 700, 120 500. (b) Belge sırasıyla (eskiden yeniye — F1 önce): F2'nin
   payı 0 → 128 1.000, 120 200. İkisinde kabul, bakiye 1.200; değişen 120 / 128 ayrımı (karşılık çözülmesi ve gecikmiş de). Öneri (a) (kuyruğun her yerde kullandığı sıra S2 — TBK 102). C: uç durum böyle kalsın.
5. **S192 (ii) / (iii) — Şüpheliden Çıkar'dan dönen fatura ve şüpheli açıkken açılan taksit kartı (Ü13; UÇ):** s68 C2: F6 6.000, F7 3.000, F8 2.000 → üç şüpheli kaydı (SC 6.000, SD 3.000, SG 2.000) → SD
   Şüpheliden Çıkar (10.04) → F7'ye bağlı 3.000 çek (20.04). (a) Dönen tutar kaydın KENDİ kalemleridir (M13 gibi — F7 şüpheli dışında): F7'nin payı 0 → 3.000 120'ye. (b) Tek kuyrukta dönen tutar en yeni
   kalemden çıkar: F7'nin payı 2.000 → 128'den 2.000, 120'ye 1.000. Kabul ikisinde; bakiye aynı; değişen 120 / 128 ayrımı. Taksit kartında aynı soru: şüpheli açıkken açılan kartın tükettiği kalem şüpheli payını
   taşır mı. Öneri (a) (kitap M13 / J-06 "kalemleri kendi vadeleriyle döndürür"). C: uç durum böyle kalsın (BİLİNEN SINIR; kâhin susar).
6. Sürer (yinelenmez): bakım 12'nin KS 1 (K-15 iki okuma), KS 4 (gün ↔ toplam ölçü), KS 6 (S181 ↔ S159); bakım 11'in KS 1 / 2'si ve öncesi aynen.
- BAŞ MİMAR değerlendirir (kâhin yorumu, kodlandı): Ü4 (F-08'in eski yönü A 191 — KG-8 B'nin aynası; KG-3'ün eski alt hesabı 602.90 — G-8), Ü5 (geçiş günü = ilk 2.4.9 kilidi; listedeki yeri güncelleme anı),
  Ü6 (güncelleme öncesi mahsup eski yönle türetilmiş tutar), Ü8 (dönem sınırı RED `KDV_INDIRIM_DONEMI`), Ü11 (silinen hesap = Silinenler'deki açılış), Ü13 (S192'nin üç SUS ölçüsü), Ü17 (s93 SUS — hizalama
  yerine), Ü18 (P1-b'nin "varsa"sı), Ü20 (S155'in öbür kayıt türlerinde SUS koruması).

### Yorumun kod sırasında düzeltilen / netleşen yerleri (yorum commit'inden SONRA — açıkça)
- **Ü16 (S198) × s62:** s62 (bakım 2, EK-2 36) 127'nin ters bakiye sınıflamasını Açılış Eşleştirme'yle (127.K1 / 127.K2) kuruyordu — S198 = A tam olarak bunu yasaklıyor (sürücünün sorusu bu
  senaryodan doğmuştu). s62 artık o eşleştirmenin RED'ini (`ESLESTIRME_HESAP`, hiçbir satırı yazılmaz) ve yalnız 500'lü eşleştirmeyi denetler; EK-2 36'nın 127 brüt sınıflaması (alacaklı 127
  Pasif III.D, kart bazında brüt) dişini birim testte deftere ELLE konan fişle korur (`test_EK2_36_127_ters_bakiye_brut`; carisiz Excel kartı dilde yok — DENENMEYEN).
- **Ü13 (iii):** "şüpheli açıkken açılan taksit kartı" yalnız alttaki kalemi TÜKETEN kart (fatura / Mevcut Borç) — Yeni Borç kartı tek kuyrukta yeni borç kalemidir, kuyruk iyi tanımlı (SUS gerekmez).
- **Ü13 (i) ölçüsü kod sırasında sınandı:** rastgele-1 (C4 P308 / P386) ve rastgele-2 (C3 P253) bakım 12'de "vade sırası" türü diye `susmalar`'daydı; şüpheli tutar belge sırasıyla da dağıtılınca
  bağlı faturanın payı AYNI çıkıyor (iki okuma aynı sonuç) → tek kuyruk payı benimsendi (S192 = A). Atıf `kahinmuh13-arac/g3-atif.py`: S192 benimsemesi kapatılınca üç tohumun çıktısı eski
  beklenenle (`susmalar` hariç) AYNI — rastgele farkların tamamı bu maddeden.
- **Ü14:** kalem raporu susmasının kapsamı `gecikmis`, `gecikmis_tumu`, `hatirlatma`, `acik_kalemler`, `acik_faturalar` (kalem / vade dağılımına bakan raporlar); `supheli_kayitlari` (kayıt başına
  kalan — defterin 128'iyle aynı kaynak) GİRMEZ. Ölçü: kalem başına (CH kalanı, şüpheli kalanı) çifti tek kuyrukta (açık şüpheli tutar S2 sırasıyla en eski kalemlerden) ile M13'te ayrışıyor mu.
- **Ü21:** S110 / S120 seçimi yalnız kâhinin kuyruğunda (M13); tek kuyruk görünümünde (yalnız ölçü) kart M1e ile tüketir — iki görünüm ayrışırsa Ü13 (iii) zaten susturur.
- **Ü20 koruması tembel:** koruma yalnız Şüpheliye Al kaydı olan caride türetmeyi tetikler (ilk denemede her carili kayıtta türetme yapılıyordu — açılışı sonradan girilen hesapsız hareketlerde
  S179 susması erken tetiklendi; s11, s37, `test_K02_K14_K07`); anlam aynı.
- **Defter g10:** Mayıs'taki I5 (geçiş öncesi, mahsupsuz ay) kâhin değiştikten SONRA eklendi — ilk öz test koşusunda mutant 42 (geçiş günü yok sayılır) YAKALANMADI (g10'un geçiş öncesi iadeleri
  Mart'ın göç öncesi mahsubuyla zaten eski yöndeydi; B-8'in tek başına dişi yoktu). Elle değerler eklenen iki olayın elle hesabı (KARARLAR bakım 4); kâhin çıktısıyla ilk koşuda tuttu.
- **Mutasyon koşusundan sonra (aab20223):** ilk tam mutasyon koşusunda (UTC, 9480a5d2) 317 mutanttan üçü SAĞ KALDI — hepsi bu bakımın değişikliklerinin dişi aldığı eski kurallar: B50b (S25 (a)
  sınırı — yeni planın "M13 kayıt payını aşan kısım" satırı kalan tutardan hesaplandığı için mutantı örtüyordu; kısım artık M13 ölçümünden BAĞIMSIZ hesaplanır, mutantsız davranış eşdeğer — bütün elle
  değerler ve beklenen dosyaları bayt bayt aynı), B91b (fişten sonra kalan alt defter farkının raporlanması — dişi s93'teydi; `test_B14_…`'ya elle donmuş farkla Kasa açılışı 500 + bağlı çek 120 eklendi:
  fiş yalnız 500 / 519'u düzeltir, 120 / 128 farkı raporda kalır), B115 (S168 kabul / ret susması — dişi kararın örneğindeydi, o artık değer; `test_A5_S192_ozel_durumlar_susar`'a Ü13 (i) sınıfında kabul /
  ret ayrışan durum eklendi). Değerler mutasyon yüzünden DEĞİŞMEDİ (yalnız test eklendi).

### Önceki beklentilerle çelişen yerler (eski → yeni, nedeni; G3 — `docs/kanit/2026-11-19/kahinmuh13-muh-g3-*`, betiği `kahinmuh13-arac/g3-muh.py`, atıf `g3-atif.py`)
- Karşılaştırma: eski kâhinin (bakım 12, `kahin-muh13-taban` = b9ba393e kopyası) `senaryolar/` ↔ yeni kâhininki, anahtar anahtar; BEKLENMEYEN 0 (sınıflar aşağıda; her sınıf bir girdi maddesi).
- **A5 (Ü12, Ü13) — `rastgele-1` / `rastgele-2` 192 anahtar:** bakım 12'nin S168 `susmalar` kayıtları kalktı (tek kuyruk payı benimsendi); rastgele-1'de C4'ün arşiv yılı bağlı tahsilatları 128'den daha
  çok düşer → C4'ün 128 / 129 kalanı arşivde kapanır, karşılık çözülmesi (644) yeni yıldan arşiv yılına geçer: arşiv Dönem Net Kârı +100.659, yeni yıl 644 −100.659, 120|C4 / 128|C4 ayrımı, devir
  açılışı ve ekstre aynı tutarla; carinin toplamı değişmez. rastgele-2'de C3'ün 120 / 128 ayrımı. rastgele-3 değişmedi. **SUS'tan çıkan:** bakım 12'de sürücünün karşılaştırmadığı rastgele-1 C4 ve
  rastgele-2 C3'ün 120 / 128 ayrımı, 128 / 129 kalanları, karşılık çözülmesi, gecikmiş / şüpheli raporları — artık karşılaştırılır (madde A5).
- **A5 / A7 s42 (Ü14) — 61 anahtar, yalnız `susmalar` (yeni S192 kayıtları):** s42 C1 (`g2`, `h2`, `g3`, `acik`, `h3`), s81 C3 (`g3`, `g3b`, `hat`). **SUS'a dönen anahtarlar (elle değer kâhinin M13
  değeri olarak KALDI; sürücü karşılaştırmaz):** s42 — `g2/*`, `h2/*`'nin C1 kısmı, `g3/*`, `acik/*`, `h3/*`'ün C1 kısmı; s81 — `g3/*`, `g3b/*`, `hat/*`'ın C3 kısmı. Toplamlar (carinin 120 + 128'i) karşılaştırılır.
- **A6 (Ü15, S197 = B) — s111, 43 anahtar:** `fark3` {} → {500: 70000, 602.90: −70000}; yeni `fark4` {}; `redler` [KURAL_FARKI_YOK, KURAL_FARKI_YOK] → [KURAL_FARKI_YOK]; 2027 mizanında 500 bakiye
  −70000 → 0 (borç 0 → 70000), 671 bakiye 0 → −70000 (yeni fiş 01.01.2027 B 500 / A 671), toplamlar. Senaryo dosyasında yeni `fark4` raporu ve açıklama.
- **A6 (Ü16, S198 = A) — s62, 32 anahtar:** eşleştirme RED; bilanço I.C 8000 / III.D 5000 / V.A 103000 / toplam 108000 → yalnız I.A 100000 = V.A 100000; senaryoya ikinci (500'lü) eşleştirme.
  **SUS'a dönen (DENENMEYEN):** 127'nin eşleştirmeyle kurulan ters bakiye anahtarları (`bil/detay/III.D/127.K1`, `bil/detay/I.C/127.K2`) — dişi birim testte.
- **A7 s108 (Ü20) — 107 anahtar:** PKT RED; `mz0` 120|C3 −50 → 200, 102.B1 1000 → 750; `mza` 102.B1 1000 → 750; `mzc` 120|C3 200 → 500, 102.B1 1300 → 1000; `mz1` 102.B1 1550 → 1300; `mz2` 120|C3 −50 → 200,
  102.B1 1550 → 1300; `mz3` 120|C3 0 → 250, 102.B1 1500 → 1250; `g3/gecikmis` 0 → 250, `ak3` [] → [taksit TK3 250]; redler sayısı aynı (3; PT'nin ileri reddi kalktı, PKT'nin reddi geldi). **SUS'tan çıkan:** yok;
  **kalkan alt durum:** S85'in "ileri tarih reddi" (bu kuralla kurulamaz).
- **A7 s51 (Ü21, S120 = A) — 44 anahtar:** senaryoda BY1 30000 → 70000; `g1` 30000 → 80000, `g2` 50000 → 90000, `g3` 50000 → 90000 (detay satırları), `acik` [] → [F1 50000]. **SUS'a dönen:** s51'in eski
  hâli (elle borçlar kart tutarından az) — KULLANICIYA SORULMALI 1.
- **A7 s78 (Ü18, P1-b) — 317 anahtar:** senaryoya altı olay (kart ödemesi + havale tahsilatı, üç müşteri); 309.KK1 −27000 → −27300, 102.B1 0 → 300, `mod0531` kart 27000 → 27300, banka 300; 120'lerin
  borç / alacak sütunları +100'er (bakiye aynı); senaryo dosyasında olay sıra numaraları kaydı (271 anahtar). Şüpheli dağılımı, 128 / 120 bakiyeleri, gecikmiş, hatırlatma AYNEN.
- **A7 s104 (Ü19) — yalnız senaryo dosyası, 18 anahtar:** P2 F2'nin ardına, F2 / KA `yedekten`; beklenen dosyası bayt bayt AYNI.
- **A7 s93 (Ü17):** senaryo ve beklenen dosyası KALKTI. **SUS'a dönen:** s93'ün bütün anahtarları (fark0 / fark1 / redler / mz / bil) — 2.4.9 donmuş dönemde S14 adayı.
- **YENİ:** s114–s117 (senaryo + beklenen).
- Birim testlerde değişen beklentiler: `test_S39_kart_iade_s25_ile_ayni` (P1-b — önceden kart ödemesi; 309.KK1 1000 → 900), `test_S179_silinmis_acilis_susar` (S190: susma yerine Hesabı Atanmamış / 519
  değeri), `test_S181_S168_bagli_tahsilat` (S192: kararın örneği susma yerine KABUL 128 700 / 120 100), `test_B14_yalniz_alt_defter_red_ve_kesisen_susar` (Ü17: elle donmuş farkla; S14 adayı → susar).

### Elle beklenenlerin yazılış sırası (bakım 13)
- 0fe7bdd9: yorum Ü1–Ü21 + KULLANICIYA SORULMALI 1–5 (+ defter KARARLAR bakım 4 D11 / D11′ / D12) — kod, senaryo ve testten önce, AYRI commit (ders 40).
- d8f3d3cc: s114–s117, s51 / s78 / s104 / s108 / s111 elle değerleri, s93'ün kaldırılması, `Bakim13` birim testleri ve değişen bakım 12 testleri — model DEĞİŞTİRİLMEDEN ÖNCE. Eski kâhinle
  212 testten 20 kırmızı, hepsi beklenen nedenle (S190 susması, S168 susması, KDV_INDIRIM_DONEMI yok, Ş5 aynı gün susması, S192 kalem susması yok, 127 kabul, P1-b yok, S120 yok (eski: F 600 + X 300 tüketilir),
  S155 kart sınırı yok, s93 / B14 susması yok, s108 120|C3 −50, s111 fark3 {}, s114 I1 191 ≠ 391, s115 red yok, s116 / s117 bakım 12 susmaları, s51 g1 30000; `Dosyalar` ve `test_EK2_4_1` bütün elle
  senaryoları koşar → s116 / s117 susmaları). s78 ve s104 eski kâhinde YEŞİL (kural değişmedi — Ü18 / Ü19 senaryo düzeltmesi). `test_A1_iade_kdv_yonu`, `test_A2_kilitsiz_…`, `test_A5_S192_ozel_…`
  eski kâhinde YEŞİL (kâhin bu üç kuralı bakım 1 / 12'den beri böyle kuruyordu — Ü1, Ü5 kilitsiz kol, Ü13; dişleri B117 / B117b, B118 ailesi, B121b mutantları).
- 376709b4: model + mutantlar + `test_EK2_36_127_ters_bakiye_brut` ve s62'nin yeni hâli (yukarıda "kod sırasında") — ilk koşuda yeni ve değişen senaryoların elle değerlerinin HİÇBİRİ değişmedi
  (213 testten yalnız s62, s11, s37, `test_K02_K14_K07` ve `Dosyalar` kırmızıydı: s62 S198'in doğrudan sonucu — senaryo yukarıdaki gibi yeniden kuruldu, elle değerleri elle; öbürleri korumanın erken
  türetmesi — kod düzeltildi, değerler aynı).

### Yeni senaryolar, testler ve mutasyonlar
- Elle senaryolar (4 yeni, 1 kalktı → 117): s114 (A2: göç kilidi 30.06 = geçiş günü; Mart iade / kayıt tahsilatı eski yön, Mart mahsubu güncellemeden önce eski yönle; Temmuz'un güncelleme öncesi mahsubu → I2
  eski yön, ters → yeni yön, yeniden mahsup; Ağustos yeni yön; sonraki 2.5.0 kilidi geçişi değiştirmez; kural farkı yok), s115 (A3: dönem Ocak'a alınmış Aralık alışı, dönem = belge ayı, alt / üst sınır
  RED, sınırda kabul; kilitli Aralık + açık Ocak; 191 her ay sonunda eksi değil), s116 (A4: aynı gün K-15 309; silinen banka açılışı sayılmaz → hesapsız havale 519), s117 (A5: S168 = B'nin örneği çek ve nakit
  → KABUL, 128 700, 120 100).
- Birim (`Bakim13`, 12 test; toplam 213): `test_A1_iade_kdv_yonu`, `test_A2_kilitsiz_ve_250_kilidinde_gecis_yok`, `test_A3_kdv_indirim_donemi_sinirlari`, `test_A4_S189_ayni_gun`,
  `test_A5_S192_ozel_durumlar_susar`, `test_A5_S192_kalem_raporu_susmasi_s42`, `test_A6_S198_127_eslestirme_hedefi_olamaz`, `test_EK2_36_127_ters_bakiye_brut`, `test_A7_s93_2_4_9_S14_susar`,
  `test_A7_P1b_kart_iadesi_kart_odemesi_gerekir`, `test_A7_S155_taksit_tahsilati_ve_oteki_turler`, `test_A7_S120_elle_borclar`.
- Mutantlar: 26 yeni, 2 kalktı → 317. B117 / B117b (KG-8 B / F-08 eski) · B118 (geçiş günü yok), B118b (KG-3 eski yön yok), B118c (kayıt tahsilatı 649.90), B118d (B-6 yok), B118e (ters kaydedilse de
  eski), B118f (güncelleme öncesi yeni yön), B118g (geçiş günü 2.5.0 kilidiyle ilerler) · B119 (dönem yok sayılır), B119b (alt sınır yok), B119c (üst sınır yok) · B120 (S189 B), B120b (S190 B) · B121 (S192 B:
  M13 payı), B121b (özel sınıflar da tek kuyruk), B121c (kalem raporu susması yok) · B122 (S197 A) · B123 (S198 B) · B124 (s93 susması yok) · B125 (P1-b yok) · B126 (S155 kart sınırı yok), B126b (gün ↔ toplam
  susması yok), B126c (koruma yok) · B127 (S120 yok), B127b (S110 yok). KALKAN: B111d (S189 = A ile aynı günün kuralı değişti — tersi B120), B112b (S180 = B okuması S197 = B ile modelin kendisi oldu — tersi
  B122). Metni yeni koda taşınan (anlam aynı): N24, B50, B112, B114c, B115b.

### Sürücü için (programla karşılaştırmadan önce)
- **A3 — `alis_faturasi.indirim_ayi` (YYYY-AA; ALAN DEĞİŞMEDİ, bakım 1'den beri dilde):** programın alış faturasındaki "KDV İndirim Dönemi"; boşsa belge ayı. YENİ: belge ayından önce ya da belgenin yılını izleyen
  yılın Aralık'ından sonra → kâhin RED `KDV_INDIRIM_DONEMI` (kayıt yazılmaz; sürücü programın bu reddini eşler — program kabul ediyorsa fark önce hatadır). Aynı sınır `gelen_smm`, `banka_masraf_faturali`,
  `pos_komisyon_faturasi`'nın `indirim_ayi`'nda da. KDV Özeti raporu kâhinde yok.
- **A2 — kural geçiş günü:** kâhinde güncelleme anı = `donem_kilitle {kural: "2.4.9"}` olayı (göç); geçiş günü = onun tarihi. Sürücü bunu v2.4.9'un gerçek koduyla üretilmiş veri + o kilit + güncellemeyle kurar
  (ders 17). Olaydan ÖNCEKİ `kdv_mahsup` = güncellemeden önce (v2.4.9'da) yazılmış mahsup. Göçten önceki raporlar senaryolarda yok. KG-3'ün eski hesabı **602.90** (kâhin; karar "602'de" — program 602 ana
  hesapta tutuyorsa fark yalnız alt hesapta). Göçsüz senaryolarda geçiş yok (bütün kayıtlar yeni yön).
- **A5 — `susmalar`:** S168 kayıtları artık yalnız Ü13 sınıflarında (vade ↔ belge sırası farklı pay, Şüpheliden Çıkar, tüketen kart); YENİ kayıt türü `{kural: "S192", rapor, cari, tarih, dosya}` — o
  carinin o RAPORU (kalem / vade dağılımı) karşılaştırılmaz, toplamlar karşılaştırılır. Bakım 12'nin rastgele-1 C4 / rastgele-2 C3 susmaları KALKTI (artık karşılaştırılır).
- **A6:** `fis_ters` ile ters kaydedilen Kural Farkı Düzeltme Fişi farkı yeniden açar (s111 `fark3`, ikinci fiş 01.01.2027 671'e). 127 eşleştirmede RED (s62).
- **A7:** s93 kalktı (2.4.9 S14 — kâhin susar). s78: müşteriye Kredi Kartına İade'den önce kart ödemesi (P1-b). s104: olay sırası ve `yedekten` (F2, P2, KA aynı yedekten). s108: PKT RED. s51: BY1 70000.
- Değişmedi: öbür bütün olay alanları ve çıktı anahtarları.

### DENENMEYEN (bu bakım)
- Programla karşılaştırma (sürücü güncellemesi ana oturumun işi).
- A2: KG-2 / KG-24 / .90 alt hesaplarının 2.4.9 farkı (kâhinin kaynaklarında 2.4.9 davranışı yok — Ü7); kilitsiz güncellemede B-6 (muhasebe kâhininde güncelleme anı yalnız 2.4.9 kilidiyle kurulur;
  defter kâhininde g11 kurar); kilidin açılıp kapanması (dil kilit geri almaz); Devri Yenile / devirle birlikte geçiş; düzeltmeyle (Faturayı Düzenle) iade tarihinin geçiş gününün öbür yanına alınması (kilitli
  taraf zaten reddedilir).
- A3: KDV Özeti (B-11 ve gün yorumu); Faturayı Düzenle ile dönemin değiştirilmesi; kilitli Aralık'a geç gelen fatura (KILITLI_DONEM — Devri Yenile yolu s28'de).
- A4: K-14'ün aynı gün kolu yalnız susma (Hesabı Atanmamış — kitapta hesap yok).
- A5: S192'nin özel sınıfları (KULLANICIYA SORULMALI 4, 5) ve kalem raporları (3) — SUS.
- A6: carisiz Excel kartı (127) — dilde yok.
- A7: S155'in öbür kayıt türleri (yalnız SUS koruması); s93'ün 2.4.9 S14'ü (SUS; BAŞ MİMAR için hizalama yolu Ü17'de); 2.4.9'un S53 Defter Mutabakatı bilgisinde S14 türetmesi (kâhin hâlâ plan metniyle —
  susmaz; bilgi amaçlı satır).
- Dinî bayram tarihleri (Z12 aynen).

### Kanıt (`docs/kanit/2026-11-19/kahinmuh13-*`; ölçülen commit aab20223, kirli 0 — "+1 izlenmeyen" çalışma ağacındaki `node_modules` bağlantısı; koşu betiği `kahinmuh13-arac/kos.sh`, çıktılar `kahinmuh13-kos-utc.txt` / `-ist.txt` / `-ist-mutasyon.txt`)
- `kahinmuh13-muh-test-utc / -ist`: 213/213 (iki saat diliminde, çıkış 0).
- `kahinmuh13-muh-mutasyon-utc / -ist`: 317/317 öldü (çıkış 0; `flock -s` ölçüm kilidi — iki koşu da başka bir işin özel kilidini bekledi; ist mutasyonu kos.sh'nin arka plan süre sınırı yüzünden ayrı koşuldu:
  `kahinmuh13-kos-ist-mutasyon.txt`). İlk tam koşu (9480a5d2, UTC) 314/317 — sağ kalan B50b / B91b / B115 (`kahinmuh13-ilk-kos/`; düzeltme yukarıda "Mutasyon koşusundan sonra").
- `kahinmuh13-muh-eski-kirmizi-*`: eski kâhin (b9ba393e kopyası) + yeni `senaryolar_elle.py` / `test_model.py`: 213 testten 21 kırmızı (d8f3d3cc'deki 20 + s62'nin S198 hâli), hepsi beklenen nedenle
  (yukarıdaki yazılış sırası; iletiler günlükte).
- `kahinmuh13-muh-g3-*`: 61.837/61.837, BEKLENMEYEN 0 (sınıflar: A5-S192-pay 192, A5-S192-susma 61, A6-S197 43, A6-S198 32, A7-s104-sira 18, A7-s108-S155 107, A7-s51-S120 44, A7-s78-P1b 317,
  A7-s93-KALKTI 2, YENI 8); döküm `kahinmuh13-muh-g3-dokum-*.json` iki saat diliminde bayt bayt aynı. `kahinmuh13-muh-g3-atif-*`: 3/3 (rastgele farkların tamamı S192 benimsemesinden).
- Defter kâhini (KARARLAR bakım 4): `kahinmuh13-defter-oz-*` 263/263, `kahinmuh13-defter-eski-kirmizi-*` 257'den 18 kırmızı (yalnız 191 / 391), `kahinmuh13-defter-g3-*` 1.040/1.040.
- UTC ve Europe/Istanbul özet satırları aynı.

## Kâhin bakımı 14 (20.11.2026; kodu görmeyen ajan; TOPLU KÂHİN BAKIMI — Ç7b paketinin son kâhin bakımı: S200 (S120'nin ölçüsü), S210 / S211 (Mevcut Borç kartının içine aldığı faturanın iptali), S213 (Açık Faturalar ↔ şüpheli), S188 / S191 / S193 (uç durumlar — SUS), S205 / S220 (Kartı Kapat 'Borçta Kalsın'), S219 / S221 / S222 (Excel kartı ↔ aynı adlı kişi); cari kâhini bakımı 22 ile aynı bakım)

### Kaynaklar ve bağımsızlık
- Tek karar kaynağı: ana oturumun girdi dosyası `scratchpad/kahin-toplu14-kararlar.md` (A1–A6 bu kâhin, B1–B2 cari kâhini). OKUMA KURALI uygulandı: soru metinlerindeki "program bugün", "koşuldu", "tur …", "test",
  "mutant", "kod değişmez", "kodlanan" sözleri ve oradaki program gözlemleri (ör. S213'teki "göstersin (program bugün)", S219'daki "v2.4.9'da da aynı", S220'deki "ajan uyguladı") KURAL KAYNAĞI SAYILMADI; kural
  yalnız KARAR satırları (seçilen seçeneğin metni ve kararın kendi örneği) ve girdinin KAPSAM satırlarıdır. Kararın söylemediği alt durumda kâhin SUSAR ve soru aşağıda "KULLANICIYA SORULMALI"dadır (ders 40, 43).
  Kullanıcının 20.11 09:00 kuralı (2.5.1'e bırak) uygulandı: kâhin iç düzeni (bakiyeyi / sayıları değiştirmeyen) bu bakımda kovalanmaz — "SONRAKİ SÜRÜME (2.5.1)" ajan raporunda.
- Okunan: `CLAUDE.md` (oturum bağlamında), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (tamamı), girdi dosyası (tamamı), bu README'nin satır 1–247 ve bakım 12 + 13 bölümleri (tamamı), aramayla Kartı Kapat / KG-23 /
  M1d / S15 / R4 / R6 / R9 / Y8 / Y9 / `acik_faturalar` / `taksit_excel` satırları ve bakım 2'nin R1–R21 tablosu. Kâhin kaynakları: `model.py`, `senaryolar_elle.py`, `test_model.py`, `mutasyon.py` ilgili
  bölümleri (satır aralıkları ajan raporunda). Kural kitabı bu bakımda AÇILMADI (girdinin kararları kitap satırı gerektirmedi; M1d / M1e kitap okumaları README'de zaten yazılı). Cari kâhininin
  `KARARLAR.md` §33'ü (bu toplu bakımın öbür yarısı; muhasebe kurallarına kaynak SAYILMADI — yalnız S206'nın cari kâhinindeki karşılığını görmek için). `server/`, `client/`, `bulut/`, `packaging/`,
  `tools/` (yalnız `node tools/kanit.mjs kos` ÇALIŞTIRILDI), `docs/devir/**`, `docs/2.5.0-IS-LISTESI*.md`, `docs/erp/**`, sürücü klasörü ve öbür `test/` klasörleri, başka ajanların `docs/kanit/**` dosyaları,
  depo geçmişi / farkı OKUNMADI; program çalıştırılmadı.

### Karar metinleri (girdiden; etiketleri AYNEN — tam metin girdide)
- **A1 — S200 = A (KULLANICI KURALIYLA ÖNERİ UYGULANDI 19.11 20:51):** "örnek F1 50.000 + elle borç BY1 30.000, taksit kartı 60.000. A: önce elle borçlar, eksik kısım faturalardan (16.02'de gecikmiş 20.000)" ·
  "kart tutarı kullanıcının girdiği tutar olarak kalır (B kartı sessizce değiştirirdi)". S120 = A (KULLANICI KARARI 11.11 06:35): "kart yalnız ELLE borçları eskiden yeniye içine alır, faturalar kendi vadesiyle ayrı kalır".
- **A2 — S210 = A (KULLANICI KURALIYLA ÖNERİ UYGULANDI 19.11 23:18):** "elle Borç 400 + fatura 500 → kart 900 → Taksit Tahsilatı 300 → fatura iptal (bakiye iki okumada 100). A: kart kapanır — elle borç kendi
  vadesiyle carinin kuyruğuna döner, 300 avans olur (Kalan 100, gecikmiş 100)" · "S206 = A'nın 'kart kapanır' kuralının harfi (kartın kaç kalem içerdiğini ayırmıyor)". **S211 = A (aynı):** "fatura 900 → kart
  900 → fatura iptal (bakiye 0). A: kart kapanır" · "S206'nın gerekçesi ('B kullanıcıyı borçsuz ama açık bir kartla bırakır') aynen".
- **A3 — S213 = B (KULLANICI KURALIYLA ÖNERİ UYGULANDI 19.11 23:50):** "B: göstersin …, şüpheli olduğu ayrıca belirtilir" · "fatura hâlâ ödenmemiş; tahsilat takibi için listede kalmalı" · KAPSAM: "şüpheliye
  alınmış fatura açık fatura görünümünde KALIR (kalanıyla); kâhinin dilinde satır için 'Şüpheli' işareti yoksa yalnız listeleme kuralı".
- **A4 — S188 = C, S191 = C, S193 = C (KULLANICI KURALIYLA ÖNERİ UYGULANDI 14.11 13:12):** üçü "uç durum böyle kalsın (BİLİNEN SINIR; kâhin … susar)".
- **A5 — S205 = A (KULLANICI KURALIYLA ÖNERİ UYGULANDI 19.11 22:31):** "kalan 600'ün tamamı 11.04'ten gecikmiş" ("ertesi günden gecikmiş, hatırlatma gider"). **S220 = A (KULLANICI 20.11 13:39 "önerilerini
  uygula"):** "kalemin kendi vadesi ile kapanış gününden ERKEN olanı — önceden gecikmiş kalem kendi vadesinde kalır, kapanış günü gecikmiş 0'a inmez, gecikme yaşı küçülmez". KAPSAM: "vadesi gelmemiş kalemler
  kapanış gününe çekilir (kapanışın ertesi gününden gecikmiş — S205)".
- **A6 — S219 = A (SON KARAR, KULLANICI 20.11 11:29 "a tamam"), S221 = A, S222 = A (KULLANICI 20.11 14:47 "önerilerini yap"):** Excel'den taksit kartı yüklemede "kartı zaten var" yalnız AYNI KİŞİNİN açık kartı
  (aynı ad + aynı telefon; telefonsuzsa aynı ad + aynı grup, tek eşleşme); kişi kesin seçilemiyorsa satır atlanır, neden yazılır; S221 telefonsuz satır + aynı grupta tek telefonsuz aynı adlı cari (kartı yok) →
  kart o cariye; S222 telefonlu satır + aynı adlı telefonsuz carinin açık kartı → satır atlanır.

### Kural başına yorum (önce yorum, sonra kod — ders 40)
| # | Karar | Kâhin yorumu | Senaryo / test | Mutant |
|---|---|---|---|---|
| İ1 | A1 — S200 = A | **Bakım 13'te bu alan KURULMAMIŞTI** (README bakım 13 Ü21 + KULLANICIYA SORULMALI 1: "elle borçlar kart tutarından az" → kâhin SUSUYORDU; kararın "Kâhin bakım 13'te A ile kuruldu" sözü kâhinin kendi belgesine göre doğru DEĞİL — soru bakım 13'te soruldu, kural kurulmadı). Şimdi KURULUR: Mevcut Borç kartı (`taksit_karti {kaynak: mevcut_borc}`) açıldığı anda carinin açık borcu kart tutarından FAZLA, karta eşit tek elle borç yok (S110) ve elle borçların (Borç Yaz — C-01) toplamı kart tutarından AZ ise kart ÖNCE bütün elle borçları eskiden yeniye (belge tarihi → giriş sırası; Ü21 aynen) tüketir, EKSİK kalan kısmı faturalardan tüketir. Faturaların kendi aralarındaki sırası kararda yazılı değil → kitabın Mevcut Borç kuralı (EK-1 M1e: "Carinin Mevcut Borcu → açık borçlar S2 sırasıyla") ile: vadesi ilk gelen → belge tarihi → giriş sırası (kâhin yorumu; BAŞ MİMAR değerlendirir — M1e yazılı kural, kural uydurulmadı). Kart tutarı DEĞİŞMEZ (kararın sözü "kart tutarı kullanıcının girdiği tutar olarak kalır"). Kararın örneği: F1 50.000 (vade 10.02) + BY1 30.000, 01.02'de kart 60.000 → kart BY1 30.000 + F1'in 30.000'i; F1'in kuyruktaki açık kalanı 20.000 (vade 10.02) → 16.02'de gecikmiş 20.000 (kararın sayısı). **Fatura başına kalan (`acik_faturalar`):** kâhinin fatura görünümü bakım 2'den beri kartın tükettiği kısmı faturanın kapanmış kısmı sayar (M1e); kararın "16.02'de gecikmiş 20.000" sayısı F1'in açık kalanının 20.000 olmasından başka türlü çıkamaz (F1 dışında açık kalem yok) → `acik_faturalar` F1 20.000 kararın metninden ÇIKAR → DEĞER (SUS değil). Ü21'in öbür SUS'ları AYNEN: karta eşit birden çok elle kalem (S120 (d)) ve açık borçta fatura / Borç Yaz dışında kalem (bakım 13 KULLANICIYA SORULMALI 2) — yinelenmez. **SUS'tan çıkan:** bakım 13'ün "elle borçlar kart tutarından az" susması (s51'in eski hâli sınıfı) | s118, birim | B128, B128b |
| İ2 | A2 — S210 = A | Kâhinin dili kartı ve fatura iptalini TAŞIYOR (`taksit_karti {kaynak: mevcut_borc}`, `iptal {kaynak}`) → kural kurulur. **Bugünkü kâhin (bakım 2 R4 / karar (4) "kartın faturası iptal-silinince kart küçülür"):** Mevcut Borç kartının tükettiği fatura iptal edilince kart alttaki borç kadar KALIR, fark en erken taksitlerden küçülür (s58 C2) — S210'un B'sine yakın okuma. **Yeni (S210 = A):** fatura İPTAL edildiğinde, iptalden önceki dosyada o faturanın (herhangi bir kısmını) tüketmiş her Mevcut Borç kartı **KAPANIR** — kart hiçbir kalemi tüketmemiş sayılır, taksitleri kuyruktan kalkar (kart kapalı, taksitsiz; `kartlar` raporu S15'in düzeniyle `{kapali: true, taksitler: []}` — bakım 4 Y9), kartın tükettiği öbür kalemler (elle borç) KENDİ vade / belge / sırasıyla carinin kuyruğuna döner, kartın Taksit Tahsilatları (`tahsilat {taksit_karti}`) hedefsiz kalır → bağsız alacak, TYK'da KENDİ TARİHİNDE dağılır (S15 / Y8 düzeni; "300 avans olur"). Defter DEĞİŞMEZ (Mevcut Borç kartı maddesiz; iptal edilen fatura ETKİSİZ; tahsilat B 100 / A 120 aynen) → yalnız kuyruk (gecikmiş, açık kalemler, hatırlatma, kartlar raporu) değişir. Kararın örneği: BY 400 (01.03) + F 500 (10.03) → kart 900 (15.03) → kart tahsilatı 300 (05.04) → F iptal → bakiye 100, elle borç açık 100 (vade 01.03), gecikmiş 100. "Kart kapanır" kartın kaç kalem içerdiğine bakmaz (kararın gerekçesi) → kart faturanın yalnız bir kısmını tüketmiş olsa da kapanır. Silme bu kararın konusu DEĞİL: Silinenler'e giden faturada karar (4) (R4 küçülme) AYNEN — KULLANICIYA SORULMALI 1. SUS (kararın söylemediği; senaryo hatası): kart iptalden önce Kartı Kapat ile kapatılmış; carinin şüpheli kaydı var (K3 / M13 dağılımının kapanan kartla birlikte yeniden kurulması kararda yok); iptalden SONRA kapanmış karta tahsilat / Kartı Kapat (dil kabul / ret bilmez) — KULLANICIYA SORULMALI 2 | s119 (C1, C3), s58 C2 (G3), birim | B129, B129b |
| İ3 | A2 — S211 = A | Tahsilatsız kartta aynı kural: kart KAPANIR (İ2'nin bütün sonuçları; tahsilat yoksa avans da yok). Bugünkü kâhin (R4): kart borçsuz ama AÇIK kalır (tükettiği faturanın tamamı küçülmeyle 0'a iner — "borçsuz ve ödemesiz açık kart", S211'in B'si). Kararın örneği: F 900 → kart 900 → F iptal → bakiye 0, gecikmiş 0, kart `{kapali: true, taksitler: []}`. Çok kalemli + tahsilatsız kart (s58 C2: F3 4.000 + BY 2.000 → kart 6.000 → F3 iptal) iki kararın kesişimi: ikisi de "kart kapanır" → çelişki yok; BY kendi vadesiyle (belge günü 21.01) kuyruğa döner → 02.03'te gecikmiş 2.000 | s119 (C2), s58 C2, birim | B129 |
| İ4 | A3 — S213 = B | Açık Faturalar (`acik_faturalar`, fatura durumu görünümü — karar (5) R5) şüpheliye alınmış faturayı KALANIYLA gösterir: satır kalanı = faturanın CH kuyruğundaki açık kalanı + şüpheli kuyruğundaki (M13) açık kalanı (şüpheliden düşen tahsilat — K3 / S14 — şüpheli kalanı azaltır; karşılık ayırma kalanı değiştirmez). Bugünkü kâhin: J-01 kalemi CH kuyruğundan TÜKETTİĞİ için şüpheliye alınan kısım listede YOKTU (= S213'ün A'sı) — kural DEĞİŞİR. Kâhinin dilinde satırda "Şüpheli" işareti YOK (`acik_faturalar` satırı {fatura, kalan, vade, tarih}) → yalnız listeleme kuralı; işaret DENENMEYEN + SÜRÜCÜ İÇİN (dil EKLENMEDİ). Satırın vade / tarihi faturanınki (kalemin kendi vadesi; M13 J-06 "kendi vadeleriyle"). SUS: şüpheli kalemin bir kısmı DEĞERSİZ yazılmışsa (J-05) o fatura satırının listede kalıp kalmayacağı kararda yok (S213'ün gerekçesi "hâlâ ödenmemiş; tahsilat takibi" değersiz yazılan alacak için iki okumalı) → o carinin Açık Faturalar raporu `susmalar`'a `{kural: "S213", rapor, cari, tarih, dosya}` (S192 düzeni; sürücü karşılaştırmaz) — KULLANICIYA SORULMALI 3. S192 (Ü14) kalem raporu susması AYNEN | s120, birim | B130, B130b |
| İ5 | A4 — S188 = C | Kâhin ZATEN susuyor (bakım 12 Ş4: K-15 hareketinde bütün kartların en geç açılışı ile hareketin kendi kartının açılışı ayrışınca senaryo hatası — `_s179_sinif`, mutant B111c). Doğrulandı; değişen yok | (birim bakım 12) | (B111c) |
| İ6 | A4 — S191 = C | Kâhin ZATEN susuyor (bakım 12 Ş13 + bakım 13 Ü20: faturaya bağlı tahsilatta ve taksit tahsilatında kaydın günündeki 120 ile S155'in toplam ölçüsü ayrı sonuç verirse senaryo hatası — `_s181_sinir`, mutant B114c / B126b). Doğrulandı; değişen yok | (birim bakım 12 / 13) | (B114c, B126b) |
| İ7 | A4 — S193 = C | Kâhin ZATEN susuyor (bakım 12 Ş15: bağlı tahsilatın payı açık şüphelinin tamamını kapatıp 120'yi eksiye indiriyorsa senaryo hatası — `_s181_sinir`, mutant B114d). Doğrulandı; değişen yok | (birim bakım 12) | (B114d) |
| İ8 | A5 — S205 = A + S220 = A | Kâhinin dili Kartı Kapat'ı (`taksit_kapat`) ve gecikmişi / gecikme yaşını (gecikmiş raporunun `detay` satırları {kalem, vade, kalan}; açık kalemler ve `kartlar` raporunda vade) TAŞIYOR → kural kurulur. **Bugünkü kâhin (bakım 2 R6, EK-1 M1d):** Kartı Kapat kalanı "kapatma tarihli TEK kalem" (vade = kapanış günü) — vadesi zaten geçmiş taksit de kapanış gününe çekiliyordu (kapanış günü gecikmiş 0'a iniyor, gecikme yaşı küçülüyordu) = S220'nin B'si. **Yeni:** kapanıştan ÖNCE vadesi geçmiş (vade < kapanış günü) her açık taksit kalanı KENDİ vadesinde (ve kendi belge / giriş sırasıyla) kart kalanı kalemi olur; vadesi gelmemiş (vade ≥ kapanış günü) kalanlar M1d gibi kapanış tarihli TEK kalem (vade = kapanış günü → ertesi günden gecikmiş — S205). Kapanış günü: gecikmiş = önceden gecikmiş kalemler (0'a inmez); ertesi gün: kalanın tamamı (iki okumada AYNI — kararın sözü). Tutar, bakiye, defter (madde yok), hatırlatma kuralı DEĞİŞMEZ. Eski sürümde kapatılmış kart (`eski: true`) ve donmuş 2.4.9 türetmesi (689) AYNEN. Kartı Kapat'ın kalanına sonradan bağlanan tahsilat kalan kalemlerine S2 sırasıyla (önce önceden gecikmiş olanlar) | s121, s60 (G3), birim | B131, B131b |
| İ9 | A6 — S219 / S221 / S222 | Kâhinin dilinde Excel kartı (`taksit_excel`) CARİSİYLE gelir (`cari` alanı açık kimlik); kişi eşleştirmesi (ad, telefon, grup), "Aynı adla açık kart var" denetimi ve satır atlama dilde YOK → yeni alan / olay EKLENMEDİ: yalnız yorum + DENENMEYEN + SÜRÜCÜ İÇİN (kart açılırsa madde KG-5 A aynen B CH (T − P) / A 519, atlanırsa hiç madde yok — iki durumda da kâhinin bugünkü `taksit_excel` kuralı; sürücü programın atladığı satırı kâhinde olay olarak vermez) | — | — |

### KULLANICIYA SORULMALI / KÂHİN SUSUYOR (kodlanmadı; SORU DÜZENİ 06.11 09:01: uç durumda üçüncü seçenek)
1. **S210 / S211 × fatura SİLME (İ2; UÇ) — kâhin SUSMAZ, karar (4) ile değer yazar:** Mevcut Borç kartının içine aldığı fatura İptal Et yerine Sil ile Silinenler'e gönderilirse (örnek: BY 400 + F 500 → kart 900 → kart
   tahsilatı 300 → F silinir; bakiye iki okumada 100). (a) Karar (4) AYNEN (kâhinin bugünkü kuralı, kartın faturası "iptal-silinince" küçülür): kart 400'e küçülür (en erken taksitlerden), 300 kartta kalır → kart
   kalanı 100, gecikmiş kartın taksit vadesine göre. (b) S210 gibi: kart kapanır, BY kendi vadesiyle döner, 300 avans → BY açık 100, gecikmiş 100. Öneri (b) (faturası kalkan kart için tek kural; kullanıcının iki
   yolu ayırmasına neden yok). C: Uç durum böyle kalsın (BİLİNEN SINIR; kâhin karar (4) ile kalır).
2. **S210 / S211'in sınırı (İ2; UÇ):** (a) kart iptalden ÖNCE Kartı Kapat ile kapatılmışsa (kalan borçta, M1d / S220) faturanın iptali kartın kalanını da kaldırır mı; (b) carinin açık şüpheli kaydı varken kart
   kapanırsa elle borcun şüpheli kuyruğuna (M13) dönüşü kartın taksitleri gibi mi; (c) iptalden SONRA kapanmış karta tahsilat / Kartı Kapat. Kâhin üçünde SUSAR (senaryo hatası). Öneri: (a) kalan kalem de kalkar
   (kart hiç yokmuş gibi — S210'un "elle borç kendi vadesiyle döner"i), (b) şüpheli kuyruğu kartsız dosyadaki gibi yeniden kurulur, (c) reddedilir. C: Uç durum böyle kalsın (BİLİNEN SINIR; kâhin susar).
3. **S213 × Değersiz Alacak (İ4; UÇ):** şüpheliye alınmış faturanın şüpheli kısmı (bir kısmı ya da tamamı) Değersiz yazıldıktan (J-05) sonra Açık Faturalar'da fatura: (a) değersiz yazılan kısım düşer, yalnız
   kalan (varsa) görünür — alacak defterden silindi; (b) değersiz kısım da görünür (fatura hâlâ ödenmemiş). Bakiye ikisinde aynı (değersiz yazılan carinin borcundan düşmüştür). Öneri (a). C: Uç durum böyle kalsın
   (BİLİNEN SINIR; kâhin o carinin Açık Faturalar raporunda susar).
4. Sürer (yinelenmez): bakım 13'ün KS 2 (S120 "elle borç" kapsamı / karta eşit birden çok kalem), KS 3–5 (S192 kalem raporları ve özel sınıflar); bakım 12'nin KS 1 / 4 / 6 artık KULLANICI KARARIYLA BİLİNEN SINIR
   (S188 / S191 / S193 = C — kâhin susar, aynen).
- BAŞ MİMAR değerlendirir (kâhin yorumu, kodlanacak): İ1 (eksik kısmın faturalar arasındaki sırası M1e'nin S2'si; `acik_faturalar` F1 20.000 kararın sayısından), İ2 (içine alma = iptalden önceki dosyada tüketim;
  kısmi tüketim de kapanır; S15'in `kartlar` düzeni; silme karar (4)'te), İ4 (kalan = CH + şüpheli kalan; işaret dilde yok), İ8 (vade < kapanış günü "önceden gecikmiş"; aynı gün vadeli kalem kapanış kalemine).

### Yorumun kod sırasında düzeltilen / netleşen yerleri (yorum commit'inden SONRA — açıkça)
- **İ4 (S213) susmasının ölçüsü:** Değersiz Alacak Yaz (J-05) şüpheli kalemi kalanıyla kapatır — kâhinin kuyruğunda kalem 0'a iner; değersiz yazılan kısım kuyrukta ayrıca İZLENİR (`degersiz` izi; yalnız susma
  denetimi için, sonucu değiştirmez) ve fatura satırı o izi taşıyorsa carinin Açık Faturalar raporu `susmalar`'a yazılır. Okuma aynı.
- **İ2 (S210) "içine alma"nın ölçüsü:** iptalden ÖNCEKİ dosyada carinin kuyruğu kurulur (`kuyruk(c, 9999-12-31)`), faturanın CH kalemini tüketen (`tuketen`) Mevcut Borç kartları kapanır; kapanış iptal anında
  bir kez kaynak üzerinde işaretlenir (`Kaynak.s210`) — sonraki türetmeler (devir, düzeltme kopyaları) aynı işareti taşır. Okuma aynı.
- İlk koşuda (model commit'i) yeni ve değişen senaryoların elle değerlerinin HİÇBİRİ değişmedi (223 testten yalnız `Dosyalar` kırmızıydı — beklenen dosyaları yeniden yazılmadan önce).

### Önceki beklentilerle çelişen yerler (eski → yeni, nedeni; G3 — `docs/kanit/2026-11-20/kahintoplu14-muh-g3-*`, betiği `kahintoplu14-arac/g3-muh.py`)
- Karşılaştırma: eski kâhinin (bakım 13, `kahin-toplu14-taban` kopyası) `senaryolar/` ↔ yeni kâhininki, anahtar anahtar; BEKLENMEYEN 0.
- **A2 (İ2 / İ3, S210 / S211) — s58, 19 anahtar:** C2'nin Mevcut Borç kartı (F3 4.000 + BY 2.000, tahsilatsız) F3'ün iptalinde artık KAPANIR: `g2a/gecikmis` 0 → 2000 (BY, vade 21.01), `g2b/detay` kalemi kart:TK3 (vade 01.04)
  → borc:BY (vade 21.01; tutar aynı 2000), `kt2/TK3` {kapali: false, taksitler [01.04 2000]} → {kapali: true, taksitler: []}; senaryo dosyasında aynı elle değerler + açıklama. Bakiye (`120|C2` 2000) ve defter AYNI.
  **SUS'a dönen anahtar yok; kural değişen alan** (eski beklenti karar (4) R4'ün küçülme okumasıydı — İ2).
- **A1 (İ1, S200):** eski elle / beklenen değerlerin HİÇBİRİ değişmedi (bakım 13'te bu alan SUS'tu — senaryosu yoktu; s51 bakım 13'te karar (a) düzenine çevrilmişti). **SUS'tan çıkan:** "elle borçlar kart tutarından az"
  sınıfı (birim `test_A7_S120_elle_borclar`'ın susan örneği artık değer: açık F 400, kart 500).
- **A3 (İ4, S213), A5 (İ8, S220):** eski beklenenlerde şüpheli caride Açık Faturalar raporu ve önceden gecikmiş taksitli Kartı Kapat YOKTU → değişen anahtar 0 (s60'ın Kartı Kapat'ında önceden gecikmiş taksit yok — aynen).
  Rastgele tohum 1 / 2 / 3 AYNI (üretici bu dört alanı üretmiyor ya da sonucu değişmiyor).
- **A4 (İ5–İ7):** değişen yok. **A6 (İ9):** değişen yok.
- **YENİ:** s118–s121 (senaryo + beklenen).

### Elle beklenenlerin yazılış sırası (bakım 14)
- e75937dc: yorum İ1–İ9 + KULLANICIYA SORULMALI 1–3 — kod, senaryo ve testten önce, AYRI commit (ders 40).
- cccba81f: s118–s121, s58 C2'nin yeni değerleri, `Bakim14` birim testleri (6) ve bakım 13 `test_A7_S120_elle_borclar`'ın susan örneğinin değere çevrilmesi — model DEĞİŞTİRİLMEDEN ÖNCE. Eski kâhinle (bakım 13 kopyası
  + yeni `senaryolar_elle.py` / `test_model.py` / `mutasyon.py`) 223 testten 12 kırmızı, hepsi beklenen nedenle: S120 susması (`test_A7_S120`, `test_S200_…`, s118, `Dosyalar` — "elle borçlar kart tutarından az; kâhin
  susar"), S210 yok (`test_S210_S211_…` [kart:TK 100] ≠ [borc:BY 100]; s119 g1 0 ≠ 10000; s58 g2a 0 ≠ 2000), S210 susmaları yok (`test_S210_sinir_susar` — AssertionError yok), S213 yok (`test_S213_…`, s120 af1a yalnız F2
  30000), S220 yok (`test_S220_…` (0, []); s121 g1a 0 ≠ 30000). `test_S210_silme_karar4_aynen` eski kâhinde YEŞİL (kural değişmedi — karar (4) silmede aynen; KULLANICIYA SORULMALI 1).
- Model commit'i: ilk koşuda elle değerlerin hiçbiri değişmedi (yukarıda).

### Yeni senaryolar, testler ve mutasyonlar
- Elle senaryolar (4 yeni → 121): s118 (A1: kararın örneği C1 — F1 50.000 + BY1 30.000, kart 60.000 → F1 açık 20.000, 16.02'de gecikmiş 20.000, kart tutarı aynen; C3 — eksik kısım faturalar arasında M1e S2 sırasıyla),
  s119 (A2: S210'un örneği C1 — BY 400 + F 500 → kart 900 → tahsilat 300 → F iptal → BY açık 100, gecikmiş 100, kart kapalı; S211'in örneği C2 + sonradan kesilen fatura; C3 çok kalemli tahsilatsız ve faturanın yalnız
  bir kısmını almış kart), s120 (A3: şüpheliye alınan fatura Açık Faturalar'da CH + şüpheli kalanıyla; şüpheliden düşen nakit kalanı azaltır), s121 (A5: S205 kontrolü C2; S220 C1 — kapanış günü gecikmiş 30.000
  (0'a inmez), ertesi gün 60.000, gecikme yaşı / vade 01.04 korunur; kapalı karta sonradan tahsilat önce önceden gecikmiş kaleme).
- Birim (`Bakim14`, 6 test; toplam 223): `test_S200_elle_once_eksik_faturadan`, `test_S210_S211_kart_kapanir`, `test_S210_silme_karar4_aynen`, `test_S210_sinir_susar`, `test_S213_acik_faturalar_supheli_ve_degersiz_susmasi`,
  `test_S220_kismen_odenmis_ve_ayni_gun_vadeli`; değişen: `Bakim13.test_A7_S120_elle_borclar` (susan örnek → değer).
- Mutantlar: 13 yeni → 330. B128 (S200: önce faturalar), B128b (S200 B: kart elle borçlara küçülür), B128c (eksik kısım belge sırasıyla) · B129 (S210 / S211 B: karar (4) küçülme), B129b (S211 yok: yalnız
  tahsilatlı kart kapanır), B129c (kısmi tüketen kart kapanmaz), B129d / B129e / B129f (İ2 susmaları yok) · B130 (S213 A: şüpheli fatura listeden düşer), B130b (değersiz susması yok) · B131 (S220 B: önceden gecikmiş de
  kapanış gününe), B131b (S205 B: vadesi gelmemiş de kendi vadesinde). Metni yeni koda taşınan (anlam aynı): B07, B41, B41c. Kalkan mutant yok.

### Sürücü için (programla karşılaştırmadan önce)
- **A1 — S200 (`taksit_karti {kaynak: mevcut_borc}`; ALAN DEĞİŞMEDİ):** açık borç kart tutarından fazla, karta eşit tek elle borç yok, elle borçlar (Borç Yaz) kart tutarından AZ → kâhin artık DEĞER yazar (önce
  elle borçlar eskiden yeniye, eksik kısım faturalardan vade sırasıyla; kart tutarı aynen). Eskiden bu sınıf senaryo hatasıydı (sürücü kurmuyordu). s118.
- **A2 — S210 / S211 (`iptal {kaynak: <satış faturası>}`; ALAN DEĞİŞMEDİ, SONUCU DEĞİŞTİ):** faturanın herhangi bir kısmını içine almış Mevcut Borç kartı iptalde KAPANIR — `kartlar` raporunda `{kapali: true,
  taksitler: []}`, kartın tükettiği öbür kalemler kendi vadesiyle `acik_kalemler` / `gecikmis`'te, kart tahsilatı bağsız alacak. Silme (`sil`) karar (4) ile AYNEN (küçülme). Kâhinin sustuğu (senaryo hatası): iptalden
  önce Kartı Kapat'lı kart, şüpheli kayıtlı cari, iptalden sonra kapanmış karta tahsilat / Kartı Kapat. s119, s58.
- **A3 — S213 (`rapor {rapor: acik_faturalar}`; ALANIN ANLAMI DEĞİŞTİ):** satır kalanı artık CH kalanı + şüpheli kuyruğundaki kalan (şüpheliye alınmış fatura listede kalır). "Şüpheli" işareti kâhin çıktısında YOK —
  sürücü programın işaretini karşılaştırmaz. YENİ `susmalar` kaydı `{kural: "S213", rapor, cari, tarih, dosya}` (S192 kaydıyla aynı biçim): o carinin o Açık Faturalar raporu karşılaştırılmaz (Değersiz yazılmış
  şüpheli fatura). s120.
- **A5 — S220 (`taksit_kapat`; ALANIN ANLAMI DEĞİŞTİ):** Kartı Kapat'ın kalanı artık tek kalem DEĞİL — kapanıştan önce vadesi geçmiş her taksit kalanı kendi vadesi ve belge tarihiyle (kart tarihi) ayrı `kart_kalani:<kart>`
  kalemi, vadesi gelmemişlerin toplamı kapanış tarihli tek kalem. `gecikmis.detay`, `acik_kalemler`, `kartlar.taksitler` bu kalemleri ayrı satırlarla gösterir. s121.
- **A6 — S219 / S221 / S222:** kâhinin `taksit_excel`'i carisiyle gelir; programın Excel'den kişi eşleştirmesi / satır atlaması kâhinde YOK — sürücü programın atladığı satırı kâhine olay olarak vermez, açtığı kartı
  `taksit_excel {cari: <programın eşlediği cari>}` olarak verir (o carinin seçimi kâhinde denetlenmez — DENENMEYEN).
- Değişmedi: öbür bütün olay alanları ve çıktı anahtarları.

### DENENMEYEN (bu bakım)
- Programla karşılaştırma (sürücü güncellemesi ana oturumun işi).
- A1: elle borç dışı borç kalemi / karta eşit birden çok elle kalem (bakım 13 KS 2 — SUS sürer).
- A2: Sil ile kalkan faturanın kartı (karar (4) aynen — KULLANICIYA SORULMALI 1); iptalden önce Kartı Kapat'lı kart, şüpheli cari, iptalden sonra kapanmış karta tahsilat / Kartı Kapat (SUS — KULLANICIYA SORULMALI 2);
  alış faturası / tedarikçi tarafı (Mevcut Borç kartı yalnız borç kalemlerini tüketir).
- A3: satırdaki "Şüpheli" işareti (dilde yok); Değersiz yazılmış şüpheli faturalı cari (SUS — KULLANICIYA SORULMALI 3); Şüpheliden Çıkar'dan sonraki görünüm (M13 J-06 aynen — senaryo yok).
- A4: değişen yok (kâhin susmaya devam eder). A5: Excel kartında / devirle gelen kartta Kartı Kapat (kural aynı, senaryo yok); eski sürümde kapatılmış kart (689 — aynen).
- A6: Excel'den kişi eşleştirmeli kart yükleme bütünüyle (dilde yok).
- Dinî bayram tarihleri (Z12 aynen).

### Kanıt (`docs/kanit/2026-11-20/kahintoplu14-*`; koşu betiği `kahintoplu14-arac/kos.sh` (temel / mut1 / mut2 — ≤ 40 dk parçalar), çıktılar `kahintoplu14-kos-<utc|ist>-<parça>.txt`; ölçülen commit'ler 39aa0612 (UTC temel), 320a86dd (IST temel), d05bcb6d (UTC mutasyon), 135092a2 (IST mutasyon) — aralarındaki commit'ler yalnız kanıt dosyası; kâhin kodu 39aa0612'den beri aynı; "+1 izlenmeyen" çalışma ağacındaki `node_modules` bağlantısı)
- `kahintoplu14-muh-test-utc / -ist`: 223/223 (çıkış 0).
- `kahintoplu14-muh-eski-kirmizi-*`: eski kâhin (bakım 13 kopyası) + yeni `senaryolar_elle.py` / `test_model.py`: 223 testten 12 kırmızı, hepsi beklenen nedenle (yazılış sırası bölümü; iletiler günlükte).
- `kahintoplu14-muh-g3-*`: 63.204/63.204, BEKLENMEYEN 0 (A2-S210-S211 19, YENI 8); döküm `kahintoplu14-muh-g3-dokum-*.json` iki saat diliminde bayt bayt aynı.
- `kahintoplu14-muh-yeni-mutantlar-*`: bakım 14'ün 13 yeni + 3 taşınan mutantı 16/16 ÖLDÜ (öldürenler günlükte).
- `kahintoplu14-muh-mutasyon1-* / -mutasyon2-*` (MUTASYON_ARALIK 0:165 ve 165:330; `flock -s` ölçüm kilidi): UTC 165/165 + 165/165 = 330/330; Europe/Istanbul 165/165 + 165/165 = 330/330 (çıkış 0; sağ kalan yok).
- UTC ve Europe/Istanbul özet satırları aynı.

## Kâhin bakımı K-D (2.5.1; 27.11.2026; kodu görmeyen ajan; devir bakımı — kullanıcı kararı 27.11 S-1 / S-2 / S-3 = A + BAŞ MİMAR KARARLARI 27.11 §2 (1)–(7) + eksik sınıflar §3 1–15)

### Kaynaklar ve bağımsızlık
- TEK yeni karar kaynağı: ana oturumun girdi dosyası `docs/devir/2.5.1-DEVAM/kd-kararlar.md` (ana ağaçtan okundu, kopyalanmadı). Önceki kararlar bu README'nin kendi bölümlerinden.
- Okunan: `CLAUDE.md` (oturum bağlamında), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (tamamı), girdi dosyası (tamamı), görev metni; bu README'nin satır 1–247, bakım 8 (S52 / S67 satırları), bakım 12
  (tamamı: Ş1–Ş17, sürücü bölümü) başlık aramasıyla; kural kitabı §1, §3-M / §3-N satırları, §4, §6, §7, §8, M-06, J-05, R-04, K-14, K-15, D-08…D-10, N-01…N-16; EK-1 §1, M1(b), M2, M3, M4, M7, M12,
  M13, §4; EK-2 Soru 25, 26, 40, §4; çekirdek planı §13–§14; `docs/devir/DEVIR-PLANI.md` YALNIZ §0, §1, §4, §8, §11, G2, G3, G7, G13, G14. Kâhin kaynakları: `model.py`, `senaryolar_elle.py`,
  `test_model.py`, `mutasyon.py`, `uretici.py`, `uret_beklenen.py`.
- OKUNMADI: `server/`, `client/`, `bulut/`, `tools/` (yalnız `node tools/kanit.mjs kos` ÇALIŞTIRILDI), programın testleri, `test/e2e/`, `test/mutabakat/`, sürücü klasörü, öbür kâhinler, başka
  ajanların `docs/kanit/**` dosyaları, iş listeleri, `docs/devir/D3-D4-TASARIM.md`, `docs/devir/D2-ALTYAPI-TASARIM.md`, `docs/devir/2.5.0-DEVAM/`, `docs/devir/2.5.1-DEVAM/` (girdi hariç),
  `docs/erp/*-TASARIM.md`, devir planının izinli olmayan bölümleri (ör. §6), git geçmişi. Program çalıştırılmadı; bu bakımda programla karşılaştırma YOK (devir programda henüz yok).
- Girdi §3 madde 2'nin andığı **S215 kararının metni hiçbir izinli kaynakta yok** (README'de S179 / S184 var, S215 yok) → S215 kural kaynağı yapılmadı (OKUNMADI).

### Karar metinleri (girdiden; etiketleri AYNEN — tam metin girdide)
- **S-1 = A:** 590 / 591 yeni yıla AYNEN açılır; yeni yılın Bilanço'sunda bu tutar "Dönem Net Kârı (Zararı)"nda GÖSTERİLMEZ, "Geçmiş Yıllar Kârları (Zararları)" kaleminde ayrı satırda: "Önceki Yıl Kârı —
  Dağıtılmamış (<yıl>)" (zararda "Önceki Yıl Zararı (<yıl>)"); bir SONRAKİ devrin kapanışında ÖNCE 590 → 570.<yıl> (591 → 580.<yıl>) "Önceki Yıl Sonucu Fişi (<yıl>)" (M4 / EK-2 26 sırasıyla, eskiden
  yeniye), SONRA o yıl kapanır. Örnek: 2026 kârı 100.000, 2027 kârı 80.000 → 2027 Bilanço'sunda Geçmiş Yıllar 100.000 + Dönem Net Kârı 80.000; 2028 açılışı 570.2026 = 100.000, 590 = 80.000.
- **S-2 = A:** "Açılış Olabilir" listesinde onay bekleyen kayıt varken devir YAPILAMAZ (ön denetim durdurur); onay → 519 açılış; ret → o yılın geliri (KG-16 = A aynen).
- **S-3 = A:** düzeltilmemiş "Kural Değişikliği Farkı" varken devir YAPILAMAZ; Kural Farkı Düzeltme Fişi kapanan yılın İÇİNDE (KG-15 = A, M7); sonra devir geçer.
- **BAŞ MİMAR §2 (genel ölçüt DEVİRLİ = DEVİRSİZ):** (1) Borç / Alacak Toplamı satırları kuyruğa girmeden netleşir, kuyruğa yalnız net kalan; iki seçenekte gecikmiş / kalan / bakiye AYNI; Alacak Toplamı
  K'den önce vadesi gelmiş kalemi KAPATMAZ · (2) vadesiz açık kalemin devir satırı vadesi = asıl BELGE GÜNÜ · (3) Ödeme Sözü devir satırına taşınır · (4) kapalı / ödenmiş taksit kartı yeni yılda
  KALIR, K'ye kadar ödenenler için TEK açılış; tahsilatsız açık kart gibi görünmez · (5) yeni yıl dosyasında K ve öncesi tarihli madde YOK; kalan eski tarihli kayıtların etkisi yalnız K+1 devir
  açılış satırlarından · (6) devir tabanı: K ve öncesine yazım YOK (kilit kaldırılsa da); Silinenler'den K ve öncesi geri alınamaz · (7) açık faturada G2 ile G3 çelişirse G2 (AYRI AÇIK KALEM).

### Kural başına yorum (önce yorum, sonra kod — ders 40; bu bölüm KODDAN ÖNCE commit'lendi)
| # | Karar | Modelde bugün | Değişecek (kâhin yorumu) | Değişen eski beklenti (eski → yeni) | Mutant |
|---|---|---|---|---|---|
| KD1 | S-1 gösterim | Yeni yıl Bilanço'sunda devirle gelen 590 / 591 bakiyesi V.F'de, hesaplanmış yeni yıl sonucuyla TOPLANIYOR (s21 V.F 150000; s22 V.F 154000 = 124000 + 30000) | Devir açılış fişinin (N-13; K+1) 590 / 591 satırı "önceki yıl Y = yil(K)" sayılır. t'nin yılından önceki Y'ye ait 590 → V.D "Geçmiş Yıllar Kârları" kaleminde ayrıntı satırı `Önceki Yıl Kârı — Dağıtılmamış (Y)`; 591 → V.E "Geçmiş Yıllar Zararları (−)" kaleminde `Önceki Yıl Zararı (Y)` (MSUGT V.D / V.E ayrımı — 570 / 580 ile aynı yer; kâhin yorumu, BAŞ MİMAR değerlendirir). V.F'de yalnız içinde bulunulan yılın sonucu (hesaplanmış satır ya da K yılının N-07'si). Yeni çıktı `onceki_yil_dagitilmamis` {Y: kâr + / zarar −} (yalnız doluysa). Toplam özkaynak değişmez | Yeni yıl Bilanço'larında V.F → V.D / V.E taşınır: s21 `bil/pasif/V.F` 150000 → 0 (V.D 150000); s22 `bil/pasif/V.F` 154000 → 30000 (V.D 124000); s23 97000 → 0; s25 `bil_yeni/pasif/V.D` 25000 → 117500, V.F 92500 → 0; s27 180000 → 10000 (V.D 170000); s28 `bil/pasif/V.F` 50000 → 0; rastgele 1–3 `bil_yeni` aynı yönde (G3'te satır satır). Arşivin K Bilanço'su DEĞİŞMEZ (orada 590 içinde bulunulan yılın sonucudur) | KD01 |
| KD2 | S-1 ikinci devir | Kâhinde zincirleme ikinci devir senaryosu yoktu (DENENMEYEN satır 240); kapanış 590'ı olduğu gibi bırakıp N-07'yi üstüne yazıyor → 2028 açılışı 590 = 180.000 | Kapanışın İLK adımı: arşivde K'de "önceki yıl Y" sayılan 590 / 591 bakiyesi (KD1 tanımı) her Y için, eskiden yeniye, K tarihli sınıf 4 (önceki yıl sonucu) **Önceki Yıl Sonucu Fişi (Y)**: B 590 / A 570.Y (591'de B 580.Y / A 591); ARDINDAN M4 kapanmamış yıl fişleri (varsa), N-01 … N-07. Devir raporu `kapanis/aktarim` {Y: tutar}. Değişmez (EK-1 §4 6 "590 / 591 = yalnız K yılı"): kapanıştan sonra arşivde 590 − 591 = N-07; aktarım tutarı = devir öncesi Bilanço'nun `onceki_yil_dagitilmamis[Y]`'si | Yok (ikinci devir hiçbir eski senaryoda yok) | KD02, KD15 |
| KD3 | S-2 | Bekleyen KG-16 adayı devirde 519'da kalıyor, devir geçiyordu | `devir`: canlı dosyada onayı / reddi bekleyen KG-16 adayı (tarihi ne olursa olsun — kararın sözü "listede") varsa RED `DEVIR_ACILIS_OLABILIR`, hiçbir şey değişmez. Onay / ret (S47 düzeni aynen) sonrası devir geçer: onay → aday 519'da açılış; ret → 602.90 / 770.90 (o yılın sonucu) | Yok (bekleyen adaylı devir senaryosu yok) | KD03 |
| KD4 | S-3 | Kural farkı varken devir geçiyor, fark arşive gidiyordu | `devir`: kural farkının fişle düzeltilebilen kısmı (alt defter DIŞI hesaplar; B14) doluysa RED `DEVIR_KURAL_FARKI`. Fişten sonra (etkin fiş; S197 = B: ters kaydedilmiş fiş düzeltmiş sayılmaz) geçer. Kâhin SUSAR (senaryo hatası): (a) alt defter farkı kaldı (B14: fişle düzeltilmez — "Kilidi Aç → Yeniden Kilitle"; kararın "düzeltme fişinden sonra geçer"i bu durumda iki okumalı — KULLANICIYA SORULMALI 1); (b) etkin düzeltme fişinin tarihi > K (kilit K'ye dayanmış: fiş ilk açık güne, yeni yıla düşer — kararın "kapanan yılın İÇİNDE" sözü sağlanamıyor — KULLANICIYA SORULMALI 2) | Yok (fişsiz farkla devir senaryosu yok; s49'da devir yok) | KD04 |
| KD5 | §2 (1) | Devir açılışında kuyruğa yalnız açık kalemler + NET kalan giriyor; Borç / Alacak Toplamı yalnız ekstre görünümü (M12); m2 değişmezi | DEĞİŞMEZ — denetim: s26a / s26b (iki seçenek aynı sayılar), m2 + yeni birim testi (rastgele tohum 4 iki seçenekle: gecikmiş, açık borç listesi ve 1–4 sınıfı bakiyeleri aynı) | Yok | KD05 |
| KD6 | §2 (2) | Vadesiz kalemin kuyruk vadesi = belge günü (S1 A) ve devir kalemine aynen taşınıyor | DEĞİŞMEZ — denetim: s26a / s26b (vadesiz Borç Yaz `vade` 2026-04-01, gecikmiş önce = sonra), s45, m2 | Yok | KD06 |
| KD7 | §2 (3) | Ödeme Sözü (S52; cari düzeyinde kayıt) devirde YENİ YIL DOSYASINA TAŞINMIYOR → söz sürerken yeni yılda otomatik hatırlatmaya giriyordu (devirli ≠ devirsiz) | Devirde bütün söz kayıtları yeni yıl dosyasına (K öncesi verilmiş sözler dahil — etkinliği t'ye göre), arşive tarihi ≤ K olanlar. Devirsiz eşlerde sözler aynı. Yeni devir değişmezi `soz_hatirlatma_ayni`: K+1, her sözün söz günü ve ertesi, son gün için otomatik hatırlatma + "Ödeme Sözü Var" listesi devirli = devirsiz. Takvim / Vade Takip kâhin dilinde yok (S67 Q3 aynen — DENENMEYEN) | Yok (sözlü devir senaryosu yok) | KD10 |
| KD8 | §2 (4) | Kart kayıtları devirde taşınıyor (kapalı işareti dahil, taksit_odenen TEK açılış; modül eşitliği). İKİ BOŞLUK: (i) bakiyesi 0 carinin kartı (ödenmiş kart) yeni yıl kuyruğuna yüklenmiyor → yeni yılda kart HİÇ görünmüyor (kart yüklemesi carinin devir satırına bağlıydı, M12'de bakiyesi 0 cariye satır yok); (ii) faturası iptal edilip KAPANAN tahsilatlı kart (S15) devirde HİÇ taşınmıyor | (i) devirle gelen kart, carinin devir satırı olmasa da yeni yıl kuyruğunda kayıtlı (açık taksiti yoksa); (ii) S15 kapalı kartı devirde kapalı, taksitsiz kart olarak taşınır (K'ye kadar ödenen tek açılış `taksit_odenen`; modül eşitliği bu kartları da sayar) | Yok | KD07, KD13, KD14 |
| KD9 | §2 (5) | Yeni yıl dosyasına yalnız K sonrası kaynaklar + K+1 devir kaynakları; m12 değişmezi (≤ K satır yok) devir anında | Yeni değişmez `devir_tabani` (yeni yıl dosyasının genel değişmezlerinde, yalnız devirli dosyada): dosyanın sonunda da K ve öncesi tarihli madde YOK. Excel kartı (B5): Kayıt Tarihi ≤ K ama yükleme günü > K ise (madde yeni yıla, kart arşive düşerdi) kâhin SUSAR — KULLANICIYA SORULMALI 3 (UÇ) | Yeni değişmez anahtarı (`degismezler/canli/devir_tabani` = []) devirli senaryoların beklenen dosyalarına eklenir (değer boş) | KD08 |
| KD10 | §2 (6) | Yeni yılda K öncesi tarihli YENİ kayıt `KILITLI_DONEM` (kilit = K). K öncesi kayda (arşivde) düzenle / iptal / sil / geri yükle → `YOK` (kaynak yeni yılda yok) | Kilit kâhin dilinde kaldırılamaz (bakım 12 Ş11) → yazım reddi `KILITLI_DONEM` aynen. Arşivdeki (K ve öncesi) kayda yeni yıldan düzenle / iptal / sil / Silinenler'den geri yükle → RED `DEVIR_TABANI` (yeni kod; önceki `YOK`'un yerine) | Eski senaryolarda bu istek yok → değişen beklenti yok | KD08 |
| KD11 | §2 (7) | Açık fatura (ve fatura dışı açık borç — M2) AYRI açık kalem (G2) | DEĞİŞMEZ — denetim: s21, s22 (`acik3`), s26a / s26b, s45, s46 | Yok | (mevcut N13) |
| KD12 | §3 (1) kredi | Kredi devri N-09 (`devir_kredi`: B 519 / A 300.NN) ve modül eşitliği var; elle senaryo yok (yalnız rastgele tohumlar) | DEĞİŞMEZ — yeni elle senaryo s122 | — | (mevcut modül eşitliği) |
| KD13 | §3 (2) hesapsız / Devir Kapanışı | K-14 sınırı (S179 = A; S189 / S190) yalnız `banka_acilis` kaynaklarından; Devir Kapanışı ve Hesabı Atanmamış kovası kâhinde yok (bakım 12 Ş3 / Ş7) | DEĞİŞMEZ — yeni s123: açılıştan önceki hesapsız tahsilat 519'la (G) yeni yıla taşınır (K+1 G = arşiv G). Yeni yılda banka hesabının açılışı devir açılışıdır (G3 "opening_date K+1") → yeni yılın hesapsız hareketi sınırdan önce OLAMAZ → Hesabı Atanmamış → kâhin susar (birim testi). Devir Kapanışı kolu, kova bakiyesinin devri: DENENMEYEN (dilde yok; S215 okunmadı) | — | — |
| KD14 | §3 (3) | — | KD3 → s124a (onay) / s124b (ret) | — | KD03 |
| KD15 | §3 (4) | — | KD4 → s125 (kararın örneği: eski kural açılış çeki 602'ye; fiş B 602 / A 519; kâr azalır, sonra devir) | — | KD04 |
| KD16 | §3 (5) Excel kartı | KG-5 A kartı devirde açık taksitleriyle taşınıyor; elle senaryo yok | DEĞİŞMEZ — s126 (açık Excel kartı, önceden ödenen + yıl içi tahsilat, yeni yılda taksit tahsilatı); B5 penceresi devri aşarsa SUS (KD9) | — | — |
| KD17 | §3 (6) kapalı / ödenmiş kart | KD8 | s127 (ödenmiş kart bakiyesi 0 caride, Kartı Kapat'lı kart, S15 iptalle kapanan kart) | — | KD07, KD13, KD14 |
| KD18 | §3 (7) Değersiz | J-05 sonrası kapanmış şüpheli kaydı devir_supheli üretmiyor (yalnız kalan / karşılık doluysa) | DEĞİŞMEZ — s128 | — | (mevcut M41) |
| KD19 | §3 (8) | KD10 | s129 (devirden önce K öncesi kayıtlarda sil / iptal / düzenle arşive yansır; devirden sonra dördü de `DEVIR_TABANI`, K öncesi yeni kayıt `KILITLI_DONEM`) | — | KD08 |
| KD20 | §3 (9) e-SMM + Defter Türü | Defter Türü yalnız senaryo düzeyinde (dosyanın ilk türü); değiştiren olay YOK; arşiv ve yeni yıl aynı türü alıyor | YENİ OLAY `defter_turu_degistir {defter_turu}`: yalnız olayın uygulandığı (canlı) dosyanın türü değişir; arşiv kendi türünü korur. s130: serbest meslek defterinde açık e-SMM ve gelen SMM devri; yeni yılda Bilanço Esası'na geçiş → yeni yıl "Bilgi Amaçlı" değil, arşiv hâlâ "Bilgi Amaçlı" | — | KD12 |
| KD21 | §3 (10) cari türü | `cari_tur_degistir` yalnız dosyanın KENDİ kaynaklarına bakıyordu → yeni yılda (K öncesi kaynak yok) türü değişiyor; tanım arşivle ortak olduğundan ARŞİVİN 120 / 320 hesabı da değişiyordu | Kitap G-2 "kilitli dönemde tür değişmez" + genel ölçüt (devirsiz eş aynı kilitle reddeder): arşivde (K ve öncesi) hareketi olan carinin türü yeni yılda DEĞİŞMEZ (`KILITLI_DONEM`); arşivde hareketi olmayan carinin türü değişir. İkinci okuma (yeni yıl dosyasında kilitli madde yok → değişsin, yalnız yeni yıl yeniden türetilsin) genel ölçütle çelişiyor → kâhin yorumu, BAŞ MİMAR değerlendirir | — | KD11 |
| KD22 | §3 (11) | KD7 | s132 | — | KD10 |
| KD23 | §3 (12) Geri Al → yeniden devir | Devri Geri Al yedeğe döner; yeniden devir aynı kimlikle (`devir-<yıl>-1`) üretilir; elle senaryo yok | DEĞİŞMEZ — s133 (K sonrası, devirden ÖNCE girilmiş kayıtla) + birim testi: ikinci devrin raporu birincisiyle AYNI | — | (mevcut M48) |
| KD24 | §3 (13) | KD2 | s134 (kararın örneği, kâr → kâr), s135 (zarar → kâr: 591 → 580.2026) | — | KD02, KD15 |
| KD25 | §3 (14) 691 | Kapanış N-06'da 691 692'ye (EK-2 40); 691 dil olayıyla doğmaz (KG-13 A) | DEĞİŞMEZ — var olan birim testi `test_N06_691_692ye_kapanir` (691 verisi elle fişle) + mutantlar B23 (691 → 690), B23b; programda 691 yazan olay yok → JSON senaryo kurulamaz | — | (mevcut B23, B23b) |
| KD26 | §3 (15) | KD5 + KD6 | s26a / s26b (vadesiz Borç Yaz K'de gecikmiş, iki seçenek), s45; yeni birim testi (tohum 4 iki seçenek) | — | KD05, KD06 |

### Rastgele üretici (bakım K-D)
- Tohum 1–3 DEĞİŞMEZ (aynı olaylar; beklenenleri yalnız KD1 / KD9 gösterimiyle değişir). YENİ tohum 4 ve 5: aynı akış + rastgele sayı tüketmeyen devir ekleri — K öncesi verilen, yeni yıla
  uzanan Ödeme Sözü; Excel kartı (KG-5 A) yeni yıla uzanan taksitlerle; Kartı Kapat'lı kart. Değişmezler ve devirli = devirsiz denetimi aynen (yeni `soz_hatirlatma_ayni` dahil).

### Yorumun kod sırasında netleşen yerleri (yorum commit'inden SONRA — açıkça)
- KD8 (i): bakiyesi 0 carinin devir kartı yeni yıl kuyruğuna carinin devir satırı OLMADAN da yüklenir; açık taksitli kart devir satırsız olamaz (TYK: avans taksiti kapatır) — öyle
  bir durum kâhin hatası diye durur. Arşiv dosyasında da (ikinci devirde) aynı.
- KD2 ek: zincirleme devirde kartın İLK kaynağı (`ilk_kaynak`) korunur (önceki kod ikinci devirde "devir" yazıyordu → Mevcut Borç kartının K3 kart kapısı kaybolurdu). Bu ek
  için senaryo / mutant YOK (DENENMEYEN; SONRAYA 2).
- Ekstre / M12 / M3 / N-13 düzeni, KG-12 M4 fişleri, `devir_yoldaki` ve öbür devir kuralları DEĞİŞMEDİ (G3: yalnız aşağıdaki üç sınıf).

### Elle beklenenlerin yazılış sırası (bakım K-D)
- db501e1d: kural başına yorum (KODDAN ÖNCE). 3400b615: 15 yeni elle senaryo (s122 … s135; s124 iki kararla a / b), eski senaryolarda S-1 gösterimiyle değişen 11 elle grup
  (s04, s21, s22, s23 ×2 dal, s25, s27, s28, s31, s32, s34) ve `BakimKD` birim testleri model DEĞİŞTİRİLMEDEN ÖNCE commit'lendi.
- Eski modelle (3400b615, kd-eski-model-kirmizi-utc): 247 testten 32 kırmızı, HEPSİ beklenen nedenle — S-1 gösterimi (V.F / V.D / V.E, `onceki_yil_dagitilmamis` yok), S-2 / S-3 reddi
  yok (`[]` / `YOK` / `KURAL_FARKI_YOK`), `DEVIR_TABANI` yerine `YOK`, söz taşınmıyor (`{'C1': 50000} != {}`), ödenmiş / S15 kart yeni yılda yok (`'TK1' yok`), cari türü arşivi
  değiştiriyor (`[] != ['KILITLI_DONEM']`), `defter_turu_degistir` olayı yok, SUS yok (S-3 / B5), yeni değişmez anahtarları yok, Dosyalar (beklenenler eski). Eski modelde YEŞİL kalan yeni
  testler (var olan kuralın zaten karşıladığı — KD5, KD6, KD12, KD13, KD16): s126 (Excel kartı), `test_KD5_KD6_iki_secenek_ayni_sayilar`, `test_KD13_yeni_yilda_hesapsiz_hareket_susar`.
- Model değiştikten sonra ilk koşuda elle değerlerin HİÇBİRİ değişmedi (tek kırmızı Dosyalar — beklenenler yeniden yazılmadan önce).

### Önceki beklentilerle çelişen yerler (eski → yeni, nedeni; G3 — `docs/kanit/2026-11-27/kd-g3-*`, betikler `kd-g3-betik.py`, `kd-g3-s1-denetim.py`)
- Karşılaştırma: bakımdan önceki `senaryolar/` (çalışma ağacından kopya; git geçmişi okunmadı) ↔ yeni; 77.002 yaprak. Eski senaryolarda değişen 146 yaprak, BEKLENMEYEN 0:
  | Sınıf | Yaprak | Neden |
  |---|---|---|
  | S-1 gösterim (beklenen dosyaları) | 90 | KD1: devirle gelen önceki yıl 590 / 591'i canlı yeni yıl Bilanço'sunda V.F'den V.D (`Önceki Yıl Kârı — Dağıtılmamış (Y)`) / V.E (`Önceki Yıl Zararı (Y)`)'ye; yeni `onceki_yil_dagitilmamis` |
  | S-1 elle beklenen (senaryo dosyaları) | 26 | KD1: yukarıdaki elle grup (README tablosu KD1 satırı) |
  | Yeni değişmez anahtarı | 30 | KD9: `degismezler/canli/devir_tabani` = [] (devirli 24 elle senaryo — s29 geri alındığı için yok — + 3 ikinci dal + 3 tohum) |
  | YENİ | 12.594 | s122 … s135, rastgele-7 |
- `kd-g3-s1-denetim.py`: değişen 18 bilanço raporunun HEPSİ canlı dosyada ve bir devirden sonra; aktif, pasif toplamı, hesaplanmış Dönem Net Kârı ve V.D + V.E + V.F toplamı eskiyle AYNI
  (yalnız özkaynak içinde yer değişti): rastgele 1–3, s04, s21, s22, s23 (A, KG6=B), s25 (A, KG12=B), s27, s28, s31, s32, s34, s48 (iki rapor), s50. Arşiv Bilanço'larının hiçbiri değişmedi.
- Döküm iki saat diliminde bayt bayt aynı.

### KULLANICIYA SORULMALI / KÂHİN SUSUYOR (kodlanmadı; SORU DÜZENİ 06.11 09:01: uç durumda üçüncü seçenek; "yaygın programlarda" — belge OKUNMADI)
1. **S-3: devirde yalnız ALT DEFTER kural farkı kaldı (UÇ — KD4 (a)).** Örnek (birim testi): 2.4.9 kilidinde bağlı çek tahsilatı 4.000 eski kuralla 120'de, yeni kuralla 128'de → fark 120|C1 +4.000 /
   128|C1 −4.000; Kural Farkı Düzeltme Fişi bunu düzeltmez (B14, `KURAL_FARKI_ALT_DEFTER`). (a) Devir DURUR ("Kilidi Aç → Yeniden Kilitle" ile fark temizlenmeden geçmez) — carinin 120 + 128
   toplamı zaten aynı, ayrım arşivde düzelir. (b) Devir GEÇER — alt defter farkı arşive "Kesin Değil — Kural Değişikliği Farkı" ile gider; yeni yıl 120 / 128 ayrımı eski kuralın ayrımıyla açılır.
   Öneri (a) (kararın sözü "düzeltilmemiş fark varken devir yapılamaz"; çıkış yolu var). C: uç durum böyle kalsın (kâhin susar, BİLİNEN SINIR). Yaygın programlarda: okunmadı.
2. **S-3: kilit K'ye (31.12) dayanmış, düzeltme fişi yeni yılın ilk gününe düşüyor (UÇ — KD4 (b)).** Örnek (birim testi): 2.4.9 kilidi 31.12.2026, açılış çeki 3.000 eski kuralla 602'de. (a) Devir
   DURUR, önce kilit 2026'nın içine geri alınıp fiş 2026'da yazılır (kararın "kapanan yılın İÇİNDE"si; 2026 kârı 3.000 azalır, 2027 Gelir Tablosu temiz). (b) Fiş 01.01.2027'ye (ilk açık gün)
   yazılır ve devir GEÇER: fark M7'ye göre 2027'de 681 (Olağandışı Gider) 3.000; 2026 kârı düzeltilmeden kapanır. Öneri (a). C: uç durum böyle kalsın (kâhin susar). Yaygın programlarda: okunmadı.
3. **Excel kartı Kayıt Tarihi ≤ K, yükleme anı > K (devirden önce, Ocak'ta yüklenmiş — B5; UÇ — KD9).** Örnek (birim testi): Kayıt Tarihi 20.12.2026, yükleme 03.01.2027, kart 9.000. (a) Ön denetim
   DURDURUR (kart yeniden yüklenir ya da Kayıt Tarihi düzeltilir). (b) Devirde kart da maddesi de Kayıt Tarihi'ne göre ARŞİVE sayılır (B5'in yükleme günü penceresi K'de kapanır), yeni yıla
   K+1 devir açılışıyla gelir: arşivde 120 9.000 / 519, 2027 açılışında 120 9.000 (BM§2 (5): eski tarihli kaydın etkisi yalnız K+1 devir satırından). Öneri (b). C: uç durum böyle kalsın
   (kâhin susar). Yaygın programlarda: okunmadı.
- BAŞ MİMAR değerlendirir (kâhin yorumu, kodlandı): KD1 (590 → V.D, 591 → V.E — kararın "Geçmiş Yıllar Kârları (Zararları)" kalemi MSUGT'nin iki satırına; toplam aynı); KD3 (adayın tarihi
  ne olursa olsun durur — kararın "listede"si); KD21 (arşivde hareketi olan carinin türü yeni yılda değişmez — genel ölçüt; öbür okuma devirli ≠ devirsiz verirdi); KD8 (ii) (S15 kapalı kartı
  da "kapalı kart" sayıldı); KD7 (söz cari düzeyinde — kâhinin S52 dili; "devir satırına taşınır"ın kâhindeki karşılığı söz kaydının yeni yıl dosyasına taşınması).
- Sürer: önceki bakımların KULLANICIYA SORULMALI maddeleri aynen.

### Yeni senaryolar, testler ve mutasyonlar
- Elle senaryolar (girdi §3 sınıfı → senaryo): (1) s122 · (2) s123 · (3) s124a / s124b · (4) s125 · (5) s126 · (6) s127 · (7) s128 · (8) s129 · (9) s130 · (10) s131 · (11) s132 · (12) s133 ·
  (13) s134 / s135 · (14) var olan `test_N06_691_692ye_kapanir` + B23 / B23b (691 dil olayıyla doğmaz — JSON senaryo kurulamaz) · (15) var olan s26a / s26b + s45 + yeni birim testi.
- Birim testleri (`BakimKD`, 10): aktarım ↔ M4 kapanmamış yıl sırası (eskiden yeniye), S-2 K sonrası tarihli aday, S-3 iki susma, B5 susması, yeni yılda hesapsız hareket susması, Geri Al →
  yeniden devir rapor eşitliği (söz dahil), iki seçenek aynı sayılar (tohum 1, yoğunluk 1), söz değişmezinin dişi, devir tabanı değişmezinin dişi, "590 = yalnız K yılı" değişmezinin dişi. Toplam test 223 → 249.
- Rastgele: tohum 7 (Borç ve Alacakları Aktar) devir ekleriyle; tohum 1–3 aynen. Tohum 4 (Sadece Bakiyeyi Aktar, ekli) `uretici.py 4` koşusunda yeşildi (red yok, bütün değişmezler boş; kanıt
  dosyası yok) ama mutasyon süresi için listeden çıkarıldı (tek başına ~36 sn × 347 mutant); iki seçenek karşılaştırması `test_KD5_KD6_iki_secenek_ayni_sayilar` (tohum 1, yoğunluk 1).
  Tohum 5 kullanılmadı (eklerden bağımsız 'S14 planı yakınsamadı' — SONRAYA 1).
- Mutantlar KD01–KD08, KD10–KD18 (17; KD09 numarası kullanılmadı); "691, 690'a kapansın" var olan B23. İlk koşuda KD18 (kapanıştan sonra "590 = yalnız K yılı" denetimi yok)
  SAĞ KALDI (`kd-yeni-mutantlar-kd18-sag-*`: 16/17, iki saat dilimi) — model doğru olduğundan denetim hiçbir testte ateşlenmiyordu; dişi `test_KD18_590_yalniz_K_yili_degismezinin_disi`
  eklendi (49a421f8), yeniden koşu 17/17. Daha önceki bir deneme (`kd-yeni-mutantlar-ilk-deneme-*`) eski B-mutantının parçası aktarım çağrısında ikinci kez geçtiği için başlamadan durdu
  (çağrı adlandırılmış değişkenlere çevrildi, 8ac74dd9).

### Sürücü için — devir olaylarının çıktı sözleşmesi (kâhin tarafı; sürücüye DOKUNULMADI)
Sürücü ajanı programın devir planını (devir sihirbazı / Devir Raporu / yeni yıl dosyası) bu çıktılarla karşılaştırır. Tutarlar kuruş, borç +. Alan alan:
- **Olay** `devir {K, secenek borc_alacak | sadece_bakiye, bugun?, ad}`; `devri_yenile {duzeltmeler[], bugun?, ad}`; `devri_geri_al {ad}`; YENİ `defter_turu_degistir {defter_turu bilanco |
  serbest_meslek | isletme}` (yalnız canlı dosyanın Defter Türü ayarı; arşiv kendi türünü korur).
- **Red** (program devri başlatmaz, HİÇBİR şey değişmez — sürücü devir öncesi dosyayla bütün raporların aynı kaldığını da denetler): `DEVIR_K_31_ARALIK`, `DEVIR_K_GELECEK`,
  YENİ `DEVIR_ACILIS_OLABILIR` (ön denetim "Açılış Olabilir Kayıtları Onaylayın"), YENİ `DEVIR_KURAL_FARKI` ("Önce Kural Farkı Düzeltme Fişi'ni yazın"). Devirden sonra yeni yılda:
  K ve öncesi tarihli YENİ kayıt `KILITLI_DONEM`; arşivdeki (K ve öncesi) kayda düzenle / iptal / sil / Silinenler'den geri yükle YENİ `DEVIR_TABANI` (programın kendi kodu eşlenir —
  409 / bulunamadı; önemli olan istek reddi + veri değişmezliği); arşivde hareketi olan carinin türünü değiştirme `KILITLI_DONEM`.
- **Devir raporu** `raporlar[ad]`:
  - `arsiv_kapanis` {hesap | hesap|cari: K bakiyesi} ve `yeni_acilis` {…: yalnız K+1 devir açılış maddelerinin bakiyesi} ↔ programın Devir Raporu "kapanış = açılış" tablosu (hesap hesap, alt hesap
    ve cari boyutuyla; kuruşu kuruşuna). 570.Y / 580.Y alt hesapları EK-2 26'ya göre ana hesap düzeyinde de karşılaştırılır.
  - `kapanis` {`N01` {yıl: stok değerleme farkı}, `DSS`, `onceki_yil` {Y: {SMM, R}} (M4), YENİ `aktarim` {Y: önceki yıl 590 / 591'in 570.Y / 580.Y'ye aktarılan tutarı, kâr +} (yalnız doluysa),
    `R`, `sonuc`} ↔ arşivin K günü kapanış fişleri: sıra Önceki Yıl Sonucu Fişleri (aktarım fişleri DAHİL, eskiden yeniye; sınıf "önceki yıl sonucu") → N-01 → N-02 … N-07. Sürücü arşivin K günü
    yevmiyesini bu sırayla karşılaştırır (s134 `yevK`).
  - `acilis.acik_kalemler` [{cari, k ("fatura:<id>", "borc:<id>", "acilis:<id>", "kart_kalani:<kart>", …), tur, kalan (yön işaretli), vade (asıl vade; vadesiz kalemde BELGE GÜNÜ), belge_tarihi}]
    ↔ programın yeni yıl dosyasındaki devir açık kalem satırları (devir planı G2: açıklama "Devir: <belge no> (<belge tarihi>)", vade = asıl vade, tutar = K kalanı). Satırın tarihi K+1.
  - `acilis.cariler` {cari: {bakiye (CH K bakiyesi), acilis (= net kalan satırı)}}; `acilis.ekstre` {cari: {"Borç Toplamı", "Alacak Toplamı" | "Devir Bakiyesi", acik_kalemler, satirlar
    [tarih, aciklama, borc, alacak, vade, bakiye]}} ↔ programın cari ekstresinin K+1 satırları (iki seçenek). Kuyruğa (gecikmiş / kalan) yalnız `acik_kalemler` + net kalan girer — Borç /
    Alacak Toplamı satırları YALNIZ ekstre görünümü (BM§2 (1)); sürücü iki seçenekte gecikmiş, açık kalem ve bakiyelerin AYNI olduğunu karşılaştırır.
  - `acilis.kartlar` {kart: {cari, acik_taksitler [{vade, kalan}]}} — açık, kapalı (Kartı Kapat), ödenmiş ve YENİ: faturası iptal edilip kapanan (S15) kartların HEPSİ yeni yılda kalır;
    K'ye kadar ödenen TEK açılış (`moduller` raporunda `taksit_odenen|<kart>`); `kartlar` raporunda kapalı kart `kapali: true`, taksitsiz; ödenmiş kart açık taksitsiz (bakiyesi 0 caride de).
  - `acilis.supheli` {cari: {tutar, kalemler}} (açık şüpheli kayıtları; K'den önce Değersiz yazılmış kayıt TAŞINMAZ), `acilis.stok`, `acilis.eksi_stok`, `acilis.N13` (tamamlayıcı fiş satırları).
  - `degismezler`, `s19_devir`: kâhinin kendi denetimi — sürücü karşılaştırmaz (YENİ `soz_hatirlatma_ayni` dahil).
- **Bilanço** (yeni yıl dosyasında): devirle gelen önceki yıl 590 → `pasif/V.D` + `detay/V.D/Önceki Yıl Kârı — Dağıtılmamış (Y)`; 591 → `pasif/V.E` + `detay/V.E/Önceki Yıl Zararı (Y)`; YENİ
  `onceki_yil_dagitilmamis` {Y: kâr + / zarar −}; `pasif/V.F` ve `donem_net_kari` yalnız içinde bulunulan yılın sonucu. Sürücü programın Bilanço satır adını bu iki ada eşler.
- **Ödeme Sözü**: söz kaydı yeni yıl dosyasına taşınır (cari düzeyinde; S52 dili); kâhinin `hatirlatma` raporu (`odeme_sozu_var`) söz süresince yeni yılda da dolu. NOT (girdi §3 KAPSAM DIŞI):
  Ödeme Hatırlatma çıktısının devirli = devirsiz olması ayrı karar bekliyor — sürücü s132 / söz değişmezini YAYIN KAPISI saymaz; takvim / Vade Takip kâhin dilinde yok.
- **Devri Geri Al** → `{geri_alindi, kaybolan_hareketler}`; yeniden devir aynı kimlikle, raporu ilk devirle AYNI (s133).
- **Kâhinin sustuğu (senaryo kurulmaz; sürücü bu girişleri denemez)**: S-3 yalnız alt defter farkı / fişi K'den sonra; B5 Excel kartı yükleme günü > K; yeni yılda hesapsız hareket (Hesabı
  Atanmamış); Devir Kapanışı ve Hesabı Atanmamış kovası (dilde yok); 691 ≠ 0 (dil olayı yok — birim testinde elle fiş).

### SONRAYA (2.5.1 iç düzen — kullanıcı 20.11 kuralı; programı etkilemez)
1. Rastgele tohum 5 "S14 planı yakınsamadı", tohum 3 yoğunluk 1 "kuyruk yakınsamadı: T3 2026-07-15" ile susuyor — İKİSİ DE taban kâhinde de (t251-taban'ın `git archive` kopyasında
   koşuldu; K-D'den bağımsız). Yakınsama sınırı ayrı bakımda.
2. KD2 ekinin (zincirleme devirde `ilk_kaynak`) senaryosu / mutantı yok.
3. M-11 açılış eşleştirmesinin 590 / 591 satırı yılsız → "önceki yıl" sayılmaz (yılı belirtilmemiş eşleştirme 590'ı varsa ilk devirde K yılının 590'ına karışır; gösterim).
4. `uret_beklenen.py --denetle` kanıt aracının özet satırını basmıyor (`BELİRSİZ`; içerik "güncel", çıkış 0) — özet satırı eklenebilir. README "Dosyalar" tablosundaki eski sayaçlar.

### DENENMEYEN (bu bakım)
- Programla karşılaştırma (devir programda yok; sürücü ayrı ajan). Devir Kapanışı (banka) ve Hesabı Atanmamış kovası × devir (dil taşımıyor; S215 metni okunmadı). Takvim / Vade Takip (S67 Q3).
  Ödeme Hatırlatma devirli = devirsiz (KAPSAM DIŞI). Zincirleme Devri Yenile (G7 BİLİNEN SINIR) ve ikinci devirden sonra İLK arşivin yenilenmesi. Devri Geri Al'ın devirden SONRA girilen kayıtları
  taşıması (s29 BİLİNEN SINIR aynen). Kilit kaldırma (dil kuramıyor — §2 (6)'nın "kilit kaldırılsa da" kolu yalnız kilidin geri gitmemesiyle). 691 ≠ 0'lı JSON senaryo.

### Kanıt (`docs/kanit/2026-11-27/kd-*`; koşu betiği `kd-kos.sh` — `temel` / `mutkd` / `mut`; her koşu `node tools/kanit.mjs kos`, `flock -s` ölçüm kilidi, süre sınırı kilidin içinde, ≤ 40 dk parçalar)
- Ölçülen kâhin kodu 49a421f8 (sonraki commit'ler yalnız README / kanıt): `kd-test-utc / -ist` 249/249 (çıkış 0); `kd-denetle-*` "güncel" (çıkış 0; araç özet satırı tanımadığı için
  BELİRSİZ yazıyor — SONRAYA 4; aynı denetim `Dosyalar` testinde 249'un içinde YEŞİL); `kd-g3-*` BEKLENMEYEN 0, döküm iki saat diliminde bayt bayt aynı (`kd-g3-dokum-utc/ist.json`);
  `kd-g3-s1-*` 18/18.
- `kd-taban-test-utc`: bakımdan önce taban (t251-taban) 223/223. `kd-eski-model-kirmizi-utc` (3400b615 — yeni senaryolar + testler, eski model): 247 testten 32 kırmızı, hepsi beklenen nedenle
  ("Elle beklenenlerin yazılış sırası (bakım K-D)").
- `kd-yeni-mutantlar-utc / -ist` (MUTASYON_ARALIK 330:347): 17/17 ÖLDÜ iki saat diliminde. Önceki denemeler korundu: `kd-yeni-mutantlar-ilk-deneme-*` (başlamadan durdu — parça tekilliği),
  `kd-yeni-mutantlar-kd18-sag-*` (16/17; KD18 sağ → diş eklendi).
- Tam mutasyon (görev metni: EN SONDA bir kez) UTC'de 7 parça: `kd-mutasyon1-utc` … `kd-mutasyon7-utc` (0:50, 50:100, …, 300:347) 50 + 50 + 50 + 50 + 50 + 50 + 47 = **347/347 ÖLDÜ**
  (her parçada temel 243 test 0 kırmızı; çıkış 0). İlk 0:87'lik deneme 40 dk sınırına sığmayacağı görülünce (21 dk'da 41 mutant, hepsi ÖLDÜ) kendi süreci durduruldu, parçalar küçültüldü
  (`kd-mutasyon-durdurulan-0-87-utc.log`). Europe/Istanbul'da tam mutasyon koşulmadı (yeni mutantlar ve öz test iki saat diliminde).
- Ortam: 4 çekirdek; koşular boyunca yük 2–7 (başka ajanların işleri), boş disk 9,6–11 GB.

## Kâhin bakımı K-D 2 (2.5.1; 27.11.2026; kodu görmeyen ajan; devir bakımı 2 — kullanıcı kararları 27.11 S-KD-1 = A, S-KD-2 = A, S-KD-3 = B, S-T2-1 = B, "DEVİR NEDEN DURDU" + S184 / S215 okuması + BAŞ MİMAR KARARI 27.11 15:00 (§3 madde 6))

### Kaynaklar ve bağımsızlık
- TEK yeni karar kaynağı: `docs/devir/2.5.1-DEVAM/kd2-kararlar.md` (ana ağaçtan okundu, kopyalanmadı); önceki kararlar: bir önceki bakımın girdisi `docs/devir/2.5.1-DEVAM/kd-kararlar.md` ve bu README.
- Okunan: `CLAUDE.md` (oturum bağlamında), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (tamamı), iki girdi dosyası (tamamı), görev metni (tamamı); bu README'nin satır 1–247, bakım 5 (S24, Z1–Z12), bakım 12 (karar
  metinleri + Ş1–Ş17), K-D bölümü (tamamı) ve aramayla W16 / W18 / Y11 / Ş11 satırları; kural kitabı başlıkları ve K-14 satırı; EK-2B başlıkları, madde 24, 28, K-2; çekirdek planı başlıkları; `docs/devir/DEVIR-PLANI.md`
  YALNIZ başlık listesi, G (giriş), G0, G7, G13, §0, §1, §8. Kâhin kaynakları: `model.py`, `senaryolar_elle.py`, `test_model.py`, `mutasyon.py`, `uretici.py`, `uret_beklenen.py`.
- AÇIKÇA: "kilit kaldır / Kilidi Aç" araması `docs/erp/` dosyalarında çekirdek planı §4 (Ç3) satır 52'yi de gösterdi ("Kilit geri çekilirse açılan dönemin donmuş satırları … kaldırılır, yeniden türetilir;
  yeniden kilitlenince yeniden donar"). §4 README'nin kaynak listesinde yok; kural ona DAYANDIRILMADI (dayanak KD2-8: S-KD-1 kararının kendi sözü + EK-2B 28 + B14), yalnız görüldüğü yazılır.
- OKUNMADI: `server/`, `client/`, `bulut/`, `tools/` (yalnız `node tools/kanit.mjs kos` ÇALIŞTIRILDI), programın testleri, `test/e2e/`, `test/mutabakat/`, sürücü klasörü, öbür kâhinler, başka ajanların
  `docs/kanit/**` dosyaları (bir önceki bakımın `kd-kos.sh` betiği biçim örneği diye açıldı), iş listeleri, `docs/devir/D3-D4-TASARIM.md`, `docs/devir/D2-ALTYAPI-TASARIM.md`, `docs/devir/2.5.0-DEVAM/`,
  `docs/devir/2.5.1-DEVAM/` (iki girdi hariç), `docs/devir/C5C-ILKE-TASLAK.md`, `docs/erp/*-TASARIM.md`, devir planının §5 ve öbür bölümleri, git geçmişi. Program çalıştırılmadı (bu bakımda programla
  karşılaştırma YOK).

### Kural başına yorum (önce yorum, sonra kod — ders 40; bu bölüm KODDAN ÖNCE commit'lendi)
| # | Karar (girdi satırı) | Modelde bugün (K-D sonu) | Değişecek (kâhin yorumu) | Değişen eski beklenti (eski → yeni, nedeni) | Mutant |
|---|---|---|---|---|---|
| KD2-1 | S-T2-1 = B (§1; §3 madde 0) | K sonrası Mahsup Et, devirden önce yazılmış olsa da devirde K kilidiyle (S24 = A, `kilide_cek`) değerlendiriliyor: K öncesi karşı belgenin ≤ K bağsız kapanışı geri alınmıyor, devir karşı belgeyi kapalı sayıp taşımıyor → kararın örneğinde Aralık satışı 250, Ocak satışı 300 açık (A sonucu). Devirsiz eş de aynı K kilidiyle → m2 tutuyordu | S24 = A'nın Mahsup Et İSTİSNASI: (i) devir, K'den SONRA tarihli, K kilidinden ÖNCE (kilit < K ya da yokken — S19 yazılış kilidi) yazılmış aktif Mahsup Et'in K ve öncesi karşı belgesini (bir ya da iki belge; alış ya da satış yönü) o mahsuba AYIRIR: arşivin K durumu, tam geçmişin (arşiv + yeni yıl) kuyruğunun bu mahsuplar için kurduğu ayırmalarla yeniden oynatılır; ayrılan belge ve bağsız kapanışı geri alınan karşı kalemler devirde AÇIK KALEM olarak taşınır (Devir Raporu `acilis.acik_kalemler` / ekstre bu ayrılmış durumdan). (ii) Devirsiz eş (m2 karşılaştırması) bu mahsupları K kilidine ÇEKMEZ (yazılış kilidi kalır) — kararın "DEVİRLİ = DEVİRSİZ" ölçütü. (iii) Kâhinin her rapordaki "t itibarıyla" okuması AYNEN: yeni yıl kuyruğu t'de t'ye kadar tarihli aktif ayırıcı mahsup yoksa ayrılmamış K durumunu, varsa ayrılmış durumu yükler → her t için devirli = devirsiz (mahsup sonradan silinirse ayırma da kalkar). (iv) Kilit = K (ya da sonrası) iken yazılmış mahsup ayırmaz — devirsiz eşte de karar (3) geri almayı yasaklar (iki okumadan yalnız bu devirli = devirsiz verir; BAŞ MİMAR değerlendirir). (v) Kâhin SUSAR: ayırma bir kart taksitinin ya da şüpheli kuyruğunun K kalanını değiştiriyorsa (kâhin iç kapsamı) ve bakiyesi 0 carinin ayrılmış açık kalemi kalıyorsa (KULLANICIYA SORULMALI 2) | Yok — eski senaryoların hiçbirinde K sonrası Mahsup Et yok (s39'un mahsubu K öncesi) | KD2-01 (devir ayırmaz), KD2-02 (devirsiz eş mahsubu K kilidine çeker), KD2-03 (yeni yıl kuyruğu ayrılmış durumu tarihten bağımsız yükler) |
| KD2-2 | S-KD-1 = A (§1; §3 madde 1) | Devirde yalnız alt defter Kural Değişikliği Farkı kalınca kâhin SUSUYORDU (K-D KULLANICIYA SORULMALI 1); dilde kilit açma olayı YOK (bakım 12 Ş11) | Alt defter farkı (B14 hesapları; toplam 0 olsa da hesap / cari / yıl boyutunda ≠ 0) devri DURDURUR: neden `DEVIR_KURAL_FARKI_ALT_DEFTER` ("Kilidi Aç → Yeniden Kilitle"). Fark aranmadan TOPLANMAZ. Yeni olay `donem_kilidi_ac` (KD2-8) + var olan `donem_kilitle` ile fark temizlenince geçer; fark hiç yokken ret yok. Susma kalkar. JSON senaryo KURULAMAZ: kâhinin dilinde alt defter farkı yalnız S14 ailesinden doğar ve 2.4.9 donmuş dönemde S14 adayı kâhinde SUSAR (bakım 13 Ü17) → birim testi (donmuş deftere elle, K-D düzeni) | `test_KD4_…` (a) kolu `AssertionError` → `DEVIR_KURAL_FARKI_ALT_DEFTER` | KD2-04 (fark toplamdan aranır), KD2-05 (alt defter farkı devri durdurmaz) |
| KD2-3 | S-KD-2 = A (§1; §3 madde 2) | Kilit K'deyken: fiş yazılmadan devir `DEVIR_KURAL_FARKI`; fiş yazılınca (K+1'e düşer) kâhin SUSUYORDU (K-D SORULMALI 2) | Devri durduran iki durum: (a) fişle düzeltilebilir fark VAR ve kilit ≥ K (fiş K+1'e düşecek) → `DEVIR_KURAL_FARKI` + `DEVIR_KURAL_FARKI_YENI_YIL` (iki durum birlikte gerçekleşiyor: S-3 "düzeltilmemiş fark" ve S-KD-2 "fiş K+1'e düşüyor" — ret kümesi ikisini birlikte verir; BAŞ MİMAR değerlendirir); (b) etkin Kural Farkı Düzeltme Fişi K'den SONRA tarihli → `DEVIR_KURAL_FARKI_YENI_YIL`. Çıkış yolu: (gerekirse fişi ters kaydet) → `donem_kilidi_ac` (kilidi yılın içine al) → `kural_farki_duzelt` (fiş eski yılda, kâr fiş tutarı kadar azalır) → `donem_kilitle` → devir geçer. Kilit K'den önce: var olan s125 (değişmez). Kilit hiç yok (tamamen açılınca): donmuş defter kalkar, fark yeniden türetmeyle kapanır, kâr AYNI tutarda azalır, devir geçer. Susma kalkar. `kural_farki_duzelt` isteğe bağlı `id` alır (ters kayıt için) | `test_KD4_…` (b) kolu `AssertionError` → ret; (a) kolu kod aynı, `nedenler` [`DEVIR_KURAL_FARKI`, `DEVIR_KURAL_FARKI_YENI_YIL`] | KD2-06 (kilit K'de fiş K+1'e yazılıp devir geçer), KD2-07 ((a) durumunda yeni yıl nedeni yazılmaz) |
| KD2-4 | S-KD-3 = B (§1; §3 madde 3) | B5 (BAŞ MİMAR 06.11 10:53; W16): Excel kartının KG-5 maddesi yükleme anının İstanbul yerel gününde, kart Kayıt Tarihi'nde; aradaki pencerede modül ≠ defter BİLİNEN SINIR; devirde Kayıt Tarihi ≤ K < yükleme günü ise kâhin SUSUYORDU | Kararın sözü genel ilke: "programdaki öbür kayıtlar gibi tarih esas alınır, yükleme anı değil" + girdi §3.3 "yükleme anı ayrı alansa modelin onu YOK SAYDIĞI gösterilir" → KG-5 maddesi de Kayıt Tarihi'nde (B5 KALKAR, pencere ve `modul_defter` istisnası kalkar). `yukleme_ani` dilde kalır, sayıları değiştirmez; yalnız senaryo hijyeni (yükleme günü < Kayıt Tarihi → senaryo hatası, G-4) sürer. Devirde kart ve madde Kayıt Tarihi'ne göre (≤ K arşiv; K+1 açılışıyla yeni yıl); K günü / K+1 günü sınırları. İKİNCİ OKUMA (yalnız devirde Kayıt Tarihi, yıl içinde B5 sürer) devirli ≠ devirsiz verir (devirsiz eşte madde yeni yılda) ve kararın genel cümlesine uymaz → kodlanmadı; BAŞ MİMAR değerlendirir (program 2.5.0'da B5 ile yazıyorsa s91'de fark çıkar) | s91: `mz0` 120\|C1 0 → 2000, 519 −1200 → −3200; `mz1` 120\|C2 borç 0 → 700, 519 alacak 500 → 1200 (madde Kayıt Tarihi'nde); `test_B5_pencere_modul_defter` → pencere yok (modül = defter her gün); `test_KD9_excel_…` susma → devir geçer | KD2-08 (madde yükleme gününde — B5 geri); B90 (artık kural) ve B90c (pencere kodu kalktı) çıkar |
| KD2-5 | DEVİR NEDEN DURDU (§1) | Ön denetim İLK nedende duruyordu (sıra: bekleyen aday → kural farkı → susmalar); K biçimi (`DEVIR_K_31_ARALIK`, `DEVIR_K_GELECEK`) ayrı ve önce | Devir reddi o anda gerçekleşen BÜTÜN durdurma nedenlerinin KÜMESİNİ verir: `DEVIR_K_31_ARALIK`, `DEVIR_K_GELECEK`, `DEVIR_YIL_DEVREDILDI`, `DEVIR_SONRAKI_YIL_DEVREDILDI` (KD2-7), `DEVIR_ACILIS_OLABILIR` (S-2), `DEVIR_KURAL_FARKI` (S-3), `DEVIR_KURAL_FARKI_ALT_DEFTER` (S-KD-1), `DEVIR_KURAL_FARKI_YENI_YIL` (S-KD-2). Red kaydına `nedenler` (kodların sıralı listesi) eklenir; `kod` = listenin ilki (geriye uyum). Durdurmayan durumlar (Kesin Değil kodları — eksi stok / kasa, KDV mahsubu yapılmamış, açılış tamamlanmamış —, S24 `s19_devir` listesi, Mutabakat uyarıları) kümeye GİRMEZ | Devir redli eski senaryolarda (s32, s124a/b, s125) ve birim testlerinde red kaydına `nedenler` anahtarı eklenir (değer = tek kod); `kod` değişmez | KD2-09 (ilk nedende kesilir), KD2-10 (durdurmayan Kesin Değil — eksi stok — kümeye girer) |
| KD2-6 | S184 / S215 okuması (§2; §3 madde 5) | Dilde hesapsız POS tahsilatı ve "Devir Kapanışı" YOK (bakım 12 Ş7 DENENMEYEN); K-D KD13: Devir Kapanışı kolu DENENMEYEN (S215 metni yoktu) | YENİ olaylar: `hesapsiz_pos {cari, tutar}` (hesabı atanmamış POS tahsilatı) ve `devir_kapanisi {yol: "pos"}` (POS hesaplarının Devir Kapanışı; başka yol senaryo hatası — DENENMEYEN). Kural (S184 = A + S179'un "Devir Kapanışı gününden önceyse 519" kolu): hesapsız POS tahsilatının tarihi POS yolunun etkin Devir Kapanışı günlerinin EN GEÇİNDEN önceyse (kesin küçük; aynı gün sınırın içi — S189 benzeri, kâhin yorumu) B 519 / A CH (K-14); değilse ya da Devir Kapanışı yoksa B 108.00 "Hesabı Atanmamış (POS)" / A CH (S184 metni "yapılmazsa 108.00'da kalır"). Modül `pos_atanmamis` (Anlık Durum kovası) = 108.00. K3 şüpheliden düşme `hesapsiz_hareket` gibi. S183 kilit susması (Ş9) aynen. Devirde 108.00 bakiyesi yeni yıla AYNEN açılır (`devir_pos_atanmamis`, kapanış = açılış); Devir Kapanışı yapılmışsa satır zaten 519'dadır (S215 = "yeni kural yok, S184'ün sonucu"). Banka (havale) yolunun Hesabı Atanmamış kovası SUSMAYA devam eder (girdi yalnız POS'u okuyor; DENENMEYEN) | Yok (dilde olay yoktu) | KD2-11 (Devir Kapanışı yapılmamış hesapsız POS 519'a), KD2-12 (devirde 108.00 açılışı yok) |
| KD2-7 | §3 madde 6 (BAŞ MİMAR KARARI 27.11 15:00) | Aynı yılın ikinci devri ve devredilmiş yıldan önceki yılın devri denetlenmiyordu (yeni yıl dosyasından anlamsız arşiv üretirdi); Geri Al → yeniden devir s133 + birim testiyle AYNI | Ön denetimde: yıl(K) için yapılmış (geri alınmamış) devir varsa `DEVIR_YIL_DEVREDILDI`; yıl(K)'dan SONRAKİ bir yılın devri varsa `DEVIR_SONRAKI_YIL_DEVREDILDI`; ikisi de ret kümesine (KD2-5). Devri Geri Al → yeniden devir: ikinci devrin raporu ilk devirle AYNI (s133 + birim testi aynen; yeni senaryo sırayla gösterir) | Yok | KD2-13 (aynı yılın ikinci devri geçer), KD2-14 (önceki yılın devri geçer) |
| KD2-8 | "Kilidi Aç → Yeniden Kilitle" / "kilit geri alınır" (S-KD-1 / S-KD-2 kararlarının sözü; EK-2B 28 "kilit kaldırılınca kural o dönem için kalkar"; B14) | Dilde yok (Ş11) | YENİ olay `donem_kilidi_ac {tarih?}`: kilit `tarih`e geri alınır (verilmezse tamamen kalkar); açılan dönemin (tarih > yeni kilit) 2.4.9 donmuş satırları KALDIRILIR, o dönem güncel kuralla türetilir (kararın "fark temizlenince geçer"inin tek karşılığı). Yeniden kilitleme (`donem_kilitle`, kuralsız) güncel kuralla aynı türetmeyi dondurur (kâhinde ayrıca kopya gerekmez). S19 etkin kilidi = min(yazılış, güncel) aynen. Yeni yıl dosyasında devir tabanı K'nin altına inilmez (BM§2 (6) "kilit kaldırılsa da"; kilit tabana çekilir). Kâhin SUSAR: etkin Kural Farkı Düzeltme Fişi varken donmuş satır düşüren kilit açma (S185 fişin akıbetini söylemiyor — çift düzeltme; KULLANICIYA SORULMALI 3); kilitsiz dosyada ya da ileri tarihe açma (senaryo hatası) | Yok | KD2-15 (kilit açma donmuş satırları düşürmez) |
| KD2-9 | KAPSAM DIŞI (§3) | — | Ödeme Hatırlatma devirli = devirsiz, WhatsApp, devrin uygulama hataları, Devri Geri Al / Yenile redleri bu bakımda MODELLENMEDİ | — | — |

### KULLANICIYA SORULMALI (ön liste — kod sırasında kesinleşir; bu bölüm yorum commit'indedir)
1. S-T2-1 penceresi (K+1 ile mahsup günü arası): kararın örneği "01.01–29.01 gecikmiş 400" diyor; kâhinin "t itibarıyla" okumasında DEVİRSİZ dosyada bile 01.01–16.01 gecikmiş 250 (mahsup 17.01'de doğar), 17.01–29.01 400.
2. S-T2-1 ayırması bakiyesi 0 carinin K'de iki yönlü açık kalemini bırakıyorsa (UÇ).
3. Etkin Kural Farkı Düzeltme Fişi varken Kilidi Aç (UÇ).
4. Birden çok POS hesabı farklı Devir Kapanışı günleri taşıyor ve hesapsız POS satırı aralarında (UÇ; Ş4 benzeri).

### Yorumun kod sırasında netleşen yerleri (yorum commit'inden SONRA — açıkça)
- KD2-1: devir değişmezi `m2_gecikmis_ayni` tarih kümesine K sonrası (aktif) Mahsup Et'in günü ve ertesi EKLENDİ — mahsup madde üretmediği için "son tarih" onu görmüyordu, değişmez S-T2-1'e kördü
  (eski modelde `test_ST21_devirsiz_es_…` "[] is not true" ile kırmızı; mutant KD2-17). Ayrılmış / ayrılmamış iki K durumu: devir satırı (defter + kuyruk) AYRILMAMIŞ kalemleri taşır; yeni yıl
  kuyruğu t'ye kadar aktif bir ayırıcı mahsup görürse ayrılmış kalemleri tam geçmişten (arşiv + bu dosyanın kendi kayıtları) YENİDEN hesaplar (`Dosya._devir_kalemleri`, önbellekli); Devir Raporu
  `acilis.acik_kalemler` / `ekstre` / `cariler.acilis` devir anındaki ayrılmış durumdan. Cari kalem hesabı ortak yardımcıya taşındı (`cari_devir_kalemleri`; davranış aynı — G3: eski senaryoların
  devir açık kalemlerinin hiçbiri değişmedi).
- KD2-5: red metni (`neden`) "KOD: neden · KOD: neden" birleşik; sözleşme `nedenler` kümesidir (metin karşılaştırılmaz).
- KD2-6: `devir_kapanisi` POS HESABINI taşımaz (yol düzeyinde) → "birden çok POS hesabı, farklı Devir Kapanışı günleri" kâhin dilinde kurulamaz (DENENMEYEN; ön listedeki soru 4 düştü).
- Rastgele: tohum 8 (yoğunluk 1) "kuyruk yakınsamadı: C2 2026-12-31" — eklerden BAĞIMSIZ (eksiz de, bakımdan önceki kâhinin `g3-eski` kopyasında da aynı hata; SONRAYA 1) → K-D 2 ekleri tohum 9'da.

### Rastgele üretici (bakım K-D 2)
- Tohum 4 / 7'nin Excel kartı EXD1'e K sonrası yükleme anı (2027-01-05) eklendi: S-KD-3 = B ile yok sayılır — tohum 7'nin beklenen dosyası BAYT BAYT aynı kaldı (yalnız senaryo dosyasında yeni alan;
  eski modelde tohum 7 B5 susmasıyla kırmızı — yükleme anının dişi).
- YENİ tohum 9 (`KD2_TOHUMLAR`; yalnız `BakimKD2.test_KD2_rastgele_tohum_ekleri`, yoğunluk 1 — mutasyon süresi): rastgele sayı tüketmeyen hesapsız POS × Devir Kapanışı ekleri (03.10 → 519,
  01.04 Devir Kapanışı, 10.09 → 108.00); red yok, bütün değişmezler, devirsiz eşle son bilanço aktifi ve iki tarihte gecikmiş aynı, yeni yıl mizanında 108.00 açılışı var.
- S-T2-1 rastgeleye EKLENMEDİ: `uretici.devirsiz()` kilidi K sonrası ilk kaydın önüne koyar (S24 eşi) — mahsubu kilitsiz yazılmış saymanın dil karşılığı yok (SONRAYA 2); devir değişmezi m2'nin
  devirsiz eşi (`kilitli_kopya`) mahsubu zaten muaf tutar.

### Elle beklenenlerin yazılış sırası (bakım K-D 2)
- fe01fae4: kural başına yorum (KODDAN ÖNCE). 4368a171: 15 yeni elle senaryo (s136a/b … s143a/b), değişen eski beklenti (s91 mz0 / mz1), değişen / yeni birim testleri (`test_KD4_…`,
  `test_KD9_…`, `test_B5_pencere_kalkti_…`, `BakimKD2` 8 test) ve üretici ekleri model DEĞİŞTİRİLMEDEN ÖNCE commit'lendi.
- Eski modelle (`kd2-eski-model-kirmizi-utc`, 4368a171 + eski model kopyası): 272 testten 24 kırmızı, HEPSİ beklenen nedenle — yeni olay yok (`_o_donem_kilidi_ac`, `_o_hesapsiz_pos`:
  s139b, s141, s143a/b, KD2-8, rastgele ekleri), `nedenler` yok, K-D'nin üç susması (S-3 alt defter / fiş K'den sonra: s139a, KD4, SKD1; B5: s140, KD9, SKD3, tohum 7), ayırma yok (s136a g2 25000 ≠ 40000,
  s137a 25000 ≠ 35000, s137c 25000 ≠ 40000, s138a Açık Faturalar [S3, A2] ≠ []), §3 madde 6 reddi yok (s142), B5 penceresi (s91 KeyError, B5 pencere 0 ≠ 2000), m2 mahsup gününe kör,
  bakiye 0 susması yok, Dosyalar. Eski modelde YEŞİL kalan yeni testler (var olan kural zaten karşılıyor): s136b, s138b (devirsiz eşler), s137b (devirden önce silinen mahsup), s137d
  (kilit = K iken yazılmış mahsup — KD2-1 (iv)), `test_SKD1_fark_yokken_ret_yok`.
- Model değiştikten sonra ilk birim koşusunda iki kırmızı: tohum 8 yakınsama (taban kâhinde de → tohum 9) ve m2'nin mahsup gününe körlüğü (değişmez düzeltildi — yukarıda). Elle değerlerin
  HİÇBİRİ değişmedi; ilk tam koşu 271/272 (tek kırmızı Dosyalar — beklenenler yeniden yazılmadan önce).

### Önceki beklentilerle çelişen yerler (eski → yeni, nedeni; G3 — `docs/kanit/2026-11-27/kd2-g3-*`, betik `kd2-g3-betik.py`)
- Karşılaştırma: bakımdan önceki `senaryolar/` (t251-kd-tur1, kendi commit'im yokken çalışma ağacından kopya; git geçmişi okunmadı) ↔ yeni; 80.622 yaprak. Eski senaryolarda değişen 46 yaprak,
  BEKLENMEYEN 0:
  | Sınıf | Yaprak | Neden |
  |---|---|---|
  | s91 elle (senaryo dosyası) | 4 | KD2-4 (S-KD-3 = B): `mz0` 120\|C1 0 → 2000, 519 −1200 → −3200; `mz1` 120\|C2 borç 0 → 700, 519 alacak 500 → 1200 — KG-5 maddesi Kayıt Tarihi'nde |
  | s91 beklenen (mizan mz0 / mz1 satırları, ana hesaplar, toplamlar) | 31 | KD2-4: aynı neden (madde 10.02 / 05.03'e geldi) |
  | Devir red kaydı `nedenler` (s32 ×2, s124a, s124b, s125) | 5 | KD2-5: yeni anahtar, değer = tek kod (`kod` değişmedi) |
  | Devir red metni `neden` (aynı 5 red) | 5 | KD2-5: "KOD: neden" birleşik metin |
  | rastgele-7 senaryo (EXD1 `yukleme_ani`) | 1 | KD2-4: yeni alan; tohum 7 BEKLENEN DOSYASI DEĞİŞMEDİ (yükleme anı yok sayılır) |
  | YENİ | 3.661 | s136a … s143b |
- Döküm iki saat diliminde bayt bayt aynı (`kd2-g3-dokum-utc.json` = `-ist.json`).

### KULLANICIYA SORULMALI (kodlanmadı ya da kâhin susuyor; SORU DÜZENİ 06.11 09:01; "yaygın programlarda": belge OKUNMADI)
1. **S-T2-1 penceresi — mahsubun gününden ÖNCEKİ tarihler için gecikmiş (UÇ).** Kararın örneğinde devirsiz durum "01.01–29.01 gecikmiş 400" diye yazılmış. Kâhinin bütün raporları "t itibarıyla"dır
   (t'den sonra tarihli kayıt t'nin sonucunu değiştirmez — karar (1) / (2), EK-2B 23 / 24): 17.01 tarihli mahsup 01.01–16.01'de henüz yoktur → DEVİRSİZ dosyada bile 01.01–16.01 gecikmiş 25000,
   17.01–29.01 40000 (s136b `g1` / `g2`). Kâhin devirli dosyayı da böyle kurdu (her gün devirli = devirsiz). (A) böyle kalsın — mahsup kendi gününden itibaren etkili (önerilen; geriye dönük
   hatırlatma tutarı o günün kayıtlarıyla). (B) geriye dönük: mahsup girilince 01.01'den itibaren 400 — iki dosyada da TYK'nın "kendi tarihinde" kuralı değişir (bütün bağlar için genel kural
   değişikliği). (C) Uç durum böyle kalsın (BİLİNEN SINIR) — yalnız mahsubun gününden önceki tarihli geçmiş raporlarda fark görünür. Öneri A.
2. **S-T2-1 ayırması bakiyesi 0 caride iki yönlü açık kalem bırakıyor (UÇ; kâhin SUSAR).** Örnek (`test_ST21_bakiyesi_sifir_…`): Kasım satışı 400 Aralık'ta 400 bağsız tahsilatla kapandı (K'de bakiye 0);
   Ocak alışı 150 ile Kasım satışı mahsup → devir Kasım satışının 150'sini ayırır, tahsilatın 150'si avans kalır → K'de S1 150 borç + 150 alacak, bakiye 0; M12'ye göre bakiyesi 0 cariye devir satırı
   yok. (A) iki kalem devir satırsız yeni yıla taşınır (ekstrede iki satır, bakiye 0; devirli = devirsiz) — önerilen. (B) bakiyesi 0 caride ayırma yapılmaz (o caride S-T2-1 = A sonucu: mahsup
   yeni yılda etkisiz). (C) Uç durum böyle kalsın (BİLİNEN SINIR; kâhin susar). Öneri A.
3. **Etkin Kural Farkı Düzeltme Fişi varken Kilidi Aç (UÇ; kâhin SUSAR — S185 fişin akıbetini söylemiyor).** Örnek (`test_KD2_8_…`): 2.4.9 kilidi 30.06.2026, açılış çeki 3.000 (602), fiş 01.07.2026
   yazıldı (B 602 / A 519); sonra kilit tamamen açılırsa donmuş defter kalkar, 2026 güncel kuralla 519 → fiş ikinci kez düzeltir (602 3.000 borç bakiyesi, 519 −6.000). (A) Kilidi Aç reddedilir:
   "Önce Kural Farkı Düzeltme Fişi'ni ters kaydedin" (önerilen; DEVİR NEDEN DURDU'nun cümle düzeniyle). (B) Kilidi Aç fişi kendiliğinden ters kaydeder. (C) Uç durum böyle kalsın (BİLİNEN SINIR).
   Öneri A.
- BAŞ MİMAR değerlendirir (kâhin yorumu, kodlandı): KD2-1 (iv) (kilit = K iken yazılmış mahsup ayırmaz — devirli = devirsiz ölçütünün tek okuması); KD2-3 (kilit K'de fişsiz fark: S-3 ve S-KD-2
  nedenleri BİRLİKTE); KD2-4 (S-KD-3 = B GENEL okundu — B5 kalktı; program 2.5.0'da B5 ile yazıyorsa s91'de fark çıkar); KD2-6 (Devir Kapanışı günüyle aynı gün hesapsız POS → 108.00, S189
  benzeri); KD2-8 (Kilidi Aç açılan dönemin donmuş satırlarını düşürür; yeni yılda devir tabanına çekilir); KD2-7 (zincirde `DEVIR_YIL_DEVREDILDI` ve `DEVIR_SONRAKI_YIL_DEVREDILDI` birlikte olabilir).
- Sürer: önceki bakımların KULLANICIYA SORULMALI maddeleri aynen; K-D'nin üç sorusu (S-KD-1 / 2 / 3) bu bakımda KAPANDI.

### Yeni senaryolar, testler ve mutasyonlar
- Elle senaryolar (girdi §3 sınıfı → senaryo): (0) S-T2-1 → s136a / s136b (kararın örneği, alış yönü, devirli / devirsiz), s137a (kısmi), s137b (mahsup devirden önce silindi), s137c (devirden
  sonra silindi), s137d (kilit = K iken yazılmış mahsup), s138a / s138b (satış yönü) · (1) S-KD-1 → `test_SKD1_…` (JSON kurulamaz — KD2-2), `test_KD4_…` (a), s139b · (2) S-KD-2 → s139a (kilit K'de),
  s139b (kilit hiç yok), s125 (kilit K'den önce — var olan, değişmedi), `test_KD4_…` (b) · (3) S-KD-3 → s140 (kararın örneği 9.000; K günü; K+1 günü), `test_KD9_…`, `test_SKD3_…`, s91 ·
  (4) ret kümesi → s141 (üç → iki → bir → geçer; eksi stok kümeye girmez), s142 (iki nedenli iki red), `test_ret_nedenleri_kumesi_durdurmayan_girmez` · (5) S184 / S215 → s143a (Devir Kapanışı yok),
  s143b (var), tohum 9 · (6) §3 madde 6 → s142; Geri Al → yeniden devir: s142 (d1 = d2), s133 + `test_KD23_…` (var olan).
- Birim testleri `BakimKD2` (8): S-KD-1 kilit aç / yeniden kilitle, fark yokken ret yok, Kilidi Aç (etkin fişte susma, ters kayıttan sonra açılır, devir tabanı, senaryo hatası), yükleme anı yok sayılır
  (üç anla bütün çıktı aynı), m2'nin S-T2-1 dişi, bakiye 0 susması, durdurmayan durumlar + iki K nedeni, rastgele tohum 9. Değişen: `test_KD4_…`, `test_KD9_…`, `test_B5_pencere_kalkti_…`.
  Toplam test 249 → 272.
- Mutantlar KD2-01, KD2-01b, KD2-02 … KD2-20 (21); kaldırılan B90 (artık kural), B90c (pencere kodu kalktı); metni yeni koda taşınan: M-satır 84 (fiş kimliği), 92 (`artik`), 136 (vade), N21
  (`bugun`), KD04 (susma kolu kalktı), KD05 (`_acilislar`'a). Toplam 347 → 366.

### Sürücü için — devir reddinin ve ret nedenleri kümesinin çıktı sözleşmesi (kâhin tarafı; sürücüye DOKUNULMADI)
- **Red kaydı** (kök `redler[]`): `{olay, tur: "devir", kod, neden, nedenler}` — `nedenler` = o anda gerçekleşen BÜTÜN durdurma nedenlerinin kodları (KÜME; kâhin sıralı yazar, sürücü sırasız
  karşılaştırır); `kod` = `nedenler[0]` (geriye uyum); `neden` metni kâhinindir, KARŞILAŞTIRILMAZ (cümle programın işi — DEVİR NEDEN DURDU). Redde HİÇBİR şey değişmez: `devirler` / arşiv yok,
  devir öncesi bütün raporlar aynı. Program ön denetiminin DURDURAN nedenleri kümesi ↔ `nedenler`; programın UYARILARI (durdurmayan) kümeye GİRMEMELİ (s141: eksi stok varken devir geçer).
- **Kodlar** (durum → kullanıcının yolu; sürücü programın Türkçe cümlesini bu duruma eşler):
  | Kod | Durum (o anda) | Kâhinde çıkış yolu |
  |---|---|---|
  | `DEVIR_K_31_ARALIK` | K bir 31 Aralık değil (M11) | K'yi 31 Aralık seç |
  | `DEVIR_K_GELECEK` | K ≥ bugün | geçmiş bir yıl sonu |
  | `DEVIR_YIL_DEVREDILDI` | yıl(K) için geri alınmamış devir var | Devri Yenile / Devri Geri Al |
  | `DEVIR_SONRAKI_YIL_DEVREDILDI` | yıl(K)'dan sonraki bir yılın devri var | — (zincirin sonundan geri al) |
  | `DEVIR_ACILIS_OLABILIR` | "Açılış Olabilir" listesinde onay bekleyen aday (tarihi ne olursa olsun) | `acilis_onayla` onay / red |
  | `DEVIR_KURAL_FARKI` | fişle düzeltilebilir (alt defter DIŞI) Kural Değişikliği Farkı, etkin fiş yok | `kural_farki_duzelt` |
  | `DEVIR_KURAL_FARKI_ALT_DEFTER` | alt defter hesaplarında fark (toplam 0 olsa da) | `donem_kilidi_ac` → `donem_kilitle` |
  | `DEVIR_KURAL_FARKI_YENI_YIL` | (a) fişsiz fark ve kilit ≥ K (fiş K+1'e düşer) ya da (b) etkin fiş K'den sonra | (b'de `fis_ters`) → `donem_kilidi_ac {yıl içinde}` → `kural_farki_duzelt` → `donem_kilitle` |
- **Yeni olaylar**: `donem_kilidi_ac {tarih?}` (programın Dönem Kilidi'ni geri alma / kaldırma), `kural_farki_duzelt {id?}`, `hesapsiz_pos {cari, tutar}` (hesabı atanmamış POS tahsilatı), `devir_kapanisi
  {tarih, yol: "pos"}` (banka modülünün POS Devir Kapanışı). Yeni modül anahtarı `pos_atanmamis` (Anlık Durum "Hesabı Atanmamış" POS kovası) = defter 108.00; devirde `devir_pos_atanmamis` açılışı.
- **S-T2-1 Devir Raporu**: `acilis.acik_kalemler` ayrılmış durum (s136a: `fatura:S1` 40000 + `fatura:A1` −15000; s138a: `fatura:S1` 15000, `cariler.C3.acilis` −5000); yeni yıl `gecikmis` / `acik_kalemler`
  / `acik_faturalar` her t'de devirsizle aynı — mahsubun gününden önceki tarihler KULLANICIYA SORULMALI 1 açıkken YAYIN KAPISI sayılmaz (s136a `g1`, s137a / c `g1`, s138a `g1` / `g2`).
- **Kâhinin sustuğu (senaryo kurulmaz)**: S-T2-1 bakiye 0 caride / kart taksiti ya da şüpheli kuyruğuyla birleşim; etkin fişle donmuş satır düşüren Kilidi Aç; Devir Kapanışı banka / kart yolu;
  hesapsız havalenin Hesabı Atanmamış kovası (bakım 12 Ş3 aynen); K-D'nin sürenleri (yeni yılda hesapsız havale, 691 ≠ 0).

### SONRAYA (2.5.1 iç düzen — kullanıcı 20.11 kuralı; programı etkilemez)
1. Rastgele tohum 8 (yoğunluk 1) "kuyruk yakınsamadı: C2 2026-12-31" — bakımdan önceki kâhinde de (K-D SONRAYA 1'in ailesi); yakınsama sınırı ayrı bakımda.
2. S-T2-1 rastgele üreticide yok (`devirsiz()` kilit konumu — yukarıda).
3. K-D SONRAYA 2–4 sürer (`ilk_kaynak` senaryosu, M-11 yılsız 590, `--denetle` özet satırı → `kd2-denetle-*` yine BELİRSİZ, içerik "güncel"); README "Dosyalar" tablosundaki sayaçlar eski.

### DENENMEYEN (bu bakım)
- Programla karşılaştırma (devir programda yok; sürücü ayrı ajan). Devri Yenile × S-T2-1 (kod yolu `devirsiz_dosya` ile kuruldu, senaryo yok); zincirleme (ikinci) devirde S-T2-1 ayırması;
  Devir Kapanışı'nın POS hesabı düzeyi ve banka / kart yolu; fatura görünümünde (Açık Faturalar) kısmi mahsuplu devir açık kalemi (devir açık kalemi TYK kalanıyla taşınır — s137a'da `af` denetlenmedi);
  Kilidi Aç'ın arşiv dosyasında kullanımı (arşiv salt okunur; olay yalnız canlı dosyaya). KAPSAM DIŞI: Ödeme Hatırlatma, WhatsApp, devrin uygulama hataları, Geri Al / Yenile redleri.

### Kanıt (`docs/kanit/2026-11-27/kd2-*`; koşu betiği `kd2-kos.sh` — `test` / `denetle` / `g3` / `yeni` / `tam` / `eski`; her koşu `node tools/kanit.mjs kos`, `flock -s` ölçüm kilidi, süre sınırı kilidin içinde, ≤ 40 dk parçalar)
- Ölçülen kâhin modeli fec50b83 (sonraki commit'ler model.py'ye dokunmadı: G3 betiği, README, mutasyon koşucusu, kanıt). `kd2-taban-test-utc`: bakımdan önce (t251-kd-tur1) 249/249.
  `kd2-eski-model-kirmizi-utc` (4368a171 senaryo / test + eski model kopyası): 272 testten 24 kırmızı, hepsi beklenen nedenle ("Elle beklenenlerin yazılış sırası (bakım K-D 2)").
- `kd2-test-utc / -ist`: 272/272 (çıkış 0). `kd2-denetle-*`: içerik "güncel", çıkış 0 (araç özet satırı tanımadığı için BELİRSİZ yazıyor — SONRAYA 3; aynı denetim `Dosyalar` testinde 272'nin
  içinde YEŞİL). `kd2-g3-*`: BEKLENMEYEN 0, döküm iki saat diliminde bayt bayt aynı (`kd2-g3-dokum-utc/ist.json`). `kd2-tohum8-*`: tohum 8 yakınsama hatası bakımdan önceki kâhinde de; tohum 9 yeşil.
- Yeni mutantlar (MUTASYON_ARALIK 345:366): `kd2-mutasyon-yeni-utc / -ist` 21/21 ÖLDÜ (temel 266 test 0 kırmızı). Önceki denemeler korundu: `kd2-mutasyon-yeni-ilk-deneme-utc` (18/21 — KD2-16 / 17 / 18
  sağ kaldı çünkü koşucu `BakimKD2` sınıfını koşmuyordu, KD2-19 parçası sözdizimi bozuktu; ikisi de düzeltildi, 10d9b55a), `kd2-mutasyon-yeni-ist-durdurulan` (eski koşucuyla başlamıştı, kendi
  sürecim durduruldu).
- Tam mutasyon (EN SONDA, iki saat dilimi AYRI arka plan işleri, her parça kendi 40 dk sınırıyla): UTC `kd2-mutasyon1-utc` (0:61, tam koşu) + `2b`, `3`, `4`, `5`, `6` (61:366, `MUTASYON_HIZLI=1` —
  ilk kırmızıda duran kip, 22b33026) = 61 × 6 = **366/366 ÖLDÜ**; İstanbul `kd2-mutasyon1-ist` … `6-ist` (0:366, hızlı kip) = **366/366 ÖLDÜ**; her parçada temel 266 test 0 kırmızı, çıkış 0.
  UTC'nin ilk 61:122 koşusu (`kd2-mutasyon2-utc-sinira-takilan.log`) yük ~8 iken 40 dk sınırına takıldı (41 ÖLDÜ, sağ kalan yok; BELİRSİZ — ders 55) → yalnız o parça hızlı kipte yeniden koşuldu (2b).
  Hızlı kipte ölü mutantın kırmızı test sayısı 1 görünür (kip ilk kırmızıda durur); sağ kalan mutant yine bütün testleri koşar.
- Ortam: 4 çekirdek; koşular boyunca yük 2,4–8,5 (başka ajanların işleri), boş disk 11–14 GB, kullanılabilir bellek 11–14 GB.

## Kâhin bakımı K-D 3 (2.5.1; 27.11.2026; kodu görmeyen ajan; devir bakımı 3 — kullanıcı kararları 27.11 S-KD2-3 = A, S-SUR-1 = B, S-SUR-2 = A, S-UZ-1 = A, S-T5-1 = A + uzman görüşünün kâhin tarafı + kâhin ↔ devir planı karşılaştırmasının yedi maddesi + bakım 2'den kalanlar)

### Kaynaklar ve bağımsızlık
- TEK yeni karar kaynağı: `docs/devir/2.5.1-DEVAM/kd3-kararlar.md` (ana ağaçtan okundu, kopyalanmadı); önceki girdiler `kd2-kararlar.md`, `kd-kararlar.md` (değişmedi) ve bu README.
- Okunan: `CLAUDE.md` (oturum bağlamında), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (tamamı), üç girdi dosyası (tamamı), görev metni (tamamı); bu README'nin satır 1–249, K-D ve K-D 2 bölümleri (tamamı) ve başlık
  listesi; kural kitabı D-04, H-07, F-07…F-09, M-07, N-09…N-11, KG-20 satırları; EK-1 M1c, M1d, M2, M5, M12, E6; EK-2 satır 236 / 244 / 305 (Kartı Kapat — Borçta Kalsın); çekirdek planı başlıkları, §13,
  §14; `docs/devir/DEVIR-PLANI.md` YALNIZ G2, G3, G7, G13, G14, §0, §1, §4, §8, §11. Kâhin kaynakları: `model.py`, `senaryolar_elle.py`, `test_model.py`, `mutasyon.py`, `uretici.py`, `uret_beklenen.py`;
  önceki bakımın koşu betiği (`docs/kanit/2026-11-27/kd2-kos.sh`, biçim örneği) ve kanıt özetleri (süre için).
- OKUNMADI: `server/`, `client/`, `bulut/`, `tools/` (yalnız `node tools/kanit.mjs kos` ÇALIŞTIRILDI), programın testleri, `test/e2e/`, `test/mutabakat/`, sürücü klasörü, öbür kâhinler, başka ajanların
  `docs/kanit/**` dosyaları, iş listeleri, `docs/devir/D3-D4-TASARIM.md`, `docs/devir/D2-ALTYAPI-TASARIM.md`, `docs/devir/2.5.0-DEVAM/`, `docs/devir/2.5.1-DEVAM/` (üç girdi hariç; `sur-*`, `d3*`, `pc5c-*`
  açılmadı), `docs/devir/C5C-ILKE-TASLAK.md`, `docs/erp/*-TASARIM.md`, git geçmişi. Program çalıştırılmadı (bu bakımda programla karşılaştırma YOK).
- Girdinin "program bugün … veriyor" cümleleri kural kaynağı yapılmadı (girdinin kendi uyarısı); kural, seçilen şıkkın metni.

### Karar metinleri (girdiden; etiketleri AYNEN — tam metin girdide)
- **S-KD2-3 = A:** Kural Farkı Düzeltme Fişi etkinken Dönem Kilidi'nin "Kilidi Aç"ı REDDEDİLİR; ileti "önce düzeltme fişini ters kaydedin" (DEVİR NEDEN DURDU düzeninin dört alanıyla).
- **S-SUR-1 = B:** POS ile alınmış tahsilatın kısmi iadesi iade edilen tahsilatı azaltır, tahsilatın kapattığı fatura o kadar yeniden açılır, kendi vadesiyle (örnek: fatura 627,63 açık; 12.11'de gecikmiş 627,63).
- **S-SUR-2 = A:** "Borçta Kalsın" ile kapatılan kartın vadesi gelmemiş kalanı açık kalemde kartın kendi BELGE tarihini taşır (örnek kart 01.05.2026, Kartı Kapat 01.11.2026 → belge 01.05); vade S220 = A ile aynı (01.11).
- **S-UZ-1 = A:** devirle gelen açılışlar (cari açılışı, açık fatura, taksit kartının açılışı, çek / senet açılışı) YALNIZ bakiyede; satış / tahsilat / ödeme raporlarına GİRMEZ (Ocak tahsilatı 1.000,
  Ocak satışı 0, açılış 6.000 ayrı satırda, güncel açık bakiye 5.000); 03.10.2026 kuralı (tahsilat toplamı Excel'den gelen önceden ödeneni dahil eder) yalnız Excel'den elle girilen açılışa.
- **S-T5-1 = A:** bakiyesi 0 caride devir, yeni yılda yapılmış Mahsup Et yüzünden (S-T2-1 = B) bir açık satış kalemi ve bir avans taşıyorsa avans NET DEVİR SATIRINDA: "Sadece Bakiyeyi Aktar"da 150 alacak
  Devir Bakiyesi satırı + 150 açık satış kalemi; "Borç ve Alacakları Aktar"da Borç / Alacak Toplamı satırları + 150 açık kalem; bakiye 0. Bakım 2'nin "devir satırı OLMADAN" okuması DÜZELDİ.
- **S-T4-1 = A** (aynı iletiden; bilgi): kilitten sonra kurulan bağ faturanın kilit anındaki bağsız kapanışını KAYDIRMAZ — girdi: kâhinde değişiklik gerekmez, denetimi gösterilir.
- **Uzman (kâhine düşen (1), (4), (5)):** ilk kabul testi AYNEN kalıcı; stokta ürün ürün değişmez (arşiv K miktarı = yeni yıl açılış miktarı ve değeri); çek / senette alınan ve verilen yön × her durum ayrı sınıf.
- **Karşılaştırmanın yedi maddesi:** (1) BM-5 / BM-6 senaryoları; (2) R-1 = S-SUR-1 = B; (3) P-1 = S-SUR-2 = A; (4) S-KD-1 / 2 / 3 denetimi; (5) kalemsiz iadenin MİKTARI (isteğe bağlı; verilirse
  stok miktarı ve değeri); (6) rastgele üretici olayları tarih sırasıyla (ya da "geriye tarihli giriş" ayrı açık sınıf); (7) ödeme rolündeki açık kalem yeni yılda ödeme satırı ve asıl vadesiyle — ayrı sınıf.
- **Bakım 2'den kalanlar:** rastgeleye S-T2-1; tohum 8 "kuyruk yakınsamadı" kök nedeni; DENENMEYEN dört sınıf (Devri Yenile × S-T2-1, zincirleme devirde ayırma, Devir Kapanışı'nın POS hesabı düzeyi,
  kısmi mahsuplu açık kalemin fatura görünümü).

### Kural başına yorum (önce yorum, sonra kod — ders 40; bu bölüm KODDAN ÖNCE commit'lendi)
| # | Karar (girdi satırı) | Modelde bugün (K-D 2 sonu) | Değişecek (kâhin yorumu) | Değişen eski beklenti (eski → yeni, nedeni) | Mutant |
|---|---|---|---|---|---|
| KD3-1 | S-SUR-1 = B (§1.2; §3 madde 2) | `pos_iade` CH'ye AYRI borç kalemi yazıyor (`odeme:<iade>`, vade = iade günü) — seçilmeyen A şıkkı | Defter AYNI (B CH / A 108 ya da 102). Kuyrukta iade satırı ayrı kalem OLMAZ: iade edilen POS tahsilatının CH alacak kalemi iade tutarı kadar AZALIR (iade gününden itibaren "t itibarıyla"; kâhinin S8 / EK-2 K-1 "karşılıksız evrak tahsilat kalemini geri alır" düzeniyle aynı yeniden oynatma — karar (2)). Tahsilat bağlıysa bağlı fatura, bağsızsa S2 sırasıyla kapattığı son kısım o kadar açılır; fatura kendi vadesiyle. Birden çok iade toplanır. Kâhin SUSAR: (a) tahsilat kilitli dönemde (≤ L) iade kilitten sonra — devirde tahsilat arşivde, iade yeni yılda (S11 / karar (3) "kilitli kapanış değişmez" düzeni ile kararın genel sözü iki okuma — KULLANICIYA SORULMALI 1); (b) iade toplamı tahsilatın CH kalemini aşıyor (tahsilatın bir kısmı şüpheliden düşmüş — K3). Kâhin yorumu (BAŞ MİMAR değerlendirir): bağsız tahsilatın kapattığı kalemden sonra gelen bağsız ödemeler yeniden oynatmada başka kaleme kayabilir (KULLANICIYA SORULMALI 2, UÇ) | Elle değerler değişmez (s08, s72: bakiye ve toplamlar her iki şıkta aynı); kuyruk görünümü olan eski senaryo yok → beklenen dosyaları G3'te gösterilir | KD3-01 (iade yine ayrı kalem) |
| KD3-2 | S-SUR-2 = A (§1.2; §3 madde 3) | Kartı Kapat'ta vadesi gelmemiş kalan tek kalem: belge tarihi = kapanış günü, sıra = Kartı Kapat'ın sırası (S205 / M1d) — seçilmeyen B şıkkı | Belge tarihi = kartın KENDİ günü (taksitlerin belge tarihi) ve sırası = kalanı oluşturan ilk taksitin sırası; vade kapanış günü AYNEN (S220 = A / S205). Kapanıştan önce vadesi geçmiş kalemler (S220) zaten kendi taksit tarih / vade / sırasıyla | s121 `ak1b/1/tarih` ve `ak1c/1/tarih` 2026-04-10 → 2026-01-15 (S-SUR-2 = A); s127 devir açık kalemi `kart_kalani:TK2` (vade 01.11) belge tarihi 2026-11-01 → 2026-05-01 ve ekstre açıklaması (beklenen dosyası) | KD3-02 (kapanış günü) |
| KD3-3 | S-UZ-1 = A (§1.3; §2 (1)) | Kâhinde satış / tahsilat / ödeme raporu YOK | En küçük ek: YENİ rapor `donem_toplamlari {bas, son}` → {`satis` (etkin satış faturalarının cari tutarı M + K − T), `tahsilat` (etkin `tahsilat` olaylarının tutarı + 03.10 kuralıyla Kayıt Tarihi dönemdeki Excel kartının önceden ödeneni), `excel_onceden_odenen` (tahsilatın içindeki kısım), `odeme` (etkin `odeme` olaylarının tutarı), `devir_acilis` {cari: devir cari açılışı = K bakiyesi, borç +} ve `devir_acilis_toplam` (AYRI satır)}. Devirle gelen kaynaklar (cari açılışı, açık kalem, taksit kartının K'ye kadar ödeneni, evrak, banka …) dönem toplamlarına GİRMEZ. Ayrıca `cariler` {cari: aynı alanlar} | Yok (yeni rapor) | KD3-03 (devir kartının önceden ödeneni tahsilata girer) |
| KD3-4 | S-KD2-3 = A (§1.1) | Etkin fiş varken donmuş satır düşüren Kilidi Aç'ta kâhin SUSUYOR (S185, K-D 2 SORULMALI 3) | `donem_kilidi_ac`: Kural Farkı Düzeltme Fişi ETKİNKEN (S197 = B: ters kaydedilmemiş) Kilidi Aç REDDEDİLİR — yeni kod `KILIDI_AC_DUZELTME_FISI` (red kaydı; hiçbir şey değişmez). Kararın sözü koşulsuz → donmuş satır düşürmeyen (kısmi) Kilidi Aç da reddedilir (kâhin yorumu, BAŞ MİMAR değerlendirir). Fiş ters kaydedilince geçer (var olan yol). Susma kalkar | `test_KD2_8_…` (a) kolu: susma → red (birim testi; JSON senaryosu yoktu) | KD3-04 (etkin fiş varken Kilidi Aç geçer) |
| KD3-5 | S-T5-1 = A (§5) | Bakiyesi 0 caride S-T2-1 ayırması açık kalem bırakınca kâhin SUSUYOR (`st21_susma`, K-D 2 SORULMALI 2) | Susma kalkar. Devir Raporu: `acik_kalemler` açık satış kalemi; `cariler[c]` {bakiye 0, acilis = −avans}; ekstre "Sadece Bakiyeyi Aktar" → Devir Bakiyesi (alacak, avans) + açık kalem, "Borç ve Alacakları Aktar" → Borç Toplamı / Alacak Toplamı + açık kalem; defterde madde YOK (M3: net 0). Yeni yıl kuyruğu: carinin devir satırı olmasa da (t ≥ ayırıcı mahsubun günü) ayrılmış kalemler (açık satış kalemi + `devir_net` avans) devir gününde yüklenir → her t devirli = devirsiz. Dayanak ayrıca EK-1 M12 "bakiyesi 0 VE açık kalemsiz cariye satır yok" | `test_ST21_bakiyesi_sifir_…` susma → sayılar (birim testi) | KD3-05 (yeni yıl yüklemez), KD3-05b (Devir Raporu satırı yok) |
| KD3-6 | Uzman (1) ilk kabul testi (§2) | Parçaları var (devir, K sonrası devirden önce girilen tahsilat, açık kalem vadesi); satış / tahsilat raporu yok | KD3-3 ile: yeni elle senaryo AYNEN (Aralık fatura 10.000, tahsilat 4.000; 02.01 banka tahsilatı 1.000; 05.01 devir) → açılış 6.000, Ocak tahsilatı 1.000, Ocak satışı 0, güncel açık bakiye 5.000, yaşlandırmada faturanın asıl vadesi | Yok | KD3-03 + var olan M2 mutantları |
| KD3-7 | Uzman (4) stok ürün ürün (§2) | `m5_miktar` değişmezi ürün başına miktar VE değer (arşiv K ↔ devir açılışı) | DEĞİŞMEZ — denetim: yeni elle senaryo (üç ürün: kesirli maliyet, eksi miktar, sıfır miktar) `acilis.stok` ürün ürün + yeni yıl değerlemesi | Yok | KD3-07 (değer toplamdan ilk ürüne) |
| KD3-8 | Uzman (5) çek / senet yön × durum (§2) | `devir_evrak` her durumda (portföy, tahsilde, verildi, ciro, karşılıksız) kendi hesabıyla; elle senaryo kısmi | DEĞİŞMEZ — denetim: yeni elle senaryo (çek ve senet × alınan portföy / tahsilde / ciro / karşılıksız / tahsil edildi, verilen verildi / ödendi; K sonrası açık evrakların işlemi) | Yok | KD3-08 (alınan / verilen yönü karışır) |
| KD3-9 | §3 madde 1 BM-5 (K sonrası Borçta Kalsın kartı) | Devir kartı açık taksitleri kendi tarih / vade / sırasıyla taşınır; yeni yılda Kartı Kapat aynı kuralla | DEĞİŞMEZ (KD3-2 ile) — elle devirli / devirsiz çifti | Yok | KD3-02 |
| KD3-10 | §3 madde 5 kalemsiz iade miktarı | İade faturasında `kalemler` yoksa stok hareketi YOK | Dil eki: `satis_iade_faturasi` / `alis_iade_faturasi`'na isteğe bağlı `miktar` (+ `urun`; verilmezse asıl faturanın TEK kalemli ürünü, değilse senaryo hatası): verilirse iade o miktarı stoğa döndürür (satış iadesi +, alış iadesi −; alış iadesinin değeri iadenin M'si — F-08 / §5.1 "alış iadesi ortalamaya girer"); verilmezse bugünkü gibi | Yok (yeni alan) | KD3-10 (miktar stoğa dönmez) |
| KD3-11 | §3 madde 6 üretici sırası | Üretici K'den önceki ekleri (şüpheli akışı, devir ekleri) sonradan yazıyor | Üretici giriş olaylarını TARİH SIRASIYLA yazar (`M.tarih_sirasi`: aynı tarihte yazılış sırası korunur — kararlı sıralama; rapor / devir / Devri Yenile olayları bulunduğu yerde kalır, öncesi ve sonrası ayrı bölümler). Tarihsiz KDV mahsubu ay sonu tarihli sayılır. GERİYE TARİHLİ GİRİŞ açık sınıf: Devri Yenile düzeltmeleri (tanımı gereği) ve Devri Yenile'den sonraki Ocak KDV mahsubu yenilemesi — olayda `geriye_tarihli: true` | Rastgele tohum senaryo dosyalarında olay SIRASI değişir; beklenen sayılar değişmemeli (aynı gün sırası korunur) — G3'te gösterilir | KD3-11 (üretici sıralamaz) |
| KD3-12 | §3 madde 7 / BM-6 ödeme rolündeki açık kalem | Açık borç kalemi (ör. tedarikçiye fazla ödeme `odeme:<id>`) devirde `tur` "odeme" ve vade = belge günü (S1) ile ayrı açık kalem (M2) | DEĞİŞMEZ — denetim: yeni elle senaryo (tedarikçiye avans ödeme; Devir Raporu `tur` odeme, `vade` asıl gün, ekstre borç sütunu; yeni yılda alışla bağsız kapanır) | Yok | KD3-12 (ödeme kaleminin vadesi K+1) |
| KD3-13 | §3 madde 4 S-KD-1 / 2 / 3 | Bakım 2'de işlendi | DEĞİŞMEZ — denetim: s139a / s139b / s140 / `test_SKD1_…` aynen yeşil | Yok | (mevcut KD2-04 … KD2-08) |
| KD3-14 | S-T4-1 = A (§1.1 NOT) | KD2-1 (iv): kilit = K iken yazılmış mahsup ayırmaz (karar (3)) | DEĞİŞMEZ — denetim: s137d | Yok | (mevcut) |
| KD3-15 | §4 rastgele S-T2-1 | Rastgelede K sonrası Mahsup Et yok | YENİ tohum (KD3_TOHUMLAR, düşük yoğunluk) rastgele sayı tüketmeyen S-T2-1 ekleriyle: ayrı bir müşteri (C6) Aralık satışı + bağsız tahsilat, Ocak'ta (K sonrası, devirden ÖNCE) alış + Mahsup Et — bakiyesi 0 (S-T5-1) ve bakiyeli iki kol. `uretici.devirsiz()` kilidi S-T2-1 eklerinin (kimliği "ST21" ile başlayan) ARKASINA koyar (eş dosyada da mahsup kilitsiz yazılır — kâhinin devirsiz eşinin `kilitli_kopya` muafiyetinin dil karşılığı) | Yok (yeni tohum) | (KD3-05 ve var olan KD2-01 … 03 ile) |
| KD3-16 | §4 tohum 8 kök neden | "kuyruk yakınsamadı: C2 2026-12-31" (taban kâhinde de) | Yeniden üretilir, kök neden yazılır; programa dokunmuyorsa SONRAKİ SÜRÜME | — | — |
| KD3-17 | §4 DENENMEYEN dört sınıf | Senaryo yok | (i) Devri Yenile × S-T2-1 ve (ii) zincirleme (ikinci) devirde ayırma: elle senaryo (dil taşıyor). (iii) Devir Kapanışı'nın POS hesabı düzeyi: dil eki `devir_kapanisi {pos?}`; sınır S179 düzeniyle POS yolunun BÜTÜN hesaplarının Devir Kapanışı günlerinin EN GEÇİ (hesapsız POS satırının hesabı yok); birim testi. (iv) Kısmi mahsuplu açık kalemin fatura görünümü (Açık Faturalar): devir açık kalemi TYK kalanıyla taşındığından karşı yönlü fatura bağsız kapanmışsa devirli ≠ devirsiz olabilir → senaryo + iki okuma çıkarsa kâhin o carinin Açık Faturalar'ında SUSAR (KULLANICIYA SORULMALI) | Yok | — |

### KULLANICIYA SORULMALI (ön liste — kod sırasında kesinleşir; bu bölüm yorum commit'indedir)
1. S-SUR-1: POS tahsilatı kilitli dönemde (ya da devirde arşivde), kısmi iadesi kilitten / devirden sonra (UÇ).
2. S-SUR-1: bağsız POS tahsilatı birden çok kalemi kapatmış ve sonrasında başka bağsız ödeme gelmişse "tahsilatın kapattığı fatura" ile yeniden oynatma farklı faturayı açabilir (UÇ).
3. Kısmi mahsuplu / karşı yönlü faturalı caride devirden sonra Açık Faturalar görünümü (KD3-17 (iv)).

### Yorumun kod sırasında netleşen yerleri (yorum commit'inden SONRA — açıkça)
- KD3-9 (BM-5) — KÂHİN HATASI BULUNDU ve düzeltildi: devirle gelen kart yeni yılda Kartı Kapat ile kapatılınca kâhin kartı yükleme anında "kapalı" sayıyordu (gecişteki `kapali`
  bayrağı yeni yılın kapanışından), kapanış olayı hiçbir şey yapmıyordu → yeni yılda vadesi gelmemiş taksit kendi vadesinde kalıyor, Borçta Kalsın kalemi doğmuyordu (s146a eski modelde
  16.01 gecikmiş 30000, devirsizde 60000 — devirli ≠ devirsiz; devir değişmezi m2 devir ANINDA koştuğu için devirden sonraki Kartı Kapat'ı görmüyordu). Düzeltme: kapalılık arşivden (kart
  kaydında `kapama` yok), yeni yılın kapanışı kendi gününde. Bu, karşılaştırmanın "BM-5 DOĞRULANMADI" satırının kâhin tarafıdır (programla karşılaştırma sürücüde).
- KD3-5: bakiyesi 0 carinin ayrılmış kalemleri için yeni yıl kuyruğuna `devir_sifir` olayı YALNIZ ayrılmış kalem gerçekten varsa eklenir (ilk denemede her bakiyesi 0 cariye eklenmişti;
  zincirleme devirde (s156) arşivin K öncesi olay listesi tam geçmişinkiyle ayrıştı — "kâhin hatası: S-T2-1 … aynı değil"; düzeltildi, değer değişmedi).
- KD3-1 ek: KULLANICIYA SORULMALI 2'nin alt durumu (bağsız POS tahsilatından sonra iadeye kadar başka bağsız alacak) kod sırasında YUMUŞAK susma oldu: kâhin yeniden oynatmayla hesaplar
  ama o carinin `gecikmis` raporuna `kahin_susuyor` {neden: SSUR1_SONRAKI_BAGSIZ} yazar (sürücü o carinin kalem dağılımını karşılaştırmaz). Birim testi bu commit'ten sonra eklendi; eski
  modelde (0737545 kopyası) beklenen nedenle kırmızı (`kd3-eski-model-kirmizi-ek-utc`: (5000, []) ≠ (0, [SSUR1_SONRAKI_BAGSIZ])).
- KD3-15: yeni tohum 10 yerine 13 — tohum 10'da tarih sırasıyla yazılan şüpheli akışının Değersiz Yaz'ı geçersiz (`SUPHELI_YOK`: kayıt tarihten önceki tahsilatlarla kapanmış; sırasız
  yazılışta Değersiz Temmuz'da "yazılmış" sayılıyordu), 11 / 12 yakınsama hatası (KD3-16 ailesi). SONRAKİ SÜRÜME 2.
- KD3-3: ciro ödemesinin tutarı olayda yok → `donem_toplamlari` evrak tutarını alır.

### Elle beklenenlerin yazılış sırası (bakım K-D 3)
- 8e01d587: kural başına yorum (KODDAN ÖNCE). 0737545d: 16 yeni elle senaryo (s144 … s156; s146 / s148 / s149 çiftleri), değişen eski beklenti (s121 `ak1b` / `ak1c` belge tarihi),
  değişen K-D 2 birim testleri (`test_KD2_8_…` susma → red; `test_ST21_bakiyesi_sifir_…` susma → sayılar), `BakimKD3` (9 test), üretici tarih sırası + S-T2-1 ekleri model
  DEĞİŞTİRİLMEDEN ÖNCE commit'lendi.
- Eski modelle (`kd3-eski-model-kirmizi-utc`, 0737545d): 297 testten 33 kırmızı, HEPSİ beklenen nedenle — `tarih_sirasi` yok (13 üretici testi: Rastgele 1/2/3/7, KD5_KD6, KD2/KD3 tohum,
  hijyen 4, üretici sırası), `donem_toplamlari` yok (s147, UZ1), S-SUR-1 (s144 61763 ≠ 62763; iki susma testi "not raised"), S-SUR-2 (s121, s145, s146b belge tarihi), BM-5 kâhin
  hatası (s146a 30000 ≠ 60000), S185 susması (s148a / s148b, KD2-8, SKD23), S-T2-1 bakiye 0 susması (s149a / s149b, ST21 testi), kalemsiz iade (s153 '15' ≠ '14', çok kalemli test),
  POS hesabı testinde YALNIZ tanımsız hesabın reddi (sınır kolu eski modelde de geçti — `pos` alanı zaten bütün kapanışların en geç günüyle sayılıyordu), Açık Faturalar susması yok, Dosyalar. Eski modelde YEŞİL kalan yeni senaryolar (var olan kural zaten karşılıyor — KD3-7, KD3-8,
  KD3-12, KD3-17 (i) / (ii)): s149c (devirsiz eş), s150 (stok ürün ürün), s151 (evrak yön × durum), s152 (ödeme kalemi), s155 (Devri Yenile × S-T2-1), s156 (zincirleme devirde ayırma).
- Model değiştikten sonra ilk koşuda elle değerlerin HİÇBİRİ değişmedi; tek elle kırmızı s156 (yukarıdaki `devir_sifir` kâhin hatası — değer değil) ve Dosyalar.

### Önceki beklentilerle çelişen yerler (eski → yeni, nedeni; G3 — `docs/kanit/2026-11-27/kd3-g3-*`, betik `kd3-g3-betik.py`)
- Karşılaştırma: bakımdan önceki `senaryolar/` (t251-kd2; kendi model commit'im yokken çalışma ağacından kopya — git geçmişi okunmadı) ↔ yeni. Rastgele tohum senaryolarında olaylar
  ÇOKLU KÜME olarak da karşılaştırıldı (sıra dışında aynı). BEKLENMEYEN 0:
  | Sınıf | Yaprak | Neden |
  |---|---|---|
  | rastgele-1/2/3/7 senaryo olay SIRASI | 3.922 | KD3-11 tarih sırası — dört tohumda olay kümesi AYNI (yalnız sıra) |
  | rastgele senaryo `geriye_tarihli` | 8 | KD3-11 açık sınıf (Devri Yenile sonrası Ocak KDV mahsubu yenilemesi) |
  | rastgele-1 / -3 beklenen | 0 | sıra değişti, sayılar BAYT BAYT aynı |
  | rastgele-2 beklenen (devir + yenile açılışı, ekstre C1) | 441 | KD3-1 S-SUR-1 = B: POS iadesi `odeme:k629` (10,00) ayrı kalem değil → `fatura:F366` 617,63 → 627,63 (kararın örneği bu tohumdan); anlam denetimi GEÇTİ |
  | rastgele-7 beklenen (devir + yenile açılışı, ekstre C3 / C4) | 415 | KD3-1: `odeme:k632` kalktı → `fatura:F201` +10,00; KD3-11: otomatik kimlikler yeniden numaralandı (`borc:k335` → `k334`, `k344` → `k343`; tutar / vade / belge tarihi aynı); anlam denetimi GEÇTİ |
  | s121 elle + beklenen | 4 | KD3-2 S-SUR-2 = A: `ak1b/1/tarih`, `ak1c/1/tarih` 2026-04-10 → 2026-01-15 |
  | s127 beklenen | 2 | KD3-2: `kart_kalani:TK2` belge tarihi 2026-11-01 → 2026-05-01, ekstre açıklaması |
  | YENİ | 4.303 | s144 … s156 |
- s08 / s72 (POS iadeli eski senaryolar) beklenen dosyaları DEĞİŞMEDİ (kuyruk raporu yok; defter aynı).

### KULLANICIYA SORULMALI (kodlanmadı ya da kâhin susuyor; SORU DÜZENİ 06.11 09:01; "yaygın programlarda": belge OKUNMADI)
1. **S-SUR-1 — tahsilat kilitli / devredilmiş dönemde, kısmi POS iadesi kilitten / devirden sonra (UÇ; kâhin SUSAR, `test_SSUR1_kilit_ya_da_devir_capraz_iade_susar`).** Örnek: F1 500,00
   (vade 15.12.2026), 28.12 POS tahsilatı 500,00 (bağlı, valör 04.01.2027), 31.12 Dönem Kilidi ya da devir, 02.01.2027 POS iadesi 10,00. (a) Kilitli kapanış değişmez (S11 / karar (3)
   düzeni): iade AYRI borç kalemi, vade iade günü → 02.01'de gecikmiş 0, 03.01'de 10,00; Açık Faturalar'da F1 yok; devirde arşiv salt okunur kalır. (b) Kararın genel sözü kilit / devir
   ayırmaz: F1 10,00 KENDİ vadesiyle (15.12) yeniden açılır → 02.01'de gecikmiş 10,00; Açık Faturalar'da F1 10,00 — devirde yeni yıla arşivdeki faturanın açık kalemi olarak gelmesi
   gerekir. (c) Uç durum böyle kalsın (BİLİNEN SINIR; kâhin susar). Öneri (a) (kilitli dönem ve arşiv değişmez; devirli = devirsiz iki okumada da sağlanır; bakiye / toplam aynı).
2. **S-SUR-1 — bağsız POS tahsilatından sonra iadeye kadar başka bağsız ödeme (UÇ; kâhin yeniden oynatmayla hesaplar, YUMUŞAK susma — `test_SSUR1_bagsiz_…`).** Örnek: F1 100,00
   (vade 10.01), F2 100,00 (20.01), F3 100,00 (30.01); 15.01 bağsız POS 200,00 (F1 + F2); 18.01 bağsız havale 100,00 (F3); 22.01 POS iadesi 50,00. (a) Kâhinin kodu (yeniden oynatma —
   EK-2 K-1 / karar (2) düzeni): POS 150,00 sayılır, havale önce F2'nin açık 50,00'sine → açık F3 50,00 (25.01 gecikmiş 0). (b) Kararın sözü "tahsilatın kapattığı fatura o kadar yeniden
   açılır": F2 50,00 açık (25.01 gecikmiş 50,00), F3 kapalı. (c) Uç durum böyle kalsın (BİLİNEN SINIR). Öneri (b) (kararın sözü; iade asıl tahsilatın eşleşmesini geri alır). Bakiye her
   seçenekte aynı; değişen hangi faturanın açık kaldığı ve gecikme yaşı.
3. **Açık Faturalar — devirden sonra karşı yönlü / kısmi mahsuplu cari (kâhin SUSAR: `susmalar` {kural: KD3-AF}; `test_KD3_AF_…`).** Devir açık fatura kalemini Tek Yükümlülük Kuyruğu
   kalanıyla taşır; karşı yönlü fatura bağsız kapanmışsa yeni yılın Açık Faturalar görünümü devirsizden ayrışır. Örnek (s137a gibi): Aralık satış S1 400,00, Aralık alış A1 150,00, Ocak satış
   S2 300,00, 17.01 Mahsup Et S2 ↔ A1 100,00. Devirsiz 20.01 Açık Faturalar: S1 400,00, S2 200,00, A1 −50,00. Devirli: S1 350,00, S2 200,00 (A1'in bağsız 50,00'si S1'e gömülü). (a) Devir açık
   faturayı FATURA görünümündeki kalanıyla taşır (S1 400,00 ve A1 −150,00 ayrı kalem; kuyruk yeni yılda yine netler — gecikmiş / bakiye aynı) → Açık Faturalar devirli = devirsiz. (b) Böyle
   kalsın: TYK kalanı (Açık Faturalar devirden sonra farklı görünür). (c) Uç durum (BİLİNEN SINIR). Öneri (a) (genel ölçüt DEVİRLİ = DEVİRSİZ; G2 "açık fatura başına kalem, K'deki kalan").
- BAŞ MİMAR değerlendirir (kâhin yorumu, kodlandı): KD3-4 (etkin fiş varken HER Kilidi Aç reddedilir — donmuş satır düşürmeyen kısmi açma da; kararın sözü koşulsuz); KD3-1 (iade tahsilatın
  CH kalemini yeniden oynatmayla azaltır — tek kalemli tahsilatta iki okuma aynı); KD3-17 (iii) (POS hesabı düzeyindeki Devir Kapanışı'nda sınır bütün hesapların en geç günü — S179 düzeni;
  hesapsız satırın hesabı yok); KD3-3 (`donem_toplamlari`: satış = M + K − T, tahsilat = cari tahsilatları + Excel önceden ödeneni; POS iadesi tahsilat toplamından DÜŞÜLMEZ — DENENMEYEN);
  KD3-15 (rastgele S-T2-1 eşinde kilit eklerin arkasına).
- Girdi notu (bilgi): S-T5-1 sorusunun metnindeki "Aralık alışı 150" ile "bakiye 0" birlikte tutmuyor (Aralık alışıyla K bakiyesi −150 olur); kâhin bakım 2'nin örneğiyle (OCAK alışı 150 —
  `test_ST21_bakiyesi_sifir_…`, s149) kurdu. Kural (avans net devir satırında) iki okumada aynı.
- Sürer: önceki bakımların KULLANICIYA SORULMALI maddeleri aynen; K-D 2'nin 2 ve 3. soruları bu bakımda KAPANDI (S-T5-1 = A, S-KD2-3 = A).

### Yeni senaryolar, testler ve mutasyonlar
- Elle senaryolar (girdi sınıfı → senaryo): S-SUR-1 → s144 (kararın örneği 3.577,42 / 189,00 / 10,00; valörden önce / sonra; bağsız tahsilat avansla) · S-SUR-2 → s145 (kart 01.05, Kartı Kapat
  01.11; aynı vadeli Borç Yaz ile S2 sırası; devir açık kalemi) · BM-5 → s146a / s146b (K sonrası Borçta Kalsın, devirli / devirsiz) · S-UZ-1 + uzman (1) → s147 (ilk kabul testi AYNEN;
  Excel önceden ödeneni 03.10) · S-KD2-3 → s148a (kilit K'den önce), s148b (kilit K'de) — "kilit yok" sınıfı kurulamaz (kural farkı donmuş defterden doğar; kilitsiz Kilidi Aç senaryo hatası) ·
  S-T5-1 → s149a (Sadece Bakiyeyi Aktar), s149b (Borç ve Alacakları Aktar), s149c (devirsiz) · uzman (4) → s150 · uzman (5) → s151 · BM-6 / §3 madde 7 → s152 · §3 madde 5 → s153 ·
  bakım 2 DENENMEYEN (i) → s155, (ii) → s156; (iii) → `test_devir_kapanisi_pos_hesabi_duzeyi`; (iv) → `test_KD3_AF_…` · S-T4-1 / S-KD-1/2/3 → var olan s137d, s139a / b, s140 (aynen yeşil).
- Birim testleri `BakimKD3` (10): S-SUR-1 kilit / devir çapraz susması (+ kilit tahsilattan önce kolu), aşım susması + çoklu iade toplanır, bağsız sonrası bağsız ödeme susması, Kilidi Aç reddi
  hiçbir şeyi değiştirmez, rastgele tohum 13 S-T2-1 ekleri, üretici tarih sırası (bütün tohumlar), Devir Kapanışı POS hesabı, Açık Faturalar susması, kalemsiz iade çok kalemli asılda ürün,
  dönem toplamlarında iptal / silinen. Değişen: `test_KD2_8_…` (adı `…reddedilir…`), `test_ST21_bakiyesi_sifir_…` (adı `…devir_satirinda`). Toplam test 272 → 298.
- Mutantlar KD3-01, 01b, 01c, 01d, 02, 03, 04, 05, 05b, 07, 08, 09, 10, 11, 12, 14, 15, 17 (18); kaldırılan KD2-18 (susma kalktı); metni yeni koda taşınan N22 (M12 satırı), N23 (Kartı Kapat
  kalanı), KD2-03 (`did`). Toplam 366 → 383.

### Sürücü için — K-D 3 çıktı sözleşmesi (kâhin tarafı; sürücüye DOKUNULMADI)
- **POS iadesi (S-SUR-1 = B):** defter maddesi aynı (B CH / A 108.<pos> valörden önce, 102.<banka> sonra). Kuyrukta `odeme:<iade>` kalemi YOK; tahsilatın kapattığı fatura iade tutarı
  kadar KENDİ vadesiyle açık (`acik_kalemler`, `acik_faturalar`, `gecikmis` detay, Devir Raporu `acik_kalemler` / ekstre). Kâhinin sustuğu (senaryo kurulmaz / karşılaştırılmaz): tahsilat
  kilitli ya da arşivde (AssertionError "S-SUR-1"); iade tahsilatın CH kalemini aşıyor; `kahin_susuyor` {neden: SSUR1_SONRAKI_BAGSIZ} yazılan carinin kalem dağılımı.
- **Kartı Kapat (S-SUR-2 = A):** vadesi gelmemiş kalan tek `kart_kalani:<kart>` kalemi — `tarih` / Devir Raporu `belge_tarihi` = kartın kendi günü; `vade` = kapanış günü; ekstre
  açıklaması "Devir: <kart> (<kartın günü>)". Devirle gelen kartın yeni yılda kapatılması kendi gününde etkili (BM-5; s146a = s146b).
- **Dönem toplamları (S-UZ-1 = A):** YENİ rapor `donem_toplamlari {bas, son, dosya?}` → `satis`, `tahsilat` (Excel önceden ödeneni DAHİL — `excel_onceden_odenen`), `odeme`, `devir_acilis`
  {cari: K bakiyesi} + `devir_acilis_toplam` (AYRI satır; toplamlara girmez), `cariler`. Programın satış / tahsilat / ödeme raporlarının dönem toplamı ↔ `satis` / `tahsilat` / `odeme`;
  programın "açılış" satırı ↔ `devir_acilis`. POS iadesi / satış iadesi bu raporda ayrı değil (DENENMEYEN).
- **Kilidi Aç reddi (S-KD2-3 = A):** `redler[]` {tur: `donem_kilidi_ac`, kod: `KILIDI_AC_DUZELTME_FISI`, neden (kâhinin dört alanlı metni — KARŞILAŞTIRILMAZ; cümle programın)}; kilit,
  donmuş defter, fiş aynen (s148a / s148b: sonraki raporlar reddin hiçbir şey değiştirmediğini gösterir).
- **Bakiyesi 0 caride S-T2-1 ayırması (S-T5-1 = A):** Devir Raporu `acilis.acik_kalemler` (açık satış kalemi), `acilis.cariler[c]` {bakiye 0, acilis −avans}, `acilis.ekstre[c]` (Devir
  Bakiyesi alacak satırı ya da Borç / Alacak Toplamı satırları + açık kalem), `ekstre_cariler` içinde; `yeni_acilis` 120|c = 0 (defterde madde yok); yeni yılda (mahsubun gününden itibaren)
  `acik_kalemler` avansı `devir_net:<cari>` kalemiyle (vade / belge tarihi = avansın tahsilat günü) gösterir.
- **Kalemsiz iade miktarı:** `satis_iade_faturasi` / `alis_iade_faturasi` + `miktar` (+ `urun`) → `degerleme` / devir `acilis.stok` miktar ve değeri (s153: 14 adet, 19765).
- **Devir Kapanışı POS hesabı:** `devir_kapanisi {tarih, yol: "pos", pos}` — sınır bütün hesapların en geç günü.
- **Açık Faturalar susması:** kök `susmalar` [{kural: "KD3-AF", rapor, cari, tarih, dosya}] — o rapor karşılaştırılmaz (KULLANICIYA SORULMALI 3).
- **Rastgele senaryolar:** olaylar tarih sırasıyla; `geriye_tarihli: true` olaylar (Devri Yenile sonrası Ocak KDV mahsubu) bilinçli geriye tarihli giriştir — araç bunları saati geri
  almadan "geçmiş tarihli kayıt" olarak girer. Tohum 13 (yalnız kâhin testinde) S-T2-1 eklerinin carileri C6 / C7.

### SONRAYA (2.5.1 iç düzen — kullanıcı 20.11 kuralı; programı etkilemez)
1. **Tohum 8 "kuyruk yakınsamadı" KÖK NEDENİ (yeniden üretildi — `docs/kanit/2026-11-27/kd3-tohum8-*`):** karar (2) yeniden oynatma döngüsü (`Dosya.kuyruk`, 60 tur sınırı) ayırmayı her turda
   yalnız o turun açığı kadar artırıyor. C2'de 12.01 Alacak Yaz 86,00 hiçbir borç yokken doğuyor (karar (1): sonra doğan kaleme doğduğu gün geçer) → 19.01'de F13'e düşüyor; F13'ün TAMAMINA
   bağlı tahsilat (21.05, Kapatılacak Fatura) her turda 86,00'lık çakışma buluyor, ayırma 86,00 artıyor ama serbest 86,00 F13'ün ayrılmamış kısmına yeniden düşüyor — F13 tamamen ayrılana
   kadar ~2.554 / 86 ≈ 30 tur; aynı zincir F38, F46, F114, F134, F104'te sürüyor → toplam tur 60'ı aşıyor. Sınır 1000 tura çıkarılınca tohum 8 (ve aynı hatalı tohum 12) YAKINSIYOR ve bütün
   değişmezler tutuyor (1 / 3 sn). Programı etkilemez (kâhinin iç hesap yöntemi); çözüm önerisi: çakışmada ayırmayı hedefin bağ ihtiyacının tamamına bir adımda çıkarmak ya da sınırı yükseltmek
   (mutasyon süresi ölçülerek).
2. Üretici tarih sırasında şüpheli akışının Değersiz Yaz'ı (yazılış anında karar verilmiş) geçersiz olabiliyor (tohum 10 / 8 / 12 `SUPHELI_YOK`); tohum 1 / 2 / 3 / 7 / 13 etkilenmiyor.
   Değersiz kararı tarihine gelince verilmeli.
3. K-D 2 SONRAYA 2 kapandı (S-T2-1 rastgelede: tohum 13); K-D SONRAYA 2–4 sürer (`ilk_kaynak` senaryosu, M-11 yılsız 590, `--denetle` özet satırı → `kd3-denetle-*` yine BELİRSİZ, içerik
   "güncel"); README "Dosyalar" tablosundaki sayaçlar eski.

### DENENMEYEN (bu bakım)
- Programla karşılaştırma (sürücü ayrı ajan). Devri Yenile × S-T2-1 ve zincirleme devirde ayırma yalnız birer elle senaryoyla (s155, s156); zincirleme devirde bakiyesi 0 caride ayırma
  (S-T5-1 × ikinci devir) senaryosu yok. POS iadesinin `donem_toplamlari` tahsilat toplamına etkisi; satış iadesinin satış toplamına etkisi (rapor dilinde ayrı alan yok). Banka / kart yolunun
  Devir Kapanışı (dil yalnız POS). Devirden SONRA yazılan K sonrası mahsupla bakiyesi 0 caride ayırma (kilit = K iken yazılmış mahsup ayırmaz — KD2-1 (iv); kilit K'den önce iken yeni yıl dosyası
  yoktur). Takvim / Vade Takip, Ödeme Hatırlatma devirli = devirsiz (KAPSAM DIŞI). Uzman (2) / (3) / (6) / (7) / (8) programın (girdi §2).

### Kanıt (`docs/kanit/2026-11-27/kd3-*`; koşu betiği `kd3-kos.sh` — `test` / `tek` / `denetle` / `g3` / `mut` / `tam`; her koşu `node tools/kanit.mjs kos`, `flock -s` ölçüm kilidi, süre sınırı kilidin içinde, ≤ 40 dk parçalar)
- Ölçülen kâhin modeli 83599d1e (sonraki commit'ler model.py'ye dokunmadı: README, kanıt). `kd3-taban-test-utc`: bakımdan önce (t251-kd2) 272/272. `kd3-eski-model-kirmizi-utc` (0737545d —
  yeni senaryolar / testler, eski model): 297 testten 33 kırmızı, hepsi beklenen nedenle ("Elle beklenenlerin yazılış sırası (bakım K-D 3)"); `kd3-eski-model-kirmizi-ek-utc`: sonradan
  eklenen S-SUR-1 alt durum testi eski modelde beklenen nedenle kırmızı.
- `kd3-test-utc / -ist`: 298/298 (çıkış 0). `kd3-denetle-*`: içerik "güncel", çıkış 0 (araç özet satırı tanımadığı için BELİRSİZ yazıyor — SONRAYA 3; aynı denetim `Dosyalar` testinde
  298'in içinde YEŞİL). `kd3-g3-*`: BEKLENMEYEN 0, döküm iki saat diliminde bayt bayt aynı (`kd3-g3-dokum-utc/ist.json`; rastgele anlam denetimi iki dosyada GEÇTİ).
- Yeni mutantlar (MUTASYON_ARALIK 365:383, tam kip): `kd3-mutasyon-yeni-utc / -ist` 18/18 ÖLDÜ (temel 292 test 0 kırmızı; UTC ~9 dk, yük ~6).
- Tam mutasyon (EN SONDA bir kez; iki saat dilimi AYRI arka plan işleri, `MUTASYON_HIZLI=1`, her parça kendi 40 dk sınırıyla; ilk iki parça ölçülüp — 48 mutant ~4,5 dk, yük ~10 — kalan
  parçalar 96'lık yapıldı): UTC `kd3-mutasyon1-utc` … `5-utc` (0:48, 48:96, 96:192, 192:288, 288:383) 48 + 48 + 96 + 96 + 95 = **383/383 ÖLDÜ**; İstanbul `kd3-mutasyon1-ist` … `5-ist` =
  **383/383 ÖLDÜ**; her parçada temel 292 test 0 kırmızı, sağ kalan 0, sınıra takılan parça yok. Hızlı kipte ölü mutantın kırmızı test sayısı 1 görünür.
- Tohum 8 kök nedeni: `kd3-tohum8-teshis-utc` (betik `kd3-tohum8-teshis-betik.py`: ayırma her turda 86,00 artıyor — bağ olayları ve öğeler dökümde) ve `kd3-tohum8-sinir-utc` (betik
  `kd3-tohum8-sinir-betik.py`: döngü sınırı 1000 → tohum 8 ve 12 yakınsıyor, bütün değişmezler tutuyor; ikisinde de tarih sırasının `SUPHELI_YOK` reddi — SONRAYA 2).
- Ortam: 4 çekirdek; koşular boyunca yük 2,4–10,8 (başka ajanların işleri; yük 4'ün üstündeyken bir kez beklendi), boş disk 11–12 GB, kullanılabilir bellek 13 GB.


## Kâhin bakımı 15 (2.5.2; 03.12.2026; kodu görmeyen ajan; TOPLU KÂHİN BAKIMI — Gider Ödemesi (S-PG-1 = A, S-PG-2 = A, S-PG-9 = B; M1–M6), S-KLDK-1 = A (Kural Farkı Düzeltme Fişi varken kilidin geri alınması), S-SUR7-1 = A, kilit sınırı kuralları (S-KLDK-2 = A, S-K3-1 = A, S-K3-2 = A), POS iadesi (S-SUR-1 = B) denetimi; cari kâhini bakımı 35 ile aynı bakım)

### Kaynaklar ve bağımsızlık
- Tek karar kaynağı: ana oturumun girdi dosyası `docs/devir/2.5.2-DEVAM/kc35-kararlar.md` (§1.1 G1–G11 + Gider Türü listesi — 2.1'in dayanağı, §2.1–§2.5, §3, §4). OKUMA KURALI: "BUGÜN", "program bugün",
  "ölçüldü", "2.5.1 kodunda …" cümleleri programın ÖLÇÜMÜDÜR — kural kaynağı SAYILMADI; kural seçilen şıktır. Kararın söylemediği alt durumda kâhin SUSAR (senaryo hatası) ve soru aşağıdadır (ders 40, 43).
- Okunan: CLAUDE.md, `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md`, girdi (tamamı); bu README'nin 'Kaynaklar', 'Dosyalar', 'Çalıştırma', 'Senaryo dili', 'Model kapsamı', seçim tablosu, 'Değişmezler', 'KARAR GEREKİYOR',
  'DENENMEYEN' yerleri, bakım 14 / K-D 2 / K-D 3 (tamamı) ve 'Kural Farkı', 'Kilidi Aç', 'Excel', 'POS', '770' geçen satırlar (aramayla); kâhin kaynakları `model.py` (`gider_hesabi`, `GIDER_HESAP`, `_odeme`,
  `_pos_iade`, `kaynak`, `_denetle`, `_o_duzenle`, `_o_iptal`, `_o_sil`, `_o_geri_yukle`, `_o_donem_kilitle`, `_o_donem_kilidi_ac`, `_o_kural_farki_duzelt`, `_o_fis_ters`, `Kuyruk.bagla` / `kart_kucult` /
  `_ayir_iste`, `_kuyruk_olaylari`, `devir`, `_devir_on_denetim`, `sonuc`), `senaryolar_elle.py` (yapı, s151–s156), `mutasyon.py` (yapı, son mutantlar). Cari kâhininin `KARARLAR.md` §44–§46 (kâhinin öbür yarısı;
  muhasebe kurallarına kaynak SAYILMADI). `server/`, `client/`, `bulut/`, `packaging/`, `tools/` (yalnız `node tools/kanit.mjs kos` ÇALIŞTIRILDI), `test/bagimsiz/muhasebe-surucu/`, öbür `test/` klasörleri,
  `docs/devir/**` (girdi ve kendi raporum dışında), `docs/erp/**` (Kaynaklar listesindeki kural kitabı bölümleri bu bakımda yeni okuma gerektirmedi — 770 / 760 / 770.90 eşlemesi girdinin listesinden, F-06 / M14 /
  G-8 kâhinin `GIDER_HESAP` / `SINIFLANDIRILMAMIS_GIDER` sabitlerinde zaten yazılı), iş listeleri, başka ajanların `docs/kanit/**` dosyaları, depo geçmişi OKUNMADI; program çalıştırılmadı.

### Kural başına yorum (önce yorum, sonra kod — ders 40; bu bölüm KODDAN ÖNCE commit'lendi)
| # | Karar | Modelde bugün | Kâhin yorumu (ne değişir) | SUS'a dönen / çıkan | Eski → yeni |
|---|---|---|---|---|---|
| İ15-1 | 2.1 M1–M4, M6 (G1–G6, G9, G11) | dilde yok | `odeme {gider_odemesi: true, gider_adi}` iki madde (karşılık + ödeme); `karsiligini_yaz`; düzeltme `duzenle` | yok; yeni SUS İ15-2 (d) | yeni olay — eski senaryolar değişmez |
| İ15-2 | 2.1 M5 (S-PG-9 = B) | devir raporunda bilgi yok | devir raporuna `bilgi` (yalnız doluysa) | yok | yalnız K'de açık avansı olan Tedarikçi / Diğer carili devirlerde YENİ anahtar (G3 sayar) |
| İ15-3 | 2.1 S-PG-2 = A | Gider Raporu (Türüne Göre) yok | yok | yok | DENENMEYEN (rapor yok) |
| İ15-4 | 2.2 S-KLDK-1 = A | K-D 3 KD3-4: etkin fiş varken Kilidi Aç KOŞULSUZ ret (`KILIDI_AC_DUZELTME_FISI`) | ret YALNIZ hedef < fişin düzelttiği gün (fiş başına); o gün dahil kabul, fiş yerinde, ikinci fiş yok; tarihsiz Kilidi Aç ret | yok | KD3-4'ün koşulsuz ret beklentileri (varsa) → kabul (G3 sayar) |
| İ15-5 | 2.3 S-SUR7-1 = A | K-D 2 KD2-4 (S-KD-3 = B): madde kartın Kayıt Tarihi'nde | yok | yok | **zaten var — KD2-4** (modül ≠ defter diye susulan alan YOK: kâhinin modül toplamı da kaynaktan, kartın tarihiyle) |
| İ15-6 | 2.4 S-KLDK-2 = A | `Kuyruk.bagla` iade için karar (4) kart küçülmesi kilitten bağımsız | yazılış kilidi (S19 A) ≥ asıl fatura tarihi ve iade > o kilit → küçülme YOK; bağ + karar (3) | yok | yalnız kilitten sonra yazılmış kartlı iade senaryolarında (eski senaryolarda yok — G3 sayar) |
| İ15-7 | 2.4 S-K3-1 = A | karar (3) + S19 A (yazılış kilidi) | yok | yok | **zaten var — karar (3) / S19 A** (Mahsup Et kilitten SONRA yazıldığında A sayıları; elle senaryo ekle) |
| İ15-8 | 2.4 S-K3-2 = A | kilit zinciri yok; bağın sınırı yazılış anındaki kilit (S19 A) | yok | yok | **zaten aynı — S19 A** (15.05 bağı 31.03 kilidinden sonra yazılınca sınırı 31.03; elle senaryo ekle) |
| İ15-9 | 2.5 POS iadesi | KD3-1: iade tahsilatın CH kalemini azaltır; aşan iade SUS (KD3-1 (b)) | aşan iade (iade toplamı > tahsilat tutarı) → RET `POS_IADE_ASIMI` (girdi §1.2 "aşan iade RET") | SUS'tan çıkan: tahsilat tutarını aşan iade (KD3-1 (b)'nin yalnız bu kolu) | yok (aşan iade senaryosu yoktu) |

- **İ15-1 — Gider Ödemesi defteri (M1–M4, M6; G1–G6, G9, G11) (KULLANICI):**
  (a) Olay alanı `odeme {…, gider_odemesi: true, gider_adi: "<Gider Türü>"}`. Karşılık maddesi (M1): B gider hesabı / A carinin kontrol hesabı (`ch(cari)` — cari türüne göre), K tutarında, karşılığın (= ödemenin)
  tarihiyle, KDV YOK, ödemenin maddesinden ÖNCE (G1 "karşılık önce"). Gider hesabı (S-PG-1 = A, girdinin listesi AYNEN): Kira, Elektrik Su ve Doğalgaz, İnternet ve Telefon, Kırtasiye ve Ofis Malzemesi, Yakıt ve Ulaşım,
  Bakım ve Onarım, Danışmanlık Muhasebe ve Hukuk, Yemek ve İkram, Sigorta, Yazılım ve Abonelik, Temizlik ve Güvenlik, Maaş ve Personel → 770; Reklam ve Pazarlama, Nakliye ve Kargo → 760; Diğer Giderler ve türsüz
  (alan yok) → 770.90. Listede olmayan ad (Demirbaş, Banka Masrafları, POS ve Ödeme Kuruluşu Komisyonları, öbürleri) → Red `GIDER_TURU_YOK`. Ödeme maddesi DEĞİŞMEZ (M2).
  (b) K = max(0, P − A); A = ödeme anında (yazılış — olaylar tarih sırasıyla) carinin kuyruğunda ödeme günü sonundaki açık "ödenecek" kalemleri (CH alacak yönlü açık kalemler; tahsilat kaynaklı alınan avans HARİÇ) —
  kayıtta SABİT (G6). Kuyrukta (G3): karşılık satırı ve ödemenin CH satırının K kadarı kuyruğa GİRMEZ (birlikte çıkar); ödemenin kalanı (A) bugünkü bağsız ödeme kuralıyla. Kasa / banka karşılıktan etkilenmez (M3);
  Gelir Tablosu 770 / 770.90 → Genel Yönetim Giderleri, 760 → Pazarlama Satış ve Dağıtım Giderleri (M3 — kâhinin MSUGT eşlemesi AYNEN). Modül: cari −K (karşılık), ödeme +P aynen.
  (c) RET: cari türü Müşteri → `GIDER_ODEMESI_MUSTERI`; yol çek / senet / ciro → `GIDER_ODEMESI_EVRAK` (S-PG-4 = A); faturaya / iadeye / taksit kartına bağlı → `GIDER_ODEMESI_BAGLI` (G9); kilitli dönem → bugünkü
  `KILITLI_DONEM` (G11 / M4 — kaynak olayı zaten reddediliyor). Silme (R-04): ödeme silinince çift birlikte (tek kaynak); kilitli dönemdeki çift silinemez → `KILITLI_DONEM` (M4 — yeni denetim yalnız işaretli
  ödemede; işaretsiz kaydın kilitli silinmesi bugünkü gibi denetlenmez). Düzeltme (G6 / S-PG-8 = A): `duzenle {degisiklik: {tutar | tarih | cari | gider_odemesi: false}}` — tutar değişince A sabit, K' = max(0, P' − A);
  `gider_odemesi: false` karşılığı kaldırır (ödeme bağsız ödeme). Sonradan Karşılığını Yaz (M6 / G7): olay `karsiligini_yaz {ad, odemeler: […], gider_adi?}` — her ödeme için K = ödemenin CH kaleminin şimdiki kalanı
  (Verilen Avans), madde ÖDEMENİN tarihiyle; yazılamayanlar: ödeme tarihi ≤ kilit → `DONEM_KILITLI`; ödeme bu dosyada değil (devirle arşivde) → `DEVIR_ONCESI`; yol çek / senet / ciro → `CEK_SENET`. Sonuç rapor
  `raporlar[ad] = {yazilan: […], yazilamayan: [{odeme, kod}]}`; hiçbiri yazılamasa da olay reddedilmez.
  (d) Kâhinin SUSTUĞU (senaryo hatası; KULLANICIYA SORULMALI / DENENMEYEN): Müşteri türlü caride Karşılığını Yaz; işaretli ödemenin carisi değişirken A > 0; şüpheli kayıtlı caride işaretli ödeme (S168 / M13 payı).
- **İ15-2 — Devir (M5; S-PG-9 = B) (KULLANICI):** ≤ K'deki çift arşivde kalır, net 0 olduğundan yeni yıla açık kalem taşımaz (bugünkü devir kuralı). ≤ K'de karşılığı girilmemiş avans (Tedarikçi / Diğer carinin
  ödemesinin K'de açık CH kalemi) bugünkü kuralla açık kalem olarak geçer; devir DURMAZ; devir raporuna `bilgi: [{kod: "KARSILIGI_GIRILMEMIS_AVANS", cari, odeme, kalan}]` (yalnız doluysa). Devirden sonra o ödeme için
  Karşılığını Yaz → `DEVIR_ONCESI`.
- **İ15-4 — S-KLDK-1 = A (KULLANICI):** Kural Farkı Düzeltme Fişi yazıldığında düzelttiği gün = fiş yazılırken kilit (fiş ertesi(kilit) tarihli) — fişte saklanır. `donem_kilidi_ac {tarih?}`: etkin (ters kaydedilmemiş) HER fiş
  için hedef < fişin düzelttiği gün ya da tarihsiz → Red `KILIDI_AC_DUZELTME_FISI` (kod aynen; neden metni düzelttiği günü ve üç adımı söyler — metin kâhinin işi değil); hedef ≥ düzelttiği gün → KABUL (2.4.9 donmuş
  satırları hedefin gerisine düşmez — donmuş sınırı düzelttiği güne eşit ya da geride), fiş yerinde, ikinci fiş açılmaz (fark yok). Üç adımlı yol: kilidi düzelttiği güne al → `fis_ters` (fişin KENDİ tarihiyle — tarihi
  > kilit) → kilidi istenen güne al (fark varsa `kural_farki_yillik` yeniden doludur — "yeni fiş önerilir").
- **İ15-6 — S-KLDK-2 = A (KULLANICI):** iadenin YAZILDIĞI andaki kilit L (S19 A) varsa, asıl faturanın tarihi ≤ L ve iadenin tarihi > L ise `Kuyruk.bagla` karar (4) kart küçülmesini YAPMAZ; iade bağı karar (2) / (3) ile
  (L'deki bağsız kapanış geri alınmaz) — fazlası bağsız (S2). Kararın örneği (girdi AYNEN): SKF2 kapanır, gecikmiş 0, kart ödenen 0 / kalan 600; 120 bakiyesi 600.
- **İ15-7 / İ15-8 — S-K3-1 = A, S-K3-2 = A:** muhasebe kuyruğunun kilit ölçüsü bağın YAZILDIĞI andaki kilittir (S19 A — README bakım 3 Y11 / Y12, KULLANICI); kilit zinciri yok. Kararların sınıfları bu ölçüyle: Mahsup Et
  ya da bağ kilitten SONRA yazılmışsa cari kâhiniyle aynı sayı (A); kilitten ÖNCE yazılmış > L bağda muhasebe madde 24 (yazılış anında kilit yok) — cari kâhini kontrol anındaki kilidi (S-T4-1-K = A) kullanır →
  iki kâhin AYRIŞIR (BAŞ MİMAR KARARI GEREKİYOR — aşağıda; bu bakımda kodlanmadı).
- **İ15-9 — POS iadesi:** KD3-1 tamam (defter, kuyruk, kararın örneği s14x elle senaryosunda); yalnız aşan iade RET eklenir.

### KULLANICIYA SORULMALI (ön liste — kod sırasında kesinleşir; bu bölüm yorum commit'indedir)
- İ15-1 (d): Müşteri türlü caride sonradan Karşılığını Yaz (UÇ; cari kâhiniyle aynı soru — tek soru).
- **BAŞ MİMAR KARARI GEREKİYOR:** İ15-7 / İ15-8 — kilit sınırının ölçüm anı: muhasebe S19 A (yazılış anı) ↔ cari S-T4-1-K = A (kontrol anı) iki kullanıcı kararı; kilitten ÖNCE yazılıp sonra kilitlenen > L bağ
  sınıfında iki kâhin farklı sayı verir. Bu bakımda dokunulmadı.

### Kod ve kod sırasında netleşen / DÜZELTİLEN yorum (bakım 15; yukarıdaki yorum tablosu ilk commit'teki hâliyle AYNEN durur — düzeltmeler burada)
- **İ15-1 (c) DÜZELTME:** yorumdaki "işaretsiz kaydın kilitli silinmesi bugünkü gibi denetlenmez" YANLIŞTI — `_hedef` her sil / düzenle / geri yüklemede `kilit_denetimi` yapar (işaretli / işaretsiz aynı); yeni
  denetim gerekmedi (gp02 kilitli silme RET'i bu yoldan).
- **İ15-1 kod ayrıntısı:** karşılık maddesi `alt=5` (aynı kaynağın ödeme maddesinden önce — G1 "karşılık önce"); kuyrukta karşılık satırı (`gk_of`) çıkar, ödemenin `odeme:<id>` CH satırı K kadar azalır
  (`_kuyruk_olaylari`); A `_denetle`'de yazılış anında ölçülüp `v["gider_A"]`'da SABİT (G6); düzeltmede (`_gider_duzelt_denetle`) A yeniden ÖLÇÜLMEZ. Karşılığını Yaz'da ödemenin açık avansı yoksa (K ≤ 0)
  → SUS (senaryo hatası) — İ15-1 (d)'ye eklenir.
- **İ15-1 (e) — devir değişmezinin dil sınırı (rastgele üretici):** üreticinin yeni Gider Ödemesi adımı (ayrı tohumlu kaynak `r15`, günde %3; ana akışın rastgele sayıları / kimlikleri / izlenen bakiyeleri
  değişmez) Devri Yenile düzeltmesinin carisine (T3 — GEC1 alışı ≤ K) K SONRASINDA işaretli ödeme yazmaz. Kök neden (ilk koşuda tohum 1 / 3 `Rastgele` kırmızısı: 320|T3 ve bilanço I.E farkı 480,00 = GEC1):
  devirli dosyada GEC1 ödemeden SONRA yazılır (A sabit — G6: alış açık kalır); devirsiz eşte (`devirsiz`) ≤ K düzeltmesi kilitten ÖNCE yazılmak zorunda — iki koşu aynı yazılış sırasını anlatamaz. Kural
  DEĞİŞMEDİ; yalnız eşin anlatamadığı sınıf üreticiden çıkarıldı (DENENMEYEN satırı).
- **İ15-4:** kod `f.ek["duzelttigi"] = d.kilit` (fiş yazılırken); ret metni düzelttiği günü ve üç adımı söyler → s148a / s148b beklenen dosyalarının YALNIZ `neden` alanı değişti (kod `KILIDI_AC_DUZELTME_FISI` aynı).
- **İ15-6 kod + KOMŞU:** `Kuyruk.bagla` iade dalı yazılış kilidini `kilit_of` (= `etkin_kilit`, Y11 / EK-2B 28) ile okur: kilit iadeden sonra İLERİ alınırsa yazılış kilidi geçerli (küçülme yok); kilit
  KALDIRILIRSA kâhinin MEVCUT kuralı "kural o dönem için kalkar" → karar (4) küçülmesi kurulur (s162). Cari kâhini bu ikinci durumda SUSAR (§47 Y35-13 (b)) — KULLANICIYA SORULMALI'da öneri olarak.
- **İ15-7 DÜZELTME:** yorumdaki "zaten var — karar (3) / S19 A" YANLIŞTI — s159'un Açık Faturalar'ı / gecikmişi bu bakımın ilk kodunda kırmızıydı (MHF3 10.000 açık kalıyordu: kâhin Mahsup Et'in kilitte
  kapanmış satış tarafını hiç dağıtmıyordu). `Kuyruk.mahsup` S-K3-1 eklendi: kilitten sonra yazılmış Mahsup Et'in belgesi kilit anında bağsız kapanmışsa (karar (3) — geri alınmaz; `_ayir_iste`'nin
  `son_kilitli` sayacı) ve o belge SATIŞ (borç yönlü) ise kesilen kısım bağsız tahsilat gibi kendi gününde en eski açık karşı kaleme gider (`mahsup_kesilen` sentetik çift). SİMETRİĞİ (alış faturası
  kilitte kapanmış) kararda yok: ilk denemede iki yöne uygulanınca s137d'nin devirli = devirsiz değişmezi (m2) bozuldu → kısıtlandı; karar (3) okuması AYNEN; KULLANICIYA SORULMALI (UÇ). Devirli dosyada
  arşivde kalan satışın K sonrası Mahsup Et'i (kmap'te belge yok) bu kurala girmez — DENENMEYEN.
- **İ15-8:** zaten aynı (S19 A) — s160 eski kâhinde de YEŞİL (eski kırmızı kanıtı).
- **İ15-9:** KD3-1 (b) SUS'unun "iadeler tahsilatı aşar" kolu SUS'TAN ÇIKTI → RET `POS_IADE_ASIMI` (`_denetle`; etkin `pos_iade` toplamı + tutar > tahsilat tutarı; silinen iade sayılmaz — gp05);
  `BakimKD3.test_SSUR1_iade_tahsilati_asarsa_susar_ve_coklu_iade_toplanir` buna göre güncellendi (ikinci iade RET, ilki yerinde: F1 300 açık).

### Yeni / değişen elle senaryolar (bakım 15; beklenenler kâhin koşulmadan ELLE, commit'ten sonra koşuldu)
| Senaryo | Kural | Ne sınar |
|---|---|---|
| gp01-b15-gider-odemesi-temel | İ15-1 G2–G4, G9, S-PG-1/3/4 | ortak örnek (A 0, K 9.000), S-PG-3 bölme, aynı gün Borç Yaz, 760, dört RET |
| gp02-b15-gider-odemesi-duzelt-sil-kilit | İ15-1 G5, G6, G11, S-PG-8 | geriye tarihli alış (A sabit), düzeltme, sil / geri yükle, işaret kaldırma, kilit |
| gp03-b15-karsiligini-yaz | İ15-1 (c) M6, S-PG-5/6 | kilitli yazılamaz, kilit kalkınca ödemenin tarihiyle, kalanı kadar, çek yazılamaz |
| gp04-b15-devir-bilgi | İ15-2 S-PG-9 = B | devir bilgi satırı (durmaz), DEVIR_ONCESI |
| gp05-b15-gider-odemesi-komsular (öz testten) | G2, G3, M5, S-SUR-1 | karşılık başka avansı kapatmaz; A'ya alınan avans girmez; silinen POS iadesi sınıra girmez; bilgi Müşteri'yi yazmaz |
| s157-b15-kldk1-kilidi-ac-duzelttigi-gun | İ15-4 | o gün dahil kabul, öncesi / tarihsiz RET, üç adımlı yol |
| s158-b15-kldk2-kilitten-sonra-bagli-iade | İ15-6 | kararın örneği (SKF2 kapanır, gecikmiş 0, kart 600) |
| s159-b15-sk31-mahsup-kilitten-sonra | İ15-7 | MHA 0, MHF3 0, Borç 10.000 |
| s160-b15-sk32-geri-alinmamis-kilit | İ15-8 | TF2 280,00 / Borç 1.245,40 |
| s161-b15-pos-iade-asimi | İ15-9 | aşan iade RET; önceki iade yerinde |
| s162-b15-kldk2-kilit-sonra-kalkar (öz testten) | İ15-6 + S19 A + EK-2B 28 | kilit ileri → küçülme yok; kilit kaldırılır → küçülme (gecikmiş 300) |
| s148a / s148b (beklenen dosyası) | İ15-4 | yalnız ret `neden` metni |
| s152 (beklenen dosyası) | İ15-2 | devir raporunda yeni `bilgi` satırı (T2 OD1 300,00) |
| rastgele-1 / 2 / 3 / 7 | İ15-1 | üreticinin düşük oranlı Gider Ödemesi adımı (tohum başına 12–18 adım) |

**ELLE HESAP DÜZELTMELERİ (ilk koşudan sonra; gerekçe dosyada, kural değişmedi):** gp01 Gelir Tablosu — ilk elle hesap kâhinin MEVCUT Alacak Yaz → 770.90 / Borç Yaz → 602.90 kuralını unutmuştu
(E 24.000 → 27.000, DNK −24.000 → −25.000); s162 — ilk elle hesap Y11 / EK-2B 28'i (kilit kaldırılınca kural kalkar) unutup kaldırmadan sonra da s158 sayılarını yazmıştı → tablo "kilit ileri" ve
"kilit kaldırma" diye ikiye bölündü.

### Mutantlar (bakım 15): B132 … B140b — 29 ters mutant, her biri BEKLENEN NEDENLE kırmızı (ders 38; çıktıdaki kırmızı test adı kuralın senaryosu)
B132 (A ölçülmez) / B132b (K = P) / B132e (hep 770.90) / B132f (760 → 770) / B133–B133d (dört RET) → gp01; B132c (karşılık kuyruğa girer) / B132g (A'ya alınan avans) / B136b (bilgi Müşteri'yi yazar) / B139b
(silinen iade sayılır) → gp05; B132d (ödeme kalemi azalmaz) → KD2 rastgele tohum ekleri (tohum 9'da Gider Ödemesi); B134 / B134b (düzeltme) → gp02; B135 / B135b / B135d / B135e (Karşılığını Yaz) → gp03; B135c / B136
(devir) → gp04; B137 / B137c (S-KLDK-1) → s157, B137b (tarihsiz kabul) → KD2-8; B138 (S-KLDK-2 = B) → s158, B138b (kilit bugünden) → s162; B139 (aşan iade) → BakimKD3 SSUR1; B140 (S-K3-1 yok) → s159;
B140b (S-K3-1 alışa da) → s137d. İlk koşuda YAŞAYAN 5 (B132c, B132g, B136b, B138b, B139b) → gp05 / s162 eklendi, ikinci koşuda hepsi öldü.

### G3 (taban `t252-kc35-taban` = K-D 3 ucu ↔ bakım 15; eski kopyanın 171 senaryo dosyası — bütün elle + rastgele, eski girdi AYNEN, her dal; `kc35-arac/g3-muh.py`, iki TZ aynı)
4 fark, **BEKLENMEYEN 0**: s148a (2 ret) + s148b (1 ret) `neden` metni (İ15-4); s152 `raporlar/devir/bilgi` yeni anahtar (İ15-2). Eski rastgele girdilerde fark YOK (aşan POS iadesi yok).

### Eski kâhin kırmızısı (yeni / değişen elle tablolar + SSUR1 testi, eski kâhin `t252-kc35-taban`, iki TZ aynı; `kc35-muh-eski-kirmizi-*`)
15 testin 11'i kırmızı, nedenleri: gp01 (336|D1 9.500 — işaret yok sayılıyor), gp02 (760 satırı yok), gp03 / gp04 (`_o_karsiligini_yaz` yok), gp05 (O1'in avansı da açık), s157 (koşulsuz Kilidi Aç reddi),
s158 / s162 (gecikmiş 300 — küçülme), s159 (MHF3 10.000 açık), s161 ve SSUR1 (aşan iade SUS — senaryo hatası). Yeşil 4: s148a / s148b / s152 (elle tablolarında değişen alan yok — yalnız beklenen dosyası)
ve s160 (İ15-8 zaten aynı).

### SÜRÜCÜ İÇİN (bakım 15; muhasebe sürücüsüne DOKUNULMADI — eşleme ana oturumun / sürücünün işi)
- Yeni olay alanları / olaylar: `odeme {…, gider_odemesi: true, gider_adi?}` (Ödeme formundaki "Gider Ödemesi" işareti + Gider Türü — YAPIM AŞAMASI); `duzenle {kaynak, degisiklik: {tutar | tarih | cari |
  gider_odemesi: false}}`; `karsiligini_yaz {ad, odemeler: […], gider_adi?}` → `raporlar[ad] = {yazilan: […], yazilamayan: [{odeme, kod}]}` (kod `DONEM_KILITLI` / `DEVIR_ONCESI` / `CEK_SENET`).
- Yeni Red kodları: `GIDER_TURU_YOK`, `GIDER_ODEMESI_MUSTERI`, `GIDER_ODEMESI_EVRAK`, `GIDER_ODEMESI_BAGLI`, `POS_IADE_ASIMI`. Cari kâhiniyle ad eşlemesi: `GIDER_ODEMESI_MUSTERI` / `_BAGLI` ↔ cari "G9";
  `GIDER_TURU_YOK` ↔ "S-PG-1"; `POS_IADE_ASIMI` ↔ "S-SUR-1"; `DONEM_KILITLI` ↔ "kilit".
- Yeni rapor anahtarı: devir raporu `bilgi: [{kod: "KARSILIGI_GIRILMEMIS_AVANS", cari, odeme, kalan}]` (yalnız doluysa — boşken anahtar YOK).
- **Anlamı değişen var olan alanlar:** `KILIDI_AC_DUZELTME_FISI` artık yalnız hedef < fişin düzelttiği gün ya da tarihsiz Kilidi Aç'ta (kod aynı; `neden` metni düzelttiği günü ve üç adımı söyler — sürücü metni
  değil kodu karşılaştırır); aşan POS iadesi (iade toplamı > tahsilat tutarı) SUS değil RET; kilitten sonra kilitli dönemdeki faturaya bağlı iade kartı küçültmez (açık faturalar / gecikmiş / kartlar). Başka alan DEĞİŞMEDİ.

### Tam mutasyon ve kanıt (bakım 15 — SON HÂL; ham çıktılar `docs/kanit/2026-12-03/kc35-kanit/`, araçlar `kc35-arac/`)
Tam mutasyon (412 mutant) dört parçada (`MUTASYON_ARALIK` 0:103 / 103:206 / 206:309 / 309:412, `MUTASYON_HIZLI=1`, `MUTASYON_PARALEL=3`; her parça ≤ 30 dk, kendi 1800 s sınırıyla, bitince commit + yedek dalı), iki TZ:
| Parça | UTC (s, çıkış, sonuç) | İstanbul (s, çıkış, sonuç) |
|---|---|---|
| p1 0:103 | 320,2 · 0 · 103 / 103 öldü | 325,3 · 0 · 103 / 103 öldü |
| p2 103:206 | 262,3 · 0 · 103 / 103 öldü | 283,8 · 0 · 103 / 103 öldü |
| p3 206:309 | 386,6 · 0 · 103 / 103 öldü | 286,5 · 0 · 103 / 103 öldü |
| p4 309:412 | 404,5 · **1** · 102 / 103 — YAŞAYAN **KD3-01c** | 426,0 · **1** · 102 / 103 — YAŞAYAN **KD3-01c** |
| KD3-01c yeniden (367:368, yeni testle) | 85,1 · 0 · ÖLDÜ | 86,4 · 0 · ÖLDÜ |
**YAŞAYAN KD3-01c — kök neden ve kapanış:** mutant KD3-1 (b)'nin "iadeler tahsilatın CH kalemini aşıyor → SUS" denetimini kapatır. Onu öldüren tek test (`BakimKD3.test_SSUR1_iade_tahsilati_asarsa_…`) İ15-9 ile RET'e
döndü (aşan iade artık kuyruğa hiç girmez). Denetim yine ULAŞILABİLİR: şüpheli caride bağsız POS tahsilatının bir kısmı şüpheliden düşer (K3) → CH kalemi tahsilat tutarından küçük; iade tutarı aşmayıp CH kalemini
aşarsa kâhin SUSAR. Yeni test `BakimKD3.test_SSUR1_supheliden_dusmus_tahsilatin_iadesi_ch_kalemini_asarsa_susar` (F1 1.000; şüpheliye 800; bağsız POS 1.000 → CH 200; iade 500 → SUS, iade 150 → susma yok) —
kural DEĞİŞMEDİ (eski kâhinde de yeşil; yalnız testin dişi). Mutant iki TZ'de ÖLDÜ. Böylece tam mutasyonda yaşayan 0.
Öbür koşular (iki TZ, çıkış ve sayı): test_model 307 / 307 (527dc2e, ilk düzeltme sonrası) → 309 / 309 (6974d26) → **310 / 310** (a7970dc, yeni test); yeni mutantlar B132–B140b 29 / 29 ÖLDÜ (221,6 s / 210,5 s);
G3 171 senaryo BEKLENMEYEN 0 (27,8 s / 29,1 s); eski kâhin kırmızısı 15 testin 11'i kırmızı (çıkış 1, beklenen nedenlerle — yukarıda). İki TZ çıktıları aynı.

### KULLANICIYA SORULMALI (kc35 — cari bakım 35 + muhasebe bakım 15; SON HÂL, TEK liste; kâhinler bu durumlarda SUSAR ya da kararın bugünkü okumasını AYNEN tutar — kodlanmadı)
Önceki bakımlarda sorulanlar YİNELENMEDİ (muhasebe K-D 3 KS 1 / KS 2 — POS iadesinin kilitli tahsilattaki iki okumalı yerleri — cari Y35-10 (c)'de yalnız SUS olarak; soru o bakımda). "Yaygın programlarda nasıl": hiçbir
maddede Mikro / Netsis / Logo / AKINSOFT belgesi OKUNMADI → dayanak yazılmadı.

**KS35-1 — S-KLDK-2 (b): kilitten sonra kilitli dönemdeki faturaya bağlı iade yazıldıktan SONRA kilit kaldırılır (ya da asıl faturayı açacak biçimde geri alınır) (UÇ).**
Bugün: muhasebe kâhini kâhinin MEVCUT kuralını (Y11 / EK-2B 28 "kilit kaldırılınca kural o dönem için kalkar") uygular → küçülme kurulur (s162 g2); cari kâhini SUSAR (§47 Y35-13 (b), d80). İki kâhin bu sınıfta ayrı;
karar hiçbirini söylemiyor.
En küçük örnek (s162 / d80): SKF 01.12 900 · 02.12 Mevcut Borç kartı 600 (3 × 200; ilk vade 01.02.2027) · 10.12 bağsız tahsilat 300 · kilit 31.12 · 05.01 SKF2 300 · 10.01 SKF'ye bağlı iade 300 · (sonra) kilit kaldırılır;
15.01'de bakılır.
- **A — kilit kalkınca kural da kalkar (iade kilitsiz yazılmış gibi; S234 küçülmesi kurulur):** SKF2 300 AÇIK, gecikmiş 300; kart iade kadar küçülür (S234 / karar (4)); bakiye 600.
- **B — iadenin yazıldığı andaki karar kalıcı (küçülme hiç kurulmaz):** SKF2 kapalı, gecikmiş 0; kart 600 (ödenen 0 / kalan 600); bakiye 600.
- **C — Uç durum böyle kalsın (BİLİNEN SINIR):** muhasebe A, cari SUS; teslim notuna.
- ÖNERİ: **A** — kilidin kaldırılmasının kâhinlerde zaten yerleşik anlamı "kural o dönem için kalkar" (Y11 / EK-2B 28); S-KLDK-2'nin gerekçesi kilitli dönemin korunması, kilit yoksa korunacak dönem yok. A seçilirse cari
  kâhini muhasebeyle aynı sayıyı verir (Y35-13 (b) SUS'u kalkar — d71 k2 ve d80).

**KS35-2 — S-KLDK-2 (c): kilitten sonra yazılan iade, kilitli dönemdeki TAKSİTLİ faturanın KENDİ kartını küçültecekse (S234 "fatura" planı).**
Kararın örneği Mevcut Borç kartıydı; taksitli faturanın kendi kartında "L itibarıyla açık kısmı kapatır" sözünün okunuşu kararda yok. Bugün: muhasebe kâhini aynı kuralı uygular (küçülme yok); cari kâhini SUSAR (Y35-13 (c)).
En küçük örnek: SKF 01.12 900, kendi kartı 3 × 300 (vade 01.02 / 01.03 / 01.04.2027) · 10.12 tahsilat 300 (taksit 1) · kilit 31.12 · 10.01 SKF'ye bağlı iade 300.
- **A — kural aynen (küçülme yok; iade L itibarıyla açık kısmı en eski taksitten kapatır):** kart toplam 900, taksit 1 ve 2 ödenmiş, taksit 3 300 açık (vade 01.04); bakiye 300.
- **B — taksitli faturanın kendi kartı istisna (bugünkü S234 küçülmesi):** kart toplam 600'e iner, taksit 1 ödenmiş, kalan 300 (S234'ün küçülme sırasıyla son taksit düşer; açık taksit 01.03); bakiye 300.
  Sayılar ELLE (cari kâhini bu sınıfta SUSAR).
- **C — Uç durum böyle kalsın (BİLİNEN SINIR).**
- ÖNERİ: **A** — kararın gerekçesi (kilitli dönemdeki fatura değişmez) faturanın kartı için de aynı; muhasebe kâhini bunu zaten uyguluyor. Bakiye iki okumada aynı, fark kartın toplamı ve açık taksitin VADESİ (gecikmiş / takvim).

**KS35-3 — Y35-9 (a) / İ15-1 (d): Müşteri türlü caride sonradan "Karşılığını Yaz" (UÇ).**
G9 işareti Müşteri'de reddeder; sonradan yazmanın Müşteri'de olup olmadığı kararda yok. İki kâhin SUSAR.
En küçük örnek: Müşteri C1'e 05.11 bağsız ödeme 500 (iade bedeli) → "Tahsil Edilecek Borç" 500; C1'in bu ödemesi için Karşılığını Yaz.
- **A — yazılamaz (yazılamayanlar listesinde "Müşteri carisi"):** bakiye C1'den 500 alacak; kalem açık (takvim / gecikmiş / hatırlatmada görünür); gider yok.
- **B — yazılır:** 500 gider (770.90 ya da seçilen tür), C1 bakiyesi 0, kalem yok.
- **C — Uç durum böyle kalsın (BİLİNEN SINIR).**
- ÖNERİ: **A** — G9 ile tutarlı (Müşteri'ye ödeme genellikle iade bedelidir, gider değildir; Gider Ödemesi yalnız Tedarikçi / Diğer).

**KS35-4 — Y35-9 (b) / İ15-1 (d): Gider Ödemesi'nin Düzenle ile CARİSİ değiştirilirken A > 0 (ödemenin bir kısmı eski carinin açık borcunu kapatıyordu) (UÇ).**
G6 "A kayıtta sabit" yalnız tutar düzeltmesini söylüyor; cari değişince A'nın yeni caride ne olacağı kararda yok. İki kâhin SUSAR.
En küçük örnek: T1 alış 01.10 3.000 · 16.10 T1'e Gider Ödemesi 12.000 (A 3.000, K 9.000) · Düzenle: cari T1 → T2 (T2'de açık borç yok).
- **A — A yeni caride yeniden ölçülür:** A' = 0, K' = 12.000 → T1'in alışı 3.000 yeniden AÇIK (T1'e borç 3.000), T2 bakiyesi 0, gider 12.000.
- **B — A sabit kalır (3.000 yeni caride bağsız ödeme):** T1'in alışı 3.000 açık, T2'de Verilen Avans 3.000 (karşılığı girilmemiş), gider 9.000.
- **C — Uç durum böyle kalsın (BİLİNEN SINIR).**
- ÖNERİ: **A** — yeni carinin borcu olmayan bir alışı kapatıyor gibi görünmesi ve hayalet avans doğması engellenir; gider = ödenen tutar − yeni carinin açık borcu (G2'nin kuralı yeni caride).

**KS35-5 — Y35-9 (c) / İ15-1 (d): Şüpheli Alacak kaydı olan caride Gider Ödemesi / Karşılığını Yaz (UÇ).**
S168 / S130 (şüpheli payı) ile Gider Ödemesi'nin A'sı kararda bağlanmamış. İki kâhin SUSAR.
En küçük örnek: Diğer türlü D1'de 01.09 satış 1.000, 01.11 Şüpheli Alacak kaydı 1.000 · 16.11 D1'e Gider Ödemesi 500.
- **A — engellenir (RET; "Şüpheli alacağı olan cariye Gider Ödemesi yapılamaz — önce şüpheli kaydı kapatın"):** sayılar değişmez.
- **B — bugünkü kural (A yalnız "ödenecek" kalemler; şüpheli pay A'ya girmez):** A 0, K 500 → 500 gider; şüpheli 1.000 aynen; bakiye 1.000.
- **C — Uç durum böyle kalsın (BİLİNEN SINIR).**
- ÖNERİ: **B** — şüpheli alacak cari "alacak" tarafıdır, Gider Ödemesi "ödenecek" tarafını ölçer; birbirine dokunmaz (A'nın tanımı G2'de zaten "ödenecek" kalemler). (Uç: C de kabul edilebilir.)

**KS35-6 — S-K3-1'in SİMETRİĞİ: kilitten sonra yazılan Mahsup Et'in ALIŞ faturası kilit anında bağsız kapanmışsa (UÇ).**
Karar S-K3-1 = A satış tarafını söylüyor; alış tarafı kararda yok. Bugün: muhasebe kâhini alış tarafında karar (3)'ü AYNEN tutar (s137d); cari kâhininde bu sınıfta senaryo yok.
En küçük örnek (s137d): S1 satış 05.12 400 (vade 20.12) · A1 alış 10.12 150 (bağsız S1'in 150'sini kapatır) · kilit 31.12 · S2 satış 10.01 300 (vade 30.01) · 17.01 Mahsup Et S2 ↔ A1 150; 01.02'de bakılır.
- **A — satış tarafıyla simetrik (alışın kesilen 150'si bağsız ödeme gibi en eski açık ödenecek kaleme; yoksa Verilen Avans):** açık kalemler S1 250, S2 150, Verilen Avans 150 (17.01); faturalardan gecikmiş 400; bakiye 550
  (mahsup aynı caride bakiyeyi değiştirmez). Sayılar ELLE (kâhinde kodlanmadı). Not: kâhinde denendiğinde devirli = devirsiz değişmezi bozuldu (devirli dosyada A1 arşivde — kesilen kısmın kuralı devirde de yazılmalı; satış tarafının devirli hâli de DENENMEYEN).
- **B — karar (3) aynen (kilitte kapanmış alış yerinde; mahsup S2'yi kapatamaz):** S1 250, S2 300 açık; gecikmiş 550; bakiye 550.
- **C — Uç durum böyle kalsın (BİLİNEN SINIR).**
- ÖNERİ: **A** — kullanıcının S-K3-1 = A kararının gerekçesi yöne bağlı değil; ama A seçilirse devirli dosya için (arşivdeki belgenin kesilen kısmı) ayrı kural gerekir — o yüzden kod iki yönde birlikte ve devir senaryosuyla.

### BAŞ MİMAR KARARI GEREKİYOR (kc35 — iki kâhin ortak)
- **BM35-1 — kilit sınırının ölçüm anı:** muhasebe kâhini bağın / iadenin / Mahsup Et'in YAZILDIĞI andaki kilidi kullanır (S19 A — README bakım 3 Y11 / Y12); cari kâhini KONTROL anındaki kilit zincirini
  (S-T4-1-K = A, Y34-6, Y35-12). İkisi de kullanıcı kararı; "kilitten ÖNCE yazılıp sonra kilitlenen > L bağ" sınıfında iki kâhin farklı sayı verir. Bu bakımda dokunulmadı (KS35-1 bu ayrımın bir yüzü).
- **BM35-2 — değerlendir (soru değil):** cari Y35-2 (A'nın ölçüsü: borç tarafı kuyruğunun ödeme günü sonundaki görüntüsü, adımın anında bir kez), Y35-3 (çift = net ödeme; Kasa brüt), Y35-4 (karşılık kimliği `<ödeme>:k`),
  Y35-7 NETLEŞME (etiket yalnız Tedarikçi / Diğer carinin Ödeme avansında), Y35-10 (a) (`yol: "pos"` dil eki); muhasebe İ15-1 (b) (A'ya tahsilat kaynaklı alınan avans girmez — gp05), İ15-1 (e) (üreticide Devri
  Yenile carisine K sonrası işaretli ödeme yazılmaz — devir eşinin anlatamadığı yazılış sırası), İ15-7 (S-K3-1 yalnız satış yönüne).

### SONRAKİ SÜRÜME (2.5.1 / 20.11 kuralı — programı ve kullanıcıyı etkilemez; yeni tur açmaz)
- Muhasebe rastgele üreticisine Karşılığını Yaz, Gider Ödemesi Düzenle ve aşan POS iadesi adımları (bu bakımda yalnız elle tablolarda ve mutantlarla).
- Cari üretici devir üretmez → Gider Ödemesi'nin devir yolu (Y35-8) cari kâhininde yalnız muhasebe tarafında (gp04 / gp05).
- Muhasebe üreticisinde Devri Yenile carisine K sonrası Gider Ödemesi (İ15-1 (e)) — devirsiz eşin yazılış sırası sorunu çözülünce açılabilir.
- G3 sınıflayıcıları (`kc35-arac/g3-*.py`) kural adına / metin parçasına bakar; ileride ortak bir "bilinen fark" kayıt biçimi.

### DENENMEYEN (kc35)
- S-PG-2 Gider Raporu (Türüne Göre) — iki kâhinde rapor yok (İ15-3).
- S-SUR7-1 (Excel / Sheets kartının ödenmiş kısmı) — cari kâhininde kart dilde yok (1.7); muhasebe zaten KD2-4 (İ15-5).
- S-GRT-1 (Grup Bazında Tahsilat) — cari kâhininde rapor yok; kural metni Y35-14'te.
- Y35-8: Gider Ödemesi'nin devri cari kâhininde (dilde devir yok); muhasebede gp04 / gp05.
- Zil grubu "Karşılığı Girilmedi" (kâhinde zil çıktısı yok); mobil kanal (aynı adım).
- Cari kâhininde POS iadesinin SİLİNMESİ (dilde `tahsilat_iade` silme yolu yok; muhasebede gp05).
- Devirli dosyada S-K3-1 (arşivde kalan satışın K sonrası Mahsup Et'i) ve KS35-6'nın devirli hâli.
- Y35-9 (ç): net görünümde Karşılığını Yaz'ın "kalan"ı (ayrışan senaryo kurulmadı).
- Cari kâhininde S-KLDK-2 ile kilidin İLERİ alınması (muhasebede s162 (1)); cari d80 yalnız kaldırma.
- Çek / senetle ödemede Gider Ödemesi işaretinin "kutu görünmez" hâli (S-PG-4) cari kâhininde (çek / senet ödemesi dilde yok); muhasebede RET `GIDER_ODEMESI_EVRAK` / `CEK_SENET`.

## Kâhin bakımı 16 / K-D 4 (2.5.2; 05.12.2026; kodu görmeyen ajan; TOPLU KÂHİN BAKIMININ devir / POS / kilit kısmı — girdi `docs/devir/2.5.2-DEVAM/kc36-kararlar.md` §1, §2.1–§2.7, §4; cari kâhini bakımı 36 ile aynı bakım)

Okuma kuralı (girdi): "bugün / program / ölçüldü" cümleleri ölçümdür; kural "= X" şıkkı ve "KÂHİNE DÜŞEN" satırıdır. İki okuma → kodlanmaz, KULLANICIYA SORULMALI + SUS. Modelde konusu olmayan
madde yalnız buraya yazılır (DENENMEYEN). Bu bölüm KODDAN ÖNCE yazıldı (ders 40); kod sırasında netleşen yer ayrı alt bölümde, bu tablo değiştirilmez.

### Kural başına yorum (İ16-1 … İ16-17)

| No | Girdi | Modelde bugün | Ne değişir | SUS'a dönen / çıkan | Eski → yeni beklenti | Dayanak |
|---|---|---|---|---|---|---|
| İ16-1 | 1.1 (a) S-D4A2-1 = A (S-D4A8-2 = B ile daraltılmış) | Devir ön denetiminde KDV koşulu YOK; mahsupsuz ayın 191 / 391'i N-13 ile dönem etiketli yeni yıla geçer (EK-1 M8-4; s04 "ONCEKI_YIL_KDV_MAHSUBU_YAPILMAMIS") | Yeni durdurma nedeni `DEVIR_KDV_MAHSUBU`: K'nin YILINDA, K'nin ayı ve öncesi dönem etiketli 191 ya da 391 net bakiyesi (K itibarıyla, mahsup fişleri dahil — KDV Mahsup Fişi'nin H / İ ölçüsü) sıfır olmayan her ay; red kaydına `aylar` (artan "YYYY-MM"). Öbür nedenlerle birlikte (KD2-5 kümesi) | yok | s04 (Mayıs 2026) ve s130 (Kasım 2026) devirleri RET olur → iki senaryoya RET denemesi + o ayın mahsubu + yeniden devir eklenir, beklentiler ELLE güncellenir (etki ölçümü: 93 devir denemesinin yalnız bu ikisi) | girdi 1.1 (a) |
| İ16-2 | 1.1 (b) S-D4A8-2 = B | — | K'nin yılından ÖNCEKİ yılların mahsupsuz ayları devri DURDURMAZ; Devir Raporu `bilgi` listesine `{"kod": "ONCEKI_YIL_KDV_MAHSUBU_YAPILMAMIS", "aylar": [...]}` (yalnız doluysa); devir bugünkü gibi, bakiyeler aynı | yok | eski senaryolarda bu sınıf yok (etki ölçümü 0) | girdi 1.1 (b) |
| İ16-3 | 1.1 (c) S-D4A11-1 = A | Adım yok | DİL EKİ (§4 (a)): olay `kdv_sirayla_mahsup {bugun}` — Y = yıl(bugun) − 1; Y devredilmişse RET `KDV_SIRAYLA_YIL_DEVREDILDI`; Y'nin mahsupsuz ayları (Y-12-31 itibarıyla dönem etiketi, İ16-1 ölçüsü) en eskiden tek tek `kdv_mahsup` kuralıyla (her biri kendi ay sonu tarihli fiş) | YENİ SUS (kararda yok): mahsupsuz ay yok; aylardan biri kilitli (`KILITLI_DONEM`); bir ayın etkin mahsup fişi varken yeniden bakiye doğmuş (`KDV_MAHSUP_TEKRAR`) | yeni senaryo | girdi 1.1 (c) |
| İ16-4 | 1.2 S-KDV7-1 = B | KDV Özeti (ay ay devreden / ödenecek) raporu YOK; yalnız mahsup fişi H / İ / D | — (kapsam dışı) | — | DENENMEYEN | girdi 1.2 "yoksa yalnız belgene yaz" |
| İ16-5 | 1.3 S-D4A4-1 / S-D4B1-1 / S-D4A6-2 = A | (a) `_devir_stok` her ürüne TEK açılış hareketi, değer = arşivin K değerlemesindeki ürün değeri (tam kesirli birim fiyatla); (b) kart (alış) fiyatı tanımda SABİT, değiştiren olay yok | (a) zaten var; (b) zaten var (K günü fiyatı = devir günü fiyatı); (c) sınıf dilde kurulamaz → SUS anahtarı gerekmez | yok | yeni elle senaryo (300 Adet / 1.000,00 → açılış 1.000,00, 519 farkı 0; faturasız giriş tanımdaki U2 kart fiyatı 25,00 ile — tanım ortak, kararın 100,00'ı yerine 7 × 25,00 = 175,00) | girdi 1.3 |
| İ16-6 | 1.4 S-D4B2-1 = A | 108.00: zaten var (KD2-6, `devir_pos_atanmamis`, K+1, karşı 519). 102.00: sınır sonrası hesapsız hareket SUSAR (bakım 12 Ş3 "Hesabı Atanmamış kovası; kitapta hesap yok") | BAŞ MİMAR değerlendirir: kararın seçeneği kovanın hesabını adıyla verdi (102.00) → Ş3 SUS'u kalkar: sınır sonrası (ya da banka açılışı yokken) hesapsız hareketin banka tarafı 102.00 "Hesabı Atanmamış Banka", modül kovası `banka_atanmamis` (modül ↔ defter değişmezine girer); devirde `devir_banka_atanmamis` K+1 açılışı, karşı 519; devirli = devirsiz | ÇIKAN: Ş3 (sınır sonrası hesapsız hareket) — S183 / S179-K15 susmaları AYNEN | Ş3'te susan anahtarlar değer alır (G3'te adıyla); `test_KD13_yeni_yilda_hesapsiz_hareket_susar` değişir | girdi 1.4 + S179 = A metni ("değilse bugünkü 'Hesabı Atanmamış' kovası") |
| İ16-7 | 1.5 S-D4A11-2 = A | `_devir_pos` tek satır NET (KG-6 A: brüt − iade − (komisyon − komisyon iadesi)); KG-6 B dalında brüt; kâhinde devir durmuyordu | KG-6 A dalında İKİ satır: B 108.<pos> (brüt − iade), A 108.<pos> (komisyon − komisyon iadesi) — daha önce yazılmış komisyonun ters satırı; karşı 519 net; modül net aynı. KG-6 B (komisyon aktarımda) tek satır brüt AYNEN. Aktarımın brüt / komisyon / net'i kalem kaydından (aynen) | yok | devir_pos olan senaryolarda yeni yıl mizanının 108.<pos> borç / alacak sütunları (bakiye aynı) | girdi 1.5 |
| İ16-8 | 1.6 S-DKDV-1 = B | K yılında açılış eşleştirmesiyle 590 / 591'e yazılan tutar kapanıştan sonra 590'da kalır; m4_m6 "kapanıştan sonra 590 / 591 = yalnız N-07" bunu hata sayar (SONRAYA 3) | Değişmez: kapanıştan sonra 590 / 591 = N-07 + K yılındaki açılış eşleştirmesi fişlerinin 590 / 591 satırları; N-13 toplamı (örnek 22.373) taşır, `onceki_yil_sonuc` bunu K yılının kârı okur (sonraki devirde 570.K). N-07 (planın dönem sonucu) değişmez | YENİ SUS: K'den ÖNCEKİ bir yılda eşleştirmeyle 590 / 591 (kararın sınıfı değil) | yeni senaryo | girdi 1.6 |
| İ16-9 | 1.7 S-SONDA-K1 = A | Öneri raporu yok; `kural_farki` raporu kalan farkı verir (fiş etkinken yalnız alt defter) | DİL EKİ (§4 (c)): rapor `kural_farki_onerisi` → etkin fiş VAR ve düzeltilecek (alt defter dışı) fark YOK: `{"oneri": "fazla_fis", "fis": <id>}` (kilit hangi günde olursa olsun, kilitsizken de); fiş YOK, fark VAR: `{"oneri": "yeni_fis", "fark": {...}}`; ikisi de yok: `{"oneri": "yok"}`; fiş VAR ve fark VAR (kısmi): `{"oneri": "fark_fisi"}` — tutarı kâhin söylemez (girdinin "bugünkü fark fişi önerisi"; SÜRÜCÜ İÇİN). 2.5.1 sırası: `donem_kilidi_ac {yedekten: true}` (eski sürümde yapılmış kilit açma — S-KD2-3 reddi uygulanmaz; yalnız senaryo kurulumu — BAŞ MİMAR değerlendirir) | yok | yeni senaryo (22.300; kilit 31.12.2025; fiş) | girdi 1.7 |
| İ16-10 | 1.8 S-DKA611-1 = A | S-KD-3 = B (KD2-4): Excel kartının KG-5 maddeleri her kuralda (2.4.9 donmuş türetmesi dahil) Kayıt Tarihi'nde | 2.4.9 kuralıyla türetmede ve güncel türetmede, 2.4.9 kilidinin (donmuş sınırın) içinde Kayıt Tarihi olan kartta: T Kayıt Tarihi'nde, ödenen P YÜKLEME GÜNÜNDE (defter + modül `cari`); KG-5 A dalında madde ikiye ayrılır (B CH T / A 519 T; B 519 P / A CH P), B dalında P maddesi yükleme gününe. Öbür kartlar S-KD-3 = B aynen. `s127_tek_yazim` madde kimliği düzeyine iner (aynı madde iki yerde yazılmaz; kartın P maddesi açık dönemde, T maddesi donmuş defterde — kararın sözü). Kilidi Aç donmuş sınırı kaldırınca kart güncel kurala döner (EK-2B 28) | yok | 2.4.9 kilitli + Excel kartlı (Kayıt ≠ yükleme) senaryolar | girdi 1.8 |
| İ16-11 | 2.2 S-YEN-1 = A | M9 A: çakışma yalnız düzeltmeyle TAMAMEN kapanan / yok olan kaleme K sonrası bağ varsa | K sonrası bağlı tahsilatların toplamı düzeltilmiş kalemin yeni (K) kalanını AŞARSA RET `DEVIR_YENILE_CAKISMA`; red kaydına `cakismalar` [{tahsilat, tarih, tutar, kalem, yeni_tutar}]; kısmi düşüşte bağlı ≤ yeni kalan → kabul (M9 aynen); bakiye / kalemler değişmez (yedekten dönüş) | yok | yeni senaryo; eski M9 senaryoları aynı | girdi 2.2 |
| İ16-12 | 2.3 (a) S-KS35-2 = A | Muhasebe kâhini bu kuralı zaten uygular (kilitten sonraki bağlı iade kartı küçültmez — bakım 15) | zaten var; kararın örneği yeni elle senaryo (doğrulama) | yok | — | girdi 2.3 (a) |
| İ16-13 | 2.3 (b) S-KS35-6 = A + S-K4B2-1 / -2 / -4 = A | İ15-7: S-K3-1 kesilen kuralı yalnız SATIŞ (borç yönlü) belgede; alış tarafında karar (3) (s137d); devirli dosyada arşivdeki belgeyle Mahsup Et kesilen üretmez (DENENMEYEN) | İki yön: kilitte bağsız kapanmış ALIŞ faturasının kesilen kısmı bağsız ödeme gibi (açık ödenecek yoksa Verilen Avans — borç yönlü kalem, gecikmişe girer: S-K4B2-1 = A). Devirli dosyada (S-K4B2-4 = A): belgesi arşivde (≤ K) olan Mahsup Et'te belgenin K'de bağsız kapanmış kısmı kilitte kapanmış sayılır (devirsizdeki ölçü: arşiv kuyruğunda K itibarıyla bağsız tahsis) → aynı kesilen; devirli = devirsiz (m2). S-K4B2-2 = A: yeni kural yok | yok (devirli kurulamayan birleşim çıkarsa SUS — kod sırasında) | s137d (B → A); yeni elle senaryo (devirsiz + devirli) | girdi 2.3 (b) |
| İ16-14 | 2.4 S-D4A2345-1 = A | Model Cari Mizanı değil Hesap Planı Mizanı (cari alt kırılımlı; "devir" sütunu = başlangıçtan önceki tarihler) | — (kapsam dışı: karar Cari Mizanı için; Hesap Planı Mizanı'nın düzeltilmesi (BULGU-2) girdide kural olarak yok) | — | DENENMEYEN | girdi 2.4 "modelinde Cari Mizanı varsa" |
| İ16-15 | 2.5 S-D4A11-3 = A | Yaşlandırma raporu yok (Devir Raporu açık kalemlerinde `belge_tarihi` asıl gün zaten) | — (kapsam dışı) | — | DENENMEYEN | girdi 2.5 |
| İ16-16 | 2.6 (a) S-SUR7-2 = A | KD3-3: `donem_toplamlari` Excel önceden ödeneni Kayıt Tarihi döneminde | Excel önceden ödeneni (tahsilat + excel_onceden_odenen) YÜKLEME GÜNÜNÜN (yukleme_ani İstanbul yerel günü; yoksa Kayıt Tarihi) dönemine; defter / modül Kayıt Tarihi aynen (S-SUR7-1). (b) S-BKT2-1 Cari Listesi: rapor yok → DENENMEYEN | yok | donem_toplamlari + Excel kartlı senaryolar (Kayıt ≠ yükleme) | girdi 2.6 |
| İ16-17 | 2.1 S-D4A1-1 = A | KD21: arşivde (K ve öncesi) hareketi olan carinin türü yeni yılda RET `KILITLI_DONEM` | zaten var (açılış satırı olan cari bu kümenin alt kümesi). Bakiyesi 0, açılışı olmayan ama arşivde hareketi olan cari: KD21 RET; girdinin "açılışı olmayan caride bugünkü gibi"si programın bugünkü (kabul) davranışı mı kâhinin KD21'i mi — iki okuma → KULLANICIYA SORULMALI (uç), kod değişmez | yok | — | girdi 2.1 |

Girmeyenler (girdi §3): Gider Ödemesi (bakım 15 senaryolarına dokunulmadı), Gelir Tablosu / Bilanço düzeltmesi, Ödeme Hatırlatma / WhatsApp, yanıtsız sorular.

### Kod sırasında netleşen (bakım 16; yukarıdaki yorum tablosu DEĞİŞTİRİLMEDİ — ders 40)
1. **İ16-13 dayanağı DÜZELTİLDİ.** Yorum tablosu "S-K4B2-1 / -2 / -4 = A" yazıyor; bu kodlar girdide (`kc36-kararlar.md`) YOK — kural kaynağı olmayan bir metinden alınmıştı (kâhinin kaynak listesinde
   değil). Kod YALNIZ girdiden kuruldu: S-KS35-6 = A ("satış yönüyle simetrik": alış faturasının kilitte bağsız kapanmış kısmına kilitten sonra yazılan Mahsup Et bağı bağsız ödeme gibi; açık ödenecek
   yoksa Verilen Avans — borç yönlü kalem) + EK-1 M2 (devirli = devirsiz) ve girdinin "senaryonu kur; iki okuma çıkarsa KULLANICIYA SORULMALI (SUS)" cümlesi. Kuyruğun Mahsup Et kesilen kuralı
   artık iki yönde (satış yönü filtresi kalktı).
2. **Gecikmiş İKİ OKUMA → SUS.** Kararın örneği (S1 400 / A1 150 / kilit 31.12 / S2 300 / Mahsup Et 150; 01.02): açık S1 250, S2 150, Verilen Avans 150, bakiye 550, **gecikmiş 400**. Kuralın metni
   ("bağsız ödeme gibi") + kâhinin gecikmiş kuralı (vadesi geçmiş HER açık borç kalemi; avansın vadesi Mahsup Et günü 17.01) **gecikmiş 550** verir. Elle hesap: 250 (S1, vade 20.12) + 150 (S2, vade
   30.01) = 400; + avans 150 (vade 17.01 < 01.02) = 550. İki sayı ayrışıyor → kodlanmadı: vadesi geçmiş açık `mahsup_kesilen` borç kalemi olan carinin `gecikmis` / `gecikmis_tumu` / `hatirlatma`
   raporu `susmalar`'a `{kural: "İ16-13-gecikmis", rapor, cari, tarih, dosya}` (S192 düzeni; sürücü karşılaştırmaz) → KULLANICIYA SORULMALI KS36-1. Açık kalemler, bakiye, defter karşılaştırılır.
3. **Devirli kurulum (M2).** Devirli dosyada belgesi arşivde (≤ K) olan Mahsup Et: yazılış kilidi ≥ K ve belge K'de TAMAMEN kapanmışsa (devirli kuyrukta öğesi yok) belgenin K'deki bağsız
   tahsisi kilitte kapanmış sayılır → devirsizle aynı kesilen. Kurulmayan birleşim (belge K'de KISMEN açık ya da yazılış kilidi K'den önce, VE belgenin K kalanı Mahsup Et tutarından küçük) → kâhin
   SUSAR (DENENMEYEN; test `BakimB16.test_B16_devirli_mahsup_kismen_acik_belge_susar`).
4. **s137d** (alış yönü, karar (3) → A): kesilen kurulur; g2 / g3 gecikmiş raporları İ16-13-gecikmis susmasına girdiği için senaryodan ÇIKARILDI; yerine `ak` (açık kalemler, 01.02.2027) ELLE:
   fatura:S1 25.000 · mahsup:M1 15.000 (vade 17.01.2027) · fatura:S2 15.000.
5. **İ16-11 — kâhinin eski hatası (kod sırasında bulundu).** `devri_yenile` K sonrası bağ toplamına SİLİNMİŞ (aktif olmayan) tahsilatı da katıyordu → kararın "bağ düzeltildikten sonra Yenile kabul"ü
   kurulamıyordu (s171'de ikinci Yenile reddediliyordu). Düzeltildi: yalnız aktif tahsilat. YENİ SUS (kararda yok): bağlı toplam düzeltmeden ÖNCE de eski kalanı aşıyordu VE yeni kalan pozitif
   (test `BakimB16.test_B16_yenile_bag_eski_kalani_asiyordu_susar`).
6. **s45 DEĞİŞTİ** (yorum tablosundaki "eski M9 senaryoları aynı" YANLIŞTI): s45'in Yenile'si kısmi düşüşte bağlı 25.000 > yeni kalan 20.000 → artık RET `DEVIR_YENILE_CAKISMA`, `cakismalar`
   [{tahsilat P9, tarih 2027-01-25, tutar 25.000, kalem fatura:F1, yeni_tutar 20.000}]; senaryoya düzeltilmiş iade I8 (M 4.000) ile ikinci Yenile eklendi (kabul) — gecikmiş C1 30.000 → 26.000; açık F2
   5.000, F1 1.000 (ELLE). s28: red kaydına `cakismalar` ek alanı (tek anahtar).
7. **İ16-1** s04 / s130: devir artık RET `DEVIR_KDV_MAHSUBU` (s04 aylar ["2026-05"]; s04'ün ikinci redi KDV_MAHSUP_BOS eski Ocak 2027 mahsubunun — fiş satırsız; s130 aylar ["2026-11"]) → senaryolara RET denemesi + o ayın KDV mahsubu + yeniden devir
   eklendi; beklentiler ELLE (s04: yeni açılış 191 0 / 190 80.000; s130: 360 −200.000, 191 / 391 0).
8. **TARIH_SIRASI_SINIRI** listesine `kdv_sirayla_mahsup` eklendi (tarihsiz olay; `bugun` taşır).
9. **Rastgele üretici:** B16 tohumu **19** (17: "kuyruk yakınsamadı" — eklerden BAĞIMSIZ, eklersiz de; 18 / 21: SUPHELI_YOK). Ekler rastgele sayı tüketmez; ana tohumlar ve öbür ek tohumları değişmez.
10. **İ16-6 KODLANMADI** → BAŞ MİMAR KARARI GEREKİYOR (102.00 kovası yeni hesap + modül ↔ defter değişmezi + devir açılışı; kararın metni kovanın hesabını adıyla verdi ama kâhinin Ş3 sınırını
    kaldırmak mimari seçim). Ş3 SUS'u AYNEN; `test_KD13_yeni_yilda_hesapsiz_hareket_susar` DEĞİŞMEDİ.
11. **İ16-7** etkisi: rastgele-7'de yeni yıl mizanında 108.POS1 borç ve alacak sütunları +4.596 (bakiye aynı) — G3'te adıyla.
12. **İ16-17 KODLANMADI** (iki okuma, uç) → KULLANICIYA SORULMALI KS36-2.
13. **Ders 59 sınırları:** s166 (İ16-5) kart fiyatını devir günü fiyatından AYIRAMAZ (dilde fiyat değişimi yok — (c) DENENMEYEN); s165'in "tek fiş" yanlışını yalnız `mz_mart` yakalar.

### SÜRÜCÜ İÇİN (bakım 16; muhasebe sürücüsüne DOKUNULMADI — eşleme ana oturumun / sürücünün işi)
- **Yeni olay:** `kdv_sirayla_mahsup {bugun}` (Bilgi / KDV Mahsubu "Sırayla Mahsup Et"; tarihsiz) — Y = yıl(bugun) − 1; Y devredildiyse RET `KDV_SIRAYLA_YIL_DEVREDILDI`; değilse Y'nin mahsupsuz
  her ayı için `kdv_mahsup` ile aynı fiş (ay sonu tarihli). Mahsupsuz ay yoksa / bir ay reddedilirse kâhin susar (senaryo hatası — sürücü bu durumu üretmez).
- **Yeni Red kodları ve ek alanlar:** `DEVIR_KDV_MAHSUBU` (devir red kaydında `aylar`: artan "YYYY-MM"; öbür nedenlerle birlikte `nedenler`'de); `KDV_SIRAYLA_YIL_DEVREDILDI`; `DEVIR_YENILE_CAKISMA`
  red kaydında `cakismalar`: [{tahsilat, tarih, tutar, kalem, yeni_tutar}] (kod zaten vardı; ek alan yeni). Cari kâhiniyle ad eşlemesi yok (cari kâhininde devir yok).
- **Yeni / değişen rapor alanları:** Devir Raporu `bilgi`'ye `{kod: "ONCEKI_YIL_KDV_MAHSUBU_YAPILMAMIS", aylar: [...]}` (yalnız doluysa); yeni rapor `kural_farki_onerisi` → `{oneri: "yok"}` |
  `{oneri: "fazla_fis", fis: <fiş kimliği>}` | `{oneri: "yeni_fis", fark: {<hesap[/cari]>: tutar}}` | `{oneri: "fark_fisi"}` (tutar yok — programın).
- **Yeni olay alanı:** `donem_kilidi_ac {…, yedekten: true}` — 2.5.1'de (eski sürümde) yapılmış kilit açma (S-KD2-3 reddi uygulanmaz); sürücü bunu eski sürümün gerçek koduyla üretilmiş veride verir.
  `donem_kilitle {kural}` (2.4.9 / güncel) zaten vardı.
- **Yeni susma kuralları (`susmalar`; sürücü karşılaştırmaz):** `İ16-13-gecikmis` (gecikmiş / gecikmis_tumu / hatirlatma; KS36-1), `İ16-10` (eski kurallı kilitteki Excel kartının Kayıt Tarihi ile
  yükleme günü arasındaki pencerede kalem / gecikmiş / kart raporları).
- **Anlamı değişen var olan alanlar:** `devir` (K yılında mahsupsuz KDV ayı varsa RET); `devri_yenile` (kısmi düşüşte bağlı > yeni kalan RET; silinmiş tahsilat bağ saymaz); `_devir_pos` KG-6 A
  dalında yeni yıl 108.<pos> iki satır (brüt borç + komisyon alacak; net aynı); Mahsup Et kesileni alış yönünde de (açık kalemler / bakiye; gecikmiş susar); K yılındaki açılış eşleştirmesinin
  590 / 591'i kapanıştan sonra kalır (m4); 2.4.9 kilidi içindeki Excel kartında ödenen P yükleme gününde (defter + modül); `donem_toplamlari` Excel önceden ödeneni yükleme gününün döneminde.
  Başka alan DEĞİŞMEDİ.

### Kod sırasında netleşen (bakım 16) — ek (testler ve mutantlar)
14. **İki eski birim testi:** `test_ret_nedenleri_kumesi_durdurmayan_girmez` "Aralık KDV mahsubu yapılmamış"ı DURDURMAYAN sayıyordu — İ16-1 ile durdurur: test ELLE güncellendi (önce RET `DEVIR_KDV_MAHSUBU`
    aylar ["2026-12"], Aralık mahsubundan sonra devir geçer; eksi stok / eksi kasa yine kümeye girmez). `test_KD18_590_yalniz_K_yili_degismezinin_disi` iletideki "yalnız K yılı" sözünü arar —
    m4 iletisi İ16-8 ile "+ K yılı eşleştirmesi" eki alırken söz korundu (test değişmedi).
15. **Tam mutasyonda yaşayan N11 / B19 (UTC p1 / p2):** M8-4 / EK-2 34'ün "önceki yıl KDV mahsubu yapılmamış" Kesin Değil satırını bekleyen tek senaryolar s04 / s130'du; İ16-1 ile ikisinin mahsupsuz
    ayı devirden ÖNCE mahsup edildiği için kural testsiz kaldı. Yeni test `BakimB16.test_B16_onceki_yil_mahsupsuz_ay_yeni_yil_bilancosunda_kesin_degil` (beklenen elle: 2025-03 mahsupsuz,
    2026 mahsuplu → yeni yıl bilançosunda "ONCEKI_YIL_KDV_MAHSUBU_YAPILMAMIS:2025-03", 2026 ayı yok). Kural DEĞİŞMEDİ (eski kâhinde de yeşil — yalnız testin dişi); N11 ve B19 ÖLDÜ.
16. **Mutantlar:** yeni B141 … B150 (22) + B140b yeniden (eski metni İ16-13 ile kalktı: artık "alış yönünde kesilen yok"); N27'nin eski hâli ("kısmi düşüşte de çakışma") S-YEN-1 = A ile KURAL oldu →
    "çakışma eski kalanla ölçülür" bozuluşuna yeniden yazıldı; KD18 / KD2-09 / KD3-04 bakım 16 kod değişikliğiyle kayan metne yeniden bağlandı (anlam aynı). BakimB16 mutasyon kümesine girdi. Toplam 434.

### Tam mutasyon ve kanıt (bakım 16 — SON HÂL; ham çıktılar `docs/kanit/2026-12-05/kc36-*`)
Tam mutasyon (434 mutant) dört parçada (`MUTASYON_ARALIK` 0:109 / 109:218 / 218:327 / 327:434, `MUTASYON_HIZLI=1`, `MUTASYON_PARALEL=3`; her parça ≤ 30 dk, kendi 1800 s sınırıyla, bitince commit + yedek
dalı), iki TZ ayrı arka plan işinde, ardışık:
| Parça | UTC (süre, çıkış, sonuç) | İstanbul (süre, çıkış, sonuç) |
|---|---|---|
| p1 0:109 | 6 dk 51 sn · **1** · 108 / 109 — YAŞAYAN **N11** → yeni testle yeniden (p1-son): 6 dk 13 sn · 0 · 109 / 109 öldü | 6 dk 28 sn · 0 · 109 / 109 öldü |
| p2 109:218 | 10 dk 38 sn · **1** · 108 / 109 — YAŞAYAN **B19** → yeni testle yeniden (p2-son): 5 dk 48 sn · 0 · 109 / 109 öldü | 7 dk 31 sn · 0 · 109 / 109 öldü |
| p3 218:327 | 10 dk 24 sn · 0 · 109 / 109 öldü | 5 dk 36 sn · 0 · 109 / 109 öldü |
| p4 327:434 | 9 dk 14 sn · 0 · 107 / 107 öldü | 11 dk 20 sn · 0 · 107 / 107 öldü |
UTC p3 / p4 yeni testten ÖNCE koşuldu (test yalnız EKLENDİ — ölü mutant ölü kalır); İstanbul'un dört parçası ve UTC p1-son / p2-son son kodda. Tam mutasyonda yaşayan 0.
Öbür koşular (iki TZ, çıkış ve sayı): test_model **330 / 330** (79cfefd; önce 329 / 329, 6384f4b); yeni / yeniden bağlanan 28 mutantın hedefli koşusu 28 / 28 öldü, nedenleri okundu (ders 38; o koşuda iki
eski testin tabandaki kırmızısı her mutantta görüldü → 14. maddeyle düzeltildi); G3 194 senaryo BEKLENMEYEN 0 (24 sn, iki TZ çıktısı aynı); eski kâhin kırmızısı (UTC) 329 testin 23'ü kırmızı, çıkış 1 — beklenen
nedenlerle (yeni olay / rapor yok, eski devir kabulü, eski M9, tek satır POS, eski m4, Kayıt Tarihi'ndeki Excel ödeneni, alış yönünde kesilen yok); yeşil kalanlar s166 (İ16-5) ve s173 (İ16-12) — kural
eski kâhinde zaten vardı (yorum tablosu "zaten var").

### KULLANICIYA SORULMALI (kc36 — muhasebe bakım 16 + cari bakım 36; TEK liste; kâhinler bu durumlarda SUSAR ya da kodlamadı)
Önceki bakımlarda sorulanlar YİNELENMEDİ (KS35-1 yanıtsız — AYNEN SUS). "Yaygın programlarda nasıl": hiçbir maddede Mikro / Netsis / Logo / AKINSOFT belgesi OKUNMADI → dayanak yazılmadı.

**KS36-1 — S-KS35-6 = A: Mahsup Et'in alış yönündeki kesilen kısmı Verilen Avans olarak açık kalınca GECİKMİŞ'e girer mi?**
Kararın örneği: S1 satış 05.12 400 (vade 20.12) · A1 alış 10.12 150 · kilit 31.12 · S2 satış 10.01 300 (vade 30.01) · 17.01 Mahsup Et S2 ↔ A1 150 · 01.02'de bakılır. Açık kalemler ve bakiye iki okumada AYNI:
S1 250, S2 150, Verilen Avans 150 (borç yönlü, tarihi Mahsup Et günü 17.01), bakiye 550. Ayrışan yalnız gecikmiş:
- **A — Avans gecikmişe girmez (kararın örneğindeki sayı):** gecikmiş 400 = S1 250 (vade 20.12) + S2 150 (vade 30.01). Kâhinin genel gecikmiş kuralına istisna: Mahsup Et'ten doğan Verilen Avans vadesiz sayılır.
- **B — Avans gecikmişe girer (kuralın metni "bağsız ödeme gibi" + kâhinin gecikmiş kuralı: vadesi geçmiş her açık borç kalemi):** gecikmiş 550 = 250 + 150 + 150 (avansın vadesi 17.01 < 01.02).
- **C — Uç durum böyle kalsın (BİLİNEN SINIR):** kâhinler bu carinin Gecikmiş / Hatırlatma raporunu karşılaştırmaz (bugünkü SUS); teslim notuna.
- ÖNERİ: **A** — kullanıcının onayladığı karar metni sayıyı açıkça 400 veriyor; Verilen Avans bizim karşı tarafa peşin ödememiz, tahsil vadesi yok — Ödeme Hatırlatma'da "gecikmiş borç" diye müşteriye gitmesi yanlış
  ileti olur. Seçilirse muhasebe kâhininde İ16-13-gecikmis susması kalkar, Verilen Avans (mahsup kesilen) gecikmişten çıkar (A) ya da girer (B).
- Yaygın programlarda nasıl: okunmadı.

**KS36-2 — S-D4A1-1 = A: devirden önceki yılda hareketi olan AMA bakiyesi 0 olduğu için devir açılış satırı OLMAYAN carinin türü yeni yılda değişir mi? (UÇ)**
KÂHİNE DÜŞEN "açılışı olmayan caride bugünkü gibi" iki okumalı: "bugünkü" programın bugünkü devirli davranışı mı (kabul), kural kitabının "kilitli dönemde hareketi olan cari" kuralı mı (devirsiz dosyada ret)?
En küçük örnek: C1 Müşteri · 01.03.2026 Borç Yaz 1.000 · 01.04.2026 tahsilat 1.000 (bakiye 0) · devir K = 31.12.2026 (C1'in açılış satırı YOK) · 01.02.2027 C1'in türü Müşteri → Tedarikçi.
- **A — RET (devirli = devirsiz; EK-1 M2):** devirsiz dosyada olduğu gibi "kilitli dönemde hareketi var" reddi; açık Türkçe ileti. Tür değişmez.
- **B — Kabul (programın bugünkü devirli davranışı):** tür değişir; açılış satırı olmadığı için mizanda iki hesap oluşmaz; devirli ve devirsiz dosya ayrışır.
- **C — Uç durum böyle kalsın (BİLİNEN SINIR):** muhasebe kâhini bugünkü KD21 (RET) okumasında kalır; programla fark teslim notuna.
- ÖNERİ: **A** — devirli ile devirsiz dosyanın aynı davranması (M2) kâhinlerin temel değişmezi; kural kitabındaki kilitli dönem kuralı açılış satırına değil ≤ K harekete bakar. Kâhin kodu A'da DEĞİŞMEZ (KD21 zaten RET).
- Yaygın programlarda nasıl: okunmadı.

### BAŞ MİMAR KARARI GEREKİYOR (kc36)
1. **İ16-6 (S-D4B2-1 = A, 102.00 "Hesabı Atanmamış Banka"):** kararın metni kovanın hesabını adıyla veriyor; kâhinde kurmak yeni bir banka alt hesabı + modül ↔ defter değişmezine yeni kova + devirde K+1 açılışı (karşı 519) demek — mimari seçim. KODLANMADI; bakım 12 Ş3 susması AYNEN.
2. **Cari Y36-1 (S-KS35-2 = A):** cari kâhininde Y35-13 (c) susması kaldırılınca taksitli faturanın iadesinin kendi kartındaki dağılımı (Ç7b sınırı) açılıyor — S-KS35-2 o dağılımı söylemiyor. Cari kâhininde Ç7b sınırının açılması ayrı bakım işi mi?
   Muhasebe kâhini kuralı zaten uyguluyor (İ16-12, s173).
3. **Cari Y36-2 (S-KS35-6 = A):** cari kâhininde SK-60 susması Mahsup Et bağlarında kaldırılınca net kuyruk S134 = C (BİLİNEN SINIR) okumasına çarpıyor. Kuralın alış yönü + devirli hâli muhasebe kâhininde; cari tarafı S134'ün açılmasını bekler.
4. **İ16-9 dil alanı `donem_kilidi_ac {yedekten: true}`:** 2.5.1'de yapılmış kilit açmayı kurmak için (S-KD2-3 reddi o sürümde yoktu) — sürücü bu alanı yalnız 2.5.1'in gerçek koduyla üretilmiş veride vermeli; başka kullanımı yok. Alanın kalması onaylanmalı.
5. **Yeni SUS'lar (kararda olmayan alt durumlar; kodlanmadı, kâhin susar):** İ16-3 (Sırayla Mahsup Et'te mahsupsuz ay yok / ay kilitli / ayın fişi varken yeniden bakiye), İ16-8 (K'den ÖNCEKİ yılda eşleştirmeyle 590),
   İ16-11 (bağlı toplam düzeltmeden önce de eski kalanı aşıyordu), İ16-13 (devirli dosyada belge K'de kısmen açık ya da Mahsup Et'in yazılış kilidi K'den önce). Programın bu durumlardaki davranışı sorulacak mı, BİLİNEN SINIR mı?

### SONRAKİ SÜRÜME (20.11 kuralı — programı ve kullanıcıyı etkilemez; yeni tur açmaz)
- Muhasebe kâhininin G3 / fark araçları depoda değil (kanıt klasöründe kopya: `docs/kanit/2026-12-05/kc36-arac-*.py`); kalıcı bir `--g3` seçeneği sonraki kâhin bakımına.
- s166 (İ16-5) kart fiyatını devir günü fiyatından ayıramıyor (dilde fiyat değişimi olayı yok) — fiyat değişimi dil eki sonraki bakıma.

### DENENMEYEN (kc36)
- İ16-4 (KDV Özeti raporu yok), İ16-14 (Cari Mizanı yok; Hesap Planı Mizanı kapsam dışı), İ16-15 (Yaşlandırma yok), İ16-16 (b) / 2.6 (b) (Cari Listesi Tahsilat kartı yok), cari Y36-4 … Y36-9 (cari dilinde devir / Excel yok),
  İ16-5 (c), İ16-6, İ16-17 (KS36-2), cari Y36-1 / Y36-2 (yukarıda), yukarıdaki yeni SUS'lar.
- Cari kâhininin öz testi ve mutasyonu bu bakımda KOŞULMADI: cari klasöründe yalnız KARARLAR.md değişti (`git diff --stat t252-kc36-taban -- test/bagimsiz/cari` → 1 dosya); model / senaryolar / testler tabanla bayt bayt aynı — `npm run test:kahin-cari` ana oturumda.
- Eski kâhin kırmızısı yalnız UTC'de koşuldu (iki TZ çıktıları yeni kâhinde aynı).
- Yeni mutantların hedefli koşusu (yeni-mutantlar-hedefli) `kanit.mjs` dışında koşuldu (ham çıktı depoda); aynı mutantlar tam mutasyonda iki TZ'de kanıtla koşuldu.

## Kâhin bakımı 17 / K-D 5 (2.5.2; 09.12.2026; kodu görmeyen ajan; devir / POS / kilit kısmının İKİNCİ bakımı — girdi `docs/devir/2.5.2-DEVAM/kc37-kararlar.md` §1.1–§1.7, §2.1–§2.4, §3, §4; cari kâhini bakımı 37 ile aynı bakım)

Okuma kuralı (girdi): "program / yeni kod / taban / ölçüldü / 2.5.1'de" cümleleri ölçümdür; kural "= X" şıkkı ve "KÂHİNE DÜŞEN" satırıdır; "SENARYO VERİSİ" yalnız kurulumdur (beklenenler bu
modelin kurallarından ELLE). İki okuma → kodlanmaz, KULLANICIYA SORULMALI + SUS. Konusu modelde HİÇ olmayan madde yalnız buraya yazılır (DENENMEYEN). Bu bölüm KODDAN ÖNCE yazıldı (ders 40);
kod sırasında netleşen yer ayrı alt bölümde, bu tablo değiştirilmez.

### Kaynaklar ve bağımsızlık (bakım 17)
- **Girdi (tek yeni karar kaynağı):** `docs/devir/2.5.2-DEVAM/kc37-kararlar.md` (tamamı). Önceki kararlar yalnız bu README'den (bakım 15 / K-D 3, bakım 16 / K-D 4 ve öncesi) ve cari `KARARLAR.md`'den.
- **Okunan:** CLAUDE.md, `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md`, bu README (Kaynaklar … DENENMEYEN başı, K-D 3, bakım 15 başlıkları, bakım 16 tamamı), `model.py` (Kuyruk, devir, kilit, kural farkı, POS, raporlar),
  `senaryolar_elle.py` (s136–s173 ve tanım), `test_model.py` (sınıf listesi, ElleSenaryolar, BakimB16), `mutasyon.py`, `uret_beklenen.py` başı. Tam liste raporda.
- **Okunmayan:** `server/**`, `client/**`, `bulut/**`, `packaging/**`, `tools/**` (yalnız `kanit.mjs` çalıştırılır), programın `test/*.test.mjs`, `test/e2e/`, `test/mutabakat/`, `test/fixtures/`,
  `test/bagimsiz/muhasebe-surucu/`, öbür kâhinler, cari `YAPIM-ASAMASI.json` / `BILINEN.json`, `docs/2.5.x-IS-LISTESI*`, `docs/devir/**` (girdi ve kendi raporum dışında), `docs/erp/*-TASARIM.md`,
  `docs/erp/BILANCO.md`, başka ajanların `docs/kanit/**` dosyaları, git geçmişinin içeriği. Program koşulmadı.

### Kural başına yorum (İ17-1 … İ17-11)

| No | Girdi | Modelde bugün | Ne değişir | SUS'a dönen / çıkan | Eski → yeni beklenti | Dayanak |
|---|---|---|---|---|---|---|
| İ17-1 | 1.1 S-DKD1-1 = A (KS36-1 geri alındı) | İ16-13: Mahsup Et'in alış yönündeki kesilen kısmı açık ödenecek bulamayınca Verilen Avans (borç yönlü `mahsup_kesilen` kalemi, tarihi / vadesi Mahsup Et günü); vadesi geçmiş açık avans kalemi olan carinin gecikmiş / gecikmis_tumu / hatırlatma raporu SUSAR (`İ16-13-gecikmis`, KS36-1 iki okuma) | SUS KALKAR: avans kalemi bütün açık borç kalemleri gibi gecikmişe GİRER (B1 / S1 gecikmiş kuralı aynen; kalemler toplamı = bakiye — S96 = A). Kararın örneği (01.02.2027): S1 250 + Verilen Avans 150 + S2 150 = 550 = bakiye. Devirli eş (s137d) aynı | SUS'TAN ÇIKAN: `İ16-13-gecikmis` susması (her senaryoda); s137d `g2/gecikmis`, `g3/gecikmis` yeniden karşılaştırılır; s172'ye gecikmiş raporları eklenir; BakimB16 rastgele tohum 19'un `İ16-13-gecikmis` beklentisi kalkar | s137d g2 (20.01): SUS → 40000 (S1 25000 + avans 15000; S2 vadesi 30.01 gelmedi); g3 (01.02): SUS → 55000; s172 yeni g20 40000, g01 55000 | girdi 1.1 KÂHİNE DÜŞEN, S96 = A |
| İ17-2 | 1.2 (a) S-K4B3-2 = B | Devirsiz: iade küçültmesinin ölçüsü iadenin YAZILDIĞI andaki kilit (`Kaynak.kilit`, S19 A; İ15-6 S-KLDK-2) — kilitsiz yazılıp sonra kilitlenen iade kartı küçültür → **zaten var — İ15-6 / s158 / s162**. DEVİRLİ: devir K sonrası kayıtları K kilidiyle değerlendirir (S24 A, `kilide_cek` yazılış kilidini K yapar) → K'den sonra, devirden önce kilitsiz yazılmış iade devirli dosyada (ve devirsiz eşte) kartı KÜÇÜLTMEZ; ayrıca devirli dosyada asıl fatura arşivde, iadenin bağı karta ulaşmaz (bağsız gibi en eski açık kaleme) | DEVİRLİ = DEVİRSİZ: iadenin küçültme ölçüsü ASIL yazılış kilidi (devrin K kilidine çekmesi bu ölçüyü DEĞİŞTİRMEZ; S24 A'nın öbür sonuçları — ≤ K bağsız kapanış geri alınmaz, karşılıksız ayrı borç — AYNEN). Devirli dosyada asıl fatura arşivdeyse iade, arşivin K kuyruğunda faturayı içine almış kartın (devir kartı) en önce gelen açık taksitinden küçültür (karar (4) / 2B-S3 A sırası), en çok K'de kalan tüketilen kadar | yok | yalnız "K'den sonra, devirden önce, kilitsiz yazılmış, kartlı faturaya bağlı iade + devir" senaryolarında (G3 sayar) | girdi 1.2 KÂHİNE DÜŞEN (a) + DEVİRLİ DOSYA, EK-1 M2 |
| İ17-3 | 1.2 (b) S-K4B4-1 = A | Düzenle (`_duzelt`) kaydın yazılış kilidini DEĞİŞTİRMEZ → kilitsiz yazılıp kilitten sonra düzenlenen iade küçültmeye devam eder | **zaten var — S19 A (Y11)**; yeni elle senaryo (kilitsiz iade → kilit → Düzenle) | yok | yok (yeni senaryo) | girdi 1.2 (b) |
| İ17-4 | 1.2 (c) S-K4B3-1 = C | `kartlar` raporu yalnız taksitler {vade, tutar, kalan} ve kapalı; 'Tahsil Edilen', 'İade ile Kapandı', Hareketler satırı, ayrı gösterge YOK | **kapsam dışı — ekran / gösterim** (SUS'a alınacak anahtar yok); taksit dağılımı İ17-2'ye göre | yok | — | girdi 1.2 (c); DENENMEYEN |
| İ17-5 | 1.3 KS36-2 = A | KD21: kilitli dönemde (arşiv dahil) hareketi olan carinin türü değişmez (RET `KILITLI_DONEM`); bakiyesi 0 (açılış satırı olmayan) cari de arşivde hareketli → RET; hareketsiz cari kabul | **zaten var — KD21**; yeni elle senaryo (devirli + devirsiz eş, hareketsiz cari ayırt edici) | yok | yok | girdi 1.3 |
| İ17-6 | 1.4 S-D4A11-3 = A (kapsam eki) | Alacak Yaşlandırma raporu YOK (İ16-15) | **kapsam dışı — yaşlandırma raporu yok** | — | — | girdi 1.4 "yoksa yalnız belgene yaz"; DENENMEYEN |
| İ17-7 | 1.5 BAŞ MİMAR (K'de açık iade belgesi) | `acik_kalemler` var; `acik_faturalar` yalnız fatura kalemleri (iade belgesi iki dosyada da yok — devirli = devirsiz). Devir açık kalemleri (EK-1 M2): borç yönlü kalem + açık fatura AYRI, alacak yönlü (avans) kalemler NET devir satırında (`devir_net`) → alıştan iade alacağı (borç yönlü `iade` kalemi) devirli = devirsiz; satıştan iade borcu (alacak yönlü `iade` kalemi) devirli dosyada `devir_net:<cari>` satırına katılır (kalan / vade / tarih aynı, kimlik ve tür değişir) | Devir açık kalemlerinde K'de açık İADE BELGESİ kalemi (iki yönde) açık fatura gibi AYRI taşınır (kendi kimliği / türü / belge tarihi / vadesi) → `acik_kalemler` devirli = devirsiz. 'Fatura Tutarı' (belge toplamı) alanı kâhinde YOK (SUS anahtarı gerekmez). Gösterim farkı (ayrı kalem mi net satır mı) kararın 'açık kalem olarak görünür' sözüyle tek okuma | yok | devirli dosyada K'de açık satıştan iade borcu olan senaryolarda `devir/acilis/acik_kalemler`, `devir/acilis/ekstre`, `acik_kalemler` (`devir_net` → `iade:<id>`) — G3 sayar | girdi 1.5 BAŞ MİMAR KARARI |
| İ17-8 | 1.6 S-DKA611-1 = A (kapsam eki) | İ16-10: Kayıt Tarihi 2.4.9 donmuş sınırının içinde olan HER Excel kartında ödenen P yükleme gününde (defter + cari) — yükleme günü kilitten sonra (a) ya da kilidin içinde (c) ayrımı yok → **(c) zaten var — İ16-10**; (a) = s170a; (d) = s170b. (b) 'bakım 36'nın öbür sınıfı': bu README'de (İ16-10) adıyla ayrı bir sınıf yok; kâhinin kurabildiği tek öbür sınıf (kart kilitten SONRA yazılır, Kayıt Tarihi kilit içinde) `KILITLI_DONEM` ile reddedilir | yok (kural); yeni elle senaryo: (a) / (c) / (d) aynı dosyada, Kayıt Tarihi ile yükleme günü ARASINDA ve kilit gününde defter 120 = modül cari, devirli + devirsiz | yok | yok (yeni senaryo) | girdi 1.6; (b) DENENMEYEN |
| İ17-9 | 1.7 BAŞ MİMAR (fazla ödeme + kilitli faturanın iadesi Düzenle) | taksitli faturanın KENDİ kartı (İ16-12), fazla ödeme bağsız tahsilatın artanı (avans), iade Düzenle (`duzenle`) | yok — beklenen İ17-2 / İ17-3 / İ16-12'den: kart taksitleri önceden ödenmişse küçülecek açık taksit yok (karar (4) yalnız AÇIK taksitten) → iki çeşitte kart 900 / üç taksit kapalı; iade açık alacak kalemi, Düzenle yalnız onun tutarını değiştirir | yok (kart gösterim alanları kâhinde yok — İ17-4) | yok (yeni senaryo) | girdi 1.7 |
| İ17-10 | 2.1 S-DKK4A-1 = A | Adım dizisi yalnız ret iletisinin METNİNDE ve İKİ AYRI sırada: Kilidi Aç reddi (`KILIDI_AC_DUZELTME_FISI`, S-KLDK-1) "kilidi önce düzelttiği güne al → Ters Kaydet → istenen güne al"; devir ön denetimi (`DEVIR_KURAL_FARKI_YENI_YIL`) "Ters Kaydet → kilidi yıl içine geri al → yeniden yaz" (kilit fiş gününden ileriyse Ters Kaydet kilitli güne düşer — iki kural ayrışıyor). Tek etkin fiş (`kural_farki_fisi`) | DİL EKİ (§4 (c)): ret kaydına yapılandırılmış `adimlar` alanı — TEK işlev, kilidin ŞİMDİKİ yerinden: (1) kilit > fişin düzelttiği gün ise `kilidi_geri_al` (düzelttiği gün); (2) `ters_kaydet` (fiş, fiş günü); (3) Kilidi Aç'ta istenen yer (`kilidi_geri_al` tarih / `kilidi_kaldir`), devirde `kilidi_geri_al` (K'den ÖNCE — fiş K'nin yılına düşsün); (4) devirde `kural_farki_duzelt`. İleri adım YOK; devir ön denetimi ile Kilidi Aç aynı (1)–(2) dizisini kullanır (devirin sırası DEĞİŞİR: önce kilit geri). Etkin fiş yokken kilit ≥ K ve fark varsa devir dizisi (3)–(4) | yok | yeni alan (eski senaryoların red kodları aynen); iki etkin fiş kurulamaz → DENENMEYEN | girdi 2.1 KÂHİNE DÜŞEN, §4 (c) |
| İ17-11 | 2.2 BAŞ MİMAR (≤ K ayına KDV mahsubu) | Yeni yıl dosyasında kilit = K (taban); `kdv_mahsup` fiş günü (ay sonu) ≤ kilit → RET `KILITLI_DONEM`, fiş yazılmaz | **zaten var**; yeni elle senaryo (≤ K ayı RET, K sonrası ay kabul, 191 / 391 / 190 / 360 değişmez) | yok | yok | girdi 2.2 |
| İ17-12 | 2.3 BAŞ MİMAR (Kural Farkı fişinden sonra devir) | 2.4.9 kilidi + Excel kartı (Kayıt Tarihi kilit içinde, yükleme günü kilitten sonra — s170a düzeni) + Kural Farkı Düzeltme Fişi + devir: devir durmaz, fiş K'nin yılında, devirli = devirsiz. Excel kartı kâhinde kural farkı DOĞURMAZ (İ16-10 iki kuralda aynı yer) — fark başka kaynaktan (açılış Kasa 500 / 519). Kart kilitten SONRA yazılamaz (`KILITLI_DONEM`) | **zaten var**; yeni elle senaryo (devirli / devirsiz: 519, 120, modül cari, fiş bir kez; devirden sonra öneri 'yok') | yok | yok | girdi 2.3; tam kurulum (kart kilitten sonra yazılır) DENENMEYEN |
| İ17-13 | 2.4 S-D4A11-2 = A (kapsam eki) | (i) / (ii): tür POS başına değil KG-6 dalı (A: komisyon satışta — banka POS'u; B: komisyon aktarımda — ödeme kuruluşu); İ16-7 açılışı + `_pos_valorleri` aktarımı (yeni yılda valör). (iii) devirli dosyada K'de bekleyen satışın iadesi: KD3-1 (a) — tahsilat arşivde → kâhin BÜTÜNÜYLE susar (senaryo kurulmaz; kilitli devirsiz eşte de) | (i) / (ii): yok (yeni elle senaryo, iki dal, devirli + devirsiz). (iii) DİL EKİ (§4 (d) — bakım 16'nın POS alanları yetmiyor: iade senaryosu kurulamıyor): KD3-1 (a) SUS'u DARALIR — yalnız o carinin kalem raporları (açık kalemler / açık faturalar / gecikmiş / hatırlatma / kartlar / kilit bağ notu) ve TYK değişmezlerinin o günleri susar; defter (108 / 102 / 653 / 120 bakiyesi) karşılaştırılır. KS 1'in (K-D 3) kendisi YANITSIZ — kapanış kuralı işlenmez | SUS'TAN ÇIKAN: KD3-1 (a) sınıfında defter / mizan / modül alanları (önceden senaryo kurulamıyordu) | yok (yeni senaryo) | girdi 2.4 + §4 (d); §3 "yanıtı gelmemiş sorular işlenmez" |

### Kod sırasında netleşen (bakım 17; yorum tablosu DEĞİŞMEDİ)

- **İ17-1:** `gecikmis` içindeki `İ16-13-gecikmis` susması kaldırıldı; avans kalemi (`mahsup_kesilen`, vade = Mahsup Et günü) öbür açık borç kalemleri gibi `vade < t` ile girer. s172'ye g20 / g01, s137d'ye g2 / g3 geri geldi (40000 / 55000 — kararın örneği). Bakım 16'nın tohum testi (`BakimB16`) artık susma DEĞİL değer bekler. Mutant B149c (susmanın kendisi) kaldırıldı, yerine B151.
- **İ17-2:** `Kaynak` iki alan aldı: `ilk_kilit` / `cekildi` (devrin `kilide_cek`'i yazılış kilidini K yapmadan ÖNCE asıl yazılış kilidi saklanır). Küçültme ölçüsü `Dosya.kucultme_kilidi(kid)` = min(asıl yazılış kilidi, bugünkü kilit) — öbür S24 A sonuçları (K kilidi) değişmedi; B138b'nin hedef satırı buraya taşındı. Devirli dosyada asıl fatura arşivdeyse iade, arşivin K kuyruğunda o faturayı tüketen ve K'de açık kalan kart taksitlerini (devir kartı) en önce gelen açık taksitten küçültür (`_i17_2_harita`), en çok tüketilen kadar; hedef kuyrukta zaten bir tüketen varsa (devirsiz yol) dokunulmaz.
- **İ17-7:** `cari_devir_kalemleri` açık `iade` kalemini (iki yönde) `fatura` gibi ayrı devir kalemi yapar (önceden yalnız borç yönlü iade ayrıydı; satıştan iade alacağı `devir_net:<cari>` satırına katılıyordu). N14'ün hedef satırı aynı satır olduğu için güncellendi.
- **İ17-10:** `Dosya.kf_adimlari(hedef)` TEK işlev; Kilidi Aç reddi (`KILIDI_AC_DUZELTME_FISI`) ve devir ön denetimi (`DEVIR_KURAL_FARKI_YENI_YIL`) `ek.adimlar` taşır. Etkin fiş yoksa önek / Ters Kaydet yok, yalnız hedef adımı. İki etkin fiş aynı anda kâhinde kurulamıyor (fiş Ters Kaydet'siz ikinci kez yazılamaz) → "iki fiş" kolu DENENMEYEN. Var olan s139a / s139b / s141 / s148a / s148b / s157 beklenen dosyalarına yalnız `adimlar` alanı eklendi (G3: yeni alan).
- **İ17-13:** `PosIadeSus` (AssertionError alt sınıfı) — KD3-1 (a) yalnız o RAPORU susturur (`susmalar` kaydı `kural: "KD3-1a"`, rapor `None`); TYK değişmezleri o carinin hatırlatma gününü atlar. Defter raporları (mizan) karşılaştırılır.
- **Senaryo düzeltmeleri (ilk koşudan sonra, kural değişmedi):** s175 / s177'de kart `kapali` beklentisi `true` yazılmıştı — `kapali` Kartı Kapat / iptal işaretidir (Y9), ödenmiş kart açık görünür. s182'nin ilk tasarımı (yalnız 2025 satışı) kâhinin arşiv bilanço değişmezine (`aktif_pasif` −100000) takıldı: 2025 kârı kapanmamış İKİ YILLIK dosyanın devri — ESKİ modelde de aynı (kâhin sınırı; aşağıda). 2025 kârını 0 yapan alış eklendi.
- **Kâhin sınırı (yeni görülen, bakım dışı):** K yılından ÖNCEKİ yılın kârı kapanmamış (o yıl devredilmemiş) dosyada devir sonrası arşivin `aktif_pasif` değişmezi kırmızı (eski modelde de). İlk devri iki yıllık dosyada yapan müşteri senaryosu kâhinde bu yüzden kurulamıyor → DENENMEYEN; baş mimara iletildi.

### SÜRÜCÜ İÇİN (bakım 17 — muhasebe sürücüsünün programla eşlemesi)

1. **Ret kaydı `adimlar`** (`KILIDI_AC_DUZELTME_FISI`, `DEVIR_KURAL_FARKI_YENI_YIL`): sıralı liste; her öğe biri:
   `{"adim": "kilidi_geri_al", "tarih": "<gün>"}` (kilidi o güne geri al) · `{"adim": "kilidi_geri_al", "once": "<K>"}` (kilidi K'den ÖNCEYE geri al — fiş K'nin yılına düşsün; gün programın seçtiği gün, kâhin yalnız "K'den önce" der) ·
   `{"adim": "ters_kaydet", "fis": "<fiş kimliği>", "tarih": "<fiş günü>"}` · `{"adim": "kilidi_kaldir"}` · `{"adim": "kural_farki_duzelt"}`. Sürücü programın Türkçe iletisindeki / yanıtındaki adım dizisini bu biçime çevirir; ileti metni karşılaştırılmaz.
   Devir reddinde `aylar` (KDV) ve `adimlar` birlikte gelebilir.
2. **`acik_kalemler` devirli dosyada:** açık iade kalemi kendi kimliğiyle (`iade:<belge>`, tutar işaretli: alıştan iade +, satıştan iade −); `devir_net:<cari>` satırına katılmaz.
3. **`susmalar` `kural: "KD3-1a"`:** o raporun değeri `None` — sürücü karşılaştırmaz; mizan / defter raporları karşılaştırılır.
4. **`gecikmis`:** yeni alan yok; Mahsup Et avansı `detay` satırlarında `mahsup:<kimlik>` kalemiyle görünür.
5. Yeni olay / rapor yok; `duzenle` (iade tarihi) ve `fis_ters` / `donem_kilidi_ac` mevcut biçimiyle.


## Kâhin bakımı 18 / K-D 6 (2.5.2; 10.12.2026; kodu görmeyen ajan; devir / POS / KDV kısmının ÜÇÜNCÜ bakımı — girdi `docs/devir/2.5.2-DEVAM/kc38-kararlar.md` §1.1–§1.7, §2.1–§2.4, §3, §4; cari kâhini bakımı 38 ile aynı bakım)

Okuma kuralı (girdi): "program / bugün / ölçüm / sınama / tabanda / 2.5.1'de" cümleleri ölçümdür; kural "= X" şıkkı, KÂHİNE DÜŞEN satırı ve BAŞ MİMAR satırıdır; "SENARYO VERİSİ"
yalnız kurulumdur (beklenenler bu modelin kurallarından ELLE). İki okuma → kodlanmaz, KULLANICIYA SORULMALI + SUS. Konusu modelde HİÇ olmayan madde yalnız buraya yazılır (DENENMEYEN);
ölçüt "devirli = devirsiz". Bu bölüm KODDAN ÖNCE yazıldı (ders 40); kod sırasında netleşen yer ayrı alt bölümde, bu tablo değiştirilmez.

### Kaynaklar ve bağımsızlık (bakım 18)
- **Girdi (tek yeni karar kaynağı):** `docs/devir/2.5.2-DEVAM/kc38-kararlar.md` (tamamı). Önceki kararlar yalnız bu README'den (bakım 17 / K-D 5 ve öncesi), cari `KARARLAR.md`'den ve
  `docs/devir/DEVIR-PLANI.md`'den.
- **Okunan:** CLAUDE.md, `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md`, bu README (Kaynaklar … DENENMEYEN başı, bakım 15–17), `model.py` (POS, KD3-1, devir ön denetimi, KDV etiketleri / mahsup,
  Açık Faturalar, satış / alış iadesi, kaynak denetimi), `senaryolar_elle.py` (tanım, s34, s173–s183), `test_model.py` (BakimKD3, ElleSenaryolar, BakimB16 başı), `mutasyon.py`,
  `uret_beklenen.py`. Tam liste (satır aralıklarıyla) raporda.
- **Okunmayan:** `server/**`, `client/**`, `bulut/**`, `packaging/**`, `tools/**` (yalnız `kanit.mjs` çalıştırılır), programın `test/*.test.mjs`, `test/e2e/`, `test/mutabakat/`, `test/fixtures/`,
  `test/bagimsiz/muhasebe-surucu/`, öbür kâhinler, cari `YAPIM-ASAMASI.json` / `BILINEN.json`, `docs/2.5.x-IS-LISTESI*`, `docs/devir/**` (girdi, `DEVIR-PLANI.md` ve kendi raporum dışında),
  `docs/erp/*-TASARIM.md`, `docs/erp/BILANCO.md`, başka ajanların `docs/kanit/**` dosyaları, git geçmişinin içeriği. Program koşulmadı.
- **Keşif koşusu (açık yazılır):** "zaten var" tespiti için bugünkü model birkaç deneme verisinde koşuldu (not defteri, depo dışı): 1.2 / 1.3 Mahsup Et (devirli = devirsiz, susma yok), devirli
  iade (s34 / İ17-2 yolu çalışıyor), KD3-1 (a) (bağlı POS iadesi SUSuyor; valörü K'de geçmiş tahsilatın devirli iadesi KeyError ile ÇÖKÜYOR), 2.1 (mahsuptan sonra değişen ay devri durduruyor;
  alış iadesi de durduruyor). Yeni senaryoların beklenenleri bu koşulardan ALINMADI — kurallardan elle (yorumda hesap).

### Kural başına yorum (İ18-1 … İ18-8)

| No | Girdi | Modelde bugün | Ne değişir | SUS'a dönen / çıkan | Eski → yeni beklenti | Dayanak |
|---|---|---|---|---|---|---|
| İ18-1 | 1.1 (ii) / (iii) S-KC37-1 = B + 2.4 | KD3-1 (a): iade edilen POS tahsilatı iadenin YAZILDIĞI andaki kilitte (≤ L < iade) ya da devirli dosyada arşivde → `PosIadeSus`, o carinin kalem raporları (Açık Faturalar, açık kalemler, gecikmiş, hatırlatma) SUSAR (bakım 17 İ17-13); defter karşılaştırılır. Devirli dosyada valörü K'de ve öncesinde geçmiş (devirle `devir_pos` taşınmayan) tahsilatın iadesi modelde ÇÖKÜYOR (`self.pos` kaydı yok); devirli RET denetimi (POS_IADE_ASIMI) arşivdeki tahsilatı ve iadelerini görmüyor | (a) FATURAYA BAĞLI (`fatura`) tahsilatın kilitli / devredilmiş dönemdeki kapanışı DEĞİŞMEZ: tahsilatın CH kalemi AZALMAZ, iade satırı kuyruğa AYRI borç kalemi (`odeme:<iade>`, 'POS İadesi <iade günü>') olarak girer, vadesi İADE GÜNÜ; Açık Faturalar'da yalnız gerçekten açık faturalar (iade kalemi fatura değildir). (b) valörü K'de geçmiş tahsilatın devirli iadesi: banka satırı (B ch / A 102) arşivdeki tahsilattan (POS → banka) kurulur — devirsizdeki "geçmiş" dalı aynen. (c) POS_IADE_ASIMI devirli dosyada arşivdeki tahsilatı ve iadelerini de sayar (devirli = devirsiz). (d) defter tarafı (102 / 108 / 653, KG-6 A/B, komisyon iadesi) DEĞİŞMEZ — bugünkü POS iadesi kuralı (2.4). Kilitsiz / devirsiz ikiz (tahsilat > L) DEĞİŞMEZ (KD3-1: tahsilat kalemi azalır, fatura kendi vadesiyle açılır) | SUS'tan ÇIKAN: bağlı tahsilatın KD3-1 (a) kalem raporu susması (s179a / s179b'nin cari kalemleri). SUS'ta KALAN (yeni anlamla): bağsız ya da taksit kartına bağlı (`taksit_karti`) kilitli / devredilmiş tahsilatın iadesi — kararın alanı "o tahsilatla kapanmış satış faturası" (KS38-1) | s179a / s179b: kalem raporu değeri yok → Açık Faturalar yalnız F0 100, gecikmiş 08.01'de 0 / 20.01'de 200 / 26.01'de 300, açık kalemler F0 100 + iade 200; defter sayıları AYNEN. Yeni s190 (valör K'den önce, (ii)) | girdi 1.1 + 2.4; S11 / S18 A (kilitli dönemdeki kapanış değişmez — karşılıksız evrakta aynı düzen), M2 |
| İ18-2 | 1.2 S-KTAH-1 = A | Açık Faturalar (karar (5)) karşı yönlü belgeleri bağsız netleştirmez (`fg` kuyruğu); devirli dosyada devir kalemi `fatura:<belge>` kendi kimliğiyle; KD3-AF devirli Açık Faturalar devirsizden ayrışırsa SUSAR; açık kalemler / gecikmiş TYK net (S92) | YOK — **zaten var (karar (5) + KD3-17 (iv) + İ16-13)**: devirli Açık Faturalar = devirsiz (F 1.200 / A −600; mahsuptan sonra F 600) | yok | yeni s184a / s184b (kararın verisi, mahsuptan önce / sonra) | girdi 1.2 |
| İ18-3 | 1.3 BAŞ MİMAR (S-LIMIT-3 = A) | Mahsup Et (`mahsup`) iki belgeyi kuyrukta karşılıklı kapatır; devirli dosyada devredilen yılın belgesi devir kalemi olarak aynı kimlikle — Mahsup Et onu kapatır | YOK — **zaten var (KD2-1 (iii) / İ16-13)**: tam (400), kısmi (250) ve alıştan büyük (1.500 / 1.000) Mahsup Et devirli = devirsiz | yok | yeni s184 (tam) + s185a / s185b (kısmi, büyük) | girdi 1.3 |
| İ18-4 | 1.4 / 2.2 S-DKD2-3 = A | Devirli dosyada asıl faturası arşivde olan satış / alış iadesi yazılabiliyor (s34 F-09, İ17-2 arşiv kartı küçültmesi); iade satırı `fatura:<asıl>` bağıyla devir kalemini kapatır, fazlası açık iade kalemi (İ17-7); satış iadesi fişi B 610 + B 191 (iade ayı etiketi) / A cari, YENİ yılda iade gününde; alış iadesi B cari / A 153 + A 391; stok yeni yılda geri girer | YOK — **zaten var (F-09 / G13.1 / İ17-2 / İ17-7)**: planın düzeni '610 / 191 ↔ cari' ile AYNI (BAŞ MİMAR KARARI gerekmez); KDV iade ayında; arşive fiş yazılmaz | yok | yeni s186a / s186b: taksitli satış + devirden önce ve sonra iki iade + açık kalemi aşan iade + alış iadesi + Ocak KDV mahsubu (kartın taksit gösterimi DENENMEYEN — İ17-4) | girdi 1.4 / 2.2 |
| İ18-5 | 1.7 / 2.3 S-KTAX-1 = A + S-D4A11-2 = A | Satış faturasının POS tahsilatı bekleyen kısmı devirde `devir_pos` (KG-6 A: brüt borç + komisyon ters satırı — İ16-7; B: tek brüt satır); kayıt tahsilatı yalnız Kasa'ya (POS yolu YOK); stok satışı karşılığı nakit / havale / cari (POS YOK); taksitli POS (taksit taksit valör) YOK | DİL EKİ §4 (e): POS tahsilatına `kaynak: "kayit" \| "stok"` — carisiz POS tahsilatı (kayıt: kayıt tahsilatının alacak hesabı; stok: belgesiz gelir + iç yüzde 391 + stok çıkışı). Devir dört türde değil ÜÇ türde (fatura POS'u, kayıt POS'u, stok POS'u) YAPILIR; 108 / 102 / 653 ve 120 devirli = devirsiz; bekleyen POS açılışı arşiv kapanışıyla aynı (İ16-7 aynen). Taksitli POS **kapsam dışı** (modelde yok; dil eki yetkisi dışında) | yok | yeni s187a / s187b (üç tür, brüt 800 / komisyon 20 / valör 05.01.2027; fatura türünde 08.01 kısmi iade 200 — İ18-1 ile) | girdi 1.7 / 2.3; İ16-7 |
| İ18-6 | 2.1 S-DKD2-2 = A | İ16-1: K yılının K ve öncesi, dönem etiketli 191 ya da 391 net bakiyesi ≠ 0 her ay devri DURDURUR (bakiye temelli — mahsuptan SONRA değişen ay da); İ16-2: önceki yılların ayları yalnız Devir Raporu bilgisi; `kdv_mahsup_geri_al` ters fiş yazar, yeniden mahsup olur; devirden sonra devredilen yılın 191 / 391 / 190 açılışı = arşiv kapanışı | Kural **zaten var (İ16-1 / İ16-2)**. DEĞİŞEN tek yer: indirilecek KDV'yi AZALTAN eş (mahsuplu aya mahsuptan SONRA yazılmış alış iadesi) → kâhin SUSAR (senaryo hatası; bugün RET veriyor) — kararın "SUS (DENENMEYEN), beklenti yalnız bilgi" sözü | SUS'a DÖNEN: mahsuptan sonra alış iadesi yazılmış K yılı ayının devri (bugün RET DEVIR_KDV_MAHSUBU) | yeni s188 (kararın verisi: RET → mahsubu geri al → yeniden mahsup → devir; yeni yılda 191 / 391 / 190 yok, 360 −26.000) + s189 (önceki yılın mahsuptan sonra değişmiş ayı → devir geçer, bilgi satırı) | girdi 2.1; İ16-1 / İ16-2 |
| İ18-7 | 1.5 S-KTAH-2 = A | Muhasebe modelinde cari SİLME yok (cari tanımı sabit; yalnız `cari_tur_degistir` — KD21) | **kapsam dışı** — dil eki §4 (c) "yalnız modelde carinin yaşam döngüsü varsa": bu modelde yok (cari açma / silme olayı yok) | — | — | DENENMEYEN |
| İ18-8 | 1.6 | Cari kâhininin konusu (Mevcut Borç kartı göstergeleri) — muhasebe modelinde kart toplamı / tahsil edilen göstergesi yok (İ17-4) | **kapsam dışı** (cari Y38-4) | — | — | DENENMEYEN |

**§3 girmeyenler:** S-DKD2-1 = A (Devri Yenile iç denetimi) — **zaten var: KD2-1 / N-14 / G7** (Devri Yenile eski devir satırlarını siler, çakışmada RET — M23 / M47); kâhine düşen yeni kural yok, yeni senaryo açılmadı.
'Sırayla Mahsup Et' — zaten var (İ16-3). İleti cümleleri, Gider Ödemesi / Gelir Tablosu / Bilanço / Ödeme Hatırlatma, 102.00 kovası (SUS aynen), yanıtsız sorular — kapsam dışı.

**Ders 59 (planlanan senaryolar; sayılar s184–s190 yorumlarında ELLE):** İ18-1 — "fatura yeniden açılır" (A okuması, vade 30.12) 08.01 gecikmişi 200 ve Açık Faturalar'da F1 200 verir; "iade kaleminin vadesi
asıl tahsilat günü" 08.01 gecikmişi 200 verir → ikisi de kırmızı. İ18-2 — devirli dosyada net görünüm Açık Faturalar'ı F 600 tek satır verir. İ18-3 — devirli dosyada Mahsup Et'i uygulamayan kod
F 1.000 / A −400 verir. İ18-4 — iadeyi arşivdeki faturaya bağlamayan kod en eski açık kalemi (F0) kapatır → gecikmiş ve Açık Faturalar değişir; RET eden kod redler; KDV'yi asıl faturanın ayına
yazan kod Ocak mahsubunu değiştirir. İ18-5 — bir türde devri reddeden kod redler. İ18-6 — mahsupludan sonra değişen ayı durdurmayan kod ilk devri geçirir; önceki yılın ayını da durduran kod s189'u reddeder.


### Kod sırasında netleşen (bakım 18; yorum tablosu DEĞİŞMEDİ — ders 40)

1. **s186 (İ18-4) elle hesabı DÜZELTİLDİ — kural yeniden okunarak:** ilk elle hesapta 04.01 iadesi (I1 450) F1'in kartını küçültüyordu; model koşusunda fark görüldü. Kural yeniden okundu: İ15-6
   (S-KLDK-2 = A) + İ17-2 — iadenin YAZILDIĞI anda kilit (devirde K) var ve asıl fatura ≤ L ise kart KÜÇÜLMEZ; bağ karar (2) ile F1'in KENDİ açığına (0 — tamamı kartta), fazlası bağsız S2
   (F0 100 kapanır, kart 15.01 150 → 0, 15.02 300 → 100). Girdi 1.4'ün sözü "S234 / S237 / Y35-13'ün iadenin YAZILDIĞI andaki kilit ölçüsü AYNEN" ile aynı. Beklenen KURALDAN yeniden yazıldı
   (yorumda adım adım). Ders 59: bu veride C1 bağlı ↔ bağsız iadeyi AYIRMIYOR (iki yol aynı) → ayırıcı C2 eklendi (kartsız F4 / F5: bağlı iade F4'ü küçültür, bağsız F5'i kapatırdı).
2. **İ18-5 KDV:** kaynaklı stok POS'unun KDV'si KG-2 dalına bağlı (A: ayrılmaz; B: ürünün oranıyla iç yüzde) — nakit stok satışıyla (`stok_cikis_satis`) AYNI; alacak tarafı kayıt tahsilatıyla
   (`kayit_tahsilati`, T-14 / KG-3) AYNI. Birim test (`BakimB18.test_B18_kaynakli_pos_defteri`) iki KG-2 dalında nakit eşiyle karşılaştırır.
3. **Ortak yardımcılar (davranış değişmedi):** POS valörü `_pos_valor` (S21 A) ve kayıt tahsilatının alacak satırı `_kayit_alacagi` (T-14) tek yerde — yeni yol eski mutantların (B44, B118b) parçasını
   ikinci kez taşımasın, mutant ikisini BİRLİKTE bozsun. Öz testin tamamı bu değişiklikten sonra yeşil (kanıt aşağıda).
4. **B161 kurulmadı:** "ayrı kalemin vadesi asıl tahsilat günü" muhasebe modelinde tek parçalı yazılamıyor (kalemin günü iade maddesinin günü; değiştirmek defteri de kaydırır — mutant kuralın
   dışını da bozar). Aynı kuralı cari kâhininde mutant 453 tutar. DENENMEYEN.
5. **SSUR1 birim testi (KD3-1 (a)):** eski beklenti (bakım 17) bağlı POS iadesinde `gecikmis` None + KD3-1a susması; yeni: bağlı POS → susma yok, `odeme:PI1` 10,00 (vade 02.01) 03.01'de gecikmiş;
   SUS yalnız bağsız POS'ta (aynı test, iki ara — kilit / devir).

### SÜRÜCÜ İÇİN (bakım 18)

- **Yeni alan (dil eki §4 (e)):** `tahsilat {kaynak: "kayit" | "stok", yol: "pos", pos, tutar, komisyon?, valor?, urun?, miktar?}` — cari YOK. Programda kayıt tahsilatının / stok satışının POS'la
  tahsili. Kaynaklı tahsilatta cari ya da POS dışı yol → senaryo hatası; kaynaklı POS tahsilatının iadesi dilde YOK (senaryo hatası — İ18-5).
- **Açık kalemler / gecikmiş:** kilitli / devredilmiş dönemde faturaya bağlı POS tahsilatının kilitten sonraki iadesi `odeme:<iade id>` kalemi (borç yönlü, vade = iade günü); Açık Faturalar'da yok;
  fatura kapalı kalır.
- **POS_IADE_ASIMI:** devirli dosyada arşivdeki tahsilat tutarı ve arşivdeki iadeler de sayılır.
- **İ18-6:** Aralık (K yılı) mahsubundan SONRA o aya alış iadesi → kâhin susar (senaryo hatası); sürücü bu bileşimi üretmemeli ya da adım reddi beklemeden atlamalı.

### Tam mutasyon ve kanıt (bakım 18; ham çıktılar `docs/kanit/2026-12-10/kc38-*`)

- Öz test (`test_model.py`): UTC **365 / 365** çıkış 0 (117 sn), İstanbul **365 / 365** çıkış 0 (163 sn). `uret_beklenen.py` çıkış 0, `--denetle` "güncel" çıkış 0.
- Yeni / değişen mutantların hedefli koşusu (441:453 = B158, B160, B163–B172; tam takım, failfast YOK): UTC 12 / 12 öldü (630 sn), İstanbul 12 / 12 öldü (445 sn), çıkış 0; nedenler okundu (ders 38) —
  her biri kendi kuralının testinde kırmızı (B160 → s179a / s187a / s187b …; B163 → s184a / s185a; B164 → ST21 / KD3_AF / B16 rastgele; B165 → s174a / s186a / tohum 7; B166 → s186a / s34 / KD3 tohum;
  B167 → s186b / KD5_KD6 / KD2 tohum; B168 → s187a; B169 → B18 alış iadesi / s188; B170 → ret kümesi / B16 önceki yıl / s164; B171 → B18 alış iadesi; B172 → s190a; B158 → SSUR1).
- Tam mutasyon (453 mutant; `MUTASYON_HIZLI=1`, `MUTASYON_PARALEL=3`, her parça kendi 1800 s sınırıyla, bitince commit + yedek dalı; iki TZ ardışık, aynı anda değil):

| Parça | UTC (süre · çıkış · sonuç) |
|---|---|
| 0:30 | 192 sn · 0 · 30 / 30 öldü |
| 30:60 | 147 sn · 0 · 30 / 30 öldü |
| 60:90 | 155 sn · 0 · 30 / 30 öldü |
| 90:120 | 174 sn · 0 · 30 / 30 öldü |
| 120:210 | 306 sn · 0 · 90 / 90 öldü |
| 210:300 | 314 sn · 0 · 90 / 90 öldü |
| 300:390 | 304 sn · 0 · 90 / 90 öldü |
| 390:453 | 433 sn · 0 · 63 / 63 öldü |

  UTC toplam 453 / 453 öldü, yaşayan 0 (ilk dört parça ölçüm için 30'luk; süre görülünce 90'lık).

| Parça | İstanbul (süre · çıkış · sonuç) |
|---|---|
| 0:120 | 518 sn · 0 · 120 / 120 öldü |
| 120:240 | 819 sn · 0 · 120 / 120 öldü |
| 240:360 | 445 sn · 0 · 120 / 120 öldü |
| 360:453 | 606 sn · 0 · 93 / 93 öldü (ilk deneme arka plan işinin 2 saat sınırında — yük / kilit beklemesi yüzünden — kesildi, BELİRSİZ sayıldı, yalnız bu parça yeniden koşuldu) |

  İstanbul toplam 453 / 453 öldü, yaşayan 0. Model ve testler iki TZ'nin bütün parçalarında aynı (2ceb099'dan sonra yalnız belge / kanıt commit'leri).
- Eski kâhin kırmızısı (taban be4da99a3'ün modeli + yeni testler, UTC; `-k b18 -k B18 -k SSUR1_kilit -k s179`): çıkış 1, 19 testin 9'u kırmızı — nedenler: kaynaklı testler ve s187a / s187b
  `KeyError 'cari'` (dil eki yok), SSUR1 `TypeError None` (eski SUS), s190a `KeyError 'P1'` (eski çöküş — İ18-1 (b) keşfi), s190b `TypeError None` (SUS), B18 alış iadesi "AssertionError not raised"
  (eski RET), s179a af8 None (SUS). Yeşil kalanlar: s184a / b, s185a / b, s186a / b, s188, s189 (kural eski kâhinde zaten vardı — yorum tablosu "zaten var"), s179b (kilitsiz ikiz), s110_s179 (ilgisiz
  `-k` eşleşmesi).
- G3 (tabana göre): DEĞİŞEN yalnız s179a / s179b (yeni rapor yaprakları 80 / 100; KALKAN 0, DEĞİŞEN değer 0) + 24 yeni dosya (s184–s190 senaryo ve beklenen); BEKLENMEYEN 0.

### KULLANICIYA SORULMALI (kc38 — iki kâhin ortak; TEK liste; önceki bakımlarda sorulanlar YİNELENMEDİ — KS35-1 yanıtsız, AYNEN SUS)

**KS38-1 — kilitli / devredilmiş dönemde BAĞSIZ (ya da taksit kartına bağlı) POS tahsilatının kilitten sonraki iadesi.** S-KC37-1 = B'nin alanı "o tahsilatla kapanmış satış faturası"; bağsız tahsilat
birden çok kalemi kapatmış olabilir, taksit kartlı tahsilat taksitleri. Kâhinler bugün SUSAR (muhasebe KD3-1a — o carinin kalem raporları; cari Y35-10 (c) — iki dünyalı).
En küçük örnek: F1 300 (vade 01.12), F2 200 (vade 10.12); 05.12 bağsız POS 500 (F1 + F2 kapanır); kilit / K 31.12; 08.01 POS iadesi 200.
- **A (öneri) — S-KC37-1 = B'nin ilkesi bağsız / taksitli tahsilata da:** kapanışlar değişmez, iade 200 ayrı borç kalemi (vade 08.01). Açık Faturalar boş; 20.01 gecikmiş 200 (vade 08.01); yaşlandırmada
  0–30 gün dilimi.
- **B — kapanış geri açılır (en son kapanan kalemden):** F2 200 kendi vadesiyle (10.12) açık. Açık Faturalar F2 200; 20.01 gecikmiş 200; yaşlandırmada 31–60 gün dilimi; kilitli dönemin kapanışı değişir.
- **C — Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır):** kâhinler susmaya devam eder; program bugünkü davranışında kalır.
- Yaygın programlarda nasıl: okunmadı (Mikro / Netsis / Logo / AKINSOFT belgesi okunmadı — dayanak yazılmadı).

**KS38-2 — ayrı kaleme dönmüş POS iadesinden SONRA kilit kaldırılır ya da tahsilattan önceki bir güne geri alınır (UÇ).** Cari kâhini SUSAR (Y38-1 (b), iki dünyalı; kontrol anındaki kilit — S-T4-1-K = A);
muhasebe kâhini yazılış anındaki kilitle (S19 A) ayrı kalemi TUTAR (ayrı senaryo yok — DENENMEYEN). KS35-1 (faturaya iade) ile aynı aileden; birlikte yanıtlanabilir.
En küçük örnek (d85 C2): F2 500 (20.09), 05.10 bağlı POS 500, kilit 31.10, 05.11 POS iadesi 100 (ayrı kalem), sonra kilit 03.10'a geri alınır; bakış 02.12.
- **A (öneri) — yazılış anı ölçüsü (S-K4B3-2 = B / S19 A ile aynı ilke):** ayrı kalem kalır: F2 açık 0, bakiye 100, gecikmiş 100 (vade 05.11).
- **B — kilit kalkınca kural da kalkar (iade kilitsiz yazılmış gibi):** kalem kalkar, F2 100 kendi vadesiyle (20.09) açık: F2 açık 100, bakiye 100, gecikmiş 100 (vade 20.09 — yaşlandırma dilimi değişir).
- **C — Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır):** cari kâhini susmaya devam eder.
- Yaygın programlarda nasıl: okunmadı.

### BAŞ MİMAR KARARI GEREKİYOR (kc38)

1. **İ18-5 dil ekinin hesap seçimi:** kitapta POS'lu kayıt tahsilatı / stok satışı yok; kâhin alacak tarafını nakit eşinden (T-14 / S-03), para tarafını satış faturasının POS'undan (T-03, KG-6) aldı
   (kâhin yorumu — kural uydurulmadı, iki yazılı kural birleştirildi). Programla karşılaştırmada hesap farkı çıkarsa önce bu yorum değerlendirilir.
2. **Cari Y38-4 (girdi 1.6) tek okuma teyidi:** cari KARARLAR §50 Y38-4 — kâhin Okuma 2'de (kart toplamı 300 / tahsil 0); ayrım yalnız kart toplamı ve tahsil edilende.

### SONRAKİ SÜRÜME (20.11 kuralı — programı / kullanıcıyı etkilemez)

- Rastgele üreticilere bakım 18 adımları (kaynaklı POS, devirli dosyada geçen yılın faturasına iade, kilitli bağlı POS iadesi) — bu bakımda EKLENMEDİ (elle senaryolar ve birim testler kapsıyor;
  eski tohumların düzeni korunur). Mutant B161 (yukarıda 4).

### DENENMEYEN (kc38)

- Taksitli POS tahsilatı (taksit taksit valör) — dilde yok (İ18-5); kart küçülmesinin devirli taksit listesi (İ17-4); muhasebe modelinde cari silme (İ18-7) ve Mevcut Borç kartı göstergeleri (İ18-8);
  İ18-6 azaltan eş (SUS — kararın sözü); KS38-1 / KS38-2 alanları (SUS); muhasebe tarafında kilit kaldırıldıktan sonra ayrı kalem; ileti metinleri; Banka Fişi / Onarım uç durumları.


## Kâhin bakımı 19 / K-D 7 (2.5.2; 10.12.2026; kodu görmeyen ajan; devir / POS / kilit kısmının DÖRDÜNCÜ bakımı — girdi `docs/devir/2.5.2-DEVAM/kc39-kararlar.md` §0–§4; cari kâhini bakımı 39 ile aynı bakım)

Okuma kuralı (girdi, bağlayıcı): soru metinlerindeki "program / bugün / ölçüm / ÖLÇÜLDÜ / sınama / s7-c / s7-d / 2.5.1'de / 2.5.2'nin şimdiki kodu" cümleleri programın DAVRANIŞININ ölçümüdür — kural
kaynağı DEĞİL; kural "= X" ile seçilen şıkkın kendi cümlesi ve KÂHİNE DÜŞEN satırıdır; "SENARYO VERİSİ" yalnız kurulumdur (beklenenler bu modelin kurallarından ELLE). İki okuma → kodlanmaz,
KULLANICIYA SORULMALI + SUS. Konusu modelde HİÇ olmayan madde yalnız buraya yazılır (DENENMEYEN); ölçüt "devirli = devirsiz". Bu bölüm KODDAN ÖNCE yazıldı (ders 40); kod sırasında netleşen yer ayrı
alt bölümde, bu tablo değiştirilmez.

### Kaynaklar ve bağımsızlık (bakım 19)
- **Girdi (tek yeni karar kaynağı):** `docs/devir/2.5.2-DEVAM/kc39-kararlar.md` (tamamı, ana ağaçtan). Önceki kararlar yalnız bu README'den (bakım 18 / K-D 6 ve öncesi), cari `KARARLAR.md`'den ve
  `docs/devir/DEVIR-PLANI.md`'den.
- **Okunan:** CLAUDE.md (sistem yüklemesi), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (tamamı), bu README (1–125: Kaynaklar, Dosyalar, Çalıştırma, Senaryo dili, Model kapsamı başı; bakım 17 ve 18 tamamı),
  `model.py` (PosIadeSus, `_kuyruk_olaylari` POS iadesi / karşılıksız bölümü, `etkin_kilit`, `kucultme_kilidi`, `kaynak_ekle`, `Kuyruk.bagla` / `kart_kucult`, `_o_donem_kilitle`, `_o_donem_kilidi_ac`,
  POS_IADE_ASIMI denetimi), `senaryolar_elle.py` (başı, s158, s162, s188–s190), `mutasyon.py` (sonu, B160–B172 başlıkları). Tam liste (satır aralıklarıyla) raporda.
- **Okunmayan:** `server/**`, `client/**`, `bulut/**`, `packaging/**`, `tools/**` (yalnız `kanit.mjs` çalıştırılır), programın `test/*.test.mjs`, `test/e2e/`, `test/mutabakat/`, `test/fixtures/`,
  `test/bagimsiz/muhasebe-surucu/`, öbür kâhinler, cari `YAPIM-ASAMASI.json` / `BILINEN.json`, `docs/2.5.x-IS-LISTESI*`, `docs/devir/**` (girdi, `DEVIR-PLANI.md` ve kendi raporum dışında),
  `docs/erp/*-TASARIM.md`, `docs/erp/BILANCO.md`, başka ajanların `docs/kanit/**` dosyaları, git geçmişinin içeriği. Program koşulmadı.
- **Keşif koşusu (açık yazılır):** "zaten var / bugün ne veriyor" tespiti için bugünkü model bir deneme verisinde koşuldu (not defteri, depo dışı): kararın 1.3 örneği (kilitsiz iade → sonra kilit)
  muhasebe modelinde kartı KÜÇÜLTÜYOR (taksitler 01.03 100 / 01.04 200; 01.02 taksiti yok) — Okuma 2. Yeni senaryoların beklenenleri bu koşudan ALINMADI — kurallardan elle.

### Kural başına yorum (İ19-1 … İ19-8)

| No | Girdi | Modelde bugün | Ne değişir | SUS'a dönen / çıkan | Eski → yeni beklenti | Dayanak |
|---|---|---|---|---|---|---|
| İ19-1 | 2.1 (1.1) KS38-1 = A | İ18-1 (a): iade edilen POS tahsilatı iadenin yazıldığı andaki kilitte (≤ L < iade; L = `etkin_kilit`) ya da devirde arşivde → FATURAYA BAĞLI tahsilatta ayrı kalem; bağsız ya da taksit kartlı (`taksit_karti`) tahsilatta `PosIadeSus` (KD3-1a — o carinin kalem raporları ve TYK günleri susar) | SUS KALKAR: bağsız ve taksit kartına bağlı tahsilatta da tahsilatın CH kalemi AZALMAZ (kapanışlar değişmez), iade satırı kuyruğa AYRI borç kalemi (`odeme:<iade>`, vadesi iade günü) olarak girer. Defter (102 / 108 / 653, KG-6, komisyon iadesi) DEĞİŞMEZ — yeni defter kuralı YOK. Devirli = devirsiz (tahsilat arşivde: aynı dal). Tahsilatı bulunamayan iade (ne dosyada ne arşivde) AYNEN senaryo hatası | SUS'tan ÇIKAN: KD3-1a susmasının bağsız / kartlı kolu (o carinin `acik_kalemler`, `acik_faturalar`, `gecikmis`, `gecikmis_tumu`, `hatirlatma`, `kartlar` raporları; TYK değişmezinin o günleri) | Var olan senaryolarda bu sınıf: G3 sayar (BakimB18 SSUR1 birim testinin bağsız kolu SUS → değer). Yeni elle senaryolar: kararın örneği bağsız (devirli / devirsiz) + taksit kartlı POS (devirsiz kilitli) | girdi 2.1 KÂHİNE DÜŞEN "modelin açık kalem / gecikmiş taşıyorsa bu sınıftaki SUS KALKAR (ayrı kalem, iade günü vadeli); devirli = devirsiz" |
| İ19-2 | 2.2 (1.2) KS38-2 = B | `etkin_kilit` = min(yazılış kilidi, güncel kilit) (S19 A + EK-2B 28 "kilit kaldırılınca kural o dönem için kalkar") POS iadesinin kilit ölçüsünde de kullanılıyor → kilit kalkınca ya da tahsilattan önceye alınınca iade kilitsiz yola düşer (tahsilat kalemi azalır, fatura kendi vadesiyle açılır) — yani modelin bugünkü kodu B'yi VERİYOR; bakım 18 README'sindeki "muhasebe kâhini yazılış anındaki kilitle (S19 A) ayrı kalemi TUTAR" cümlesi bu yönüyle eksik yazılmıştı (ayrı senaryo yoktu — DENENMEYEN) | Kural: **zaten var — S19 A + EK-2B 28** (`etkin_kilit`); kilit tahsilatla iade arasına alınırsa min = yeni kilit ≥ tahsilat → kalem KALIR (tek okuma). YENİ: kilit önce tahsilattan önceye alınıp sonra yeniden tahsilatı kapsayan güne getirilirse model `min` ile kalemi GERİ GETİRİR; cari kâhininin çevirmesi kalıcıdır — iki okuma → **KULLANICIYA SORULMALI KS39-1** + SUS (`PosIadeSus` — o carinin kalem raporları). Ölçü için dosyaya kilit izi (`kilit_izi`: her kilit değişiminin sayaç anı ve yeni kilit) | SUS'a DÖNEN (yeni): KS39-1 sınıfı | yeni elle senaryo (d85 C2 ve ders 59 eşleri; devirsiz — devirli dosyada kilit devir tabanının altına inemez: `donem_kilidi_ac` K'ye kırpar → devirli eş KURULAMAZ, DENENMEYEN) | girdi 2.2 + 1.2 KÂHİNE DÜŞEN; S19 A, EK-2B 28 |
| İ19-3 | 2.3 (1.5) S-KTAPOS-1 = B | İ18-1 (b) / (c): devirli dosyada arşivdeki tahsilatın ve iadelerin TAMAMI POS_IADE_ASIMI sınırına sayılır (tahsilatın bütün tutarı, devirle taşınan bekleyen kısım değil) — **zaten var — İ18-1 (c) / s190**. Taksitli POS (taksit taksit valör / kısmi aktarım) dilde YOK (İ18-5) | yok (kural). Yeni elle senaryo: kararın sayılarıyla (1.200 / 300 / 500 / 450) — POS tek valörlü (2026'da bankaya geçmiş, devirle hiçbir kısmı taşınmaz → "yalnız taşınan kısım" okuması sınırı 0 yapar), devirli / devirsiz | yok | yok (yeni senaryo; kapsam eki — eski modelde de yeşil beklenir) | girdi 2.3; taksitli kısım DENENMEYEN |
| İ19-4 | 2.4 (1.6) S-KTAPOS-2 = A | İ18-5: `tahsilat {kaynak: "kayit" \| "stok", yol: "pos"}` devirde yeni yıla taşınır (bekleyen POS açılışı, Ocak'ta aktarım) — **zaten var — İ18-5 / s187a / s187b**. (i) taksitli kayıt POS'u (3 × 300, taksit taksit valör) ve (ii) kaynaklı POS'un iadesi dilde YOK (senaryo hatası) | yok (kural). Yeni elle senaryo (yakınsama — dil eki yetkisi yok): kayıt tahsilatı POS'u İKİ kayıtla (300 valörü 20.12.2026 — bankaya geçmiş; 600 valörü 2027 — bekliyor) + stok POS 500 valör 05.01.2027; devirli / devirsiz; 108 / 102 / 653 / 649 açılış ve Ocak aktarımı | yok | yok (yeni senaryo) | girdi 2.4; (i) / (ii) DENENMEYEN + SÜRÜCÜ İÇİN |
| İ19-5 | 2.5 (1.8) S7B1-B = C | İ16-10 / S-SUR7-1 = A: Excel kartının ödenen kısmı Kayıt Tarihi'nde (defter + cari, "modül = defter"). Ters sıra (yüklemeden SONRA ileri alınan Kayıt Tarihi) modelde YOK: `taksit_excel` hijyeni yükleme günü ≥ Kayıt Tarihi ister, Kayıt Tarihi düzeltme adımı yok | Kural DEĞİŞMEZ (ders 40). Yeni **BİLİNEN SINIF "S7B1-B = C"**: ters sıralı Excel kartında programın cari tarafı (ödenmiş kısım yükleme gününde) ile kâhinin kuralı (Kayıt Tarihi'nde) arasındaki fark — alanları: o carinin [yükleme günü, Kayıt Tarihi) aralığındaki Cari Mizanı / ekstre / modül cari ↔ 120 değişmezi (kâhin Mutabakat Testi'ni modellemez — kapsam dışı); karşılaştırmada adıyla ayrılır (KDV-DAHIL-ISKONTO / KASA-ACILIS-649 gibi). Senaryo DENENMEYEN (yeni dil adımı açılmaz) | — | — | girdi 2.5 |
| İ19-6 | 2.6 (1.3) KS38-3 = A | `Kuyruk.bagla` iade bağında sıra: (1) ayrılmış kısım, (2) hedefin açık kısmı, (3) karar (4) kart küçültmesi, (4) hedefin bağsız kapanmış kısmı geri alınır (karar (2)). d81 verisinde (keşif): 10.12 bağsız 300 SKF'nin dışını kapatmış → (2) 0, (3) kart 300 küçülür → kart taksitleri 01.03 100 / 01.04 200 (Okuma 2) | `kartlar` raporu taksit tutarlarını taşıdığı için 1.3 ile AYNI kural: iade bağında (4) "bağsız kapanmış kısmı geri al" kart küçültmesinden ÖNCE — iade hedefini bağsız paradan önce kapatır (karar (2) "bağ hedefini her durumda kapatır" + EK-1 §1 "hedefin bağsız kapanmış kısmı geri alınır"); kart yalnız artan kadar küçülür. Kilitli (karar (3) — L'de olmuş bağsız kapanış geri alınmaz) ve kilit kuralına giren iade (S-KLDK-2 = A: küçülme yok) DEĞİŞMEZ. Fiş DEĞİŞMEZ | yok | d81 verisinde `kartlar`: 01.02 taksiti tutar 0 → 20000 (kalan 0), 01.03 tutar 10000 → 20000 (kalan 10000), 01.04 aynen; var olan senaryolarda bu sıranın sonucu değişenler G3'te adıyla | girdi 2.6 + 1.3; karar (2), (4), EK-1 §1 |
| İ19-7 | 2.6 S-KTA2-1 = B; 1.7 BAŞ MİMAR | S-KTA2-1: modelde "2.5.1'in yazdığı iade" ayrımı yok (`yedekten` yalnız S12 / R8 içindir). 1.7: açık iade belgesi kalemi devirde ayrı (İ17-7, iki yönde) — **zaten var — İ17-7** | S-KTA2-1: kural belgeye (2.5.1 ve öncesinin yazdığı iade 2.5.1'deki gibi; kilit kuralları yalnız 2.5.2'nin yazdığı iadeye) — DENENMEYEN. 1.7: yeni elle senaryo (kararın verisi (a) / (b) / (c), devirli / devirsiz, iki bakış günü) | yok | yok (yeni senaryo; kapsam eki) | girdi 2.6, 1.4, 1.7 |
| İ19-8 | §3 girmeyenler | — | S-DKA611-1 'ikisi de içeride' — zaten var (İ17-8 / İ16-10); ayrı POS iadesi kaleminin Kalan'ı, fazla ödenmiş taksitli faturaya kilitsiz iade (bakım 17–18 beklentileri AYNEN); ileti cümleleri, Mutabakat iç denetimleri, 'Sırayla Mahsup Et'; Gider Ödemesi, Gelir Tablosu / Bilanço, Ödeme Hatırlatma — kapsam dışı; yanıtsız soru yok | — | — | girdi §3 |

**Ders 59 (planlanan senaryolar; sayılar yorumlarda ELLE):** İ19-1 — "kapanış geri açılır" okuması (B; yeni mutant B173) kararın örneğinde 08.01'de gecikmiş 200 (B2 vade 10.12) ve açık kalemde
B2 verir (A: gecikmiş 0, açık kalem `odeme:<iade>` vade 08.01); kartlıda kart taksiti geri açılır (kartlar raporu ve gecikmiş farklı). İ19-2 — "kalem kilit değişince de kalır" (yeni mutant B174) d85 C2
verisinde fatura açığı 0 verir (B: 100 açık, vade 20.09 → yaşlandırma da farklı); "kilitten bağımsız SUS" kodu (SUS'u kaldıran mutant B175) yeniden-kilitlemede değer yazar. İ19-3 — "sınır devirle
taşınan kısım" (B176) ilk iadeyi (300) RET eder. İ19-4 — "bankaya geçmiş kaynaklı POS da açılışa girer" (B177) 108 açılışını 300 fazla verir. İ19-6 — eski sıra (B178) d81 verisinde kartı küçültür.
İ19-7 — "açık iade belgesi devirde kaybolur / net satıra katılır" (B179) devirli açık kalemler ≠ devirsiz.

### BİLİNEN SINIFLAR (karşılaştırmada adıyla ayrılan; kural DEĞİŞMEZ)
- **S7B1-B = C** (KULLANICI 10.12.2026 16:23 UTC, AYNEN: "C şıkkı"): Excel / Sheets taksit kartının Kayıt Tarihi yüklemeden SONRA ileri alınmış (ters sıra) — 'Excel'de ödenmiş' kısım programda cari tarafta
  yükleme gününde kalır; kâhin S-SUR7-1 = A ile Kayıt Tarihi'nde yazar. Fark: o carinin [yükleme günü, Kayıt Tarihi) aralığındaki cari kalan / Cari Mizanı / ekstre / modül cari ↔ 120 (kâhin Mutabakat Testi'ni
  modellemez — kapsam dışı). Bugünkü bakiye (Kayıt Tarihi'nden sonra) iki tarafta aynı. Kâhinde ters sıra kurulamıyor (İ19-5) — sınıf yalnız ad olarak tutulur.

### Kod sırasında netleşen (bakım 19; yorum tablosu DEĞİŞMEDİ — ders 40)
- **İ19-1:** `_kuyruk_olaylari`'nın POS iadesi dalında kilitli / devredilmiş dönemdeki tahsilat faturasız (bağsız ya da `taksit_karti`) ise de `continue` — iade satırı kuyrukta AYRI borç kalemi
  (`odeme:<iade>`), tahsilatın CH kalemi azalmaz. `PosIadeSus` yalnız (i) tahsilat ne dosyada ne arşivde (senaryo hatası düzeni) ve (ii) KS39-1 sınıfı için kaldı. BakimKD3 SSUR1 birim testinin
  bağsız kolu SUS → değer (`odeme:PI0` 10, 03.01 gecikmiş 1000, susma yok).
- **İ19-2:** `Dosya.kilit_izi` = [(kayıt sayacı, yeni kilit)] — `_o_donem_kilitle` ve `_o_donem_kilidi_ac` ekler (devirdeki kilit atamaları eklemez: devirli dosyada kilit tabanın altına inmez). POS
  iadesi kilitli yolda iken, iade kaydının sırasından SONRA (sayaç ≥ iade `seq`) kilidin bir an kaldırılmış ya da tahsilat gününden önceye alınmış olduğu görülürse `PosIadeSus` (KS39-1). Bağlı ve
  bağsız tahsilatta aynı. Kilit bugün kalkmış / tahsilattan önceyse `etkin_kilit` zaten `None` / küçük → kilitsiz yol (S-SUR-1 = B), SUS yok.
- **İ19-6:** `Kuyruk.bagla` iade bağında "hedefin bağsız kapanmış kısmı" (`_ayir_iste`) kart küçültmesinden ÖNCE (`ayir_once`); başka bağ türlerinde sıra aynen. Var olan 226 senaryonun beklenen
  dosyalarının HİÇBİRİ değişmedi (bu sıranın sonucunu değiştiren eski senaryo yokmuş — G3 boş; yeni s197 ayırıyor).
- **İ19-3 / İ19-4 / İ19-7:** kod değişmedi (zaten var); yeni senaryolar s194, s195, s196 kapsam eki.
- **Mutasyon listesi (tam koşuda görüldü):** N25 ve B118g parçaları koda uyarlandı (anlam aynı — İ19-6 `ayir_once`, İ19-2 `kilit_izi` satırı). B158 (İ17-13 "POS iadesinin susması bütün senaryoyu susturur") ilk UTC koşusunda SAĞ KALDI: İ19-1 bağsız / kartlı kolu SUS'tan çıkarınca eski parçanın `raise`'i yalnız "tahsilat hiçbir dosyada yok" (senaryo hatası) yoluna kaldı — EŞDEĞER mutant. Parça kalan canlı SUS'a (KS39-1) taşındı; s193d öldürür. Tam mutasyon iki saat diliminde 460 / 460.

### SÜRÜCÜ İÇİN (bakım 19)
- Yeni senaryolar s191a/b … s197 (elle; `senaryolar/` ve `senaryolar/beklenen/`). Dil adımı ya da alanı EKLENMEDİ (girdi §4) — `tahsilat {taksit_karti, yol: "pos"}` (s192) ve
  `donem_kilidi_ac` → `donem_kilitle` sırası (s193d) var olan dil.
- s193d'de o carinin kalem raporları (`g`, `af`) `None` + `susmalar` KD3-1a kaydı: sürücü bu raporları KARŞILAŞTIRMAZ (KS39-1 yanıtına kadar); defter (mizan) karşılaştırılır.
- s194: taksitli POS (taksit taksit valör) dilde yok — kararın 1.200 / 3 taksit verisi tek valörle (16.10.2026) kuruldu; programda "iki taksit bankaya geçmiş" verisi sürücünün işi değil (DENENMEYEN).
- s195: kayıt POS'unun taksitli biçimi ve kayıt / stok POS iadesi dilde yok (yakınsama: iki ayrı kayıt tahsilatı) — DENENMEYEN.
- S7B1-B = C BİLİNEN SINIF: sürücü ters sıralı Excel kartında o carinin [yükleme günü, Kayıt Tarihi) aralığındaki cari alanlarını adıyla ayırır (kâhinde senaryo yok; kâhin Mutabakat Testi'ni modellemez — kapsam dışı).

### Kanıt (bakım 19; ham çıktılar `docs/kanit/2026-12-10/kc39-*`)
- Rapor `docs/devir/2.5.2-DEVAM/kc39-rapor.md`'de (test_model iki saat diliminde, mutasyon parçaları, eski modelde kırmızılar, G3).

## Kâhin bakımı 20 / K-D 8 (2.5.3; 12.12.2026; kodu görmeyen ajan; mahsuptan sonra azalan İndirilecek KDV, devir açık kalemleri, kilitli POS iadesi — girdi `docs/devir/2.5.3-DEVAM/kb2-kararlar.md` §0–§7)

Okuma kuralı (girdi, bağlayıcı): soru metinlerindeki "program / bugün / PROGRAM BUGÜN / ÖLÇÜLDÜ / devirli dosya / örnek" cümleleri programın DAVRANIŞININ ölçümüdür — kural kaynağı DEĞİL; kural seçilen şıkkın
kendi cümlesi, KÂHİNE DÜŞEN satırı ve BAŞ MİMAR KARARI satırıdır; "SENARYO VERİSİ" yalnız kurulumdur (beklenenler bu modelin kurallarından ELLE). İki okuma → kodlanmaz, KULLANICIYA SORULMALI + SUS.
Bu bölüm KODDAN ÖNCE yazıldı (ders 40); kod sırasında netleşen yer ayrı alt bölümde, bu tablo değiştirilmez.

### Kaynaklar ve bağımsızlık (bakım 20)
- **Girdi (tek yeni karar kaynağı):** `docs/devir/2.5.3-DEVAM/kb2-kararlar.md` (tamamı, ana ağaçtan). Önceki kararlar yalnız bu README'den (bakım 19 / K-D 7 ve öncesi), cari `KARARLAR.md`'nin
  'KS39' / 'd94' satırlarından (okundu, yazılmadı) ve `docs/devir/DEVIR-PLANI.md`'nin KG-12 cümlesinden.
- **Okunan:** CLAUDE.md (sistem yüklemesi), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md`, bu README (Kaynaklar, Dosyalar, Çalıştırma, Senaryo dili, Model kapsamı; bakım 16–19 tamamı), kitap §G-1 (yuvarlama),
  EK-1 M8 (KDV dönem etiketi, S4) ve M13 (şüpheli dağılımı), `model.py` (V-01 `_o_kdv_mahsup`, `_devir_on_denetim`, `_devir_bilgi`, `kdv_etiketleri`, `_o_iptal`, POS iadesi kilitli yolu, `etkin_kilit`,
  `cari_devir_kalemleri`, devir şüpheli çıktısı), `senaryolar_elle.py` (başı, s50, s186, s187–s193), `test_model.py` (yardımcılar, ElleSenaryolar, Rastgele, BakimB16 / BakimB18), `mutasyon.py` (yapı, B158–B179).
- **Okunmayan:** `server/**`, `client/**`, `bulut/**`, `packaging/**`, `tools/**` (yalnız `kanit.mjs` çalıştırılır), programın `test/*.test.mjs`, `test/e2e/`, `test/mutabakat/`, `test/guvenilirlik/`,
  `test/fixtures/`, `test/bagimsiz/muhasebe-surucu/`, öbür kâhinler (cari yalnız iki satır kalıbı), `docs/*-IS-LISTESI*`, `docs/devir/**` (girdi, `DEVIR-PLANI.md` KG-12 ve kendi raporum dışında),
  başka ajanların `docs/kanit/**` dosyaları, git geçmişinin içeriği. Program koşulmadı.

### Kural başına yorum (İ20-1 … İ20-12)

| No | Girdi | Modelde bugün | Ne değişir | SUS'a dönen / çıkan | Eski → yeni beklenti | Dayanak |
|---|---|---|---|---|---|---|
| İ20-1 | 1.1 S-DKSON-1 = A | İ16-1 bakiye temelli: K yılının (K ve öncesi) dönem etiketli 191 ya da 391 net bakiyesi ≠ 0 olan her ay devri durdurur (`DEVIR_KDV_MAHSUBU`, `aylar`) — mahsuptan SONRA o ayın İndirilecek KDV'si azalınca (ör. alış faturası İPTAL — kayıt türetmeden düşer, mahsup fişinin A 191 satırı kalır) ayın 191 etiketi EKSİ kalır → **bu ölçü zaten DURDURUYORDU**. Yalnız İ18-6 SUS'u (mahsuplu aya mahsup fişinden SONRA yazılmış ALIŞ İADESİ — azaltan eş) bu kolu örtüyordu: iptal kolu bugün de RET, iade kolu SUS | İ18-6 SUS'u KALKAR: azaltan eş de İ16-1 ile RET `DEVIR_KDV_MAHSUBU` (`aylar` = o ay — artan eşle aynı neden, aynı alan); adımlar (o ayın mahsubu Geri Al → yeniden mahsup → devir) izlenince devirli = devirsiz. İletinin dört alanı (fark tutarı, adım metni) kâhinde YOK — `aylar` aynen (dil eki yok, §7) | SUS'tan ÇIKAN: İ18-6 sınıfı (K yılının mahsuplu ayına mahsup fişinden sonra yazılmış alış iadesi + devir) — `redler`, sonraki devir dalının bütün alanları | `BakimB18.test_B18_mahsuptan_sonra_alis_iadesi_susar`: SUS (AssertionError) → RET `DEVIR_KDV_MAHSUBU` ["2026-12"]; elle senaryo yok (SUS'lu sınıf senaryo olamıyordu) | girdi 1.1 KÂHİNE DÜŞEN; İ16-1; EK-1 M8-6 (S4 A: "düzeltme mahsup ekranında Geri Al + yeniden") |
| İ20-2 | 1.2 S-KDVB-1 = A (S-DKDUZ-1'in 2.5.3 kısmının yerine) | Modelde "K+1 mahsubu azalışı karşıladı" istisnası HİÇ YOK: V-01 yalnız kendi ay etiketini alır (EK-1 M8-2 / M8-4, §4 (10): yeni yılın mahsubu dönemi ≤ Aralık olan satırı içermez) → K+1 (Ocak) mahsubu Aralık'ın eksi 191 artığını DÜŞMEZ; Aralık artığı kalır → İ16-1 RET. K+1 ayına kendi mahsubundan sonra gelen alış K+1'in etiketidir, K'nin ölçüsüne girmez | **zaten var — İ16-1 + M8-4**; yalnız alış iadesi kolu İ20-1 ile SUS'tan çıkar. Adımlar (K+1 Geri Al → K Geri Al → K yeniden mahsup → K+1 yeniden mahsup → devir) modelde yazılabilir; izlenince yeni yılda dönem etiketli 191 / 391 artığı yok, K+1'in ödenecek / devreden KDV'si ve 360 devirsizle aynı | yok (iade kolu İ20-1'de) | "K+1 mahsubu azalışı düştüyse devir geçer" diye yazılmış kâhin beklentisi YOK (G3'te 0 — modelde istisna hiç olmadı). Yeni elle senaryolar (a1, a2, b1, b2). NOT (DOĞRULANMADI, soru): adımlardan ÖNCEKİ ara durumda K+1 mahsubunun tutarı (kâhin: kendi ayı, Aralık artığını içermez — §4 (10)) | girdi 1.2 KÂHİNE DÜŞEN; EK-1 M8-4, §4 (10) |
| İ20-3 | 1.3 S-O1K-1 = A | İ16-2: K'den ÖNCEKİ yılların (net ≠ 0) ayları devri DURDURMAZ, Devir Raporu `bilgi` satırı `ONCEKI_YIL_KDV_MAHSUBU_YAPILMAMIS`. V-01 yalnız kendi ay etiketini alır → K'nin mahsubu K−1'in artığını hiç düşmez | (i) DURMA: K−1 yılının KENDİ ETKİN MAHSUP FİŞİ OLAN bir ayında dönem etiketli 191 net bakiyesi K itibarıyla EKSİ (mahsuptan sonra İndirilecek azalışı, henüz düşülmemiş) → RET `DEVIR_KDV_MAHSUBU`, `aylar` = AZALIŞIN AYI (ör. "2025-12"; K aylarıyla birlikte artan sırada). (ii) DÜŞÜLME (kararın sözü "azalış devredilen yılın son mahsubunda düşülür"): Y yılının ARALIK mahsubu (V-01) yazılırken Y−1 yılının kendi etkin mahsubu olan aylarının eksi 191 artığı bu fişe kendi dönem etiketiyle (B 191 <artık>, donem = o ay) katılır, İ'yi azaltır (ödenecek artar). Böylece adımlar (K Aralık mahsubu Geri Al → yeniden mahsup → devir) izlenince artık 0, devir geçer, bilgi satırı yok; devirli = devirsiz. (iii) Mahsupsuz önceki yıl ayı (İ16-2'nin asıl konusu) ve K−1'in öbür artıkları (391 artığı, 191 ARTI artığı) DEĞİŞMEZ — bilgi | SUS'a DÖNEN (yeni, KULLANICIYA SORULMALI): (1) Y−1'in düşülmemiş eksi artığı varken Y'nin ARALIK DIŞI bir ayının mahsubu yazılıyor (azalış K mahsuplarından ÖNCE — kararın sınıfı değil; hangi ay düşer?); (2) devirde K−2 ve öncesinin mahsuplu ayında eksi 191 artığı (karar yalnız K−1'i söyler) | s189 (K−1'in 391 artığı) DEĞİŞMEZ; eski kâhinde (c) verisi devir GEÇER + bilgi ["2025-12"] → yeni RET ["2025-12"], adımlardan sonra geçer, bilgi yok | girdi 1.3 KÂHİNE DÜŞEN + karar kaydı AYNEN "ileti azalışın ayını ve tutarını söyler", "azalış devredilen yılın son mahsubunda düşülür" |
| İ20-4 | 1.4 senaryo verisi | — | Yeni elle senaryolar (beklenenler ELLE, model koşulmadan): (a1) / (a2) S-DKDUZ-1 yolu, (b1) / (b2) S-KDVB-1 yolu, (c) S-O1K-1, (d) S-DKSON-1 temel yolu — iptal ve alış iadesi (İ18-6 kolu) iki eşi, (e) karşı örnekler (artış — s188 zaten var, yine de bu veriyle; mahsuptan önce azalış; mahsupsuz önceki yıl ayı). Her biri devirli + devirsiz eş (aynı raporlar) | yok | yeni | girdi 1.4 |
| İ20-5 | 2 S-BRLD-1 = A | Devir açık kalemleri (EK-1 M2, İ17-7): K'de açık iade belgesi kalemi kendi kimliği, belge günü (`belge_tarihi` = kuyruk kaleminin `tarih`i = belgenin günü) ve vadesiyle ayrı taşınır | **zaten var — İ16-15 / İ17-7**; Alacak Yaşlandırma dilimi kapsam dışı (rapor yok — İ16-15 / İ17-6, DENENMEYEN). Yeni elle senaryo (kararın verisi: açık alıştan iade 120, 16.12.2026; rapor 05.01.2027): devir açık kalemi `iade:<id>` belge_tarihi 2026-12-16, gecikmiş 120; devirli = devirsiz | yok | yok (yeni senaryo) | girdi 2 KÂHİNE DÜŞEN (a) |
| İ20-6 | 2 S-BRLD-2 = A | Devir şüpheli çıktısı (`devir/acilis/supheli/<cari>/kalemler`) ZATEN kalem kalem: şüpheli kuyruğunun her kalemi kendi kimliği, belge günü, vadesi ve kalanıyla (N-12 + M13, `devir_supheli.kalemler`; s50) | **zaten var — M13 / s50**. DAĞILIM OKUMASI TEK: EK-1 M13 A (kâhinin yazılı kuralı) "aktarılan tutar CH kuyruğunun açık borç kalemlerinden M1 (a) sırasıyla çıkar" = vadesi ilk gelen önce (S2 A) → örnekte 1.000 (20.08) tamamı + 500 (20.11); orantılı ya da en yeni önce okuması kâhinin kuralında YOK. Yeni elle senaryo (kararın verisi) devirli + devirsiz | yok | yok (yeni senaryo) | girdi 2 KÂHİNE DÜŞEN (b); EK-1 M13, S2 A |
| İ20-7 | 3 KS39-1 = A | İ19-2: POS iadesinin kilit ölçüsü `etkin_kilit` = min(yazılış kilidi, güncel kilit); iade yazıldıktan sonra kilidin bir an tahsilatın dışına çıktığı (`kilit_izi`) ve yeniden kapsadığı sınıfta `PosIadeSus` (KS39-1, s193d) | SUS KALKAR: `min` kuralı aynen → kilit yeniden tahsilatı kapsayan güne gelince ayrı kalem GERİ DÖNER, fatura Açık Faturalar'da görünmez (A — "durum yalnız güncel kilide bakar", KS38-2 = B'nin simetriği). Kilidin başka bir sınıfı (tahsilat hiçbir dosyada yok — senaryo hatası) AYNEN | SUS'tan ÇIKAN: s193d `g` (gecikmiş) ve `af` (Açık Faturalar) — KD3-1a susması kalkar | s193d: `g` None → gecikmiş 100 (kalem vadesi 05.11 < 02.12), `af` None → [] ; 120|C1 100 aynen; ara rapor (kilit 03.10'dayken) Açık Faturalar [F2 100] eklenir | girdi 3 KÂHİNE DÜŞEN; S19 A + EK-2B 28 |
| İ20-8 | 4 S7B1-B = C (belge cümlesi) | İ19-5 ve "BİLİNEN SINIFLAR — S7B1-B" satırı programın Mutabakat Testi denetimini anıyor | Yalnız cümle: "kilitteki Mutabakat denetimi" → "kâhin Mutabakat Testi'ni modellemez — kapsam dışı" (iki yerde; girdi §4'ün açık izniyle bakım 19 metninde kelime düzeyinde) | yok | yok (G3'te 0 satır) | girdi §4 |
| İ20-9 | 5.1 (a)–(e), 5.2 | — | ANA YANITTAN SONRA (süre hedefiyle): (a) s176a / s176b numara hijyeni; (b) s169 `yedekten: true` + S-KLDK-1; (c) BAŞ MİMAR BM35-1: bağ / iade / Mahsup Et için GÜNCEL kilit (S19 karşılıksızda yazım anında kalır) — s67 / s73 alanları G3'te; (d) kalemsiz iadede bölme yuvarlaması — OKUMA: kitap G-1 "defter belgenin KENDİ toplamlarını kullanır; satır matematiği (yuvarlama) bu kitabın konusu değildir" → kâhin M ve K'yi senaryodan alır, bölme kuralı kitapta YAZILI DEĞİL → İKİ OKUMA (matrah önce ↔ KDV önce; ör. KDV dahil 999,99 TL %20: 833,33 + 166,66 ↔ 833,32 + 166,67) → KULLANICIYA SORULMALI, kâhinde bölmeye bağlı alan yok (SÜRÜCÜ İÇİN); (e) s138b / s149c mahsup ailesi; 5.2 KG-12 çok yıllı arşiv değişmezi | ilgili maddede | ilgili maddede | girdi §5 |
| İ20-10 | §6 | — | Cari kâhini, Alacak Yaşlandırma / Mutabakat Testi, devir ön denetimi beşinci turu sınıfları ve ortak "bilinen fark" biçimi bu bakıma GİRMEZ | — | — | girdi §6 |
| İ20-11 | §7 dil | — | Yeni dil adımı / alanı YOK. Var olan alanın anlamı: `devir` RET `aylar` artık K−1'in mahsuplu azalış ayını da taşıyabilir (İ20-3); `kdv_mahsup` (Aralık) fişi K−1'in eksi 191 artığını kendi etiketiyle içerebilir (İ20-3 (ii)). Rastgele üretici bölümü ANA YANITTAN SONRA | — | — | girdi §7 |
| İ20-12 | Okuma sayısı (iş tanımı) | — | **1.3 ileti ayı: TEK OKUMA** — karar kaydı AYNEN "ileti azalışın ayını ve tutarını söyler" → `aylar` azalışın ayı (yeniden yapılacak K mahsubunun ayı adım alanıdır; modelde adım alanı yok — SÜRÜCÜ İÇİN). **2 şüpheli dağılımı: TEK OKUMA** — EK-1 M13 A (M1 (a) sırası). **5.1 (d) yuvarlama: İKİ OKUMA** — kitap G-1 bölmeyi konusu dışında sayar, sıra yazılı değil | — | — | gerekçeler satırlarda |

**Ders 59 (planlanan; sayılar senaryo yorumlarında ELLE):** (b1) "K+1 mahsubu azalışı düştüyse devir geçer" (karşılama istisnası) kodu ilk devri geçirir → `redler` kırmızı; (a1) ↔ (a2) — "K+1'e mahsuptan sonra gelen
artış (80 ≥ 60) azalışı karşılar" kodu a1'i geçirir, a2'yi (20 < 60) durdurur → a1 kırmızı; adımlardan sonra a1 190 devreden 40 / a2 360 +20 (devreden ↔ ödenecek ayrımı); (c) "K−1 ayını yalnız bilgi
sayan" kod devri geçirir → `redler` kırmızı; "K'nin Aralık mahsubu artığı düşmez" kodu adımlardan sonra yine durdurur (ya da açılışa 191@2025-12 taşır) → kırmızı; (d) iptal ↔ iade eşi: "azaltan eşte SUS"
kodu iade eşinde susar → kırmızı; her senaryoda "adımlardan sonra da durduran" kod ikinci devirde `redler` kırmızı.

### Kod sırasında netleşen (bakım 20; yorum tablosu DEĞİŞMEDİ — ders 40)
- **İ20-3 — "Aralık dışı mahsup" SUS'u KODLANMADI** (yorum tablosu yeni SUS (1) diyordu). Gerekçe: K'nin son mahsubu Aralık değilse (Aralık'ın kendi mahsubu yok) K−1 artığını düşecek
  fiş yoktur; düşme kuralı (ii) yalnız ARALIK mahsubuna bağlandı (karar kaydı "devredilen yılın SON mahsubunda" — Aralık dışı ay için V-01 / M8-2 / §4 (10) AYNEN, tek okuma). Böyle
  dosyada K−1 artığı İ20-3 (i) ile devri durdurur ve kullanıcının adım yolu yalnız "Aralık mahsubu"dur; Aralık mahsubu Aralık hareketi yoksa da yapılabilir (`KDV_MAHSUP_BOS` yalnız
  bütün satırlar 0 iken). SUS'a bağlansaydı 1.2'nin Ocak (K+1) mahsuplu senaryoları da (s198 / s199) SUS'a düşerdi. Uç durum KULLANICIYA SORULMALI listesinde (kb2-5) öneriyle.
- **İ20-3 (i) `aylar`**: K yılının durdurulan ayları ile K−1'in mahsuplu azalış ayları TEK listede, artan sırayla (ileti tek). K−2 ve öncesinin mahsuplu azalışı SUS (yorum (2) AYNEN).
- **İ20-3 (ii) fiş biçimi**: Aralık mahsup fişi K−1 artığını AYRI satırla (A 191, dönem etiketi azalışın ayı) taşır; ek alanı `onceki_yil_azalis` {ay: tutar}. Mahsuptan hemen sonra
  denetimi (§4 (10)) yalnız fişin kendi ayına bakar — AYNEN.
- **İ20-7**: bakım 19'un KS39-1 SUS'u kalktı; `kilit_izi` yalnız kayıt olarak durur (mutant B183 onu okur).
- **İ20-8**: cümle üç yerde düzeltildi (İ19-5, BİLİNEN SINIFLAR — S7B1-B, SÜRÜCÜ İÇİN (bakım 19) satırı — üçüncüsü "aynı anlamdaki söz").
- **Mutasyon listesi**: B158 / B171 / B175 KALDIRILDI (parçaları modelden kalktı; gerekçe `mutasyon.py`'de satır içinde); B180 … B189 eklendi (her yeni / değişen kuralın tersi).

### SÜRÜCÜ İÇİN (bakım 20)
- `DEVIR_KDV_MAHSUBU` reddinin `aylar` alanı artık K−1'in mahsuplu azalış ayını da taşıyabilir (azalışın ayı; yeniden yapılacak mahsubun ayı — K'nin Aralık'ı — kâhinde adım alanı değil).
  Programın iletisi "azalışın ayı ve tutarı"nı söyler; sürücü `aylar`ı azalışın ayıyla eşler.
- K'nin Aralık KDV mahsup fişi K−1'in eksi 191 artığını ayrı satırla içerebilir (dönem etiketi azalışın ayı) — sürücü fiş satırlarını hesap + tutar toplamıyla eşler.
- Bakım 18'in İ18-6 SUS'u kalktı: mahsuptan sonra alış iadesi artık RET (`aylar` = iadenin belge ayı). KS39-1 SUS kalktı (s193d artık değerle).

### Ana yanıttan sonra — girdi §5.1 / 5.2 ve §7 rastgele bölümü (bakım 20)
- **5.1 (a) s176a / s176b (numara hijyeni):** senaryonun konusu numara DEĞİL (açık iade kalemi) → "NUMARA" sıra-tarih kuralına takılmayacak biçimde olay sırası düzeltildi: satış tarafı
  (S1 10.11 → SI 05.12) alıştan iadenin (AI 05.12) ÖNÜNE alındı; ayrı cari / ayrı belge — beklenenler DEĞİŞMEDİ (G3: yalnız senaryo dosyası).
- **5.1 (b) s169 `donem_kilidi_ac {yedekten: true}`:** tanım README İ16-9'da VAR (2.5.1'de — eski sürümde — yapılmış kilit açma; S-KD2-3 / S-KLDK-1 reddi o sürümde yoktu; yalnız senaryo
  kurulumu). Güncel kuralla (S-KLDK-1 = A, İ15-4) aynı adım — etkin fiş varken TARİHSİZ Kilidi Aç — RED (`KILIDI_AC_DUZELTME_FISI`); bu yol s157 / KD2-8 ailesinde zaten sınanıyor.
  Kâhin DEĞİŞMEDİ. SÜRÜCÜ İÇİN: `yedekten: true` kilit açma yalnız 2.5.1'in gerçek koduyla üretilmiş veride kurulabilir; kurulamıyorsa s169 DENENMEYEN.
- **5.1 (c) BM35-1 (bağ / iade / Mahsup Et için GÜNCEL kilit):** KODLANMADI — KULLANICIYA SORULMALI + BAŞ MİMAR KARARI GEREKİYOR. Gerekçe (ders 40 / 43): baş mimar kararı iki KULLANICI
  kararıyla çelişiyor — S-K4B3-2 = B (İ17-2: iade küçültmesinin ölçüsü iadenin ASIL YAZILIŞ kilidi) ve S-T2-1 = B (KD2-1 (ii): devirsiz eşte Mahsup Et yazılış kilidiyle kalır); ayrıca
  KS38-2 = B (POS iadesi `min`) ile örtüşüyor. DENEY (kodlanmadı, ayrı kopyada; yalnız bilgi): bağ ayırmasının kilidi güncel kilide çevrilince öz testin 18 testi kırmızı — s67, s73,
  s136a, s137a, s137c, s138a, s149a, s149b, s155, s156, s160, s162, s197, ST21 (iki), KD3_AF, KD3 rastgele, Dosyalar. Değişen beklentiler bu sınıflarda olur (G3'te bugün 0).
- **5.1 (d) s186a / s186b (kalemsiz iadede bölme yuvarlaması):** kitap G-1 bölme sırasını yazmıyor → İKİ OKUMA (İ20-12) → KULLANICIYA SORULMALI (kb2-4). s186'nın kalemsiz iadeleri (I0 150 =
  125,00 + 25,00; I4 300 KDV 0) iki okumada AYNI kuruşu verir (bölme tam) → SUS gerekmez, beklenen DEĞİŞMEDİ. Programda kuruş farkı görülüyorsa nedeni bölme sırası değil — DOĞRULANMADI
  (kâhin programı koşmaz; ana oturum farkın satırını okumalı). SÜRÜCÜ İÇİN: kâhin kalemsiz iadenin M / K'sini senaryodan alır.
- **5.1 (e) s138b / s149c ↔ s138a / s149a / s149b / s159 ("S-KSEML-1 = A — eski kayıtla mahsup"):** kâhin bu altı senaryonun HİÇBİRİNDE red vermiyor (hepsinde `redler` []); hepsi aynı
  aile (K sonrası, devirden önce / sonra Mahsup Et ↔ K öncesi belge; S-T2-1 = B, KD2-1 / KD3-15) ve kâhinde KABUL. "S-KSEML-1" metni kâhinin kaynaklarında YOK (girdi yalnız adını
  veriyor) → kural kodlanamaz, DOĞRULANMADI; red programın (sürücünün) tarafında görülüyorsa kâhin ↔ program ayrışmasıdır — metin bir sonraki bakıma girdi olarak verilmeli.
- **5.2 KG-12 çok yıllı arşiv değişmezi:** zincir VAR (s134, s135, s142, s156 + bakım 20'nin iki devirli senaryoları). Değişmezler zaten her koşuda: her arşiv yılının `aktif_pasif` /
  `mizan_dengesi`, her devrin `kapanis_acilis` (arşiv kapanışı = sonraki açılış), `arsiv_6_7_sifir`, `m4_m6_kapanis` (KG-12 A + M4). Öz teste açık test eklendi:
  `BakimB20.test_KG12_cok_yilli_arsiv_degismezi` (zincirli her koşuda bu beş alan boş; en az 4 zincir).
- **§7 rastgele bölümü:** `uretici.B20_TOHUMLAR = (23, 29)` (yalnız `BakimB20`'de, düşük yoğunluk; rastgele sayı tüketmez — ana tohumlar DEĞİŞMEZ): Aralık alışı (B20A1, T2, 300 + 60)
  Aralık mahsubundan SONRA iptal → Aralık Geri Al → yeniden mahsup (GERİYE TARİHLİ GİRİŞ — yerinde) → devir geçer, devirli = devirsiz; `adimsiz=True` → devir RET ["2026-12"]. Tohum 23:
  462 olay (452 işlem), 29: 477 olay (467 işlem). KAPSANMAYAN (DENENMEYEN — rastgele üretici tek yıl kurar): K+1 mahsubu devirden önce yolu, K−1 ayı (elle s198 / s199 / s200 / s202e4'te),
  çok kalemli şüpheli carinin devri (elle s204 / s50), kilit geri alınıp yeniden konunca kilitli POS iadesi (elle s193d).

### DENENMEYEN / BİLİNEN SINIRLAR (bakım 20)
- DENENMEYEN: devir ret iletisinin dört alanı (fark tutarı, adım metni — "yeniden yapılacak mahsubun ayı") — kâhinde yalnız `aylar` (dil eki yok, §7); K−2 ve öncesinin mahsuplu azalışı
  (SUS, kb2-2); "K'nin Aralık mahsubu yok" sınıfı (kb2-5; kâhin Aralık mahsubunu bekler); K−1'in mahsuplu ayında Hesaplanan değişimi / İndirilecek artışı (bilgi kalır, kb2-3); rastgele
  üreticide K+1 mahsubu devirden önce yolu, K−1 ayı, çok kalemli şüpheli devri, kilit geri alınıp yeniden konan POS iadesi (elle senaryolarda var); Alacak Yaşlandırma dilimi ve Mutabakat
  Testi (modelde yok — §6).
- BİLİNEN AYRIŞMA (kb2-1): devirsiz dosyada mahsuptan sonra azalan Aralık İndirilecek KDV'si — kâhin Ocak mahsubunda DÜŞMEZ (M8-4 / §4 (10)), program (girdi 1.1'in ölçümü) Ocak'a ekliyor;
  karşılaştırmada adıyla ayrılmalı (yanıta kadar).
- BİLİNEN AYRIŞMA (kb2-6 / BM35-1): bağ / iade / Mahsup Et kilit ölçüsü — kâhin yazılış kilidinde (S19 A, S-K4B3-2 = B, S-T2-1 = B); cari kâhini kontrol anı (S-T4-1-K = A).
- 5.1 (d) yuvarlama sırası iki okuma (kb2-4): kâhinde bölmeye bağlı alan yok.

### Kanıt (bakım 20; ham çıktılar `docs/kanit/2026-12-12/kb2-*`)
- Öz test: ana yanıtta UTC / İstanbul 400 / 400; §5 / §7'den sonra 403 / 403 (çıkış 0). Eski kâhin kırmızısı (t253-taban modeli + yeni senaryolar, iki TZ aynı): 21 senaryo × dalın 5'i kırmızı
  (s193d, s200, s200d, s201b, s202e4 — nedenler okundu), 16'sı "zaten var".
- Yeni mutantlar (457:467 = B180–B189; tam takım, failfast yok): UTC 10 / 10, İstanbul 10 / 10 öldü — her biri kendi kuralının senaryosunda.
- TAM mutasyon (467; yalnız UTC, `MUTASYON_HIZLI=1`, `MUTASYON_PARALEL=3`, her parça 1800 s sınırıyla, bitince commit + yedek dalı):

| Parça | UTC (süre · çıkış · sonuç) |
|---|---|
| 0:90 | 918 sn · 0 · 90 / 90 öldü |
| 90:180 | 632 sn · 0 · 90 / 90 öldü |
| 180:270 | 489 sn · 0 · 90 / 90 öldü |
| 270:360 | 373 sn · 0 · 90 / 90 öldü |
| 360:467 | 994 sn · 0 · 107 / 107 öldü |

  Toplam 467 / 467 öldü, yaşayan 0 (yük 6–7 / 4 çekirdek — başka ajanların koşuları; süreler bu yükle).
- G3 (eski ↔ yeni, 293 ortak koşu + rastgele tohum 1–20 devirli / devirsiz): yalnız s193d değişti (KD3-1a susmaları kalktı; gecikmiş 100, Açık Faturalar []).

## Kâhin bakımı 21 / K-D 9 (2.5.3; 12.12.2026; kodu görmeyen ajan; bakım 20'nin altı sorusunun yanıtı (kb2-1 … kb2-6) + S-KSEML-1 = A Mahsup Et açık sınırı — girdi `docs/devir/2.5.3-DEVAM/kb2b-kararlar.md` §0–§5)

Okuma kuralı (girdi, bağlayıcı): soru metinleri bakım 20 raporundan AYNEN; içlerindeki "program / bugün / ölçümüne göre" cümleleri programın davranışının ÖLÇÜMÜDÜR — kural kaynağı değil; kural seçilen şıkkın kendi
cümlesi, "KÂHİNE DÜŞEN" satırı (şıkla çelişirse şık geçer) ve "BAŞ MİMAR KARARI" satırlarıdır. İki okuma → kodlanmaz, KULLANICIYA SORULMALI + o alanda SUS. Bu bölüm KODDAN ÖNCE commit'lendi (ders 40);
kod sırasında netleşen yer ayrı alt bölümde, tablo değiştirilmez.

### Kaynaklar ve bağımsızlık (bakım 21)
- **Girdi (tek yeni karar kaynağı):** `docs/devir/2.5.3-DEVAM/kb2b-kararlar.md` (tamamı, ana ağaçtan). Önceki kararlar yalnız bu README'den (bakım 20 / K-D 8 ve öncesi); cari `KARARLAR.md`'nin yalnız
  'S-KSEML-1', 'Y34-4', 'S-K4B3-2' geçen satırları OKUNDU (yazılmadı; öbür kâhinin okuması — kendi modelimle AYRI yazıldı, fark raporda).
- **Okunan:** CLAUDE.md (sistem yüklemesi), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md`, bu README (Kaynaklar, Senaryo dili, Model kapsamı, Değişmezler, Elle beklenenlerin yazılış sırası; bakım 20 tamamı;
  Y11 / Y12 / Z1 / KD2-1 / İ15-6 … İ15-8 / İ16-13 / İ17-2 / KS35-1 / BM35-1 satırları), `model.py` (`Kuyruk._ayir_iste`, `bagla`, `mahsup`, `etkin_kilit`, `kucultme_kilidi`, `_link`, `_tahsilat`, `_odeme`,
  `_mahsup`, `_denetle`, `_o_kdv_mahsup`, `_devir_on_denetim` KDV kısmı, `mahsuplu_azalislar`, `kilide_cek`, `acik_faturalar`, `mizan`, `yuvarla`), `senaryolar_elle.py` (başı, s67, s136–s138, s149, s156,
  s159, s162, s198–s204), `mutasyon.py` (yapı).
- **Okunmayan:** `server/**`, `client/**`, `bulut/**`, `packaging/**`, `tools/**` (yalnız `kanit.mjs` çalıştırılır), programın `test/*.test.mjs`, `test/e2e/`, `test/mutabakat/`, `test/guvenilirlik/`,
  `test/fixtures/`, `test/bagimsiz/muhasebe-surucu/`, öbür kâhinler (cari yalnız üç satır kalıbı), `docs/*-IS-LISTESI*`, `docs/devir/**` (girdi ve kendi raporum dışında), başka ajanların
  `docs/kanit/**` dosyaları, git geçmişinin içeriği. Program koşulmadı.

### Kural başına yorum (İ21-1 … İ21-9)

| No | Girdi | Modelde bugün (bakım 20 sonu) | Ne değişir | SUS'tan çıkan / SUS'a dönen | Eski → yeni beklenti | Dayanak |
|---|---|---|---|---|---|---|
| İ21-1 | 1.1 kb2-1 = A | EK-1 M8-4 / §4 (10): Ocak (K+1) mahsubu yalnız kendi dönem etiketini alır; Aralık'ın mahsuptan sonra azalan 191 artığını İÇERMEZ (V-01 `_o_kdv_mahsup`: H / İ yalnız `ay` etiketi; Aralık dışı ayda `onceki_yil_azalis` yok) | **zaten var — M8-4 / §4 (10)**; model DEĞİŞMEZ. Bakım 20'nin "BİLİNEN AYRIŞMA (kb2-1)" notu kararın kendisi olarak yeniden yazılır: devirli ve devirsiz dosya AYNI kural; düzeltme yalnız o ayın mahsubunu Geri Al + yeniden mahsup (S4 A). Yeni ADIMSIZ devirsiz elle senaryo (Aralık mahsubundan sonra Aralık alışı İPTAL, Geri Al YOK, Ocak mahsubu; ara rapor Ocak mizanı) | yok | yok (yeni senaryo s205) | girdi 1.1 YANIT A + KÂHİNE DÜŞEN; EK-1 M8-4, §4 (10) |
| İ21-2 | 1.2 kb2-2 = A | İ20-3 (i) yalnız K−1'in mahsuplu ayındaki düşülmemiş 191 azalışını durdurur; K−2 ve öncesi `_devir_on_denetim`de AssertionError (SUS — "karar yalnız K−1'i söyler") | (i) DURMA: K−2 ve ÖNCESİNİN kendi etkin mahsubu olan ayında dönem etiketli 191 net bakiyesi K itibarıyla EKSİ → RET `DEVIR_KDV_MAHSUBU` (aynı neden), `aylar` = azalışın ayı, K / K−1 aylarıyla TEK listede artan. (ii) DÜŞEN FİŞ: **İKİ OKUMA** (aşağıda) → yalnız düşen fiş / adım alanlarında SUS: (s1) Y yılının Aralık mahsubu yazılırken Y−2 ve öncesinin düşülmemiş mahsuplu azalışı varsa kâhin SUSAR; (s2) devirde canlı dosyada K'den ÖNCEKİ bir yılın etkin Aralık mahsup fişi önceki yıl azalışı içeriyorsa (`onceki_yil_azalis` dolu) kâhin SUSAR. Devrin DURMASI kesin (şık A) | SUS'tan ÇIKAN: "devirde K−2 ve öncesinin mahsuplu ayında düşülmemiş azalış" (İ20-3 SUS (2)) → `redler`, `redler/0/aylar`. SUS'a DÖNEN (yeni): (s1), (s2) — düşen fiş, adımlardan sonraki devir ve sayılar | yeni elle s206 (K−2 = 2024-12 azalışı → K = 2026 devri RET ["2024-12"]); eski kâhinde SUS (AssertionError) | girdi 1.2 YANIT A + KÂHİNE DÜŞEN; İ20-3 |
| İ21-3 | 1.3 kb2-3 = B | İ16-1 yalnız K yılını; K−1'in mahsuplu ayında mahsuptan sonraki Hesaplanan KDV değişimi ya da İndirilecek ARTIŞI → yalnız bilgi (İ16-2 `ONCEKI_YIL_KDV_MAHSUBU_YAPILMAMIS`; s189) | **zaten var — İ16-2 / s189**; model DEĞİŞMEZ; karar olarak yazılır (açık soru değil) | yok | yok | girdi 1.3 YANIT B |
| İ21-4 | 1.4 kb2-4 = A | Kâhin kalemsiz iadenin M / K'sini senaryodan alır (dilde KDV dahil tutardan bölme yolu YOK — `satis_iade_faturasi` / `alis_iade_faturasi` alanları M, K; oran alanı yok) | Dilde bölme yolu YOK → yeni dil alanı EKLENMEZ (§5). Kural yardımcı işlev olarak modele girer (`kalemsiz_iade_bol(toplam, oran)`: M = yuvarla(toplam ÷ (1 + oran)) — G-1 yarım yukarı; KDV = toplam − M) ve öz teste DEĞİŞMEZ olarak: her elle senaryonun kalemsiz iadesinde (M, K) = `kalemsiz_iade_bol(M + K, r)` olan bir yasal oran r ∈ {0, 1, 8, 10, 18, 20} bulunur (K = 0 ↔ r = 0). Yeni elle senaryo s207: kalemsiz satış iadesi 999,99 TL %20 → M 833,33 + K 166,66; mizan + devir etkisi ELLE. 999,99 ÷ 1,20 = 833,325 → yarım YUKARI 833,33 — kitabın G-1 kuralıyla (yarım yukarı) AYNI yön, çelişki yok | yok | yok (s186'nın 150 = 125,00 + 25,00'ı iki okumada aynı — değişmez) | girdi 1.4 YANIT A + KÂHİNE DÜŞEN; kitap G-1 |
| İ21-5 | 1.5 kb2-5 = A | İ20-3 (ii): K−1 artığını YALNIZ K'nin Aralık mahsubu düşer; Aralık dışı ay V-01 / M8-2 AYNEN; Aralık hareketi yoksa da Aralık mahsubu yapılabilir (`KDV_MAHSUP_BOS` yalnız bütün satırlar 0 iken) | **zaten var — İ20-3 (ii)**; model DEĞİŞMEZ. İleti metni ("Aralık mahsubunu yapın") kâhinde alan YOK → DENENMEYEN + SÜRÜCÜ İÇİN. Bakım 20'de DENENMEYEN kalan sınıf için elle senaryo s208: K−1 artığı var, K'nin yalnız Kasım mahsubu var (Aralık hareketi yok) → devir RET ["2025-12"]; hareketsiz Aralık mahsubu → devir geçer (+ devirsiz eş) | yok | yok (yeni senaryo) | girdi 1.5 YANIT A + KÂHİNE DÜŞEN |
| İ21-6 | 1.6 kb2-6 = B + BAŞ MİMAR 12.12 | Y11 / Y12: bütün bağların (Kapatılacak Fatura tahsilatı / ödemesi, kart tahsilatı, iade → asıl fatura, fatura kartı açılışı, Mahsup Et) kilit ölçüsü `etkin_kilit` = min(yazılış kilidi, güncel kilit); iade küçültmesi `kucultme_kilidi` (asıl yazılış; İ17-2); S19 karşılıksız `etkin_kilit` | YALNIZ Kapatılacak Fatura bağı (tahsilat / ödeme `fatura` alanı — kuyrukta `fatura:` bağlı tahsilat / ödeme kalemi) ve kart tahsilatı bağı (tahsilat / ödeme `taksit_karti` alanı — kuyrukta `kart:` bağlı tahsilat / ödeme kalemi) için karar (3)'ün kilidi = GÜNCEL kilit (bakış anındaki dosya kilidi; kilit kaldırılmışsa yok). Kilit, bağsız kapanışın gününü kapsayacak ama bağın gününden ÖNCE kalacak biçimde ilerletilince bağ o kapanışı ARTIK GERİ ALMAZ (Y12'nin "geri almış kalır"ı bu iki bağda kalkar); kilit bağın gününü de kapsayınca bağ kilitli dönemin içindedir → karar (2) (geri alır). Değişmeyen: iade → asıl fatura bağının ayırması ve küçültmesi (S-K4B3-2 = B), Mahsup Et (S-T2-1 = B), fatura kartı açılışı (kararın "YALNIZ"ı — adı geçmeyen bağ yazılışta kalır), S19 karşılıksız (yazım anı), POS iadesi (İ19-2 / İ20-7 AYNEN). "Kart tahsilatı bağı"nın dildeki karşılığı: tahsilat / ödeme olayının `taksit_karti` alanı (M1e; Y12 / Z1'deki "kart tahsilatı" adı — ödeme yönü aynı bağ, tek okuma: kâhinin terimi bağ türünü adlandırır, yönü değil) | yok | Değişen beklentiler yalnız "bağ yazıldıktan SONRA kilit, bağsız kapanışın gününü kapsayıp bağın gününden önce kalacak biçimde ilerletilen" sınıfta — bakım 20 deneyinin 18 testinden hangileri değişiyor, eski → yeni alan alan G3'te adıyla (kod sırasında); iade / Mahsup Et sınıfı DEĞİŞMEZ. Yeni elle senaryo s209: aynı veride üç bağ (Kapatılacak Fatura → güncel; iade küçültmesi ve Mahsup Et → yazılış) | girdi 1.6 YANIT B + BAŞ MİMAR KARARI 12.12 + KÂHİNE DÜŞEN |
| İ21-7 | 2 S-KSEML-1 = A + BAŞ MİMAR 04.12 | Mahsup Et'e açık sınırı YOK: `Kuyruk.mahsup` önce iki belgenin açığını kapatır, kalan için hedefin bağsız kapanışını geri alır ("bağlar önce", karar (2)); kilitli kapanışta S-K3-1 / S-KS35-6 "kesilen" (İ15-7, İ16-13). s138a / s138b / s149a / s149b / s149c / s159 KABUL | Mahsup Et GİRİLDİĞİ ANDA (o ana kadar yazılmış bütün kayıtlarla, Mahsup Et'in kendisi yokken; Açık Faturalar görünümü — fatura görünümü, karar (5): karşı yönlü iki fatura birbirini bağsız kapatmaz; bağsız ve bağlı tahsilat / ödemeden SONRA kalan) tutar > fatura1'in açığı ya da tutar > fatura2'nin açığı → RET `MAHSUP_ACIK_ASIMI` (hiçbir şey yazılmaz). Kabul edilen Mahsup Et'in kuyruktaki kuralı DEĞİŞMEZ (karar (2) / (3), S-K3-1 kesilen, S-T2-1 = B) — S-K3-1 = A'nın sırası (Mahsup Et ÖNCE kabul, geriye tarihli bağsız tahsilat SONRA, kilit en son) KABUL kalır; iki koşul (S-T2-1 kilit ölçüsü, S-KSEML-1 açık ölçüsü) birlikteyse ikisi de uygulanır. "Girildiği an" TEK OKUMA: kararın sözü "girildiği anda" + gerekçe "form yalnız açık belgeleri listeliyor" (formun açıldığı andaki görünüm; Mahsup Et'in tarihinden SONRA tarihli ama önce yazılmış bağsız tahsilat da sayılır) | yok | s138a / s138b / s149a / s149b / s149c / s159: KABUL → RET (bağsız tahsilat ÖNCE yazılmış — S-KSEML-1 sırası); değişen alanlar G3'te adıyla. s136 / s137 / s156 ve öbür Mahsup Et'ler (karşı belge yalnız karşı yönlü FATURA ile bağsız kapanmış — fatura görünümünde açık) DEĞİŞMEZ. Yeni elle senaryo s210: aynı veri iki sıra (önce bağsız tahsilat → RET; önce Mahsup Et → sonra geriye tarihli bağsız tahsilat → KABUL) | girdi §2 YANIT A + BAŞ MİMAR KARARI 04.12 + KÂHİNE DÜŞEN |
| İ21-8 | §3, §4 | — | §3: G3 tam dökümü + TAM mutasyon ana yanıttan sonra. §4: cari kâhini, bakım 20'nin SONRAKİ SÜRÜME maddeleri, rastgele üretici, Alacak Yaşlandırma / Mutabakat Testi bu bakıma GİRMEZ | — | — | girdi §3, §4 |
| İ21-9 | §5 dil + okuma sayısı | — | Yeni dil adımı / alanı YOK. Yeni RET kodu `MAHSUP_ACIK_ASIMI` (çıktı değeri; dil alanı değil). **1.2 düşen fiş: İKİ OKUMA** — (A) kararın (S-O1K-1) sözü "azalış DEVREDİLEN YILIN son mahsubunda düşülür" → K−2 azalışını K'nin Aralık mahsubu düşer; (B) İ20-3 (ii)'nin yazılı biçimi "Y yılının Aralık mahsubu Y−1'in artığını düşer" → K−2 azalışını K−1'in Aralık mahsubu düşer; K−1'de iki okuma çakışıyordu, K−2'de ayrılır (kb2-2 şıkkının "o yılın Aralık mahsubu kilitli olabilir" sözü ikisine de uyar). **1.4 bölme: TEK OKUMA** (dilde yol yok; kural yardımcıda + değişmez; yarım kuruş G-1 ile aynı yön). **1.6 "kart tahsilatı bağı": TEK OKUMA** — dildeki `taksit_karti` bağı (tahsilat ya da ödeme); fatura kartı açılışı adı geçmediği için yazılışta | — | — | girdi §5; gerekçeler satırlarda |

**Ders 59 (planlanan; sayılar senaryo yorumlarında ELLE):** s205 — kb2-1 B'yi (Ocak mahsubu Aralık artığını ekler) uygulayan kod Ocak 360 alacağını 40 yerine 100, 191 bakiyesini −60 yerine 0 verir; s206 — K−1'e sınırlı
kod devri geçirir (`redler` []); bakım 20 kodu SUS (AssertionError); s207 — KDV'yi önce yuvarlayan bölme 833,32 + 166,67 (değişmezde ve programda); yarım kuruşu aşağı yuvarlayan 833,32 + 166,67; s208 — kb2-5 B
(K'nin son yapılmış mahsubu düşer) ilk devri GEÇİRİR; s209 — her bağa güncel kilit (iade küçültmesi / Mahsup Et dahil) ya da hiçbir bağa güncel kilit farklı sayı verir; s210 — "bağlar önce" (şık B) ya da
sırayı görmeyen kod iki sırada aynı sonucu verir.

### Kod sırasında netleşen (bakım 21; yorum tablosu DEĞİŞMEDİ — ders 40)
- **İ21-6 uygulanışı:** karar (3)'ün kilidi `Kuyruk._ayir_iste`'de, kuyruk kalemi tahsilat / ödeme ve bağı `fatura:` ya da `kart:` iken (Excel'in önceden ödenen kalemi `excel_odenen:` HARİÇ — o bir bağ
  değil, kartın kendi açılışı) GÜNCEL kilit (`Kuyruk.kilit` = bakış anındaki dosya kilidi); öbür her çağrı (iade ayırması, Mahsup Et, fatura kartı açılışı) `etkin_kilit` (yazılış) AYNEN; iade küçültmesi
  `kucultme_kilidi` AYNEN; S19 karşılıksız AYNEN. Değişen eski beklentiler (ELLE, senaryo yorumlarında): **s67** g2b 10000 → 0 + not2b [T2 → F2 10000, 10.01]; **s73** g2b 10000 → 0, hat_b'den C2 çıkar
  (devirden sonraki g2d ile aynı sayı); **s160** Açık Faturalar / gecikmiş TF2 280 → 408 (güncel kilit 30.06 bağın gününü kapsar → karar (2); 15.03 tahsilatının serbest kalan 128'i KENDİ gününde TB'ye,
  TF2 o gün yok). s67 / s73'ün eski yorumları "güncel kilitle okunsaydı …" sayısını zaten yazıyordu — yeni sayı o yorumun sayısıdır. Bakım 20 deneyinin öbür 15 testi (s136a, s137a, s137c, s138a,
  s149a, s149b, s155, s156, s162, s197, ST21 × 2, KD3_AF, KD3 rastgele, Dosyalar) bu daraltılmış kuralla DEĞİŞMEDİ (iade / Mahsup Et sınıfı); s138a / s149a / s149b ve KD3 rastgele İ21-7 ile değişti
  (aşağıda). Devir Raporu S24 listesi (`s19_devir`) DEĞİŞMEDİ: S24 A'nın ölçütü kaydın yazıldığı andaki kilit (s73'te T2 hâlâ listede); güncel kilitle de devir bu bağların sonucunu DEĞİŞTİREBİLİR (devir anında kilit K'den gerideyse K'de kapanmış bağsız kapanış artık geri alınmaz) — liste anlamını korur. s160 (S-K3-2 = A'nın beklentisi) KULLANICIYA SORULMALI 2 (teyit).
- **İ21-7 uygulanışı:** `Model._mahsup_acik_siniri` (`_denetle`, tur `mahsup`): bakış tarihi t = Mahsup Et tarihi ile dosyadaki etkin kayıtların EN GEÇ tarihinin büyüğü (o ana kadar yazılmış bütün kayıtlar);
  her iki belge için cari = belgenin kaydı (canlı ya da arşiv); açık = `acik_faturalar(c, t)` satırındaki |kalan| (yoksa 0). **İki okuma koruması (kod sırasında çıktı):** devirli dosyada Açık Faturalar'ın
  kendisi KD3-17 (iv) sorusunu taşır (devir açık faturayı TYK kalanıyla taşır); devirsiz eşin Açık Faturalar'ı RET / KABUL'de ayrışırsa kâhin SUSAR ("İ21-7 × KD3-AF"); S213 (Değersiz yazılmış şüpheli
  fatura) caride de SUSAR. Bu koruma rastgele tohum B16'yı (C8: B16S2 ↔ B16A1 150; devirli A1 açığı 0, devirsiz 150) ve `test_B16_devirli_mahsup_kismen_acik_belge_susar`'ı (İ16-13 SUS'undan önce)
  susturur. Değişen eski beklentiler (ELLE): **s138a / s138b** RET; Açık Faturalar [S3 100, A2 −150]; açık kalem A2 −50 (vade 28.02); s138a devirde açık kalem S3 100, net satır yok, S24 listesi boş;
  **s149a / s149b / s149c** RET; açık kalem ve Açık Faturalar A2 −150; devirde C3 HİÇ yok (S-T5-1 sınıfı bu veride oluşmaz); **s159** RET; Açık Faturalar MHF3 100 (MHA fatura görünümünde Borç'u
  kapatır); gecikmiş 0. `test_ST21_bakiyesi_sifir_…` aynı sınıfı korumak için S-K3-1 sırasına alındı (Mahsup Et önce, 10.12 tahsilatı sonra; sayılar aynı). KD3 rastgele tohum 13: iki RET (C6 açık 0,
  C7 açık 50 < 100); C6 devirde yok, C7 açık kalem ST21S2 50, net satır yok.
- **İ21-2 uygulanışı:** devir ön denetimi `mahsuplu_azalislar` süzgeci "K'nin yılından önceki her yıl"; (s1) `_o_kdv_mahsup` Aralık'ta Y−2 ve öncesinin azalışı varsa SUS; (s2) devirde canlı dosyada K'den
  önceki yılın etkin `kdv_mahsup` fişinin `onceki_yil_azalis`'ı doluysa SUS. Hiçbir eski elle senaryo bu yollara düşmedi (G3).
- **İ21-4:** `KDV_ORANLARI` ve `kalemsiz_iade_bol` modülde; değişmez yalnız öz testte (elle senaryoların 40 kalemsiz iadesi — 39 eski + s207 — bir yasal orana uyuyor).
- **mutasyon.py:** B180 / B181 / B184 / B187'nin çapası (kalkan `cok_eski` satırı) aynı yere, (s2) SUS satırının önüne taşındı; B185'in çapası yeni süzgeç. Anlamları değişmedi. Yeni B190 … B19F.
- **TAM mutasyonun gösterdiği kapsam kaybı (bakım 21 içinde kapatıldı):** s138a / s149a RET'e dönünce KD2-03 ve KD3-05'in (S-T5-1 devir satırı) ve B149b'nin (İ16-13 SUS'u — yeni KD3-AF SUS'u önüne geçti)
  tek öldürücüsü gitti. Eklenen: **s211a / s211b** — s149a / s138a'nın AYNI verisi S-K3-1 sırasıyla (Mahsup Et önce, bağsız tahsilat sonra; KABUL), beklentiler bakım 19 / 20'nin K-D 2 / K-D 3 sayıları
  (ELLE, değişmedi); `test_B21_mahsup_devirden_once_kabul_devirde_I16_13_susar` (Mahsup Et devirden ÖNCE girilir → KABUL; devirde İ16-13 SUS'u hâlâ erişilir; devirsiz gecikmiş 250,00).
- **İ21-7 × S20 (yedekten gelen veri):** S20 A (Y15) "yedekten / eski sürümden gelen veri aynen" ↔ S-KSEML-1 = A: geri yüklenen Mahsup Et açığı aşıyorsa reddedilir mi korunur mu kararda yok → kâhin SUSAR
  (`yedekten` işaretli Mahsup Et; açığı aşmayan yedek kaydı AYNEN kabul). `test_B21_mahsup_acik_siniri_yedekten_susar`; mutant B19F. KULLANICIYA SORULMALI 3.

### SÜRÜCÜ İÇİN (bakım 21)
1. **Kalemsiz iade bölmesi (kb2-4 = A):** kâhinin dilinde KDV dahil tutardan bölme yolu YOK; sürücü programın kalemsiz iade bölmesini ayrıca sınamalı: matrah = toplam ÷ (1 + oran) G-1 yarım YUKARI kuruşa,
   KDV = toplam − matrah. Kâhinin birim testindeki örnekler (TL): 999,99 / %20 → 833,33 + 166,66; 150,00 / %20 → 125,00 + 25,00; 100,01 / %10 → 90,92 + 9,09; 0,03 / %20 → 0,03 + 0,00; 1,00 / %1 → 0,99
   + 0,01; 50,00 / %0 → 50,00 + 0,00. Program kalemsiz iadeyi (M, K) diye yazıyorsa kâhin senaryosuna bu (M, K) girilir.
2. **kb2-5 ileti metni ("Aralık mahsubunu yapın"):** kâhinde ileti alanı yok — durdurma nedeni (`DEVIR_KDV_MAHSUBU`, `aylar`) karşılaştırılır; metin sürücüde / ekranda okunur.
3. **Kart tahsilatı bağı (kb2-6):** kâhinin dilinde tahsilat / ödeme olayının `taksit_karti` alanı (ödeme yönü dahil); fatura kartı açılışı (`taksit_karti` olayı, `kaynak: fatura`) bağ sayılmaz — yazılış kilidinde.
4. **Mahsup Et açık sınırı (S-KSEML-1 = A):** RET kodu `MAHSUP_ACIK_ASIMI` (programın ileti metni kâhinde yok). "Girildiği an" = Mahsup Et'ten önce YAZILMIŞ bütün kayıtlar (tarihleri sonra olsa da);
   sürücü programı aynı yazılış sırasıyla sürmeli (S-K3-1 sırası: Mahsup Et önce, geriye tarihli bağsız tahsilat sonra → KABUL).
5. **SUS'a giren yeni alanlar:** (s1) Y−2 ve öncesinin düşülmemiş mahsuplu azalışı varken Aralık mahsubu; (s2) K'den önceki yılın Aralık mahsubu önceki yıl azalışını düşmüşken devir; Mahsup Et'te devirli
   ↔ devirsiz Açık Faturalar RET / KABUL'de ayrışıyorsa (KD3-AF) ya da Değersiz yazılmış şüpheli faturalı caride (S213) — sürücü bu senaryoları karşılaştırmaz.

### KULLANICIYA SORULMALI / DENENMEYEN / BİLİNEN SINIRLAR (bakım 21)
- **KULLANICIYA SORULMALI 1 (kb2-2 düşen fiş):** K−2 azalışını (A) devredilen yılın Aralık mahsubu mu, (B) azalışın izleyen yılının Aralık mahsubu mu düşer — o alanda SUS ((s1), (s2)). Öneri A.
- **KULLANICIYA SORULMALI 2 (teyit — s160):** kb2-6 = B ile bakım 15 S-K3-2 = A'nın beklentisi 280 → 408 (güncel kilit 30.06 bağın gününü kapsar). Kâhin A'yı (güncel kilit) uyguladı.
- **KULLANICIYA SORULMALI 3 (S20 × Mahsup Et — yedekten gelen veri):** geri yüklenen / eski sürümden gelen, girildiği anki açığı aşan Mahsup Et (A) reddedilir mi (yedek reddedilir ya da o kayıt
  düşer), (B) aynen korunur mu (S20 A), (C) uç durum böyle kalsın — o alanda SUS. Öneri B.
- **DENENMEYEN:** kb2-5 ileti metni; ödeme yönlü kart tahsilatı bağı ayrı senaryoda; fatura kartı açılışının ölçüsü ayrı senaryoda (kod yolu iade / Mahsup Et ile ortak — mutant B196);
  (s1) / (s2) elle senaryosu (birim testi var); Mahsup Et × S213 SUS'u.
- **BİLİNEN SINIR:** devirli dosyada Açık Faturalar devirsizden ayrışınca (KD3-17 (iv) açık) Mahsup Et sınırı SUSAR; rastgele üreticinin S-T2-1 ekleri artık RET'e düşer (S-T5-1 ayırması rastgele
  akışta oluşmaz — üretici bu bakımda değişmedi, §4).

## Kâhin bakımı 22 / K-D 10 (2.5.3; 12.12.2026; kodu görmeyen ajan; bakım 21'in üç sorusu + bir baş mimar sorusu + bir ek sorunun yanıtı (S-K2DUS-1 = A, S-K32-TEYIT = A, S-KSEML-S20 = B, S-KSEML-S20b = A, S-KD3AF-1 = A) — girdi `docs/devir/2.5.3-DEVAM/kb2c-kararlar.md` §0–§5)

Okuma kuralı (girdi, bağlayıcı): §1'deki soru metinleri bakım 21 raporundan AYNEN; içlerindeki "kodlandı / Kâhin şimdi …" sözleri bakım 21'in kâhin hâlinin anlatımıdır — kural kaynağı DEĞİL; kural seçilen
şıkkın kendi cümlesidir, "KÂHİNE DÜŞEN" satırı ana oturumun kısa yorumudur (şıkla çelişirse şık geçer, fark aşağıda yazılır). İki okuma → kodlanmaz, KULLANICIYA SORULMALI + o alanda SUS. Bu bölüm
KODDAN ÖNCE commit'lendi (ders 40); kod sırasında netleşen yer ayrı alt bölümde, tablo değiştirilmez.

### Kaynaklar ve bağımsızlık (bakım 22)
- **Girdi (tek yeni karar kaynağı):** `docs/devir/2.5.3-DEVAM/kb2c-kararlar.md` (tamamı, ana ağaçtan). Önceki kararlar yalnız bu README'den (bakım 21 / K-D 9 ve öncesi: İ21-1 … İ21-9, "Kod sırasında
  netleşen", SÜRÜCÜ İÇİN, İ20-3, KD3-17, Y15, S20, S-KSEML-1, S-K3-1, B16, C8, s160, s206, B21, TYK, Açık Faturalar satırları).
- **Okunan:** CLAUDE.md (sistem yüklemesi), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md`, bu README (Kaynaklar, Dosyalar, Çalıştırma, Senaryo dili, Model kapsamı, Dallar, Değişmezler, Elle beklenenlerin yazılış
  sırası, KARAR GEREKİYOR; bakım 20 ve 21 tamamı; KD3-17 / KD3-AF / İ16-13 satırları), `model.py` (`_o_kdv_mahsup`, `_devir_on_denetim` KDV kısmı, `mahsuplu_azalislar`, `_mahsup_acik_siniri`, `acik_faturalar`,
  `af_devir_ayrisma`, `Kuyruk.net` / `mahsup`, `_oynat`, `_devir_kalemleri(_did)`, `cari_devir_kalemleri`, `devir`, `devri_yenile`, `devirsiz_dosya`, `_ters_fis`, yevmiye satır biçimi),
  `senaryolar_elle.py` (başı, s44, s45, s136, s200, s206–s211), `test_model.py` (başı, KD3_AF, ElleSenaryolar, Rastgele, BakimB16, BakimB21), `mutasyon.py` (yapı).
- **Okunmayan:** `server/**`, `client/**`, `bulut/**`, `packaging/**`, `tools/**` (yalnız `kanit.mjs` çalıştırılır), programın `test/*.test.mjs`, `test/e2e/`, `test/mutabakat/`, `test/guvenilirlik/`,
  `test/fixtures/`, `test/bagimsiz/muhasebe-surucu/`, öbür kâhinler (cari dahil — bu bakımda HİÇ okunmadı), `docs/*-IS-LISTESI*`, `docs/devir/**` (girdi ve kendi raporum dışında), başka ajanların
  `docs/kanit/**` dosyaları, `/root/destek-ortam/` (yalnız `yuk-kilit.sh`), git geçmişinin içeriği. Program koşulmadı.

### Kural başına yorum (İ22-1 … İ22-8)

| No | Girdi | Modelde bugün (bakım 21 sonu) | Ne değişir | SUS'tan çıkan / SUS'a dönen | Eski → yeni beklenti | Dayanak |
|---|---|---|---|---|---|---|
| İ22-1 | 1.1 S-K2DUS-1 = A | İ20-3 (ii): Y yılının ARALIK mahsubu YALNIZ Y−1'in kendi etkin mahsubu olan aylarının düşülmemiş eksi 191 artığını ayrı satırla düşer (`onceki_yil_azalis`). İ21-2 (i): devirde K'den önceki HER yılın mahsuplu ayındaki düşülmemiş azalış RET `DEVIR_KDV_MAHSUBU` (`aylar` = azalışın ayı). İ21-2 (ii): (s1) Y Aralık mahsubu yazılırken Y−2 ve öncesinin düşülmemiş azalışı varsa SUS; (s2) devirde K'den önceki yılın etkin Aralık fişi önceki yıl azalışı içeriyorsa SUS | Düşme kuralı genişler: Y yılının ARALIK mahsubu, yazıldığı anda düşülmemiş BÜTÜN önceki yılların (Y−1, Y−2, …) kendi etkin mahsubu olan aylarının eksi 191 artığını İ20-3 (ii) düzeniyle düşer — her ay ayrı satır, dönem etiketi azalışın ayı, satır BORÇ 191 \|artık\| (artık eksidir: mahsup fişinin A 191'i kalmış, azalan alış satırı gitmiş → 191 o dönemde alacak bakiyeli; sıfırlayan satır borçtur), İ azalır, ödenecek (360) aynı tutar artar. Ara yılın (K−1) fişleri ve kilidi DEĞİŞMEZ (bu kural K−1'e hiç dokunmaz). Devir ölçüsü İ21-2 (i) AYNEN. **Sıra (tek okuma):** azalış K'nin Aralık mahsubundan SONRA → artık düşülmemiş → devir RET (kb2-2 = A aynen; s206); K'nin Aralık mahsubu azalıştan SONRA yazılmış (ya da Geri Al + yeniden) → düşer → devir o neden için durmaz. **Tek okuma gerekçesi:** şıkkın sözü "devredilen yılın (2026) Aralık mahsubu düşer" + İ20-3 (ii) düzeni "bir yılın Aralık mahsubu önceki yılın artığını ayrı satırla düşer" → birleşik kural "azalış, ondan SONRA yazılan İLK Aralık mahsubunda düşülür": azalış K−1'in Aralık mahsubundan ÖNCE oluşmuşsa onu K−1'in Aralık'ı düşer (İ20-3 (ii), S-O1K-1 = A — o yıl için "devredilen yılın son mahsubu"; değişmedi), SONRA oluşmuşsa (kararın örneği) K'nin Aralık'ı. Mahsup fişi yazılırken K bilinmez; iki durum aynı mekanik kuraldan çıkar. **Yön farkı (girdi gereği yazılır):** şıkkın "Al 191 10,00" yazılışı düzenle ÇELİŞİR — düzenin yönü BORÇ 191 10,00 (dönem 2024-12); şıkkın sayısı (360 10,00 artar) düzenle aynı | SUS'tan ÇIKAN: (s1) ve (s2) — Aralık mahsup fişi, sonraki devir, açılış / kapanış sayıları. SUS'a dönen YOK | `BakimB21.test_B21_K2_azalis_dusen_fis_K_araligi_susar`: SUS (AssertionError) → değer (fiş B 191 1.000 @2024-12, devir geçer); `test_B21_K2_azalis_K1_araligi_devirde_susar`: SUS → devir GEÇER (K−1 Aralık'ı Y−1 artığını düşmüş — İ20-3 (ii)). s206 (RET ["2024-12"]) DEĞİŞMEZ. Yeni elle s212a (devirli, adımlı) / s212d (devirsiz eş, fiş satırları) | girdi 1.1 YANIT A + KÂHİNE DÜŞEN; İ20-3 (ii); İ21-2 |
| İ22-2 | 1.2 S-K32-TEYIT = A | İ21-6 (kb2-6 = B "güncel kilit"): s160 TF2 408,00 açık, gecikmiş 408,00 (bakım 21'de kodlandı) | **zaten var — İ21-6**; model DEĞİŞMEZ. Bakım 21'in "KULLANICIYA SORULMALI 2 (teyit — s160)" maddesi KARAR olarak kapanır (S-K32-TEYIT = A: güncel kilit 30.06 bağın gününü kapsar → bağ 15.03 bağsız kapanıştan 128'i geri alır; TF2 408,00) | yok | yok (s160 aynen) | girdi 1.2 YANIT A |
| İ22-3 | 1.3 S-KSEML-S20 = B | `_mahsup_acik_siniri`: `yedekten` işaretli Mahsup Et girildiği anki açığı aşıyorsa SUS (AssertionError "İ21-7 × S20"); aşmıyorsa kabul | `yedekten` işaretli (geri yüklenen / eski sürümden gelen) Mahsup Et açık sınırına HİÇ girmez — AYNEN kabul (S20 A / Y15 (b)); S-KSEML-1 = A sınırı YALNIZ yeni girilen Mahsup Et'te. Kabul edilen Mahsup Et'in kuyruk kuralı (karar (2) "bağlar önce", karar (3), S-K3-1, S-T2-1 = B) DEĞİŞMEZ → alış (A1) Mahsup Et'le kapanır | SUS'tan ÇIKAN: "İ21-7 × S20" (yedekten gelen, açığı aşan Mahsup Et) — redler, Açık Faturalar, açık kalemler, gecikmiş, mizan, bilanço | `test_B21_mahsup_acik_siniri_yedekten_susar`: SUS → KABUL + sayılar (İ22-4). Yeni elle s213 | girdi 1.3 YANIT B + KÂHİNE DÜŞEN; S20 A (Y15) |
| İ22-4 | 2.2 S-KSEML-S20b = A | SUS'lu sınıf (değer yok) | Kural yeni kod İSTEMEZ: karar (2) (bakım 2 R2 — bağ hedefini önce kapatır, hedefin bağsız kapanışı geri alınır, serbest kalan KENDİ tarihinde yeniden dağılır) B21 verisinde: Mahsup Et F1 ↔ A1 100,00 → F1'in 10.11 bağsız tahsilat kapanışı geri alınır, F1 ve A1 Mahsup Et'le kapalı; tahsilat 10.11'de açık borç bulamaz → açık ALACAK kalemi (avans) `tahsilat:<id>` 100,00 (vade / belge günü 10.11). Açık Faturalar (karar (5) fatura görünümü): F1 0, A1 0 → boş (F1 EKSİ görünmez). Mahsup Et'in defter maddesi yok (F-16) → mizan / cari bakiyesi Mahsup Et öncesiyle AYNI: 120\|C1 −100,00 → bilanço Alınan Avanslar (III.D) 100,00 (ters bakiye, s44 ile aynı). **Fazlanın yeri TEK OKUMA:** kâhinin kuralında serbest kalan tahsilat kendi kalemi (avans) olarak açık kalır; hesap satırı carinin kendi hesabıdır (modelde ayrı avans hesabı yok — bilanço sınıflaması ters bakiyeden) | SUS'tan ÇIKAN: aynı sınıf (İ22-3) | yok (yeni) | girdi 2.2 YANIT A + KÂHİNE DÜŞEN; karar (2), karar (5), F-16 |
| İ22-5 | 2.1 S-KD3AF-1 = A | Devir açık kalemleri (`cari_devir_kalemleri`, devir satırının `kalemler`i) TYK kalanıyla — yeni yılda hem TYK'ye hem fatura görünümü kuyruğuna (karar (5), `fg`) aynı kalemler yüklenir. Karşı yönlü fatura TYK'de bağsız netleşmişse devirli Açık Faturalar devirsizden ayrışır → rapor susması `KD3-AF` (KD3-17 (iv)); Mahsup Et açık sınırında RET / KABUL ayrışırsa SUS ("İ21-7 × KD3-AF") | Devirli dosyanın FATURA GÖRÜNÜMÜ kuyruğu (Açık Faturalar raporu ve Mahsup Et açık sınırı) devir gününde arşivin K itibarıyla FATURA GÖRÜNÜMÜ açık kalemlerini yükler: her açık fatura kendi fatura görünümü kalanıyla (iki yön AYRI — S1 400,00 ve A1 −150,00), fatura dışı açık kalemler (borç) ayrı, kalan fatura dışı artık (avans) net satırla; bakiyesi 0 caride de (TYK'de net 0 ama fatura görünümünde iki yönlü açık faturası olan). TYK DEĞİŞMEZ: açık kalemler, gecikmiş, hatırlatma, Tek Yükümlülük Kuyruğu, Devir Raporu açık kalemleri / ekstre / net satır, defter (devir satırı = K bakiyesi). **Fark nereye (TEK OKUMA):** fatura görünümünde karşı belgenin kendi kalanı (devirsizin fatura görünümüyle AYNI yer); TYK'de devirdeki bağsız net (artık / avans) AYNEN. Gerekçe: kararın sözü "devirli dosyanın Açık Faturalar'ı devirsiz eşinkiyle AYNI" + "carinin devir bakiyesi DEĞİŞMEZ"; karar (5) iki görünümü zaten ayrı kuyrukla kurar. TYK'yi fatura görünümü kalanıyla yükleyip yeni yılda yeniden netleştirmek EK-1 M2 değişmezini (gecikmiş devirli = devirsiz) bozar (örnek: Ekim F_a vade 15.01, Kasım alış 100 F_a'yı netler, Aralık F_b vade 10.01; devirsiz 12.01 gecikmiş 100 (F_b); yeniden netleştirme vadesi önce gelen F_b'yi kapatır → 0) — bu yüzden TYK'ye dokunan okuma kâhinin M2'siyle çelişir, okuma sayılmaz | SUS'tan ÇIKAN: rapor susması `KD3-AF` (her senaryo) ve "İ21-7 × KD3-AF" (Mahsup Et sınırı devirli dosyada). Yerine kâhin İÇİ denetim: devirli Açık Faturalar ≠ devirsiz eşinki → kâhin hatası (AssertionError; SUS değil). S213 SUS AYNEN. SUS'a dönen YOK | `BakimKD3.test_KD3_AF_…`: susma → devirli = devirsiz [S1 400, S2 200, A1 −50]; `BakimB16.test_B16_rastgele_tohum_ekleri`: SUS → KABUL (C8 Mahsup Et B16S2 ↔ B16A1 150 devirli dosyada da kabul; tohumun bütün denetimleri); s45'in `acik` raporu susması → değer (aşağıda kod sırasında). Gecikmiş / hatırlatma / TYK sayıları DEĞİŞMEZ (G3'te denetlenir). Yeni elle s214a (devirli) / s214d (devirsiz eş) | girdi 2.1 YANIT A + KÂHİNE DÜŞEN; KD3-17 (iv) öneri (a); karar (5); EK-1 M2 |
| İ22-6 | §3 | — | G3 tam dökümü + TAM mutasyon (yalnız UTC, parçalı) ana yanıttan sonra; süre kalırsa DENENMEYEN / BİLİNEN SINIRLAR | — | — | girdi §3 |
| İ22-7 | §4 | — | Cari kâhini, bakım 21'in SONRAKİ SÜRÜME maddeleri (rastgele üretici DEĞİŞMEZ), Alacak Yaşlandırma / Mutabakat Testi bu bakıma GİRMEZ | — | — | girdi §4 |
| İ22-8 | §5 dil + okuma sayısı | — | Yeni dil adımı / alanı YOK. Anlamı genişleyen alanlar (SÜRÜCÜ İÇİN): `kdv_mahsup` (Aralık) fişi Y−2 ve öncesinin artığını da ayrı satırla içerebilir; `acik_faturalar` devirli dosyada devirsizle aynı kalanlar; `mahsup {yedekten: true}` açık sınırına girmez. **1.1: TEK OKUMA** (birleşik kural — İ22-1); **2.1: TEK OKUMA** (İ22-5); **2.2: TEK OKUMA** (İ22-4) | — | — | girdi §5 |

**Ders 59 (planlanan; sayılar senaryo yorumlarında ELLE):** s212a — bakım 21 kodu SUS (AssertionError); şık B'yi (K−1'in Aralık mahsubu düşer — K'nin Aralık'ı K−2'yi düşmez) uygulayan kod adımlardan sonra devri yine
durdurur (`redler` 2 RET) ve devirsiz eşte 360 −22.000 yerine −21.000, fiş satırları 2024-12 satırı olmadan; düşmeyen (bakım 20) kod aynı. s206 — azalış K Aralık'tan sonra olsa da devri geçiren kod `redler` [] verir.
s213 — S20 şık A (yedek Mahsup Et reddedilir) `redler` ["MAHSUP_ACIK_ASIMI"], Açık Faturalar [A1 −100]; S20b şık B (F1 −100) Açık Faturalar [F1 −100]; cari bakiye iki yanlışta da aynı (bilerek: ayırıcı alan Açık Faturalar /
açık kalemler). s214a — TYK kalanıyla taşıyan (bakım 21) kod devirli Açık Faturalar'da [S1 250 …] ve M1'de RET verir; farkı cari bakiyesine yansıtan kod yeni açılış 120|C1'de 25.000 dışı sayı verir.

### Kod sırasında netleşen (bakım 22; tablo değiştirilmedi)
- **İ22-5 × S-T2-1 = B (K sonrası Mahsup Et ayırması fatura görünümünde de).** Devir kalemlerini fatura görünümüne arşivin AYRILMAMIŞ K fatura görünümü kuyruğundan yüklemek s211a / s211b'de
  (S-K3-1 sırası: Mahsup Et devirden önce kabul edilmiş, K öncesi belgenin K'deki bağsız kapanışını geri alıyor) devirli Açık Faturalar'ı devirsizden ayırdı (C3 20.01.2027: devirli [A2 −150], devirsiz []).
  TYK'deki kural (KD2-1 (iii): "t'ye kadar etkin K sonrası Mahsup Et tam geçmişin kuyruğunda K öncesi bir öğeyi ayırıyorsa kalemler ayrılmış K durumundan") fatura görünümüne AYNEN uygulandı
  (`_devir_fg_kalemleri_did`, `st21_kuyruk(..., fg=True)`, `kuyruk_ek(..., fg=True)`). Yeni kural değil — KD2-1 (iii)'nin fatura görünümündeki eşi; bütün elle senaryolarda devirli = devirsiz
  (ayrışma artık kâhin hatasıdır — Model.rapor ve `_mahsup_acik_siniri`'nde AssertionError).
- **Başarısız Devri Yenile'den sonra st21.** Reddedilen Yenile canlının st21 kaydını düzeltilmiş (geri konmayan) arşiv nesnesinde bırakıyordu; s45'te bu, KD3-AF susmasının tek nedeniydi (yanlış
  pozitif). Geri konan yedeğe bakacak biçimde düzeltildi; s45'in sayıları değişmedi, yalnız susması kalktı.
- **İ22-1 düşen satırın yönü (girdinin istediği fark kaydı).** İ20-3 (ii) düzeni: eksi artık −10,00 → `Al("191", −1000)` = 191 **BORÇ** 10,00 satırı (dönem 2024-12), 360 alacağı 10,00 artar
  (mahsuptan sonra iptal edilen alışın 191 alacak artığını kapatır). Şıktaki "Al 191 10,00" sözcük sözcük okunursa 191 ALACAK 10,00 olur → düzenle ÇELİŞİR; girdi gereği DÜZENİN yönü geçti
  (191 borç). Fişte satır "191 borç 10,00 (dönem 2024-12)" (s212d `yev26`).
- **İ22-4 fazlanın yeri.** Tek okuma: karar (2) gereği tahsilat T'nin 10.11 bağsız kapanışı geri alınır, T 10.11 tarihli açık avans kalemi (ak [tahsilat:T −100,00]); 120|C1 bakiyesi −100,00
  (alacaklı müşteri → bilançoda III.D 340 tarafı, M05). Cari bakiyesi Mahsup Et öncesiyle aynı (s213).

### SÜRÜCÜ İÇİN (bakım 22)
- Yeni dil adımı / alanı YOK (girdi §5).
- `kdv_mahsup` (ay = Y-12): fiş, Y'den önceki BÜTÜN yılların (Y−1, Y−2, …) mahsuplu ayındaki düşülmemiş İndirilecek KDV azalışını ayrı satırla (191 borç, kendi dönem etiketiyle) içerebilir
  (önceden yalnız Y−1). Program ekranında: KDV Mahsup Fişi (Aralık).
- `acik_faturalar` (devirli dosya): devirsiz eşiyle AYNI satırlar / kalanlar (açık fatura fatura görünümü kalanıyla devreder). Program ekranında: Açık Faturalar.
- `mahsup {yedekten: true}`: açık sınırına girmez, RET yok; aşan kısım satış faturasında 0, fazla carinin avans açık kalemi (Açık Kalemler / ekstre).

### DENENMEYEN / BİLİNEN SINIRLAR (bakım 22)
- Şık B (K−1'in Aralık mahsubu düşer) mutantı (B1A1) K−1'in fişini YENİDEN yazmaz — yalnız K tarafını (K'nin Aralık fişi ve devir denetimi) bozar; K−1 fişindeki sayı farkı mutantla değil s212d'nin
  `yev25` beklentisiyle (2025-12 fişi 2024-12 satırı içermez) tutulur.
- Fatura görünümü devir kalemlerinde kart taksiti / şüpheli kuyruğu ayırma birleşimi (st21_susma'nın fatura görünümü eşi) ayrı denenmedi — elle senaryolarda böyle bir birleşim yok.
- Rastgele üretici bu bakımda değişmedi (girdi §4): yeni kurallar yalnız elle senaryolar ve birim testleriyle.

## Kâhin bakımı 23 / K-D 11 (2.5.5; 24.12.2026; kodu görmeyen ajan; 2.5.5'in TEK muhasebe bakımı — fatura iptalinde ters kayıt (S-MMI-1, S-255-1, -2, -3 = A), Alacak Yaz'ın nedeni (S-MMI-2 = A), gider türü (S-MMI-4 = A), Değersiz Alacak'ta KDV payı (S-MMI-5 = A), Kural Farkı'nın tablolardaki yeri (S-C6ON-1 = A, K-1 … K-3), kapalı karta tahsilat (KS41-5 = A))

### Kaynaklar ve bağımsızlık (bakım 23)
- Okunan: `CLAUDE.md` (oturum bağlamında), görev metni, `docs/devir/2.5.5-DEVAM/mb-1-girdi.md` (tamamı), `docs/erp/MUHASEBELESTIRME-KURAL-KITABI-EK-3.md` (tamamı), `-EK-1.md` / `-EK-2.md`'de yalnız gider türü satırları (arama), bu README'nin başlıkları + senaryo dili + bakım 15 bölümü,
  `model.py`, `senaryolar_elle.py`, `test_model.py`, `mutasyon.py` (gereken yerleri).
- Okunmayan: `server/`, `client/`, `bulut/`, `packaging/`, `tools/` (yalnız `kanit.mjs` koşuldu), programın testleri, sürücü, iş listeleri, öbür `docs/devir/**`, `docs/erp/BILANCO.md`, öbür kâhinler. Program koşulmadı.

### Kural başına yorum (İ23-1 … İ23-16; önce yorum, sonra kod — ders 40; bu bölüm KODDAN ÖNCE commit'lendi)
| # | Girdi | Modelde bugün | Kâhin yorumu (ne değişir) | Okuma |
|---|---|---|---|---|
| İ23-1 | 1.1 (S-MMI-1 = A) | `iptal {kaynak}`: faturanın maddesi hiç yazılmamış gibi kalkar | `iptal {kaynak, tarih}` (tarih = iptal günü, faturada ZORUNLU): asıl madde kendi gününde durur; ters madde (aynı hesaplar, ters yön; 601, tevkifat, çok oran, 360 dahil) ters gününde. Eski sürümde iptal edilmiş fatura `yedekten: true` ile → bugünkü iz bırakmayan iptal ("önce iptal edilmiş fatura DEĞİŞMEZ") | tek |
| İ23-2 | 1.1 yıl sınırı (S-255-1 = A) | yok | ters günü = iptal günü; iptal yılı > fatura yılı ise fatura yılının 31.12'si, İLK maddenin hesapları (610 / 681 yok). Aralık'ın (fatura yılı) KDV mahsubu etkinse → Red `IPTAL_KDV_MAHSUPLU`; iptal günü 31.12'nin kendisiyse de. Kasım mahsubu engel değil. Kasım faturası da 31.12'ye | tek |
| İ23-3 | 1.1 alış (EK-3 §A3.2) | yok | ters 191 satırının dönemi = max(ters gününün ayı, faturanın İndirim Dönemi). Yıl sınırında "iptal ayı" = ters maddesinin ayı (Aralık): ŞIK "2026'dan … ters kayıt 31 Aralık'a yazılır" ve EK-3 §A2 (c)'nin "B dalında Aralık" cümlesi | tek (yıl içinde); yıl sınırında indirim dönemi ertesi yılda ve o ay mahsuplu → SUS |
| İ23-4 | 1.1 ekstre (S-255-2 = A) | iptal edilen fatura kuyruk / ekstre / açık fatura / modül carisinde yok | AYNEN. Yalnız defterde: fatura günü ≤ t < ters günü iken 120 (320), cari toplamından iptal edilen faturanın cari tutarı kadar farklı → `modul_defter` ve `tyk` değişmezleri bu "askıdaki" tutarı düşerek denetler; carinin bakiyesine bakan ret sınırları (şüpheliye al, normal cari …) cari görünümünü (askı hariç) ölçer | tek |
| İ23-5 | 1.1 formdaki peşin (S-255-2, S5 = A) | formdaki peşin faturayla kalkar, ayrı tahsilat avans | AYNEN — zaten doğruydu (s44); kasa geriye dönük düşer | tek |
| İ23-6 | 1.1 kilit | kilitli ayda iptal `KILITLI_DONEM` | AYNEN — zaten doğruydu (EK-3 §A0 "Kilit" ve §J (1) kaynak değil) | tek |
| İ23-7 | 1.1 Sil (S-255-3 = A) | fatura silmede yalnız tahsilatlı kart reddi | iptali deftere yazılmış belge → Red `FATURA_SIL_IPTAL_EDILMIS`; faturanın ayının KDV mahsubu etkinse → Red `FATURA_SIL_KDV_MAHSUPLU`. Alışta faturanın ayı ile KDV İndirim Dönemi'nin mahsup durumu AYRIŞIYORSA iki okuma → SUS (KULLANICIYA SORULMALI) | tek (ayrışma dışında) |
| İ23-8 | 1.1 (EK-3 §A3.5) stok | iptal edilen faturanın stok hareketi yok | satışta mal ters gününde geri girer, alışta ters gününde çıkar (miktar ve M'den düşer — alış iadesi gibi); maliyet maddesi yok | tek |
| İ23-9 | 1.1 (EK-3 §A3.6) engeller | denetim yok | iadesi etkin fatura → Red `IPTAL_IADELI`; Değersiz yazılmış cari → Red `IPTAL_DEGERSIZ` ("Engeller değişmez") | tek |
| İ23-10 | 1.2 (S-MMI-2 = A) | Alacak Yaz hep 770.90 | `alacak_yaz {neden: "indirim"}` yalnız Müşteri → B 611; `neden: "diger"` / yok → 770.90. KDV yok. Düzeltmede neden değişince madde yeniden türetilir. Gelir Tablosu B (Satış İndirimleri) | tek |
| İ23-11 | 1.4 (S-MMI-4 = A) | finansman → 780 var; "Diğer Giderler" türü dilde yok; boş tür → 770, tanınmayan → 770.90 | finansman zaten doğruydu (yeni senaryo: iade dahil). `gider_turu: "diger"` ("Diğer Giderler") → 770. Boş tür: ESKİ KARARLA ÇELİŞKİ — aşağıda; KODLANMADI, kâhin 770'te kalır, senaryo kurulmaz | boş tür: çelişki |
| İ23-12 | 1.5 (S-MMI-5 = A) | Değersiz kaydın TAMAMINI yazar; KDV payı yok | `degersiz_yaz {tutar?, kdv_payi?: true}`: kısmi yazım; R = min(W, kaydın karşılığı); P fatura başına birikimli (tevkifat ve satıştan iade düşülmüş), faturasız kalem 0; Z = W − R − P: Z > 0 → 659, Z < 0 → 644. 191'in dönemi yazım ayı. Dağılım yürürlükteki şüpheli kuyruğu sırası (M13). Devirden gelen kalemin payı arşivdeki faturadan, arşivdeki birikimle | tek; e-SMM ve Mevcut Borç kartının içindeki fatura → SUS |
| İ23-13 | 1.6 (S-MMI-7 = A) | — | yalnız uyarı + onay; model değişmez | tek |
| İ23-14 | 1.8 Gider Ödemesi | bakım 15 | (1) ve (2) zaten doğruydu (İ15-1 (b), (c)). (3): `duzenle {gider_odemesi: true}` işaretsiz ödemede = Karşılığını Yaz'ın ölçüsü (ödemenin şimdiki kalanı) — S-PG-5 / -6'nın kâhindeki metniyle çelişmiyor; önce SUS'tu | tek |
| İ23-15 | 1.9 (S-C6ON-1 = A, K-1 … K-3) | Bilanço'da neden yalnız etkin fişten sonra kalan alt defter farkı için ve tarihe bakmadan; Gelir Tablosu'nda hiç yok | K-1: zaten doğruydu ("Kural Farkı Düzeltildi" diye satır modelde yok). K-2: t < fişin tarihi → ham fark. K-3: Gelir Tablosu'na da `KURAL_DEGISIKLIGI_FARKI` (farkın o aralıktaki 6 / 7 hesap satırları sıfır değilse). S-C6ON-1: kilit yokken etkin fiş → iki tabloda da neden (fişin tarihi ≤ t) | tek |
| İ23-16 | 1.11 (KS41-5, S-MSUX-1 = A) | kapalı karta tahsilat kabul, kalan kalemlere dağılır | `taksit_kapat` görmüş ve yeniden açılmamış karta tahsilat → Red `KART_KAPALI`, hiçbir şey değişmez. Düzenle görmüş kart: sınır düzenlenmiş tutar (dilde kart düzenlemesi yok → belge). S-MSUX-1: şüpheliye alınmış faturanın devirden sonraki Açık Faturalar'ı kendi açığının tamamıyla (S213 = B'nin devirli hâli) — koşuda ölçülür | tek |

- **İ23-11 ÇELİŞKİ (iki metin yan yana; madde ATLANDI):** EK-2 madde 38 / E17 (bakım 2, R17): "boş ya da varsayılan → 770; eşlemede olmayan değer → 770.90". S-MMI-4 = A şıkkı: "Tanınmayan / boş tür 770.90'a (önceki karar)". Şıkkın "önceki karar" dediği metin EK-1 M14'tür; EK-2 onu daraltmıştı.
- **1.3 (hesap adları):** modelde ad yazıyor → 602 "Diğer Gelirler (Taksitli Satış, Kayıt Tahsilatları)"; sayı etkisi yok.
- **1.7 (KDV indirim dönemi):** kural zaten var (Ü8; s41); EK-3 §C'nin örnekleri senaryo değil → eklenir.
- **1.10:** dilde madde numarası YOK → yalnız Büyük Defter toplamları (EK-3 §E örneği) yazılır.
- **KDV Özeti:** dilde yok; yeni rapor `kdv_ozeti {ay}` → {hesaplanan, indirilecek} (dönem etiketli 391 / 191 neti, KDV mahsup fişleri hariç; V-01'in H ve İ'si).
- **Etkilenen eski senaryolar (beklenti):** satış iptalli olanlara (s07, s44, s58, s69, s119, s127, s129) iptal günü eklenir; mahsuplu ayın alışını iptal ederek "azalış" kuran bakım 20 – 22 senaryoları (s198 … s212) yeni kuralla KURULAMAZ (iptal reddedilir) → iptalleri `yedekten: true` (güncellemeden önce iptal edilmiş); sayıları
  değişmez. s121'in kapalı kart tahsilatı reddedilir; eş senaryo bağsız tahsilatla.

### Kod sırasında netleşen (bakım 23; tablo değiştirilmedi)
- **İ23-4 devir ekstresi de cari görünümüdür.** Devir ekstresinin Borç / Alacak Toplamı arşivin defter maddelerinden toplanıyordu; iptal edilen faturanın iki maddesi iki toplama da giriyordu (bakiye aynı). Fark taramasında (s127, s129) bulundu; iki
  toplam iptal maddelerini görmez (s129 beklentisi, mutant B235c).
- **İ23-2 × Devri Yenile.** Devirden sonra yeni yılın gününde arşiv faturası iptal edilirse: ters madde fatura yılının 31.12'sine yazılır, Yenile kabul edilir (birim testi). Kitabın "açık nokta" dediği yer — BAŞ MİMAR yorumu gerekir.
- **İ23-12 devirli dosya.** KDV payının birikimi arşivden taşınır; ikinci parça yeni yılda yazılsa da toplam pay faturanın bütününe yuvarlanmış olur (birim testi, mutant B23C2).
- **İ23-16 devirli dosya.** Kapalı kart devirden gelmiş olsa da tahsilat reddedilir. İlk yazımda model bunu kaçırıyordu; birim testi buldu.
- **İ23-15 tutar değil neden.** İki tablo yalnız `KURAL_DEGISIKLIGI_FARKI` nedenini verir; tutar `kural_farki` raporundadır.

### Senaryolar (bakım 23) ve ders 59 — "hangi yanlış kod bu testi geçerdi?" (ayrıntı senaryo yorumlarında)
| Senaryo | Konu | Devir eşi | Yakalanan yanlış kod |
|---|---|---|---|
| s215 | EK-3 §A0 / §D5 / §E bütün örnek | — | izsiz iptal (120 28.02'de 9.600), eksi H'yi sıfıra kırpan mahsup, 610'a yazan, stoğu fatura gününde geri alan, KDV'yi fatura ayına yazan |
| s216 | aynı ay / aynı gün, tevkifat, çok oran, yurt dışı | — | aynı ayda ters madde yazmayan, tevkifatta 391'i K ile geri alan, 601'i 600'den düşen |
| s217 | alış iptali, 191 dönemi, stopaj | — | hep iptal ayına ya da hep indirim dönemine yazan |
| s218 / s218d | yıl sınırı 31.12 | var | iptal gününe yazan, 610'a yazan (kâr aynı → A / B ayrı okunur), Kasım faturasını Kasım sonuna yazan |
| s219 | iptal ve Sil redleri | — | redleri atlayan (mahsup koşulunu fatura ayından okuyanı s218 yakalar) |
| s220 | peşinli ve tahsilatlı iptal | — | peşini iptal gününde ters kaydeden, ayrı tahsilatı kaldıran |
| s221 | stoklu satış ve alış iptali | — | stoğu fatura gününde geri alan, alışta yalnız miktarı düşen |
| s222 | Alacak Yaz'ın nedeni | — | KDV ayıran, bütün müşteri kayıtlarını 611'e yazan |
| s223 | gider türleri ve iadeleri | — | Diğer Giderler'i 770.90'a, finansmanı 770'e yazan |
| s224a – s224d | KDV payı, karşılık 0 / 6.000 / 9.000 / 10.080 | — | 644 dalını atlayan (üç düzey olmadan görünmez) |
| s225 | kısmi yazım, kuruş, karışık kalem | — | parçayı ayrı yuvarlayan, orantıyı kaydın bütünüyle kuran, faturayı önce kapatan |
| s226 | tevkifat ve satıştan iade | — | tevkifatı ya da iadeyi düşmeyen, payı iç yüzdeyle bulan |
| s227 / s227d | geçen yılın faturası | var | devirden gelen kaleme 0 yazan |
| s228 | Gider Ödemesi sonradan işaret | — | ödeme gününün görüntüsüyle ölçen (9.000), tutar düzeltmesinde payı değiştiren |
| s229 / s229b | Kural Farkı'nın tablolardaki yeri | — | tarihe bakmayan, Gelir Tablosu'nda nedeni yazmayan, yalnız Bilanço hesabındaki farkı Gelir Tablosu'nda da gösteren |
| s230 / s230d | KDV İndirim Dönemi | var | belge ayında indiren |
| s231 | kapalı kart, bağsız tahsilat | — | bağsız tahsilatı da reddeden |
| s232 / s232d | devirde şüpheli fatura | var | yeni yılda faturayı normal kalanıyla gösteren |

### SÜRÜCÜ İÇİN (bakım 23)
- Yeni / anlamı değişen adımlar: `iptal {tarih}`, `iptal {yedekten: true}`, `alacak_yaz {neden}`, `gider_turu: "diger"`, `degersiz_yaz {tutar, kdv_payi}`, `duzenle {gider_odemesi: true}` (işaretsiz ödemede), rapor `kdv_ozeti {ay}`; madde türü `fatura_iptal`.
- `iptal {yedekten: true}` programda API'den KURULAMAZ (yeni sürüm iptali ters kaydeder ya da reddeder): eski sürümün gerçek koduyla üretilmiş dosya ya da yedek ister. Kullanan senaryolar: s198a1 / a1d / a2 / a2d, s199b1 / b1d / b2 / b2d,
  s200 / s200d, s201a, s202e2 / e4, s205, s206, s208 / s208d, s212a / s212d ve s219'un F5'i.
- Yeni red kodları: IPTAL_KDV_MAHSUPLU, IPTAL_IADELI, IPTAL_DEGERSIZ, FATURA_SIL_IPTAL_EDILMIS, FATURA_SIL_KDV_MAHSUPLU, KART_KAPALI, DEGERSIZ_FAZLA.
- Devir eşi olanlar: s218 ↔ s218d (devir 31.12.2026), s227 ↔ s227d, s230 ↔ s230d, s232 ↔ s232d; eş yalnız `devir` adımının yokluğuyla ayrılır.

### KULLANICIYA SORULMALI / DENENMEYEN / BİLİNEN SINIRLAR (bakım 23)
- **KULLANICIYA SORULMALI 1 (boş gider türü):** İ23-11'deki çelişki. (A) boş tür 770'te kalır (EK-2), (B) 770.90'a gider (S-MMI-4 şıkkının sözü). Kâhin 770'te; senaryo yok.
- **KULLANICIYA SORULMALI 2 (alış faturasını silme):** faturanın ayı mahsuplu, KDV İndirim Dönemi mahsupsuz (ya da tersi) ise silinebilir mi. (A) indirim dönemine bakılır, (B) faturanın ayına bakılır, (C) biri mahsupluysa reddedilir. SUS.
- **KULLANICIYA SORULMALI 3 (iptalin KDV ayı mahsuplu):** 31.12 dışındaki bir iptal gününde ters KDV'nin düşeceği ay zaten mahsupluysa. (A) iptal reddedilir, (B) kabul edilir, tutar 191 / 391'de sonraki mahsubu bekler. SUS.
- **KULLANICIYA SORULMALI 4 (KDV payı, Mevcut Borç kartındaki fatura ve e-SMM):** (A) pay 0, (B) asıl belgenin KDV'sinden. SUS.
- **DENENMEYEN / dilde yok:** madde numarası (1.10; yalnız Büyük Defter toplamları), Düzenle görmüş kartın sınırı, düzeltmeyle kapalı karta bağlama, 191 satırının dönem yazısının yevmiye metni. Rastgele üreticiye yeni adım eklenmedi.
- **BİLİNEN SINIR (SUS):** şüpheli kaydı açık caride iptal edilen iade faturası (120 / 128 ayrımı kararda yok); iptal ayı ya da indirim dönemi mahsuplu alış (soru 3).

## Kâhin bakımı 24 / K-D 12 (2.5.5; 24.12.2026; kodu görmeyen ajan; 2.5.5'in ikinci ve SON muhasebe bakımı — bakım 23'ün dört sorusunun yanıtı, fiyatı hiç olmayan ürünün devri (S-255-28 = A), ikinci yıl devrinde geçen yılın kârı (S-255-21 = A))

### Kaynaklar ve bağımsızlık (bakım 24)
- Okunan: `CLAUDE.md` (oturum bağlamında), görev metni, `docs/devir/2.5.5-DEVAM/kahin-2-girdi.md` (yalnız başı, §B, §C5), `mb-1-girdi.md` (başı, §1.1, §1.4 – §1.7), `mb-1-rapor.md`, kural kitabında §5.1 / §5.2 ile S-02 … S-06, KG-9, KG-10 satırları (arama), bu README'nin dizini + güncel bölümleri + bakım 23 +
  K-D ve bakım 16'nın 590 / 591 ve stok satırları, `model.py`, `senaryolar_elle.py`, `test_model.py`, `mutasyon.py` (gereken yerleri).
- Okunmayan: `server/`, `client/`, `bulut/`, `packaging/`, `tools/` (yalnız `kanit.mjs` koşuldu), programın testleri, sürücü, iş listeleri, öbür `docs/devir/**`, `docs/erp/BILANCO.md`, öbür kâhinler. Program koşulmadı.

### Kural başına yorum (İ24-1 … İ24-6; önce yorum, sonra kod — ders 40; bu bölüm KODDAN ÖNCE commit'lendi)
| # | Girdi | Modelde bugün | Kâhin yorumu (ne değişir) | Etkilenen | Okuma |
|---|---|---|---|---|---|
| İ24-1 | B1 (1), S-MMI-4 = A: "Tanınmayan / boş tür 770.90'a"; "ekranda dokunulmayan tür 'Diğer Giderler'dir ve 770'e gider. Kâhin değişmez" | `gider_turu` yazılmamış satır → 770; tanınmayan değer → 770.90 | Model DEĞİŞMEZ. Dilde alanın YOKLUĞU "ekranda dokunulmayan tür" demektir = `diger` → 770. Gerçekten BOŞ gönderilen tür (770.90) dilde yoktur → DENENMEYEN. Senaryo dili tablosundaki "yazılmazsa seçilmemiş → 770.90" sözü modelle uyuşmuyordu; geçerli olan bu satırdır | yok | tek ("Kâhin değişmez" sözü) |
| İ24-2 | B1 (2), S-255-3 = A: "Mahsup edilmiş ayın alışı silinmez; ay = KDV İndirim Dönemi doluysa o, boşsa belgenin ayı" | fatura ayı ile indirim döneminin mahsup durumu ayrışınca SUS | Silmede bakılan ay = `indirim_ayi` doluysa o, boşsa belge ayı; o ay mahsupluysa Red `FATURA_SIL_KDV_MAHSUPLU`, değilse silinir. Susma kalkar | İ23-7'nin susması; yeni s236 | tek |
| İ24-3 | B1 (3): iptal gününün ayı mahsup edilmişse (31 Aralık dışında) SUS | SUS (İ23-3) | AYNEN; açık soru değil BİLİNEN SINIR | yok | tek |
| İ24-4 | B1 (4): "Carinin Mevcut Borcu'ndan açılmış kartın içindeki faturanın Değersiz yazılmasında KDV payı 0" | SUS (İ23-12) | Mevcut Borç kartının kaleminde pay 0 (kutu işaretli olsa da); yazılan tutarın tamamı karşılık / 659'a. Faturanın KENDİ kartında pay aynen. e-SMM yanıtta yok → SUS kalır | yeni s237 / s237d | tek; faturanın yalnız bir kısmı kartın içindeyse kart DIŞI kısmın payı kararda yok → senaryo kurulmaz |
| İ24-5 | B2, S-255-28 = A: "kartta 31 Aralık'ta hiç fiyat yoksa, o yıla tarihli son girişin fiyatı (örnek: 10 halı, tanesi 25 TL → 250 TL)"; "Fiyatsız AÇILIŞ stoğu olan üründe SUS" | Ürün fiyatı tanımda sabit (U3 fiyatsız); tutarlı S-02 girişi kitap §5.1'de alıştır → ağırlıklı ortalama; dayanağı (alış, açılış) ve kart fiyatı olmayan ürün 0 + uyarı | (a) Kararın örneği tek girişle kurulur: ortalama ile son girişin fiyatı aynı (250 TL); K'den sonra başka fiyatlı giriş var, değeri etkilemez. (b) Kart fiyatı yok, K miktarı > 0 ve değer 0 (fiyatsız açılış, fiyat taşımayan giriş) → devirde SUS (önceki "0 + uyarı" devirde kullanılmaz). (c) Aynı yıl farklı fiyatlı girişler: kitap §5.1 ortalama ↔ kararın sözü son giriş — KODLANMADI, sorulur | yeni s235 | (a), (b) tek; (c) iki |
| İ24-6 | C5, S-255-21 = A: "2028'de 2026 için 100.000, 2027 için 80.000 ayrı ayrı görünür"; her geçmiş yıl KENDİ yılıyla, netleştirilmez; son yıl 590 / 591; sonucu 0 olan yıl için kayıt yok | K-D KD1, KD2, M4: kapanışın ilk adımı 590 / 591 → 570.Y / 580.Y | AYNEN beklenir (s134, s135 kararın iki yıllık örneğini zaten taşıyor). Üçüncü yıl, zarar + kâr karışımı ve sonucu 0 olan yıl sınanmamıştı → senaryo. Eş: 2026 hiç devredilmeden 31.12.2027'de tek devir (M4 yolu) → 2028 açılışı aynı | yeni s233, s234, s234t, s238 | tek |

Sıra: bu bölüm → elle beklenenler (model değişmeden commit) → model → öz test → mutant → eski kâhin kırmızısı → fark → dizin.

### Senaryolar (bakım 24) ve ders 59 — "hangi yanlış kod bu testi geçerdi?"
| Senaryo | Konu | Eş | Yakalanan yanlış kod | Eski kâhin |
|---|---|---|---|---|
| s233 | üç yıl üst üste kâr | — | geçmişi tek 570 satırında toplayan, aktarımı üçüncü devirde atlayan ya da kapanan yılın adına yazan | yeşil (zaten doğruydu) |
| s234 / s234t | zarar 30.000, kâr 80.000, kâr 50.000 | s234t: 2026 ayrıca devredilmeden tek devir | zarar ile kârı netleştiren (özkaynak toplamı aynı, satır ayırır) | yeşil (zaten doğruydu) |
| s235 | fiyatsız ürün, 10 × 25 TL | — | 0 ile açan, sonraki yılın girişini alan (400), iki girişi ortalayan (325). AYIRT EDİLEMEZ: ağırlıklı ortalama ile son giriş (İ24-5 (c)) | yeşil (zaten doğruydu) |
| s236 | alış silmede bakılan ay | — | belge ayına bakan, iki aydan biri mahsupluysa reddeden | kırmızı (susuyordu) |
| s237 / s237d | Mevcut Borç kartında KDV payı 0 | s237d devirsiz | kartın içindeki faturadan pay ayıran, bütün kartlara 0 yazan | kırmızı (susuyordu) |
| s238 | sonucu 0 olan yıl | — | 0 yıl için satır açan, zararı eski kârdan düşen | yeşil (zaten doğruydu) |

### SÜRÜCÜ İÇİN (bakım 24)
- Yeni işlem türü, rapor adı ve red kodu YOK. `gider_turu` yazılmamış gider alışında `diger` gönderilir (İ24-1).
- s236'daki `sil` yanıtları: A1, A2 → FATURA_SIL_KDV_MAHSUPLU; A3 ve mahsup geri alındıktan sonra A1 → kabul. s233 – s238 aynı dosyada iki ya da üç devir ister.
- s235'te U3 kart fiyatı BOŞ açılır; 05.01.2027 girişi 20.12.2026 girişinden ÖNCE yazılır.

### KULLANICIYA SORULMALI / DENENMEYEN / BİLİNEN SINIRLAR (bakım 24)
- **KULLANICIYA SORULMALI (İ24-5 (c)):** kart fiyatı olmayan ürüne aynı yıl farklı fiyatlı iki faturasız giriş (10 × 25, 10 × 35; K'de 20). (A) kitap §5.1 ağırlıklı ortalama: 600 TL; (B) S-255-28'in sözüyle son giriş: 700 TL. Kâhin senaryo kurmaz; modelin verdiği sayı A'dır, kanıt sayılmaz.
- **DENENMEYEN / dilde yok:** gerçekten BOŞ gönderilen gider türü; kart fiyatının gün gün değişmesi (31 Aralık'ta boş, sonra dolan kart); tutarı deftere yazılmayan fiyatlı stok girişi.
- **BİLİNEN SINIR (SUS):** iptal ayı mahsuplu fatura (İ24-3); e-SMM'de KDV payı; faturanın yalnız bir kısmını almış Mevcut Borç kartı; fiyatsız açılış stoklu ya da fiyatlı girişi hiç olmayan kart fiyatsız ürünün devri.

## Kâhin bakımı 25 / K-D 13 (2.5.5)
24.12.2026; kodu görmeyen ajan; TOPLU KÂHİN BAKIMI — modele hiç verilmemiş ya da eksik okunmuş kararlar. Girdi: `docs/devir/2.5.5-DEVAM/kahin-3-girdi.md` (§1 – §7).

### Kural başına yorum (İ25-1 … İ25-7; önce yorum, sonra kod — ders 40; bu bölüm KODDAN ÖNCE commit'lendi)
| # | Girdi (kararın sözü) | Modelde bugün | Kâhin yorumu (ne değişir) | Etkilenen | Okuma |
|---|---|---|---|---|---|
| İ25-1 | §1, S-T4-1-K = A, S-T4-1-K-İ = A: "ölçüm bağın tarihinden önceki SON kilit gününde yapılır"; S-K32-TEYIT = A, S-P1B2-2 = A: "sonraki karar geçerli — 408,00" | İ21-6: iki bağın (Kapatılacak Fatura, kart tahsilatı) kilidi = güncel kilit; güncel kilit bağın gününü de kapsayınca sınır kalkıyor | Dosya kilit günlerinin dizisini tutar. İleri alma güne EKLER; geri alma (G'ye) diziyi yalnız G bırakır; kaldırma boşaltır. Bağın sınırı = dizide bağın gününden KÜÇÜK son gün; yoksa sınır yok. (i) yalnız ileri: yeni kilit bağı kapsasa da eski gün sınır kalır. (ii) geri alınıp bağın günü G'nin içindeyse sınır yok, sonradan ileri alınca geri gelmez; bağın günü G'den sonraysa sınır G. (iii) kaldırma: sınır yok. İ21-6'nın "kapsayınca karar (2)" cümlesi yalnız geri alma sınıfında geçerli. Devir K'yi kilit günü olarak ekler | s67 son kilit; yeni s160i, s160y, s160id; s160 AYNEN | tek. BAŞ MİMAR YORUMU kararla çelişmiyor |
| İ25-2 | §2, karar (5) = A: "faturaların Açık / Ödendi durumu yalnız Mahsup Et ile"; S-KTAH-1 = A | fatura görünümünde yalnız fatura ↔ fatura bağsız kapanmıyor | Alış faturası ↔ Borç Yaz ve satış faturası ↔ Alacak Yaz da bağsız kapanmaz. Borç Yaz ↔ Alacak Yaz, tahsilat, ödeme, iade, açılış AYNEN. TYK (gecikmiş, açık kalemler) AYNEN. Devirde fatura görünümü kalemlerinde artan Alacak Yaz avansla birleşmez, ayrı kalem (yoksa yeni yılda satışı kapatır, devirli ≠ devirsiz). Mahsup Et'in açık sınırı aynı görünümden ölçülür | s159; yeni s239 / s239d | tek ("bu iki satıra genişler" — iade ve açılış kapsam dışı) |
| İ25-3 | §3, BAŞ MİMAR KARARI 21.11: "yerine bilgi satırı 'Kural Farkı Düzeltildi (Fiş <numara>)'" | neden düşüyor, bilgi yok | Etkin fiş (fiş tarihi ≤ t), kilit var ve kalan 0 → `bilgi` += `KURAL_FARKI_DUZELTILDI` (ay ekli değil; fiş numarası satırda yok). Alt defter farkı kaldıysa ya da kilit kaldırılmışsa neden sürer, bilgi yok. Yalnız Bilanço | s30, s49, s229 | tek |
| İ25-4 | §4, EK-2 soru 34 + BAŞ MİMAR KARARI 24.12: ayın SON GÜNÜ → biten ay | `ay sonu < tablo günü` | `≤` | s01, s02, s04, s06, s220 ve ay sonu günlü öbür tablolar | tek |
| İ25-5 | §5, S-KD3-3 = a: "devirli = devirsiz" | devirden gelen kapalı kart boş | `kartlar` raporunda K'de kapalı kartın kalanı, devirle gelen kart kalanı kalemleriyle kartın altında. YALNIZ rapor; defter, kuyruk, gecikmiş AYNEN | s127 kt3 | tek |
| İ25-6 | §6, S-PG-3 = A, S-255-37 = A (öbürleri girdide adıyla) | A = ödeme gününün sonunda açık ödenecek kalemlerin toplamı (tahsilat hariç); kuyrukta en eskiden kapatıyor, alınan parayı da; sonradan işaretlemede ödemenin kalanı | aşağıda | gp01 – gp05, s215, s228 AYNEN beklenir; yeni gp06 – gp11 (altı örnek); rastgele tohumlar | (a) – (d) tek; bir alt durum iki okumalı (aşağıda) |
| İ25-7 | §7, S-KD3-3 = a; KG-10: fiyatı bilinmeyen ürün için uyarı | payda 0 olunca kart fiyatı, yoksa 0 + uyarı | Payda 0 ise sıra: kart fiyatı → son bilinen birim (o ürünün son ağırlıklı ortalaması; payda alış iadesiyle 0'a indiyse son girişin birimi) → 0 + uyarı. Devir son bilinen birimi miktar sıfır olsa da taşır; yıl içinde devirsiz dosyada da aynı. Miktar ≤ 0 iken değer 0 AYNEN | s150 | tek (miktar ≤ 0). Yeni yılda faturasız giriş ya da iade ile miktar artıya dönerse değer = miktar × bilinen birim: §5.1'in kendi formülü; raporda baş mimara gösterilir |

**İ25-6 uygulanışı.** Alınan para = tahsilat kaynaklı alacak kalemi. Açık borç = öbür alacak kalemleri.
- **Sıra (a).** İşaretli ödeme kendi yerinde borçları vade sırasıyla kapatır, alınan parayı ancak kendi gününün SONUNDA. Önceki günlerin bağsız netleşmesi (borç kalemi ↔ satış, Borç Yaz gibi alacağımız) ödemeye ayrılır ve kuyruk yeniden oynatılır; serbest kalan satış açık kalır (örnek 2). Aynı gün netleşmesi, başka bir ödemenin kapattığı borç ve kilitli dönemdeki netleşme geri alınmaz (kilit: ödemenin yazılış kilidi, S19 A).
- **İade borcu (örnek 3).** İade, bağsız tahsilatla kapanmış faturayı geri alınca serbest kalan tahsilat iade borcudur: o tutar kadar açık borç sayılır. Tahsilat faturaya bağlıysa iade zaten kendi kalemiyle açıktır. İşaretsiz ödeme bu tahsilatın önce alınan para kısmını kapatır.
- **Ölçü (b).** Ödeme bütün tutarıyla, ödeme günü sonuna kadarki kayıtlarla kuyruğa konur; A = kapattığı açık borç. K = P − A.
- **Sonradan işaretleme (c).** Aynı deneme bugünkü BÜTÜN kayıtlarla; K = kapatmayan kısım + ödeme gününde ya da önce alınmış parayı kapatan kısım. K = 0 da olur (susma kalkar). Karşılığını Yaz AYNEN.
- **Düzeltme (d).** Tutar / tarih: A sabit. Cari: A yeni caride (b) ile (KS35-4'ün susması kalkar).
- **Devir.** Devirle gelen net avans satırının ne kadarının alınan para olduğu taşınır (devirli = devirsiz); satırın kendisi ve sayıları AYNEN.
- S95 = A ve S97 = A'nın tam metni muhasebe kâhinine verilmedi; yalnız girdideki özet sözleri kullanıldı.
- **İki okumalı alt durum:** ödemeden SONRA tarihli borç zaten yazılmışken geriye tarihli ödeme. (b) o borcu görmez, (c) görür; baştan işaretlenen ile sonradan işaretlenen ayrışır. İki metin de kendi yerinde AYNEN uygulanır, senaryo kurulmaz, sorulur.

Sıra: bu bölüm → elle beklenenler (model değişmeden commit) → model → öz test → mutant → eski kâhin kırmızısı → fark → dizin.

### Kaynaklar ve bağımsızlık (bakım 25)
- Okunan: `CLAUDE.md` (oturum bağlamında), görev metni, girdi (tamamı), bu README'nin dizini, bakım 24 ve İ15-1, İ21-6, İ22-2, İ22-5, İ23-14, Ü15, W18 satırları, `model.py`, `senaryolar_elle.py`, `test_model.py`, `mutasyon.py`, `uretici.py` (gereken yerleri), bakım 23'ün iki kanıt betiği.
- Okunmayan: `server/`, `client/`, `bulut/`, `packaging/`, `tools/` (yalnız `kanit.mjs` koşuldu), programın testleri, sürücü, iş listeleri, öbür `docs/devir/**`, `docs/erp/BILANCO.md`, öbür kâhinler. Program koşulmadı.

### Kod sırasında netleşen (bakım 25; tablo değiştirilmedi)
- **İ25-6, netleşmenin geri alınması:** yorumdaki "ödemeye ayrılır ve kuyruk yeniden oynatılır" uygulanmadı. Serbest kalan satış kendi gününde başka bir borca kayıyor, o borcu kapatmış işaretsiz ödeme avansa dönüyor ve A şişiyordu (tohum 3: dört ödemede A 370,21 – 521,21 TL fazla). Netleşme ödeme GÜNÜNDE yerinde geri alınır: borç ödemeyle kapanır, karşısındaki satış o gün yeniden açılır.
  Ayrı yazılmış formülle (açık borç + önceki günlerin geri alınabilir netleşmesi, P ile sınırlı) dört tohumun 58 ödemesinde A aynı (üretici sınırından sonra 56 / 56).
- **İ25-6, devirden önce yazılan Ocak ödemesi:** A kayıtta sabit olduğundan kilitsiz ölçülen A devirden sonra da kalır. Rastgele üreticinin devirsiz eşi kilidi ödemeden önceye koyar, aynı yazılışı anlatamaz (tohum 2: 8.121,02 ↔ 909,10 TL). Üretici bu sınıfı artık üretmez; elle test `test_gider_devirden_once_yazilan`.
- **İ25-2:** s26a / s26b'nin Açık Faturalar satırı da değişti (75.000 → 80.000; Alacak Yaz 5.000 satışı artık kapatmaz). Girdinin etkilenen listesinde yoktu, modelin ilk koşusunda görüldü; beklenen kuraldan elle yeniden yazıldı.
- **İ25-4:** ay sonu günlü öbür tablolar: s12, s16, s20, s22 (yalnız bilgi satırı).

### Senaryolar (bakım 25) ve ders 59 — "hangi yanlış kod bu testi geçerdi?" (ayrıntı senaryo yorumlarında)
| Senaryo | Konu | Eş | Yakalanan yanlış kod |
|---|---|---|---|
| s160i / s160id / s160y | kilit yalnız ileri / devirle ileri / geri sonra ileri | s160id devirli | güncel kilit (408); K'yi tek sınır yapan (408); geri almada eski günü silmeyen (280) |
| s67 | son kilit bağın gününü de kapsar | — | güncel kilit (g2c 10.000) |
| s239 / s239d, s159, s26a, s26b | Açık Faturalar'da Borç Yaz / Alacak Yaz | s239d devirsiz | yalnız fatura ↔ fatura ayıran; artan Alacak Yaz'ı devirde avansla birleştiren |
| s30, s49, s229 | Kural Farkı Düzeltildi | — | fişin varlığına ya da tarihine bakmadan yazan |
| s01, s02, s04, s06, s220 | ay sonu günlü tablo | — | `<` ile karşılaştıran |
| s127 | kapalı kartın kalanı | — | boş liste; iptalle kapanan karta da kalan yazan |
| s150 | bilinen birim fiyat | — | uyarı veren; eksi miktarı fiyatla çarpan |
| gp06 | örnek 1 | — | kuyruğu en eskiden kapatan (Alacak Yaz her ay yeniden ölçülür) |
| gp07 | örnek 2 (baştan ve sonradan) | — | netleşmiş hâliyle ölçen (gider 7.000) |
| gp08 | örnek 3 (bağsız ve bağlı tahsilat) | — | serbest kalan tahsilatı alınan para sayan (gider 12.000) |
| gp09 | örnek 4 | — | yalnız kapanmayan kısmı sayan (6.000) |
| gp10 | örnek 5 + ödemeden önce de alınan para | — | alınanın tamamını katan (9.000) ya da hiç katmayan (2.000) |
| gp11 | örnek 6 | — | başka ödemenin kapattığı borcu geri açan (gider 2.000) |
| gp12 / gp12d | alınan para devirden geçer | gp12d devirsiz | devir satırını tümüyle borç (gider 0) ya da tümüyle alınan para (20.000) sayan |

### SÜRÜCÜ İÇİN (bakım 25)
- Yeni işlem türü, rapor adı ve red kodu YOK. Yeni `bilgi` değeri: `KURAL_FARKI_DUZELTILDI` ("Kural Farkı Düzeltildi (Fiş <numara>)"; ay ve fiş numarası taşımaz).
- `duzenle {gider_odemesi: true}` artık ödemenin kalanı olmasa da kabul (gp09); `duzenle {cari}` işaretli ödemede açık borca giden kısım varken de kabul (yalnız birim testi).
- Devir eşi olan senaryolar: s160i ↔ s160id, s239d ↔ s239, gp12d ↔ gp12; hepsinde tek devir, K 31.12.2026.

### KULLANICIYA SORULMALI / DENENMEYEN / BİLİNEN SINIRLAR (bakım 25)
- **KULLANICIYA SORULMALI 1 — geriye tarihli ödeme.** 20.10'da 2.000 TL alış yazılmış; sonra 16.10 tarihli 10.000 TL Gider Ödemesi giriliyor. (A) baştan işaretlenirse gider 10.000, alış açık kalır; işaretsiz girilip sonra işaretlenirse gider 8.000, alış kapanır (girdi (b) ve (c) harfiyen; kâhin bugün böyle). (B) iki yolda da sonradan işaretleme ölçüsü: gider 8.000. Öneri B: aynı iş iki yolda aynı sonucu verir.
- **KULLANICIYA SORULMALI 2 — yıl sınırındaki netleşme.** Örnek 2'nin satışı (5.000) ve alışı (8.000) 2026'da, 10.000 TL işaretli ödeme 10.01.2027'de. (A) kilitli / devredilmiş yılın netleşmesi korunur: gider 7.000, bakiye 0 (kâhin bugün böyle; karar (3)). (B) ödeme kilitli netleşmeyi de geri alır: gider 2.000, müşteri bize 5.000 borçlu. Öneri A. Ödeme devirden / kilitten önce yazılmışsa iki okumada da 2.000.
- **DENENMEYEN:** aynı caride şüpheli kayıt + Gider Ödemesi (kâhin susar, KS35-5); devirden gelen net satırda alınan para ile Alacak Yaz karışıkken işaretsiz ödeme (susar); yeni yılda fiyatsız girişle artıya dönen ürünün değeri (İ25-7) yalnız koddan okunur, senaryosu yok.
- **BİLİNEN SINIR:** kapalı kartın kalanı K'den önce kısmen ödenmişse yeni yılda kart satırının tutarı kalan kadardır (devirsizde ilk tutar) — açık kartlarda da böyle.

## Kâhin bakımı 26 / K-D 14 (2.5.5)
24.12.2026; kodu görmeyen ajan; TEK konu: Gider Ödemesi'nin ölçüsü (bakım 25'e verilen yorumun üç yeri geri alındı). Girdi: `docs/devir/2.5.5-DEVAM/kahin-4-girdi.md` (§1 – §4) ve `kahin-3-girdi.md`nin §6'sı.

### Kural başına yorum (İ26-1 … İ26-6; önce yorum, sonra kod — ders 40; bu bölüm KODDAN ÖNCE commit'lendi)
P = ödeme, A = borca giden kısım, K = P − A = gider.

| # | Girdi (kararın sözü) | Modelde bugün (bakım 25) | Kâhin yorumu (ne değişir) | Etkilenen | Okuma |
|---|---|---|---|---|---|
| İ26-1 | §3 (b), S-PG-3 = A: "ödeme − ödeme tarihinde carinin açık 'ödenecek' kalemlerinin toplamı (alt sınır 0)"; S-255-37 = A | Ödeme kuyruğa konuyor, önceki günlerin netleşmesini geri alıyor, kapattığı borç A oluyor | A = min(P, ödeme gününün sonunda, bu ödeme YOKKEN net görünümde açık ödenecek kalemler; alınan para hariç). Ödeme hiçbir çifti açmaz. Denetim: açık borç + alınan para = carinin alacaklı bakiyesi | gp07 (`760`, `770.90`, `336\|D1`, `320\|T2`, `ak1`, `ak2`, `af1`, `g1`); gp14; rastgele tohumlardaki işaretli ödemeler | tek |
| İ26-2 | §3 (b): "İade borcu, kişiden o satış için gerçekten alınmış para kadardır" | İadenin serbest bıraktığı tahsilat iade borcu; bağlı tahsilatta iadenin artanı | AYNEN; ölçü artık ödemesiz kuyruktan. Satışın tahsil edilmemiş kısmını kapatan iade bağdır, açık kalmaz | gp08 AYNEN; yeni gp16 | tek |
| İ26-3 | §3 (c): "sıraya BAŞTAN İŞARETLENMİŞ gibi konur" | Ödeme kendi sırasında, netleşmeyi geri alarak | Ödeme kendi GÜNÜNÜN SONUNDA konur: önce açık borç, sonra o güne kadar alınmış para, artanı avans; avansı sonraki borç ve geri gelen para kapatır. K = avansın bugünkü kalanı + ödeme gününde ya da önce alınmış parayı kapatan kısım | gp07 (T2); gp08 – gp11, s228 AYNEN; yeni gp14, gp16, gp17 | tek: aynı gün başka ödeme varsa (b) "o güne kadarki bütün kayıtlarla, bu ödeme YOKKEN" dediği için o ödeme önce kapatır |
| İ26-4 | §3 (a): "Kayıt anında … hiçbir netleşme geri alınmaz; kapattığı borç SONRADAN silinir … genel sıra kuralı (S95 dahil) işler" | Yazılmış ödeme kuyruğa girdiği anda netleşmeyi geri alıyor | Geri alma yazılmış ödemede kalır ama GÜN SONUNDA ve yalnız A'nın açık borç bulamayan kısmı için (aynı günün borcu önce kapanır) | yalnız borcu sonradan silinen / değişen ödeme; birim testi | tek |
| İ26-5 | §4 örnek 8: "S95 = A ile §3 (b)'den ELLE sen hesapla" | S95 yalnız işaretli ödemede | Net görünümde S95 bütün paraya uygulanır: tahsilat (ya da ödeme) kendi gününde açık karşı kalem bulamadığı kısmıyla ÖNCEKİ günlerin netleşmesini geri alır ve o kalemi kapatır; karşısındaki kalem yeniden açılır (aynı gün — S97 — ve kilitli dönem hariç; paranın kapattığı kalem açılmaz). Yalnız ÖLÇÜDE uygulanır (b, c, devirle taşınan alınan para); açık kalem, gecikmiş ve Karşılığını Yaz raporları AYNEN | yeni gp15, gp15v, gp15k | S95 = A'nın TAM METNİ verilmedi; girdideki "önceki günlerin netleşmesi geri alınınca açılanlar" sözünden okundu. S95 yalnız ödemeyi kapsıyorsa örnek 8'in sonucu farklıdır (aşağıda) → raporda teyit istenir |
| İ26-6 | §3 son satır: yıl sınırının "konusu KALKTI" | Kilitli netleşme korunur (7.000), kilitten önce yazılan ödeme 2.000 | Kilitli, devredilmiş ve ikisi de olmayan dosyada gider aynı; ödeme devirden / kilitten önce yazılmışsa da aynı | yeni gp13, gp13k, gp13v; `test_gider_kilitli_netlesme_korunur`, `test_gider_devirden_once_yazilan` | tek |

Geriye tarihli ödeme (bakım 25'in 1. sorusu): okuma (A) KALIR, kod değişmez. (d) cari değişimi: A yeni caride İ26-1 ile.

**Örnek 8'in elle hesabı.** 01.09 Borç Yaz 5.000 ↔ 03.09 Alacak Yaz 5.000 netleşir. 05.09 Tahsilat 50.000 açık alacağımız bulamaz; S95 = A ile 03.09'un netleşmesi geri alınır: tahsilatın 5.000'i Borç Yaz'ı kapatır, Alacak Yaz 5.000 yeniden açılır, 45.000 alınan para olarak durur.
10.10'un sonunda açık borç 5.000 + alınan para 45.000 = alacaklı bakiye 50.000 (denetim tutar). P 8.000 → A 5.000, gider 3.000, bakiye −50.000 + 8.000 − 3.000 = −45.000 (45.000 borcumuz).
Öbür okuma (S95 tahsilata uygulanmaz): A 0, gider 8.000, borcumuz 50.000.

Sıra: bu bölüm → elle beklenenler (model değişmeden commit) → model → öz test → mutant → eski kâhin kırmızısı → fark → dizin.

### Kaynaklar ve bağımsızlık (bakım 26)
- Okunan: `CLAUDE.md` (oturum bağlamında), görev metni, girdi (tamamı), `kahin-3-girdi.md` §6, bu README'nin dizini, bakım 25 ve İ15-1; `model.py`, `senaryolar_elle.py`, `test_model.py`, `mutasyon.py`, `uretici.py`, `uret_beklenen.py` (gereken yerleri); kural kitabında yalnız "S95 / S97 / netleşme" araması (S95 metni orada yok).
- Okunmayan: `server/`, `client/`, `bulut/`, `packaging/`, `tools/` (yalnız `kanit.mjs` koşuldu), programın testleri, sürücü, iş listeleri, öbür `docs/devir/**`, öbür kâhinler. Program koşulmadı.

### Kod sırasında netleşen (bakım 26; tablo değiştirilmedi)
- `test_ayni_gun_borcu_once_kapanir`: ilk yazılışta çift satış ↔ Alacak Yaz idi. Açık Faturalar görünümünde o Alacak Yaz açıktır (İ25-2) ve ödeme vadesi önce gelen onu kapatır; beklenen yanlıştı. Modelin ilk koşusundan SONRA görüldü, çift Borç Yaz ↔ Alacak Yaz yapıldı.
- Kilitli dönemdeki netleşmeyi S95 tahsilatta da açmaz (karar (3)'ün ölçüye uygulanışı; `test_s95_kilitli_netlesme_korunur`): çift kilitten önce, tahsilat kilitten sonraysa A farklı çıkar. Örnek 2'nin yıl sınırı bundan etkilenmez (tahsilat yok).
- Devir satırıyla taşınan alınan para artık ölçü görünümünden hesaplanır (gp15v); satırın kendisi ve öbür sayıları AYNEN.
- Üreticinin "devirden önce yazılan Ocak ödemesi" kısıtı (bakım 25) İ26-6 ile gereksizleşti; kaldırılmadı (SONRAKİ SÜRÜME).

### Senaryolar (bakım 26) ve ders 59 — "hangi yanlış kod bu testi geçerdi?" (ayrıntı senaryo yorumlarında)
| Senaryo | Konu | Yakalanan yanlış kod | Tek başına yakalamadığı |
|---|---|---|---|
| gp07 (değişti) | örnek 2, baştan ve sonradan | kapanmış satış ↔ alış çiftini açan (gider 2.000) | yalnız fatura çiftini koruyan → gp14 |
| gp13 / gp13k / gp13v | örnek 2 yıl sınırında | çifti açan (yalnız gp13 kırmızı) | — |
| gp14 | örnek 7, baştan ve sonradan | Borç Yaz ↔ Alacak Yaz çiftini açan (gider 0) | — |
| gp15 / gp15k / gp15v | örnek 8, S95 = A tahsilatta | S95'i tahsilata uygulamayan (8.000); devirde alınan parayı açık kalem görünümünden taşıyan | çifti ödemeye açan (gp15'te aynı 3.000) → gp07, gp14 |
| gp16 / gp16b | örnek 9, bağsız ve bağlı, baştan ve sonradan | iadenin tamamını borç sayan (2.000); tahsilatı alınan para sayan (12.000, yalnız bağsız) | — |
| gp17 | örnek 10 | ödeme gününü yazan (12.000), bugünkü borcu düşen (9.000), yalnız kalanı yazan (0) | — |

### SÜRÜCÜ İÇİN (bakım 26)
- Yeni işlem türü, rapor adı, `bilgi` değeri ve red kodu YOK.
- Devir eşi olan senaryolar: gp13v ↔ gp13 / gp13k, gp15v ↔ gp15k; tek devir, K 31.12.2026, ödeme 10.01.2027.

### KULLANICIYA SORULMALI / DENENMEYEN / BİLİNEN SINIRLAR (bakım 26)
- **BAŞ MİMAR KARARI GEREKİYOR — S95 = A'nın tam metni.** Örnek 8 "S95 tahsilatta da işler" okumasıyla hesaplandı: A 5.000, gider 3.000, 45.000 borcumuz. S95 yalnız ödemeyi kapsıyorsa A 0, gider 8.000, 50.000 borcumuz. Teyit gp15, gp15k, gp15v ile iki birim testini etkiler; rastgele tohumların 56 ödemesinde iki okuma aynı A'yı verir.
- **BİLİNEN SINIR:** açık kalem ve gecikmiş raporları S95'i işaretsiz ödeme ve tahsilata uygulamaz (bakım 25'teki gibi); yalnız ölçü uygular.
- **DENENMEYEN:** tam mutasyon, ölçünün cari kâhiniyle karşılaştırması, programla karşılaştırma (ana oturum).

## Kâhin bakımı 27 / K-D 15 (2.5.8)
31.12.2026; kodu görmeyen ajan; iki konu: aynı gün ödeme ve şüpheli alacak (S-258-11 = A), devirden sonraki ekstrenin iki toplam satırı (S-258-13 = A, üçüncü satır). Girdi: `docs/devir/2.5.8-GOREVLER/T3-kahin-bakim-1-girdi.md` bölüm 1 ve 2.

### Kural başına yorum (İ27-1 … İ27-7; önce yorum, sonra kod — ders 40; bu bölüm KODDAN ÖNCE commit'lendi)
Al = Şüpheli Alacağa Al, Ö = carinin kartından faturasız alınan para (nakit, havale, POS).

| # | Girdi (kararın sözü) | Modelde bugün | Kâhin yorumu (ne değişir) | Etkilenen | Okuma |
|---|---|---|---|---|---|
| İ27-1 | §1 "Şüpheli 400, gecikmiş 0 olsun"; yorum: "'Önce' aynı günün içindeki yazım sırasıdır" | Gün sırası yazımdan bağımsız: al → karşılık → değersiz → alacak satırı; sabahki 100 şüpheliden düşer (300 / 100) | Al'dan ÖNCE yazılmış aynı günlü Ö o kaydı kapatmaz: 128'e değil 120'ye yazılır, kuyrukta Al'dan önce normal borcu kendi sırasıyla (vadesi ilk gelen) kapatır; Al kalan açık borçlardan alır | s52 C3 (10.10); yeni s240, s241, s242 | tek |
| İ27-2 | §1 "Şüpheliye aldıktan sonra gelen ödeme bugünkü gibi" | Şüpheliden düşer | Zaten böyle; aynı gün birden çok Al varsa sıra yazım sırası (Ö1, A1, Ö2, A2: Ö1 hiçbirini, Ö2 A1'i kapatır) | yeni s240 C2, s241 C3 | tek |
| İ27-3 | §1 "Aynı gün taksit kartından ya da çekle alınan parada bugünkü sonuç sürer"; yorum: faturalı ödeme ve eski şüpheli kaydı kapatmış ödemenin artanı "AYNEN sürer" | Gün sırası | DEĞİŞMEZ: taksit kartı, çek / senet, faturaya bağlı para, Kredi Kartına İade, Alacak Yaz, iade. Ö'nün bir kısmı daha eski (başka gün ya da aynı gün önce yazılmış) kaydı kapattıysa artanı eski kuralla yeni kayda gider | senaryo yok (çek: s240 C3; öbürleri birim testi) | tek |
| İ27-4 | §1 SK-55 = C ile birlikte (faturalı → faturasız → Al) | Üçü de Al'dan sonra sayılır | Faturasız olan İ27-1 ile Al'dan önce; faturalı olan S14 / S25 kuralıyla Al'dan SONRA ölçülür (payı değişmez) | yeni s241 C2 | tek |
| İ27-5 | §1 Değersiz sınırı, defter, İKİZ | Sınır = o kaydın kalanı | Kural aynı; kalan büyüdüğü için sınır büyür. Al silinirse Ö kendi hâlinde kalır; geri yüklenirse yazım sırası (kayıt numarası) korunduğundan sonuç aynı | s240 C1, s241 C1, s242 C1 | tek |
| İ27-6 | §2 "Borç 3.600, Alacak 1.250"; yorum: Al ve Şüpheliden Çıkar "borç ya da alacak SAYMAZ"; Değersiz sayılır | İki toplam satırı yalnız 120'nin borç ve alacak toplamı: Al alacak, Çıkar borç sayılıyor; 128'den düşen tahsilat ve Değersiz hiç sayılmıyor | Toplamlar 120 ve 128 birlikte, Al ve Çıkar maddeleri HARİÇ; açık kalemlerle birlikte açık şüpheli tutar da Borç Toplamı'ndan düşülür. İkisi 0 ise satır yazılmaz. Net (Devir Bakiyesi), açık kalem satırları, defter AYNEN | şüpheli kaydı olan bütün `borc_alacak` devirleri (s27, s50, s128, s204a, s227, s232, s237, rastgele-1, -3, -7); yeni s243, s244 | tek |
| İ27-7 | §2 "Borcunun TAMAMI şüphelide olan caride … bugünkü kuralınız AYNEN sürer" | 120 bakiyesi 0 ve açık kalemi yoksa ekstre satırı yok | DEĞİŞMEZ | birim testi | — (kullanıcıya SORULACAK) |

Aynı gün yazılmış borç: İ27-1'in işlediği günde o günün borçları da yazım sırasıyla girer (Al'dan önce yazılan borç Ö'ye ve Al'a açıktır, sonra yazılan değildir); Ö yoksa eski gün sırası AYNEN.
2.4.9 kuralıyla donmuş dönem türetmesinde İ27-1 uygulanmaz (eski sürümün defteridir).

**Örnek 3'ün elle hesabı** (1.000 borç önceki aydan; hepsi aynı gün): 150 nakit → normal 850; 250 havale → normal 600; Al 600 → şüpheli 600, normal 0; 80 nakit → şüpheli 520; Değersiz 520 → şüpheli 0. Gecikmiş 850 / 600 / 0 / 0 / 0, bakiye 850 / 600 / 600 / 520 / 0. Hiçbiri REDDEDİLMEZ; 520,01 yazılsaydı reddedilirdi.
**Örnek 4:** 500 − 100 (önceki gün) − 100 (bugün) = 300 → şüpheli 300, gecikmiş 0, bakiye 300.
**Ekstre örneği 1:** 120 = 3.600 − 50 − 3.000 = 550; 128 = 3.000 − 500 = 2.500. Alacak Toplamı = 50 + 500 = 550; Borç Toplamı = 3.600 − 550 (açık) − 2.500 (açık şüpheli) = 550. Yeni yılın ekstresi: Borç 550 + 550 + 2.500 = 3.600, Alacak 550 + 700 = 1.250, bakiye 2.350.
**Ekstre örneği 2 (ikiz):** açık 3.550; toplamlar 50 / 50; Borç 50 + 3.550 = 3.600, Alacak 50 + 700 = 750, bakiye 2.850. Fark yalnız 500 (değersiz yazılan).

Sıra: bu bölüm → elle beklenenler (model değişmeden commit) → model → öz test → mutant → eski kâhin kırmızısı → fark → dizin.

### Kaynaklar ve bağımsızlık (bakım 27)
- Okunan: `CLAUDE.md` (oturum bağlamında), görev metni, girdinin bölüm 1 ve 2'si (bölüm 3 aynı dosyada göründü, kullanılmadı), bu README'nin dizini, şüpheli alacak ve bakım 26 bölümleri; `model.py`, `senaryolar_elle.py`, `test_model.py`, `mutasyon.py`nin gereken yerleri, `uret_beklenen.py`.
- Okunmayan: `server/`, `client/`, `bulut/`, `packaging/`, `tools/`, programın testleri, muhasebe sürücüsü, öbür kâhinler, iş listeleri, öbür `docs/devir/**`, `docs/kanit/`. Program koşulmadı.

### Kod sırasında netleşen (bakım 27; tablo değiştirilmedi)
- İ27-6'nın "etkilenen" listesi geniş yazılmıştı. Beklenen dosyası değişenler: s27, s50, s204a, s232. s128, s227, s237, rastgele-1, -3, -7 DEĞİŞMEDİ: şüpheli kayıt devirden önce tahsilat / Değersiz ile tamamen kapanmış (iki yol aynı toplam), Al devirden sonra ya da borcun tamamı şüphelide.
- s244 C2: Şüpheliden Çıkar'la dönen 700 ekstrede ayrı açık kalem satırıdır (eski kural, M13); ilk yazılışta tek satır beklenmişti, modelin ilk koşusundan SONRA düzeltildi. Beklenen yalnız iki toplam satırıdır.
- s52 C3: o günkü normal borcun tamamını taksitlendiren kart 3.000 → 2.500 (yeni kuralda normal borç 2.500).
- Kuyruk ile defter ayrı yoldan aynı sonucu verir (`tyk` değişmezi): Al'dan önceki ödeme kuyrukta da Al'dan önce işlenir; o Al'ın aynı günlü Değersiz'i Al'dan sonraya alınır.

### Senaryolar (bakım 27) ve ders 59 — "hangi yanlış kod bu testi geçerdi?" (ayrıntı senaryo yorumlarında)
| Senaryo | Konu | Yakalanan yanlış kod | Tek başına yakalamadığı |
|---|---|---|---|
| s240 | örnek 1, 2; çek | eski gün sırası; yazım sırasına bakmayan; çeki de kapsayan | kuyrukta Al'ı önce işleyen (tek borç) → s241 |
| s241 | iki fatura, Al'ı sil / geri yükle, SK-55, aynı gün iki Al, borç da aynı gün | yalnız defteri düzelten (F1 300 / F2 200) | geri yüklemede kaydı sona atan (Al zaten sonda) |
| s242 | örnek 3 adım adım, sınırlar; örnek 4 | Değersiz sınırını eski kalandan okuyan; aynı günkü Değersiz'i Al'dan önce işleyen | — |
| s243 | ekstre örneği, ikizi, yalnız Al | Al'ı sayan; Değersiz'i saymayan | Çıkar'ı sayan → s244 |
| s244 | Çıkar, ikinci devir, K günü ödeme + Al | Çıkar'ı sayan; açılıştan gelen şüpheliyi Al sayan | — |

### SÜRÜCÜ İÇİN (bakım 27)
- Yeni işlem türü, rapor adı, red kodu, çıktı alanı YOK. Devir ekstresinin iki toplam satırı değişti; kâhin açık şüpheli tutarı ekstre satırı olarak değil ayrı verir (`acilis.supheli`). Programın yeni yıl ekstresindeki toplam Borç = kâhinin ekstre borç satırları + açık şüpheli tutar + yeni yılın borçları (örnek: 550 + 550 + 2.500 = 3.600).
- Aynı günlü işlemlerde YAZIM sırası sonucu belirler: s240, s241, s242, s244, s52'de olaylar dosyadaki sırayla gönderilmeli.

### KULLANICIYA SORULMALI / DENENMEYEN / BİLİNEN SINIRLAR (bakım 27)
- **KULLANICIYA SORULMALI — güncellemeden önce kilitlenmiş ay.** Haziran'da aynı gün 100 ödeme + 400 şüpheli yazıldı, Haziran kilitlendi, sonra program güncellendi. (A, öneri) yeni kural o aya da işler: şüpheli 300 → 400, normal 100 → 0; toplam borç, KDV, kâr aynı. (B) kilitli ay eski hâliyle kalır: 300 / 100, sonraki aylar da oradan sürer. (C) uç durum, böyle kalsın (bilinen sınır). Kâhin bugün A gibi hesaplar.
- **SONRAKİ SÜRÜME (önceden var, kural değişmedi):** (1) borç ile Al aynı gün yazılıp Al'dan önce ödeme YOKSA kâhinin kuyruğu şüpheliyi 0 sayar, `tyk` değişmezi kırmızı olur (defter doğru); senaryoda borç Al'dan önceki güne yazılmalı. (2) aynı gün Al → ödeme → TUTARSIZ Değersiz: kâhin ödemeyi saymadan kaydın tamamını yazar (600, 520 değil); senaryoda tutar verilmeli.
- **DENENMEYEN:** tam mutasyon (568 mutant), İstanbul saatinde rastgele ve eski birim testleri, donmuş 2.4.9 döneminde aynı gün ödeme + Al, aynı gün taksit kartı açılışı + ödeme + Al, programla karşılaştırma (ana oturum).

## Kâhin bakımı 28 / K-D 16 (2.5.8)
31.12.2026; kodu görmeyen ajan; iki konu: faturaya bağlı aynı gün ödemesi ve eski şüpheli kaydı kısmen kapatmış ödemenin artanı (S-258-59 = A), borcunun tamamı şüphelide olan carinin devir ekstresi (S-258-60 = A). Girdi: `docs/devir/2.5.8-GOREVLER/T3-kahin-bakim-2-girdi.md` bölüm 1 ve 2.

### Kural başına yorum (İ28-1 … İ28-9; önce yorum, sonra kod — ders 40; bu bölüm KODDAN ÖNCE commit'lendi)
Al = Şüpheli Alacağa Al, Ö = carinin kartından nakit / havale / POS (fatura seçilmiş ya da seçilmemiş), bağlı Ö = Kapatılacak Fatura seçilmiş.

| # | Girdi (kararın sözü) | Modelde bugün | Kâhin yorumu (ne değişir) | Etkilenen | Okuma |
|---|---|---|---|---|---|
| İ28-1 | §1 "Aynı kurala uysun: Şüpheli 400, Gecikmiş 0" | Bağlı Ö, Al'dan önce yazılsa da Al'dan sonra ölçülür (İ27-4; 300 / 100) | Al'dan ÖNCE yazılmış aynı günlü bağlı Ö o kaydı kapatmaz: faturanın 120'deki kısmını kapatır (bağ sürer), Al kalandan alır. İ27-3 ve İ27-4'ün bağlı ödeme sözü ve SK-55 = C'nin payı kalkar | s241 C2; `test_kapsam_disi_eski_kural`ın havale satırı; yeni s245, s246 | tek |
| İ28-2 | §1 "Sabahki ödemenin bir kısmı daha eski bir şüpheli kaydı kapattıysa artan kısmında da aynısı" | Artan, aynı gün sonra yazılan Al'ı kapatır (İ27-3) | Eski kaydı kapatan pay AYNEN; artanı sonra yazılan Al'ı kapatmaz, normal borcu kapatır | `test_eski_kaydi_kismen_kapatan_odemenin_artani`; yeni s245 | tek |
| İ28-3 | §1 yorum: aynı gün iki kayıt | Ö1, A1, Ö2, A2'de Ö2'nin A1'i aşan kısmı A2'ye gider; bağlı Ö ikisinden | Kendinden önceki kayıt eski kuralla (bağlı ödemede faturanın şüpheli kısmı önce, S14 / S25), sonraki kayıt hiç | yeni s246 (örnek 5) | tek |
| İ28-4 | §1 "Kayıttan SONRA yazılan bağlı ödemede … AYNEN"; taksit kartı, çek / senet, iade, Alacak Yaz eski kural | S14 / S25, K3 | Zaten böyle, DEĞİŞMEZ. Kredi Kartına İade de eski kuralda (girdide sayılmıyor; İ27-3) | yeni s245 C2, s246 | tek |
| İ28-5 | §1 "o gün de, sonraki günlerde de kapatmaz … üst sınırı açık şüphelinin tamamıdır" | Türetme her gün baştan, yazım sırasıyla | Ertesi gün / ay okunuşu ve Değersiz sınırı İ28-1'den kendiliğinden | yeni s246, s247 | tek |
| İ28-6 | §1 "Kural yalnız bu sürümden sonra yazılan kayıtlarda" (S-258-63 = A) | İ27-1 her kayda işler; yalnız donmuş 2.4.9 türetmesi dışında | Önceki sürümde yazılmış ödeme (`yedekten: true` ya da göçten önce yazılmış) eski kuralda: hem bağlı hem bağsız Ö. Bakım 27'nin "güncellemeden önce kilitlenmiş ay" sorusu KAPANDI (eskiler olduğu gibi) | senaryoda böyle hücre yok; birim testi | tek |
| İ28-7 | §1 "Ödemenin tutarı sonradan düzeltilirse …" | Düzeltmede sınır yok; büyüyen Ö bütünüyle 120'ye yazılır | Düzeltmeden sonra Ö, kendinden sonra yazılmış aynı günlü her Al'ın ardından normal borcu eksiye düşürmüyorsa kural sürer (eşitlik dahil); düşürüyorsa düzeltme kabul, yalnız O ödemede kural kalkar (İ27 / İ28 öncesi yol: bağsız K3, bağlı S14) | yeni s248 | tek (kalkan kuralın tutar yeniden küçülünce dönüp dönmediği yazılmıyor: senaryo yok) |
| İ28-8 | §1 İKİZ | Silinen kayıt türetmeye girmez; geri yüklenen kendi yazım sırasıyla | Zaten böyle | yeni s246 | tek |
| İ28-9 | §2 "Tamamı alınınca da 1.000 / 200 ile başlasın" | 120 bakiyesi 0 ve açık kalemi yoksa ekstrede cari yok (İ27-7) | İ27-7 kalkar: açık şüpheli tutarı olan caride iki toplam satırı İ27-6'nın ölçüsüyle yazılır. İkisi de 0 ise (kapanmış kalem yok) cari ekstreye girmez. 120 ve 128'i birlikte 0 olan cari AYNEN yok. Devir Raporu'nun `cariler` listesi, defter ve `sadece_bakiye` seçeneği DEĞİŞMEZ | s227 C1; s232 C3, s237 C1 / C3 (kapanmış kalem yok: AYNEN boş); `test_borcunun_tamami_suphelide_satir_yok`; yeni s249 | tek |

Satış formundaki peşin de modelde faturaya bağlı ödemedir (bugün de aynı yoldan); aynı gün sonra yazılan Al'a karşı İ28-1'e uyar.
ÇELİŞKİ DENETİMİ: bakılan kararlar SK-55 = C, S-M2-1 = B, S14, S25, S39, S155, S181, S192, S85 (Normal Cari düzeltme sınırı). SK-55 ile S-M2-1'in bu hâle ait sonucu girdiyle kalkıyor; öbürleriyle çelişki yok (Normal Cari Hesaba İşle seçili ödemede S85 reddi AYNEN).

**Örnek 1:** 500 − 100 (o fatura) = 400 → Al 400: şüpheli 400, gecikmiş 0, bakiye 400. **Örnek 2:** Al 400 → normal 100; 100 bağlı ödeme önce faturanın şüpheli kısmından (S14 / S25) → 300 / 100, bakiye 400.
**Örnek 3:** eski şüpheli 300; 400'ün 300'ü onu kapatır, artan 100 normal borçtan: 500 − 100 = 400 → Al 400: 400 / 0, bakiye 400.
**Örnek 4:** F2 500 − 100 = 400; kalan 300 + 400 = 700 → Al 700; 80 şüpheliden → 620 / 0. Ertesi ay Değersiz en çok 620.
**Örnek 5:** Al 200 → normal 800; bağlı 100 kendinden önceki kayıttan → şüpheli 100, normal 800; kalanın tamamı 800 → 900 / 0, bakiye 900.
**Örnek 6:** örnek 1'de ödeme silinir 400 / 100; Al silinir 0 / 400; ikisi silinir 0 / 500; her geri yükleme sırası 400 / 0'a döner. Örnek 4'te ödeme silinir 620 / 100 (bakiye 720); Al silinir 0 / 620; ikisi silinir 0 / 720; geri yüklenince 620 / 0.
**Örnek 7:** ertesi gün ve ertesi ay 400 / 0; sonra bağlı 50 → faturanın şüpheli kısmından: 350 / 0.
**Ekstre 1:** 120 = 1.000 − 200 − 800 = 0; 128 = 800. Alacak Toplamı 200; Borç Toplamı = 1.000 − açık şüpheli 800 = 200. Ekstre: Borç 200 + 800 = 1.000, Alacak 200, bakiye 800. **Ekstre 2:** açık 100, şüpheli 700: Borç 200 + 100 + 700 = 1.000, Alacak 200.
**Ekstre 3:** 1.500 borç, 300 ödeme, Al 1.200 (iki günde), Değersiz 400 → 128 = 800. Alacak Toplamı 300 + 400 = 700, Borç Toplamı 1.500 − 800 = 700. Ekstre 1.500 / 700, bakiye 800; Ocak 250 → 1.500 / 950, bakiye 550.
**Ekstre 4:** kapanmış kalem yok → iki satır yok, yalnız açık şüpheli 1.000. **Ekstre 5:** ikizde açık kalem 800, toplamlar 200 / 200 → 1.000 / 200 / 800: iki ekstrenin toplamları ve bakiyesi AYNI; tek fark kalan 800'ün normal ya da şüpheli durması.
**Ekstre 6:** ödeme aynı günün sabahında (İ28-1): 120 = 1.000 − 200 − 800 = 0, 128 = 800 → ekstre 1 ile aynı.

Sıra: bu bölüm → elle beklenenler (model değişmeden commit) → model → öz test → mutant → eski kâhin kırmızısı → fark → dizin.

### Kaynaklar ve bağımsızlık (bakım 28)
- Okunan: `CLAUDE.md` (oturum bağlamında), görev metni, girdinin tamamı (bölüm 3 ve 4 aynı dosyada göründü, kullanılmadı), önceki bakımın girdisi ve kendi raporu (`kb1m-rapor.md`), bu README'nin dizini ve bakım 27; `model.py`, `senaryolar_elle.py`, `test_model.py`, `mutasyon.py`nin gereken yerleri, `uret_beklenen.py`.
- Okunmayan: `server/`, `client/`, `bulut/`, `packaging/`, `tools/`, programın testleri, muhasebe sürücüsü, öbür kâhinler, iş listeleri, öbür `docs/devir/**`, `docs/kanit/`. Program koşulmadı.

### Kod sırasında netleşen (bakım 28; tablo değiştirilmedi)
- Beklenen dosyası değişen var olan senaryo yalnız ikidir: s241 (C2) ve s227 (C1'in devir ekstresi 403.200 / 403.200 kuruş = 2026'da yazılan Değersiz). s232 C3 ile s237 C1 / C3'te kapanmış kalem yok, dosyaları AYNEN.
- s249'da ikinci devrin satır tarihi elle yazılırken 01.01.2027 kalmıştı; modelin ilk koşusundan SONRA 01.01.2028 yapıldı (tutar değişmedi).
- İ28-7'nin "sığma" ölçüsü: carinin 120 bakiyesi yazım sırasıyla yürütülür, ödemeden sonra yazılmış aynı günlü her Al'ın ardından eksi olmamalıdır. Al'dan sonra yazılan aynı günlü borç yer açmaz. Tutar yeniden küçültülüp sığarsa kural yine işler (girdide yazmıyor; senaryo yok).
- Ödemenin gününü Al'ın gününe çekmek de aynı ölçüden geçer (senaryo yok).

### Senaryolar (bakım 28) ve ders 59 — "hangi yanlış kod bu testi geçerdi?" (ayrıntı senaryo yorumlarında)
| Senaryo | Konu | Yakalanan yanlış kod | Tek başına yakalamadığı |
|---|---|---|---|
| s245 | örnek 1, 2, 3 | bağlıyı kapsamayan; artanı eski kurala bırakan; sıraya bakmayan | bağın hangi faturaya gittiği (tek fatura) → s246 |
| s246 | örnek 4, 5, 6; aynı gün iki kayıt; ertesi ay Değersiz | geri yükleneni yeni yazılmış sayan; bağı düşüren; Değersiz sınırını eski kalandan okuyan | bağlı ödemenin önceki kaydı aşan payı → s247 |
| s247 | örnek 7; bağlı artan (önceki kayıt başka gün ve aynı gün) | kuralı yalnız o gün uygulayan; "daha eski kayıt varsa kural yok" diyen | artanın hangi faturayı kapattığı → `test_artan_hangi_faturayi_kapatir` |
| s248 | tutar düzeltme | reddeden; avansa yazan; kuralı bütün ödemelerden kaldıran; eşitliği sığmaz sayan | yeri gün sonunda ölçen → `test_duzeltmede_sonradan_yazilan_borc_yer_acmaz` |
| s249 | ekstre örnek 1, 2, 3; ikinci devir | 120'ye bakıp cariyi atlayan; Al'ı sayan; Değersiz'i saymayan; boş satır yazan | — |
| s250 | ekstre örnek 4, 5, 6 (K günü) | kapanmış kalem aramadan yazan; aynı gün kuralını devirde uygulamayan | — |

### SÜRÜCÜ İÇİN (bakım 28)
- Yeni işlem türü, alan, rapor adı, red kodu YOK. Devir ekstresinde (`acilis.ekstre`, `acilis.ekstre_cariler`) artık 120 bakiyesi 0, açık şüphelisi olan cari de bulunabilir; `acilis.cariler`de yine yoktur. Yeni yıl ekstresindeki Borç = kâhinin ekstre borç satırları + `acilis.supheli` tutarı + yeni yılın borçları (İ27 ile aynı).
- Aynı günlü işlemler dosyadaki sırayla gönderilmeli: s241, s245 – s248, s250. s246'da `sil` / `geri_yukle` da sıralıdır.
- `yedekten: true` ödeme bu sürümden önce yazılmış sayılır (İ28-6); senaryolarda aynı gün Al'la birlikte böyle ödeme yok.

### KULLANICIYA SORULMALI / DENENMEYEN / BİLİNEN SINIRLAR (bakım 28)
- **KULLANICIYA SORULMALI — ödemeye yer kalmayan iki hâl daha (Uç durum).** 500 borç, sabah 100 ödeme, öğleden sonra 400 şüpheliye. (1) Ödeme silinir, boşa çıkan 100 de şüpheliye alınır, sonra ödeme geri yüklenir. (2) 500'lük fatura sonradan 450'ye düzeltilir.
  (A, öneri) Tutar düzeltmedeki kural geçsin, o ödeme şüpheliden düşsün: (1) şüpheli 400, gecikmiş 0; (2) şüpheli 300, gecikmiş 50. (B) Yazım sırası aynen: (1) şüpheli 500 ve 100 fazla ödeme; (2) şüpheli 400 ve 50 fazla ödeme. (C) Uç durum, böyle kalsın (bilinen sınır).
  Bakiye her şıkta aynı: (1) 400, (2) 350. Kâhin iki hâlde de SUSAR: defteri B gibi, kuyruğu başka yazar ve `tyk` değişmezi kırmızı olur; senaryo kurulmamalı. İki hâl faturasız ödemede bakım 27'den beri böyledir.
- **BAŞ MİMAR GÖRSÜN:** satış formundaki peşin faturaya bağlı ödeme sayıldı (İ28-1); girdide adı geçmiyor.
- **SONRAKİ SÜRÜME (önceden var):** aynı faturada faturasız ödeme, birden çok bağlı ödeme ve şüpheli kayıt birlikteyken kâhin bazı dizilerde sayı vermeyip "kuyruk yakınsamadı" diye durur (400 rastgele dizide eski kâhin 14, yeni 18; yanlış sayı 0).
- **DENENMEYEN:** tam mutasyon, İstanbul saatinde rastgele ve eski birim testleri, programla karşılaştırma (ana oturum); kural kalktıktan sonra tutarın yeniden küçültülmesi.

## Kâhin bakımı 29 / K-D 17 (2.5.8)
02.01.2027; kodu görmeyen ajan; konular: Değersiz yazılan tutarın faturası ve KDV payı (S-258-28, -112, -120, -128, -104), değersiz yazılmış borcun silinmesi / azaltılması / stoktan iadesi (S-258-99, -116), aynı gün kuralının uç hâlleri, eskiyen KDV mahsubu ve ikinci yıl devri (S-258-67), taksit indirimi satırı (S-258-7). Girdi: `docs/devir/2.5.8-GOREVLER/T3-kahin-bakim-3-girdi.md` bölüm 1 (son satırı), 6, 6b, 6c, 8i, 8m, 9b, 9c, 9f, 9n.

### Kural başına yorum (İ29-1 … İ29-13; önce yorum, sonra kod — ders 40; bu bölüm KODDAN ÖNCE commit'lendi)
Al = Şüpheli Alacağa Al, D = Değersiz Alacak Yaz, Çıkar = Şüpheliden Çıkar; "açık" = borcun şüphelide duran kısmı dahil ödenmemiş tutarı.

| # | Girdi (kararın sözü) | Modelde bugün | Kâhin yorumu (ne değişir) | Etkilenen | Okuma |
|---|---|---|---|---|---|
| İ29-1 | 1, son satır: indirim satırı "Alacak Yaz, Neden İndirim / İskonto" ile "aynı fişi yazar … KDV'ye dokunmaz" | 611 / 120 fişi var (İ23-10); karta bağlı indirim dilde yok | Fiş AYNI, yalnız bağ eklenir: `alacak_yaz`da `taksit_karti` + `indirim_bicimi` (`esit` / `son`). Kuyrukta kartın açık taksitlerine: eşit = kalanı olanlara, son = sondan başa. Satış ayı, KDV değişmez | yeni s263 | tek; ret kuralları ve kuruş artığı cari kâhininin |
| İ29-2 | 9c "tutar bir faturanın açığına kuruşu kuruşuna eşitse Değersiz yazılınca hep o faturadan düşsün; KDV de onun KDV'si olsun" | D, kaydın tuttuğu kalemlerden (vadesi ilk gelen) düşer | Kaydın borcu Al ANINDA bellenir: (1) açığı tutara eşit TEK borç, (2) en eski borçların tam toplamı, (3) birkaç borcun tam toplamı, (4) hiçbiri → eski kural. D o borçtan düşer; kaydın tuttuğu eski borç serbest kalır | yeni s251, s253, s255, s256, s257 | (1), (2), (4) tek; (3)'te birden çok küme eşitse ve (1)'de iki borç eşitse vadesi ilk gelen (kararın "en eski borç" sözü) |
| İ29-3 | 9c BÖYLE KALAN: beklerken "açık şüpheli kayıt en eski borcu tutar" | Böyle | Zaten böyle: Gecikmiş D ya da Çıkar'a kadar değişmez | s251 C1 | tek |
| İ29-4 | 9c yorum: kayıttan SONRA kesilen eşit fatura sayılmaz; 9n (1) "ölçü kaydın TARİHİDİR" | Türetme tarihe göre | İ29-2'nin ölçüsü Al'ın tarihindeki borçlar; sonra girilen eski tarihli borç eşitliği bozmaz (6 (a): susmaz, 1.500) | yeni s252, s253, s254 | tek |
| İ29-5 | 9b "çıkarılan borcu, açık kalan başka şüpheli kayıt tutamaz"; 9c "çıkarılmış kayıt, borcunu sonra alınan kayda karşı tutmaz" | Çıkar, kaydın TUTTUĞU kalemleri döndürür | Çıkar, kaydın KENDİ borcunu döndürür (başka kayıt tutuyorsa yer değişir); kaydın payı silinir | yeni s252 | tek |
| İ29-6 | 6 (b) → 9c: "583,33 değil 1.000 … 917 değil 500 (toplam yine 1.500)" | 583,33 / 916,67 | İ29-2'den kendiliğinden; 583,33 örneği YERİNE 1.000 / 500 | yeni s253 | tek |
| İ29-7 | 8m "değersiz tutar, yazıldığı borçta dursun"; 5 yorum "satırla birlikte saklanır; sonradan gelen para, iade ve yeni borç bunu değiştirmez" | D'nin borcu her türetmede baştan bulunur; önceki tahsilat silinince kayar | D yazılırken borçlara dağılımı satırla SAKLANIR; sonraki her okuma onu kullanır. KDV payı da o dağılımdan. D silinirse hiç yazılmamış gibi; önceki sürümün D'si eski kuralda | yeni s258; s246'ya bakılır | tek |
| İ29-8 | 8i "istek kabul edilmez … borç, değersiz yazılan tutarın altına inmedikçe azaltılabilir"; taksit kartı da | Borç Yaz silinir / düşürülür; ret yok | Ret `BORC_DEGERSIZ`: değersiz yazılmış borcun silinmesi, yeni tutarı < o borca yazılan D; o borçla açılmış kartın silinmesi. "Faturadaki gibi": fatura silme / düşürme ve D'siz kısmı aşan satış iadesi de (5'in S-258-27 sözü) | yeni s259, s260 | tek |
| İ29-9 | 9f "Stokta da dursun"; yorum: önce değersiz yazılmamış satıştan, sığan kısım serbest; 9n (3) yarısı ödenmiş satışta da dursun | Stok iadesi cariden vadesi ilk gelen borca düşer; ret yok | O üründe D yazılmış satış varsa sınır = D'siz satışların iade edilmemiş tutarı + D'li satışların AÇIK (ödenmemiş, değersiz yazılmamış) kısmı; aşarsa `BORC_DEGERSIZ` | yeni s259, s260 | 9f tek; ödenmiş kısım yalnız 9n (3)'ün sözüyle (başka borç varken) — başka borcu olmayan müşteride KURULMAZ |
| İ29-10 | 6b (1) geri gelen ödeme "ŞÜPHELİDEN düşer: şüpheli 400, gecikmiş 0" | Susuyor (`tyk` kırmızı) | Sığma ölçüsü (İ28-7) geri yüklemede de: sığmıyorsa o ödemede aynı gün kuralı kalkar | yeni s261 C1 | tek |
| İ29-11 | 6b (2) "borç açık şüphelinin altına ineceği için REDDEDİLİR"; (3) 1.000 → 100 | (2) susuyor; (3) her düzeltmede yeniden ölçülür | (2) şüphelisi açık caride borcun tutarını düşüren düzeltme 120'yi eksiye indiriyorsa `SUPHELI_NORMAL_ASIM`. (3) ZATEN BÖYLE | yeni s261 C2, C3 | tek |
| İ29-12 | 6c "TÜMÜYLE kullandıysa … durmaz; kısmen … devir durur, eskiyen ilk ayı yazar" | Ön denetim yalnız mahsupsuz aya bakar | Mahsubun devreden KDV'si (D) bugünkü 190'dan farklıysa o ay ESKİMİŞTİR. Aylar sırayla yeniden mahsup edilmiş gibi hesaplanır; yıl sonu 190 ya da 360 farklıysa `DEVIR_KDV_MAHSUBU_ESKI`, `aylar` = [eskiyen ilk ay] | yeni s262a – s262e | tek |
| İ29-13 | 9n (2) kalanı çıkarılıp yeniden alınan 500 | 1.200'lükten düşer | İ29-2 + İ29-5'ten: 1.100'lüğün açığı 500 = tutar | yeni s254 C2 | tek |

ÇELİŞKİ DENETİMİ: bakılan kararlar M13 (şüpheli kuyruğu sırası), S-MMI-5 (İ23-12), İ24-4 (Mevcut Borç kartında pay 0), S14 / S25, S155, S181, S192, S213, İ16-1 (mahsupsuz ay), M8-4. İ23-12'nin "dağılım yürürlükteki şüpheli kuyruğu sırası" sözü eşit tutarda 9c ile DEĞİŞİR; girdi bunu açıkça söylüyor. Başka çelişki yok.
9n'nin üç hâli de muhasebede karşılıklı: (1), (2) KDV payı; (3) reddedilen iadenin fişi yazılmaz.

Sıra: bu bölüm → elle beklenenler (model değişmeden commit) → model → öz test → mutant → eski kâhin kırmızısı → fark → dizin.

### Kaynaklar ve bağımsızlık (bakım 29)
- Okunan: `CLAUDE.md` (oturum bağlamında), görev metni, girdinin kendi bölümleri (1, 5, 6, 6b, 6c, 7, 8i, 8m, 8p, 9a – 9f, 9n, 9o; öbür bölümlerin başlıkları), önceki iki bakımın girdileri ve kendi raporu (`kb2m-rapor.md`), bu README'nin dizini, bakım 27 ve 28; `model.py`, `senaryolar_elle.py`, `test_model.py`, `mutasyon.py`nin gereken yerleri, `uret_beklenen.py`.
- Okunmayan: `server/`, `client/`, `bulut/`, `packaging/`, `tools/`, programın testleri, muhasebe sürücüsü, öbür kâhinler, iş listeleri, öbür `docs/devir/**`, `docs/kanit/`. Program koşulmadı.

### Kod sırasında netleşen (bakım 29; tablo değiştirilmedi)
- Var olan senaryoların hiçbirinin beklenen dosyası değişmedi (rastgele tohumlar dahil). s246'nın Değersiz'i de aynı sonucu veriyor.
- Elle beklenenlerden model ilk koştuktan SONRA değişen tek satır s254 `b2/detay`: F4 1.200 tek satır yazılmıştı, Şüpheliden Çıkar'ın döndürdüğü 500 ekstrede olduğu gibi ayrı satırdır (M13, eski kural); toplam ve KDV payı aynı, `b2/gecikmis` 120000 eklendi.
- "Açık", borcun şüphelide duran kısmı dahil, başka açık kaydın KENDİ borcu hariç tutardır. Taksitli borcun açığı bütün taksitlerinin toplamıdır; tek borçtan açılmış Mevcut Borç kartı o borcun kendisidir (silme korumasında da), KDV payı yine 0 (İ24-4).
- Kaydın borcu devirle taşınır; fatura görünümü (Açık Faturalar) eşleşmeyi TYK'den alır.
- İ29-10 kalkan kuralı İKİZ ilkesiyle geri de döndürür: ikinci kayıt silinince ödeme yeniden sığıyorsa kural yine işler (s261 a2).
- İ29-12'nin ölçüsü ayın sırası, mahsubun yazıldığı gün değil; ters kaydedilmiş mahsup sayılmaz.
- s252 a1 / b1 ve s256 c1'de S192 susması, s258 af'ta S213 susması sürüyor (eski ölçüler; sayılar elle doğrulandı, sürücü o raporları karşılaştırmaz).

### Senaryolar (bakım 29) ve ders 59 — "hangi yanlış kod bu testi geçerdi?" (ayrıntı senaryo yorumlarında)
| Senaryo | Konu | Yakalanan yanlış kod | Tek başına yakalamadığı |
|---|---|---|---|
| s251 | 9c örneği; eşit iki fatura; tek fatura = en eskilerin toplamı | eski sıra; beklerken de faturayı tutan; eşitlerde sonuncuyu seçen | birkaç faturanın toplamı → s253, s255 |
| s252 | 9b; sonra kesilen eşit fatura; çıkarılıp yeniden alınan | Çıkar'da tuttuğunu döndüren | sahipliği çıkarmada bırakan (tek eşleşme) → s254 |
| s253 | 6 (a), 6 (b) | 583,33 / 916,67 veren; eski tarihli borçla eşitliği yitiren | — |
| s254 | 9n (1), (2) | ölçüyü girildiği günde arayan; ilk tutara bakan | — |
| s255 | en eskiler olmayan toplam, kısmi yazım; eşit olmayan; ödenmiş fatura | en yakın faturayı seçen | — |
| s256 | kendi kartı, kayıttan sonra taksite bölünen, Mevcut Borç kartı | kartı ayrı borç sayan | — |
| s257 / s257d | devirli, ikinci yıl, devirsiz eş | borcu devirde unutan | — |
| s258 | 8m; sonra gelen eski tarihli borç ve para; D'yi sil / geri yükle | her okumada baştan bulan | önceki sürümün satırı → birim |
| s259, s260 | 8i, 9f, 9n (3); sınırlar; kart | reddetmeyen; her iadeyi durduran; eşitliği reddeden | fatura iadesi, silme → birim |
| s261 | 6b (1) – (3) | yazım sırasını aynen uygulayan; kuralı kalıcı kaldıran | — |
| s262a – e | 6c: Şubat 100 / 320 / 900; devreden azalır | her eskiyende duran; hiç bakmayan | — |
| s263 | indirim satırının fişi | bağsız Alacak Yaz; satışı azaltan; KDV'li | kuruş artığı (susar) |

### SÜRÜCÜ İÇİN (bakım 29)
- Yeni alan: `alacak_yaz` olayında `taksit_karti` + `indirim_bicimi` (`esit` / `son`), yalnız `neden: "indirim"` ile = kartın İndirim düğmesi (s263). `kartlar` raporunda taksitin `indirim`i (yalnız doluysa; `tutar` indirimsiz).
- Yeni red kodları: `BORC_DEGERSIZ` (silme, düşürme, stoktan / faturadan iade, kart silme), `DEVIR_KDV_MAHSUBU_ESKI` (devir ön denetimi; `aylar` ve `eskiyen_ay` = eskiyen ilk ay). Var olan `SUPHELI_NORMAL_ASIM` artık borcu açık şüphelinin altına indiren belge düzeltmesinde de.
- `degersiz_yaz`'ın dağılımı yazıldığı anda saklanır: olaylar dosyadaki sırayla gönderilmeli (s253, s254, s258). Şüpheliden SONRA yazılmış eski tarihli borçlar s253 ve s258'de sırayı belirler.
- s262'de Devri Yenile'nin düzeltmeleri arşivde Aralık mahsubunu geri alıp yeniden yapar.

### KULLANICIYA SORULMALI / DENENMEYEN / BİLİNEN SINIRLAR (bakım 29)
- **KULLANICIYA SORULMALI (uç durum değil) — şüpheliye alındıktan sonra gelen para.** Mehmet Bey'in vadesi 15 Kasım 1.200 ve 15 Şubat 1.100 faturaları var; 1.100'ü şüpheliye aldınız, sonra fatura seçmeden 300 ödedi, kalan 800'ü Değersiz yazdınız. (A, öneri) 300 de 800 de 1.100'lükten: o fatura kapanır, 1.200'lük 1.200 açık, Gecikmiş 1.200. (B) 300 en eski borçtan, 800 1.100'lükten: 1.200'lük 900, 1.100'lük 300 açık; Gecikmiş 15 Şubat'a kadar 900, sonra 1.200. (C) Uç durum, böyle kalsın.
  Toplam borç (1.200) ve KDV payı (72,73) her şıkta aynı. Kâhin bugün B (9c'nin "beklerken en eski borcu tutar" sözü); senaryo kurulmadı.
- **BİLİNEN SINIRLAR (senaryo kurulmaz):** tutar birden çok farklı fatura kümesinin toplamına eşitse en eskilerle başlayan küme alınır, 20'den çok açık borçta toplam aranmaz (kararda yok) · yarısı ödenmiş, yarısı değersiz satışın iadesi, müşterinin başka borcu YOKSA (kâhin reddeder; karar yalnız başka borç varken) · eşit pay bir taksitin kalanını aşan ya da kuruşu bölünmeyen indirim ve şüpheli kaydı açık caride indirim (susar) · indirimi duran kartın retleri (cari kâhininin) · değersiz yazılmış borcun carisinin değiştirilmesi.
- **SONRAKİ SÜRÜME:** aynı gün Değersiz ile bağlı ödeme birlikteyken kâhin seyrek olarak sayı vermeyip durur (400 rastgele ödemeli dizide eski kâhin 8, yeni 6; yanlış sayı görülmedi).
