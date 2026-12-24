# 2.5.5 — KALDIĞIM YER (ana oturum; 12:09 UTC 24.12.2026; her iş sınırında yenilenir, eskisi silinir)

Önce: `docs/devir/2.5.5-IS-LISTESI.md` A tablosu ve en alttaki D kayıtları (BM-255-GO-TUR, BM-255-TAM-2, BM-255-FAZLA-TAHSILAT, BM-255-SORU-YANIT-6). Kararlar orada; burada yalnız sıradaki iş. AÇIK SORU YOK.

KULLANICI İSTEĞİ (≈ 12:08 UTC 24.12, AYNEN: "sıkıştırma hazırlığı yap") → YAPILDI (12:09 UTC).

## Süren
- Ajanlar: `fatura-1` (kod; dal claude/ajan-255-fatura-1, taban t255-fatura) · `dk-para-3` (borç sırası) · `dk-gunluk-3` (günlük işin ikinci turu) · `dk-go-3` (Gider Ödemesi'nin düzeltme turu, `t255-go-2`). İstem metinleri `<ad>-istem.txt`; bitince iletileri `ana-yanit/<ad>.md` (ana-yanit.py'nin sözlüğünde dördü de var).
- Tam `npm test`: 89abbb2ad (özet `/root/destek-ortam/ana-yk/para254-tmp/kapi/255-birlesim-2/ozet-255-birlesim-2.txt`). Bilinen kırmızılar: cheques-overview ve duzenleme-pencereleri (eb10bffe2'de düzeldi), devir-dz1-253 (S-255-28'in koduyla düzelir), tyk-birlesik8-ekranlar-250 (ccd72833b'de düzeldi).
- **S-255-19'un kodu (nr-255) HENÜZ BİRLEŞMEZ:** şüpheli ailesi komşuları 334 / 328, 6 kırmızı (12:10; `ek-tmp/nrk1.txt`): supheli-240-k4-iptal (iptal bildirimi), supheli-degersiz-m2t3 (1) ve m2t4 (4; Değersiz sınırı). Hepsi faturası sonradan küçülen ya da tahsilatı faturayı aşan ESKİ kabul edilmiş kayıtlar. Önce her birinin nedeni: beklenti mi değişir, kural mı daralır (yalnız eskiden reddedilen kayıtta uygulanır)?
- Ağaçlar (/root/destek-ortam/ana-yk): `aday-255` = ccd72833b (birleşim, BURADA sürülür) · `go2-255` = 05e92aa28 = `t255-go-2` (dal claude/ajan-255-go-2-ana) · `nr-255` = fde23d203 (S-255-19; dal claude/ajan-255-nr-ana). Kopyalar (silinebilir): ek-tmp/go2k, go2k2, go2eski, p1mut; nrk1 bitince nrk.

## GELDİ, İŞLENECEK (12:21 UTC; üç bağımsız göz de BİTTİ, iletileri `ana-yanit/`, raporları `dk-*-rapor.md`)
- `dk-gunluk-3`: 1 YÜKSEK (B1: 2. Devri Yenile'de geri alınmış elle fiyat yeni yılın fiyatını eziyor), 2 ORTA (B2, B3), 2 DÜŞÜK, fark öncesinden E1 / E2. `gunluk` ailesi iki turunu kullandı → DÖNGÜ FRENİ: tur açılmaz, bulguları ana oturum üretir, fren sorusu kullanıcıya sorulur ve beklenir.
- `dk-go-3`: YÜKSEK yok, 5 ORTA (üçü cümle, biri toplu pencerede tür sıfırlanması, biri seyrek yarış), 3 DÜŞÜK. `go` bir turunu kullandı; ikincisi SON tur.
- `dk-para-3`: YÜKSEK yok, 3 ORTA (B1: iadeden sonra Devri Yenile düzeltilmeyen carinin Gecikmiş'ini değiştiriyor, v2.5.4'te yok; B2 kilit anı; B3 adı değişen kart). `para-1` bir turunu kullandı; ikincisi SON tur.
- ANA OTURUMUN KENDİ BULGUSU (12:18; ÜRETİLDİ): birleşmiş koddaki S-255-7 kuralı (kilidin kestiği kısım her zaman şüpheliden) 2.5.4'te kaydedilmiş veride şüpheli kalanı değiştiriyor (500 → 0) ve Değersiz yazılmışsa Mutabakat Testi'ni KIRMIZI yapıyor (betik `ek-tmp/geri/kilit.mjs`); S-255-19'un ilk kodunda da aynısı (`ek-tmp/geri/v.mjs`). DAR KURAL nr-255'te yazıldı (commit'siz): aşan / kesilen kısım önce bugünkü gibi carinin normal borcuna, normal borç yetmezse yalnız EKSİK kısım en eski şüpheli kayda; iki veri de 2.5.4 ile aynı ve Mutabakat yeşil. `para`nın son turuna girer.

## Sırayla
1. Geçmiş temizliğinin bugünkü kısmı: üç metnin düzeltilmesi (onaylı; özel not `/root/destek-ortam/guvenlik/gecmis/`; yalnız terimler değişir, sonra yeniden okunur; istek metninin eski hâli GitHub'ın 'edited' geçmişinde kalır → kullanıcıya nasıl sileceği yazılır).
2. S-255-28'in kodu (`server/lib/devir/plan-reader.mjs` `cutPricesOf`; deneme `ek-tmp/fiyat/f1.mjs`: A, D, E, F sınıfları; `devir-dz1-253` yeşile döner) · S-255-20'nin kodu (`server/routes/invoices.mjs`, taksitli faturanın kartını yeniden kuran yol; deneme `ek-tmp/soru/s1.mjs`).
3. Tam test bitince: `go-2` + `nr` + 2. maddenin kodu aday-255'e birleşir → YENİ tam test (döngü freni). `dk-go-3` bulgu verirse önce o (go ailesinin tek turu kullanıldı; ikincisi son turdur).
4. go-sunucu 7. adım (§3.13; ajana SendMessage ac2d3485dae560123; devredilmiş dosyada Gider Ödemesi çifti dahil) · `para-2` (H1–H36) ve `para-3` (L1–L21) ajanları: ikisi de `dk-para-3` temiz çıkınca, birleşik koddan.
5. `fatura-1` bitince: kendi koşularım, gizli kabul (255-dalga1/fatura), iki bağımsız göz; sonra `fatura-2`. Birleşimde `routes/invoices.mjs` ve `hof-invoices.js` çakışması beklenir.
6. ZEMİN: Z6b (release.yml'nin Testler işi iki işe; ölçü hazır), dolu diskin cümlesi (ana-yk/z8-yedek), sürücü Z7 (7), Z4 hızı, BILANCO.md, ci.yml satırları · kb-1 / mb-1 koşuları · `kapi` işi (özel metin) · `kucuk-o` (site; canlıya yalnız onayla).
7. `tablo`: gizli kabul, iki saat dilimi, hız (Gelir Tablosu ≤ 5 sn, Bilanço ≤ 7 sn, Büyük Defter ≤ 3 sn). `kucuk`: gizli kabul uyarlaması.

## Kullanıcıya
- Söylenecek: Gider Ödemesi kutusu yalnız gerektiğinde çıkar; bankadaki çek ikinci yıl devrini durduruyordu, 2.5.5'te düzelir; geçmiş provası temiz.
- Yazma günü sorulacak: 'Tag'lere force-push yok' kuralı ↔ etiketlerin yeniden yazılması (yan yana, iki şık).
