import os
T=os.environ['T']
R='/home/user/ofis---y-netimi/docs/devir/'
def oku(p): return open(R+p,encoding='utf-8').read()
def yaz(p,s): open(R+p,'w',encoding='utf-8').write(s)
def degis(s,a,b):
    assert s.count(a)==1,(s.count(a),a[:80]); return s.replace(a,b)
def satira(s,bas,ek):
    L=s.split('\n'); i=[n for n,x in enumerate(L) if x.startswith(bas)]; assert len(i)==1,(bas,len(i))
    x=L[i[0]].rstrip(); assert x.endswith('|'); L[i[0]]=x[:-1].rstrip()+' '+ek+' |'; return '\n'.join(L)
p='2.5.5-IS-LISTESI.md'; s=oku(p)
s=satira(s,'| para |',f"· **DÜZELTME TURU BİTTİ** = 898c9edbb (dal claude/ajan-255-para-1-ana; {T} UTC; D BM-255-PARA1-DUZELTME); günlük işin düzeltmeleriyle BİRLEŞTİ = 89abbb2ad = `t255-birlesim-2`; tam `npm test` ve yeni bağımsız göz `dk-para-3` sürüyor; sıradaki: go-sunucu 7. adım, `para-2`, `para-3`")
s=satira(s,'| gunluk |',f"· `dk-gunluk-2` BİTTİ (10:41): 1 YÜKSEK, 4 ORTA → beşi de ANA OTURUMDA düzeltildi = 883c0d422 (D BM-255-GUNLUK-GOZ-2; döngü freninde bu ailenin İKİNCİ ve son turu); yeni bağımsız göz `dk-gunluk-3` {T} UTC'den beri")
s=s.rstrip('\n')+f'''

- BM-255-PARA1-DUZELTME (BAŞ MİMAR KARARLARI, {T} UTC 24.12.2026; S-255-10: ana oturumda; kod 898c9edbb): iki gözün bulguları (D BM-255-PARA-GOZ-DEVIR ve `ana-yanit/dk-para-sira.md`) TEK turda kapandı. (1) Kilit anı İLK devrin yazıldığı andır; Devri Yenile onu değiştirmez. (2) Yeni yılda zaten iptal edilmiş iade, düzeltme oturumunun kopyasında stok / kasa / banka sorusu sorulmadan iptal edilir; başka bir ret varsa kendi cümlesiyle söylenir. (3) O iptalle büyüyen taksit kartı yeni yıla BÜTÜN olarak taşınır; kart yeni yılda elle değiştiyse yeni yıldaki hâli kalır, ikisinde birden değiştiyse durur. (4) İadenin kapattığı taksitlerin kaydı, kart sonradan değişmişse yenilenmez. (5) 'Hangi taksit' sorusu (düğme, öneri, ret) devrin geçmişiyle yanıtlanır. (6) Açık Faturalar: Aralık iadesi ve iki satışın kalanı ikizdeki gibi; taksitli faturanın iadesinden artan avans satır OLMAZ (KS41-1 = B ile aynı kural, tek yerden); geçen yıl satış ↔ alış netleşmesi olan caride devrettiği net açık (S-K4B2-4 = A yerinde). (7) Bozuk geçmiş satırı yalnız kendi carisini etkiler, Mutabakat Testi adını yazar. (8) Taksit seçilerek yazılan ocak tahsilatı da geçmişi okutur. ÇELİŞKİ DENETİMİ: S-KD3-3, S-K4B2-4, S-T4-1-K, KS41-1 / KS42-2, S-YEN-1, S-255-8 okundu; aykırı karar yok.
  KANIT: `devir-goz-255` 12 / 12 (eski kodda 7 kırmızı, beklenen nedenlerle); rastgele ikiz 8 tohum, 500 cari, fark 0; bağımsız gözün kendi üreteci (8 tohum): 43 fark kapandı, yeni 0, değeri değişen 0; komşular 293 + 129 + 529 + 720 (beş kırmızı paketin ilk kodundandı, kural eski hâline getirildi, 108 / 108). Beklentisi değişen iki test D BM-255-PARA1-BEKLENTI'dedir. Kalan: `para-3` L21 (iadenin küçülttüğü Mevcut Borç kartı), `para-2` H34–H36 (ikinci yıl).

- BM-255-GUNLUK-GOZ-2 (BAŞ MİMAR KARARLARI, {T} UTC 24.12.2026; kod 883c0d422): `dk-gunluk-2`nin beş bulgusu yeniden üretildi ve düzeltildi. (B1, YÜKSEK) aynı ürün birden çok kalemdeyse kartın Alış Fiyatı'nı FİYATLI olan son kalem yazar (kart 100, tek alışta 10 × 150 + 1 bedelsiz → 150). (B2) 'Aynı Kayıt İki Yerde Değişti' durağında oturumdaki fiyat devirdeki hâline geri alınınca Devri Yenile biter, yeni yılın fiyatı kalır. (B3) 2.5.4'te iki kalemle yazılmış alışlı üründe silinen giriş geri yüklenince fiyatı döner (335, değer 9.380). (B4) merkeze gidemeyen not ancak kutuda hâlâ o yazı varsa ve merkezdeki not değişmediyse yeniden gönderilir; değiştiyse kullanıcıya söylenir; 'kaydedildi' bildirimi yalnız not merkeze ULAŞINCA çıkar (önceden kesikken de yeşil yazıyordu, iki bildirim üst üste biniyordu). (B5) tamamı ciro edilen evrakla ödenen alış taslağının vadesi belge günüdür; dövizli taslakta karşılaştırma TL iledir (aynı satırda ana oturumun bulduğu ek hata). Yaşayan iki mutantın testleri eklendi (m5, m9). ÇELİŞKİ DENETİMİ: S-255-18 = A, S-D4B1-1 = A, S-YEN-1, DEVİR NEDEN DURDU, DOKUNMADAN KAYDET okundu; aykırı karar yok.
  KANIT: `alis-fiyati-255` 11 / 11, eski kodda üç yeni hücre beklenen nedenle kırmızı; `senaryo-kucuk-255` F5 23 / 23 (eski kodda 3 kırmızı), `senaryo-gunluk-255` G10 yeşil (eski kodda 2 kırmızı; tek kalan G9-1 bilinen); komşular 274 + 237. HIZ: 200 alışı birden silmek 2.5.4'te 3,3 sn, bu kodda 3,4 sn (test kipinin ikinci denetimi hariç): yavaşlama yok.

- BM-255-BIRLESIM-2 ({T} UTC 24.12.2026): 89abbb2ad = `t255-birlesim-2` (dal claude/ajan-255-birlesim-ana): t255-fatura + günlük işin ikinci turu + borç sırası. Üç dosyada çakışma, ikisi iki tarafın eklemesi, biri birleşim hatası (eksik içe aktarma; iki ebeveynin adlarını karşılaştıran denetimle yakalandı, sonraki birleşimlerde de koşulur). Paketlerin birleşik denemeleri 413 / 413. Tam `npm test` (döngü freni) bu ağaçta sürüyor.
'''
yaz(p,s)
p='2.5.5-IS-LISTESI-KAYIT.md'; s=oku(p).rstrip('\n')
s+=f'''

- {T} UTC 24.12 — SIKIŞTIRMA borç sırası turu bitmeden geldi (10:35); dönüşte sayaç 1, zorunlu okuma yok. Tur bitti (D BM-255-PARA1-DUZELTME). Tur içinde iki kez kendi düzeltmem geri dönüp düzeltildi: Açık Faturalar'ın ilk çözümü ikinci yılda taksitli faturanın avansını iade satırı yazıyordu (küçük örnek D1, D7–D9), ikinci çözümü geçen yıl netleşen alışın yeni yıl payını saymıyordu (rastgele ikiz tohum 2). Tohum 8'deki tek fark `para-3` sınıfı (kart yazımı), istisnaya alındı.
- {T} UTC 24.12 — GÜNLÜK İŞİN ikinci turu bitti (D BM-255-GUNLUK-GOZ-2). Süren: tam test (`para254-tmp/kapi/255-birlesim-2`), `fatura-1` (kod), `dk-para-3` ve `dk-gunluk-3` (bağımsız göz). Bozuk kod denemesi (`p1dene/mutant.py`): ilk sekizde altı yakalandı; m6'yı (netleşmeyi tek yönde sayan) rastgele ikiz yakalar, m7 (netleşen carinin iadesini silen) için hücre eklenecek.
'''
yaz(p,s)
yaz('2.5.5-DEVAM/DURUM.md',f'''# 2.5.5 — KALDIĞIM YER (ana oturum; {T} UTC 24.12.2026; her iş sınırında yenilenir, eskisi silinir)

Önce: `docs/devir/2.5.5-IS-LISTESI.md` A tablosu ve en alttaki D kayıtları (BM-255-PARA1-DUZELTME, BM-255-GUNLUK-GOZ-2, BM-255-BIRLESIM-2). Kararlar orada; burada yalnız sıradaki iş.

KULLANICI İSTEĞİ (10:19 UTC 24.12, AYNEN: "bu turu bitirince sıkıştırma hazırlığı yap"): YAPILDI ({T} UTC): borç sırası turu bitti, kod ve belgeler gönderildi.

## Süren
- Ajanlar: `fatura-1` (kod; dal claude/ajan-255-fatura-1, taban t255-fatura) · `dk-para-3` (borç sırası düzeltmelerinin bağımsız kontrolü) · `dk-gunluk-3` (günlük işin ikinci turu). İstem metinleri `<ad>-istem.txt`; bitince iletileri `ana-yanit/<ad>.md`.
- Tam `npm test`: 89abbb2ad = `t255-birlesim-2` (özet `/root/destek-ortam/ana-yk/para254-tmp/kapi/255-birlesim-2/ozet-255-birlesim-2.txt`). Bilinen kırmızı YOK.
- Ağaçlar (/root/destek-ortam/ana-yk): `aday-255` = 89abbb2ad (birleşim, BURADA sürülür) · `birlesim-255` = 883c0d422 · `para1-255` = 898c9edbb · `go-255` = 3b2a12b9a · `g6wt` (eski kod f3391ed58, silinebilir).

## Sırayla
1. Mutant m7 için hücre (`devir-goz-255`: geçen yıl netleşmesi olan caride parası alınmış satışın iadesi satır olarak durur).
2. `go` düzeltme turu (yeni ağaç: aday-255'ten): dk-go-ekran B1–B9 (`ana-yanit/dk-go-ekran.md`) + dk-go-hesap'ın notu + F8, A1 + altı karar + iki beklenti (supheli-degersiz-m2t5-251, odeme-hatirlatma-254) + kutunun görünürlüğü (D BM-255-GO-GOZ-EKRAN) + hof-accounts.js §13 yaması (G9-1). Sonra tek bağımsız göz.
3. go-sunucu 7. adım (§3.13: devrin geçmişi × gider karşılığı; ajana SendMessage) · S-255-19 (`assertNormalRoom`) · `para-2` (H1–H36) ve `para-3` (L1–L21) ajanları: ikisi de `dk-para-3` temiz çıkınca.
4. `fatura-1` bitince: kendi koşularım, gizli kabul (255-dalga1/fatura), iki bağımsız göz; sonra `fatura-2` ajanı. Aday-255'e birleşim: `routes/invoices.mjs` ve `hof-invoices.js`te çakışma beklenir.
5. ZEMİN kalanları (release.yml'nin test işini bölmek, dolu diskin cümlesi ana-yk/z8-yedek, sürücü Z7 (7), Z4 hızı, BILANCO.md), kb-1 / mb-1 koşuları, `kapi` işi (özel metin), `kucuk-o` (site; canlıya yalnız onayla).
6. `tablo`: kendi koşularım (gizli kabul, iki saat dilimi, hız: Gelir Tablosu ≤ 5 sn, Bilanço ≤ 7 sn, Büyük Defter ≤ 3 sn). `kucuk`: gizli kabul uyarlaması.

## Kullanıcıya
- Sorulacak: S-255-20 ve S-255-22 (örnekleri önce programda denenir), geçmiş temizliğinin beş sorusu (özel not).
- Söylenecek: Gider Ödemesi kutusu yalnız gerektiğinde çıkar; küçük işlerin ve günlük işin son düzeltmeleri ana oturumda yapıldı; bankadaki çek ikinci yıl devrini durduruyordu, 2.5.5'te düzelir; geçmiş provası temiz.
''')
p='2.5.2-DEVAM/ortam/etiket-defteri.txt'; s=oku(p).rstrip('\n')
s+='''
# t255-birlesim-2: t255-fatura + günlük işin ikinci düzeltme turu (883c0d422) + borç sırası düzeltme turu (898c9edbb); dal claude/ajan-255-birlesim-ana — dk-para-3, dk-gunluk-3 ve go düzeltme turu buradan
t255-birlesim-2 89abbb2ad
'''
yaz(p,s)
print('tamam')
