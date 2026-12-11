#!/usr/bin/env python3
# 2.5.2 PG — Gider Ödemesi (Karşılığını da Yaz) PLAN ajanı görev metni (yalnız belge; kod YOK). Kullanıcı istek / onay metinleri AYNEN çekilir.
# Ana oturum, 02.12.2026. Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/pg-uret.py
ANA = '/home/user/ofis---y-netimi'
exec(open(ANA + '/docs/devir/2.5.2-DEVAM/ortak.py', encoding='utf-8').read())
AK = open(ANA + '/docs/devir/SONRAKI-SURUM-AKTARIM.md', encoding='utf-8').read()
IS = open(ANA + '/docs/2.5.1-IS-LISTESI.md', encoding='utf-8').read()

def satir(anahtar, metin):
    i = metin.find(anahtar); assert i >= 0, anahtar
    assert metin.find(anahtar, i + 1) < 0, 'tekil değil: ' + anahtar
    b = metin.rfind('\n', 0, i) + 1; e = metin.find('\n', i)
    return metin[b:e].strip()

ISTEK = satir('(28.11 18:50 UTC; KULLANICI İSTEĞİ — SONRAKİ SÜRÜM', IS)
YER = satir('(28.11 19:03 UTC; Gider Ödemesi YERİ', IS)
GOZLEM = satir('(28.11 18:27 UTC; KULLANICI GÖZLEMİ', IS)
ONAY = satir('**KULLANICI İSTEĞİ — Gider Ödemesi (Karşılığını da Yaz)**', AK)

TABAN = 't252-pg-taban'
PG = f"""Sen DestekOfis projesinde 2.5.2'nin GİDER ÖDEMESİ PLAN ajanısın (PG; YALNIZ BELGE — ürün kodu, test, göç YAZILMAZ; eforun high). Konu: kullanıcının istediği 'Gider Ödemesi (Karşılığını da Yaz)' seçeneğinin koda karşı planı ve para / defter kurallarının kullanıcıya sorulacak hâle getirilmesi (ders 43, 45). Temiz bağlamla yalnız aşağıdaki işler (ders 46).

{hazirlik(kod=False, taban=TABAN, taban_ne="çalışma dalı; ana oturum ajanı başlatırken koyar")}
3. Sonra oku: `docs/erp/MUHASEBELESTIRME-KURAL-KITABI.md` (cari / kasa / banka / Alacak Yaz / gider bölümleri), `docs/erp/MALI-MUSAVIR-AJANI.md` (yalnız ne zaman devreye girdiği), `docs/devir/C5C-ILKE-TASLAK.md` (Ödeme Hatırlatma ilkesi — verilen avans kalemiyle ilişkisi). KOD (yalnız OKU): cari hareketleri ve ödeme rotaları, `server/lib/general-ledger.mjs` (Alacak Yaz 770.90, kasa / banka çıkışı), tek borç sırası (`server/lib/obligation-queue.mjs`, `obligation-input.mjs` — verilen avansın 'Tahsil Edilecek Borç' kalemi olması, S91 / S96), Vade Takip / Bildirimler, Banka '+ Diğer İşlem → Diğer Gider' ve '+ Planlı İşlem', Hizmet ve Gider Alışı faturasının gider türü / hesap seçimi, istemcide cari kartının '− Ödeme' penceresi.

## Kullanıcı isteği, yeri, onayı ve gözlemi (AYNEN)
{ISTEK}
{YER}
{ONAY}
{GOZLEM}

## İşler (yalnız belge: `{DEVAM}/pg-tasarim.md` + rapor)
1. YOLLAR TABLOSU (koddan; tahminle değil `git grep` taramasıyla — ders 10): cariye ÖDEME yapılan her yol (cari kartı '− Ödeme' her ödeme yoluyla: Nakit / Havale-EFT / Kredi Kartı / Çek-Senet; Banka'dan cari ödemesi; Kasa'dan; toplu / Excel yolları; telefon (mobil) yazma yolu; düzenleme ve silme; Silinenler'den geri alma; devir) — her biri için dosya / rota / istemci, bugün deftere ne yazıldığı (hesap, yön), tek borç sırasında hangi kalemin oluştuğu, Vade Takip / zil / Bildirimler / WhatsApp hatırlatmasında nasıl göründüğü.
2. BUGÜNKÜ DAVRANIŞIN ÖLÇÜMÜ: borcu olmayan cariye ödeme → gecikmiş 'Tahsil Edilecek Borç' (kullanıcının gözlemi) — yolların her biri için gerçekten oluşup oluşmadığı (programı test verisiyle AYRI bir kopyada çalıştırıp API'den okuyabilirsin; müşteri verisi YOK; ürün koduna dokunma).
3. TASARIM (onaylanan yedi maddenin koda karşı uygulanışı): (2) görünürlük kuralı (açık borç kalemi yoksa / tutar aşıyorsa aşan kısım — kısmi bölünmenin defter ve ekstre görünümü); (3) cari başına hatırlanma (nerede saklanır; göç gerekir mi — gerekirse numarayı ana oturum verir, sen yalnız gereksinimi yaz); (4) TEK İŞLEM: ödeme silinince / düzenlenince / Silinenler'den geri alınınca karşılık birlikte; bağsız kayıt kalmaz (anayasa); (5) Gider Türü seçimi ve hesabı; (6) maaş / kira stopajı bu kutunun işi değil — kılavuz notu; (7) eski açıkta kalan ödemeler için toplu 'Karşılığını Yaz' (Vade Takip'teki verilen avans satırından) — tarih, defter, kilitli dönem davranışı. Ayrıca: Dönem Kilidi ve devirle etkileşim (kilitli döneme karşılık yazılamaz → ne olur), Değersiz / Şüpheli Alacak'lı caride davranış, KDV (faturasız; KDV yok), cari ekstresinde / PDF / Excel'de / WhatsApp ekstresinde satırların görünüşü, yazım düzeni adları.
4. KARŞILIKSIZ ÖDEME ÖNERİLERİ (a) / (b) / (c) (yukarıdaki gözlem): Gider Ödemesi kutusuyla birlikte hangisi gerekir — öneri + gerekçe; (b) etiket değişirse kâhin / test / WhatsApp metni etkisi (koddan liste).
5. KULLANICIYA SORULMALI (numaralı, her biri iki seçenek + öneri + her seçenekte bakiye / defter / Vade Takip sayısının ne olacağı örnekle; uç durumsa üçüncü seçenek 'Uç durum böyle kalsın'): en az — Gider Türü → hesap tablosu (programda zaten olan gider türü listesi / hesapları koddan tablo; 'tanınmayan tür 770.90'); aşan kısmın bölünmesi; Çek / Senetle ödemede kutunun davranışı; toplu 'Karşılığını Yaz'ın karşılık tarihi (ödeme tarihi mi, bugün mü) ve kilitli dönem; karşılıksız ödeme (a) / (b) / (c). Yaygın programlarda nasıl yapıldığı ANCAK belgesi okunmuşsa yazılır (REFERANS PROGRAMLAR kuralı).
6. KÂHİN BAKIMINA GİRDİ: cari kâhini ve muhasebe kâhini için kural metinleri (kodu görmeyen ajana verilecek dil — program dosya adı YOK, ders 5), WhatsApp kâhinine etkisi (varsa).
7. KOD TURU PAKETLEMESİ: hangi dosyalar, tek borç sırası dosyalarına dokunur mu (dokunuyorsa TEK BORÇ SIRASI ZİNCİRİ'yle sırası — D4a TUR 2 / Ödeme Hatırlatma kod turuyla çakışma), ekran senaryosu listesi, hız bütçesi (ders 47, 53), mali müşavir A / S gereksinimi.
8. KILAVUZ hap bilgisi taslağı ('faturasız gider ödemesi (kira vb.) nasıl girilir' — iki doğru yol + yeni kutu).

## Kabul
Yollar tablosu `git grep` çıktısıyla gerekçeli; her soru öneriyle ve sayı örnekli; tasarımda 'bağsız kayıt kalmaz' her yol için gösterilmiş; kâhin girdisinde program dosya / alan adı YOK.
{KURALLAR_KULLANICI}
{kurallar('pg', kod=False, taban=TABAN)}
{rapor(kod=False)}
"""
open(ANA + '/docs/devir/2.5.2-DEVAM/pg-istem.txt', 'w', encoding='utf-8').write(PG)
print(len(PG))
