import os
T=os.environ['T']
R='/home/user/ofis---y-netimi/docs/devir/'
def oku(p): return open(R+p,encoding='utf-8').read()
def yaz(p,s): open(R+p,'w',encoding='utf-8').write(s)
def degis(s,a,b,n=1):
    assert s.count(a)==n,(s.count(a),a[:90]); return s.replace(a,b)
def satir(s,bas,yeni):
    i=s.index(bas); j=s.index('\n',i); return s[:i]+yeni+s[j:]
p='2.5.5-IS-LISTESI.md'; s=oku(p)
i=s.index('## A. KAPSAM VE DURUM ('); j=s.index(')',i); s=s[:i]+f'## A. KAPSAM VE DURUM ({T} UTC 24.12.2026'+s[j:]
s=satir(s,'| gunluk | günlük iş','| gunluk | günlük iş incelemesinin sekiz bulgusu | iki düzeltme turu BİTTİ, BİRLEŞTİ (883c0d422; D BM-255-GUNLUK-GOZ-2) · bağımsız göz `dk-gunluk-3` SÜRÜYOR | yeni düzeltme turu açılmaz (döngü freni); bulgu çıkarsa kullanıcıya sorulur · iki yeni kararın kodu ana oturumda: S-255-28 (devirde fiyatsız kartın stoku), S-255-20 (geri büyütülen taksitli fatura) |')
s=satir(s,'| gecmis | eski kayıtlardaki','| gecmis | eski kayıtlardaki müşteri bilgisinin silinmesi | PROVA BİTTİ (temiz; GitHub\'a hiçbir şey yazılmadı) · beş soru YANITLANDI = öneriler (D BM-255-SORU-YANIT-6) | bugün açık duran üç metnin düzeltilmesi (sıradaki iş, onaylı) · yazma günü: 2.5.5\'in kodu tamamlanınca, birleştirme isteğinden önce, ayrıca onayla (etiket kuralı yan yana sorulur) |')
i=s.index('AÇIK OLANLAR (11:52 UTC'); j=s.index('\n',i)
s=s[:i]+f'AÇIK OLAN SORU YOK ({T} UTC 24.12.2026). 11:53 UTC\'de sorulan sekiz soru (S-255-28, S-255-20, S-255-22, S-255-23…27) 12:07 UTC\'de YANITLANDI (KULLANICI, AYNEN: "eski verdiğimiz kararlarla ve kural kitabıyla çelişmiyorsa tüm sorularına önerini uygula") → çelişki yok, hepsi A (D BM-255-SORU-YANIT-6). Yazma günü sorulacak tek şey: etiketlerin yeniden yazılması ile "Tag\'lere force-push yok" kuralı, yan yana.'+s[j:]
s=degis(s,'SORULACAK (yazıldı 08:25 UTC 24.12.2026; örnekler sorulmadan önce programda denenecek; üçü de para / defter kuralı → yanıt BEKLENİR):','YANITLANANLAR (yazıldı 08:25, soruldu 11:53, yanıt 12:07 UTC 24.12.2026 = hepsi A; metinleri):')
s=s.rstrip('\n')+f"""

- BM-255-SORU-YANIT-6 ({T} UTC 24.12.2026; KULLANICI KARARI 12:07 UTC, AYNEN: "eski verdiğimiz kararlarla ve kural kitabıyla çelişmiyorsa tüm sorularına önerini uygula"): ÇELİŞKİ DENETİMİ sekizinde yapıldı, hepsi **A**. (1) S-255-28 = A: 31.12'de kartında hiç fiyat olmayan ürün, o yıla tarihli SON fiyatlı girişin fiyatıyla devredilir. S-D4B1-1 = A (31.12'deki kart fiyatı) fiyatı olan kartta aynen; kural kitabı §5.1 (birim maliyet = alış; faturasız girişte tutarın tamamı) A'yı destekler. Girişte de fiyat yoksa ya da fiyat yalnız karta sonradan yazıldıysa 0 kalır (sorulmadı, BİLİNEN SINIR). (2) S-255-20 = A: tutar küçültülünce silinen taksitler, tutar geri büyütülünce eski vadesi ve notuyla geri gelir. S246 = B, S249 = A ve S-255-16 = A aynen; bu, 'fark son taksite yazılır' cümlesinin söylemediği alt durum (taksit silinmişse önce o dolar). (3) S-255-22 = A: bugünkü davranış kalır (geri ödemede vadesi en geç olan ödenmiş taksit açılır); KOD DEĞİŞMEZ, `kb-1` 1.6 (c)'nin beklentisi buna göre. S-P345F-1 = A, S118 = B okundu. (4) S-255-23…27 = öneriler; ayrıntı yalnız ana oturumun özel notunda. BUGÜN yapılacak tek kısmı üç metnin düzeltilmesi; silme ve yeniden yazma o gün AYRICA onayla. TEK ÇELİŞKİ: yazma günü etiketlerin de yeniden yazılması gerekir, oysa CLAUDE.md 'Tag'lere force-push yok' der → eski karar geçerli, o gün iki seçenek yan yana sorulur. SAHİBİ: (1) ve (2) ana oturum (küçük, kendi commit'leri; `gunluk`un yeni düzeltme turu DEĞİL, yeni kararların kodu).
"""
yaz(p,s)
p='2.5.5-IS-LISTESI-KAYIT.md'; k=oku(p).rstrip('\n')
k+=f"""

- {T} UTC 24.12 — KULLANICI (12:07, AYNEN: "eski verdiğimiz kararlarla ve kural kitabıyla çelişmiyorsa tüm sorularına önerini uygula") → D BM-255-SORU-YANIT-6. KULLANICI (≈ 12:08, AYNEN: "sıkıştırma hazırlığı yap") → bu kayıt, DURUM.md ve A tablosu. `dk-go-3` 12:08'de başladı (taban `t255-go-2`). Tam test 89abbb2ad: 01. parça bitti 2.158 / 2.160 (iki bilinen kırmızı), 00 ve 02 sürüyor. S-255-19'un şüpheli ailesi komşuları (31 dosya) sürüyor; öbür 54 dosya ve `senaryo-supheli-kuyruk-250` tam testin önüne geçmesin diye geri çekildi → birleşik kodda. Z6b (yayın iş akışı) ÖLÇÜLDÜ: Testler işi 234 dk = `npm test` 81 dk + 170 ekran adımı; bölme `tools/test-parca.mjs` ile iki işe yapılacak (adım süreleri not defterinde yayin47-adim.tsv).
"""
yaz(p,k)
yaz('2.5.5-DEVAM/DURUM.md',f"""# 2.5.5 — KALDIĞIM YER (ana oturum; {T} UTC 24.12.2026; her iş sınırında yenilenir, eskisi silinir)

Önce: `docs/devir/2.5.5-IS-LISTESI.md` A tablosu ve en alttaki D kayıtları (BM-255-GO-TUR, BM-255-TAM-2, BM-255-FAZLA-TAHSILAT, BM-255-SORU-YANIT-6). Kararlar orada; burada yalnız sıradaki iş. AÇIK SORU YOK.

KULLANICI İSTEĞİ (≈ 12:08 UTC 24.12, AYNEN: "sıkıştırma hazırlığı yap") → YAPILDI ({T} UTC).

## Süren
- Ajanlar: `fatura-1` (kod; dal claude/ajan-255-fatura-1, taban t255-fatura) · `dk-para-3` (borç sırası) · `dk-gunluk-3` (günlük işin ikinci turu) · `dk-go-3` (Gider Ödemesi'nin düzeltme turu, `t255-go-2`). İstem metinleri `<ad>-istem.txt`; bitince iletileri `ana-yanit/<ad>.md` (ana-yanit.py'nin sözlüğünde dördü de var).
- Tam `npm test`: 89abbb2ad (özet `/root/destek-ortam/ana-yk/para254-tmp/kapi/255-birlesim-2/ozet-255-birlesim-2.txt`). Bilinen kırmızılar: cheques-overview ve duzenleme-pencereleri (eb10bffe2'de düzeldi), devir-dz1-253 (S-255-28'in koduyla düzelir), tyk-birlesik8-ekranlar-250 (ccd72833b'de düzeldi).
- S-255-19'un şüpheli ailesi komşuları: `/root/destek-ortam/ana-yk/ek-tmp/nrk1.txt` (31 dosya).
- Ağaçlar (/root/destek-ortam/ana-yk): `aday-255` = ccd72833b (birleşim, BURADA sürülür) · `go2-255` = 05e92aa28 = `t255-go-2` (dal claude/ajan-255-go-2-ana) · `nr-255` = fde23d203 (S-255-19; dal claude/ajan-255-nr-ana). Kopyalar (silinebilir): ek-tmp/go2k, go2k2, go2eski, p1mut; nrk1 bitince nrk.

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
""")
