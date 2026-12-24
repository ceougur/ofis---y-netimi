import os
T=os.environ['T']
R='/home/user/ofis---y-netimi/docs/devir/'
def oku(p): return open(R+p,encoding='utf-8').read()
def yaz(p,s): open(R+p,'w',encoding='utf-8').write(s)
def degis(s,a,b,n=1):
    assert s.count(a)==n,(s.count(a),a[:90]); return s.replace(a,b)
p='2.5.5-IS-LISTESI.md'; s=oku(p)
s=degis(s,'## A. KAPSAM VE DURUM (11:24 UTC 24.12.2026)',f'## A. KAPSAM VE DURUM ({T} UTC 24.12.2026)')
i=s.index('| go | Gider Ödemesi,'); j=s.index('\n',i)
s=s[:i]+"| go | Gider Ödemesi, Alacak Yaz'ın nedeni, Değersiz Alacak'lı caride uyarı | düzeltme turunun kodu BİTTİ (2e24fc6b9, dal claude/ajan-255-go-2-ana; D BM-255-GO-TUR): dokuz ekran bulgusu, kutunun görünürlüğü ve öbür kalemler; ekran senaryosu 101 / 101 · komşu denemeler SÜRÜYOR | gizli kabul, bir bağımsız göz, birleşim · `go-sunucu`nun 7. adımı (devrin geçmişi ile gider karşılığı, §3.13) |"+s[j:]
i=s.index('AÇIK OLANLAR (11:24 UTC'); j=s.index('\n',i)
s=s[:i]+f"AÇIK OLANLAR ({T} UTC 24.12.2026): sekiz soru — S-255-28, S-255-20, S-255-22 ve geçmiş temizliğinin beş sorusu (S-255-23…27). Üçünün örneği {T} UTC'de birleşik kodda denendi (aşağıda). Öbür soruların hepsi yanıtlandı (D)."+s[j:]
i=s.index('  S-255-20 (`gunluk` S1)'); j=s.index('\n',i)
s=s[:i]+"""  S-255-20 (`gunluk` S1) elle vade verilmiş taksitli faturanın tutarı yanlışlıkla küçültülüp geri düzeltilince silinen taksitler. ÖRNEK (denendi): 900 TL fatura 3 × 300; ikinci taksit 25 Ocak'a alınır, 'söz verdi' yazılır; fatura 250, sonra yeniden 900 yapılır → bugün tek taksit, 12 Aralık, 900 TL. A (ÖNERİ): üç taksit eski vadesi ve notuyla geri gelir. B: böyle kalsın (BİLİNEN SINIR)."""+s[j:]
i=s.index('  S-255-22 (`kb-1` 1.6 (c))'); j=s.index('\n',i)
s=s[:i]+"""  S-255-22 (`kb-1` 1.6 (c)) karttan alınan taksit parası geri ödenince hangi taksit yeniden açılır. ÖRNEK (denendi): 3 × 300; müşteri önce üçüncü, sonra birinci taksiti öder; 300 geri verilir → bugün üçüncü taksit açılır, müşteri gecikmiş görünmez. A (ÖNERİ): böyle kalsın, vadesi en geç olan ödenmiş taksit açılsın. B: son ödenen (birinci) taksit açılsın; vadesi geçtiği için gecikmiş görünür.
  S-255-28 (tam testin kırmızısından; stok değeri kuralı) Ocak'ta Aralık tarihiyle girilen FATURASIZ stok yıl sonu devrinde kaç TL ile açılır. ÖRNEK (2.5.4'ün son kodunda ve birleşik kodda denendi, ikisi aynı): 4 Ocak'ta 29 Aralık tarihiyle 10 halı, tanesi 25 TL; ürünün kartında 31 Aralık'ta fiyat yok → bugün 0 TL. Kartında 31 Aralık'ta 100 TL yazan üründe değer 100'den (S-D4B1-1 = A, değişmez). A (ÖNERİ): kartta 31 Aralık'ta hiç fiyat yoksa, o yıla tarihli son girişin fiyatı (250 TL). B: 0 TL kalsın. ÇELİŞKİ DENETİMİ: S-D4B1-1 = A 'kart fiyatı 31.12'den SONRA değiştirilirse' diye sorulmuştu, fiyatı hiç olmayan kartı söylemiyor; S-255-1 = A (Ocak'ta yapılan Aralık tarihli iş Aralık'a işler) A'yı destekler."""+s[j:]
s=s.rstrip('\n')+f"""

- BM-255-GO-TUR (BAŞ MİMAR KARARLARI, {T} UTC 24.12.2026; kod 2e24fc6b9): `go`nun TEK düzeltme turu yazıldı. (1) Yeni ödemede Gider Ödemesi kutusu yalnız tutar ödeme gününün açık borcunu aşınca görünür (kullanıcı 28.11.2026; D BM-255-GO-GOZ-EKRAN (1)); borç okunana dek bilinen son borca göre, 'hep işaretli' caride tutar yazılmışsa beklemeden görünür (hızlı kaydedilince işaret düşmesin). (2) Düzelt'te kutu kaldırılınca ya da belge seçilince silinecek karşılık önceden yazılır; silme sorusu ve bildirim yalnız olanı söyler. (3) Toplu yazımda liste yenilenince değişmeyen seçimler durur, değişen ödemenin adı yazılır; yanıtı düşen önceki deneme kaydedilmişse söylenir. (4) Devredilen yılın avansında ne yapılacağı yazılır (Devri Yenile ya da Alacak Yaz; ikincisi denendi, kalem kapanıyor). (5) `go-ekran`ın altı sorusu: 1, 3, 4, 5, 6 kabul; 2 değişti (karşılığı 0 olan ödemede silme sorusu karşılıktan söz etmez). (6) İş emrinde yazılı olmayan iki değişen beklenti (`supheli-degersiz-m2t5-251`, `odeme-hatirlatma-254`) okundu, S-MMI-7'ye ve S-PG-6'ya uygun. (7) `dk-go-hesap`ın notu KAPANDI, hata değil: Mahsup Et'li caride kilit konunca kalan 300 'alınan avans' olur; bakiye tutar, Vade Takip alınan avansı hiçbir caride listelemez. (8) Takvim kartında verilen avans 'Tahsil Edilecek' değil 'Karşılığı Girilmeyen'. ÇELİŞKİ DENETİMİ: S-PG-1, -3, -5, -6, -7, -8, S-KS35-4, S-K3-1 = A, S-KS35-6 = A, S-K4B2-1 = A, S96 = A okundu; aykırı yok.

- BM-255-TAM-2 ({T} UTC 24.12.2026; 89abbb2ad'nin tam testi SÜRERKEN okunan üç kırmızı): ikisi güncellenmemiş test listesi (Büyük Defter'in cari süzgeci; Defter Türü sorusu düzenleme listesinde yoktu), düzeltildi (eb10bffe2). Üçüncüsü S-255-28'in sınıfı: donuk saatle yazılmış test 100 TL bekliyor, program 0 TL veriyor; gerçek saatle 2.5.4 de 0 TL veriyor → gerileme değil, kullanıcıya soruldu.
"""
yaz(p,s)
p='2.5.5-IS-LISTESI-KAYIT.md'; k=oku(p).rstrip('\n')
k+=f"""

- {T} UTC 24.12 — SIKIŞTIRMADAN DÖNÜŞ (sayaç 2). Borç sırası turunun mutantları bitti: 16'nın 13'ü yakalandı; yaşayan m7 ve m7c için G10 hücresi yazıldı, ikisi de yakalandı (6b107e699), m6'yı üreteç yakalıyor. Tam test 89abbb2ad sürüyor (11:21'den beri): okunan üç kırmızı D BM-255-TAM-2; iki test listesi düzeltildi, 29 / 29 (eb10bffe2). GO DÜZELTME TURU 2e24fc6b9: birim 26 / 26 ve dört gider dosyası 59 / 59; eski kodda 9 kırmızı, beklenen nedenlerle; ekran senaryosu 101 geçti (ara kopya), alacak-nedeni 38 geçti; anlık kopyada senaryo, komşu birimler, gunluk G9 (§13 yaması), cari-vade-245, pil-karti-245, ekstre-ayrinti-245 SÜRÜYOR. Stok devri denemesi: altı sınıf, 2.5.4 = birleşik kod. Diskten bitmiş kopyalar silindi (8,3 → 9,8 GB). KULLANICI (≈ 11:29): "bilanço ekranı falan vardı yapılacak hatırladığım kadarıyla bu sürümde, var değil mi?" → evet, Rapor Merkezi'nde Gelir Tablosu ve Bilanço (koddan doğrulandı); (≈ 11:52): "hazırladığın sorular müşteri bilgisinin silinmesiyle alakalı 5 soru mu?" → sekiz soru, tek iletide.
"""
yaz(p,k)
p='2.5.5-DEVAM/DURUM.md'
yaz(p,f"""# 2.5.5 — KALDIĞIM YER (ana oturum; {T} UTC 24.12.2026; her iş sınırında yenilenir, eskisi silinir)

Önce: `docs/devir/2.5.5-IS-LISTESI.md` A tablosu, C'nin AÇIK OLANLAR satırı ve en alttaki D kayıtları (BM-255-GO-TUR, BM-255-TAM-2). Kararlar orada; burada yalnız sıradaki iş.

## Süren
- Ajanlar: `fatura-1` (kod; dal claude/ajan-255-fatura-1, taban t255-fatura) · `dk-para-3` · `dk-gunluk-3`. İstem metinleri `<ad>-istem.txt`; bitince iletileri `ana-yanit/<ad>.md`.
- Tam `npm test`: 89abbb2ad = `t255-birlesim-2` (özet `/root/destek-ortam/ana-yk/para254-tmp/kapi/255-birlesim-2/ozet-255-birlesim-2.txt`). Bilinen kırmızılar: cheques-overview ve duzenleme-pencereleri (eb10bffe2'de düzeldi), devir-dz1-253 (S-255-28'i bekler).
- Gider Ödemesi turunun komşuları: `/root/destek-ortam/ana-yk/ek-tmp/go2komsu.sh` (çıktılar go2-*.txt).
- Ağaçlar (/root/destek-ortam/ana-yk): `aday-255` = eb10bffe2 (birleşim, BURADA sürülür) · `go2-255` = 2e24fc6b9 (dal claude/ajan-255-go-2-ana) · `birlesim-255`, `para1-255`, `go-255` önceki uçlar.

## Sırayla
1. `go` turu: komşular → gizli kabul (255-dalga1/go; ekran betiği yeni kurala uyarlandı) → tek bağımsız göz (`dk-go-3`) → aday-255'e birleşim → tam testte.
2. Sekiz sorunun yanıtları: S-255-28 (stok devri; devir-dz1-253 ona bağlı), S-255-20, S-255-22, geçmiş temizliği.
3. go-sunucu 7. adım (§3.13; ajana SendMessage; devredilmiş dosyada Gider Ödemesi çifti dahil) · S-255-19 (`assertNormalRoom`) · `para-2` (H1–H36) ve `para-3` (L1–L21) ajanları: ikisi de `dk-para-3` temiz çıkınca.
4. `fatura-1` bitince: kendi koşularım, gizli kabul (255-dalga1/fatura), iki bağımsız göz; sonra `fatura-2`. Birleşimde `routes/invoices.mjs` ve `hof-invoices.js` çakışması beklenir.
5. ZEMİN kalanları (release.yml'nin test işini bölmek, dolu diskin cümlesi ana-yk/z8-yedek, sürücü Z7 (7), Z4 hızı, BILANCO.md, ci.yml satırları), kb-1 / mb-1 koşuları, `kapi` işi (özel metin), `kucuk-o` (site; canlıya yalnız onayla).
6. `tablo`: gizli kabul, iki saat dilimi, hız (Gelir Tablosu ≤ 5 sn, Bilanço ≤ 7 sn, Büyük Defter ≤ 3 sn). `kucuk`: gizli kabul uyarlaması.

## Kullanıcıya
- Söylenecek: Gider Ödemesi kutusu yalnız gerektiğinde çıkar; bankadaki çek ikinci yıl devrini durduruyordu, 2.5.5'te düzelir; geçmiş provası temiz.
""")
