<!-- mb-2 ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T17:30:55 UTC) -->

# mb-2 — Muhasebe kâhini bakımı 24 / K-D 12: BİTTİ

**Sonuç**
- §B ve §C5 kâhine işlendi. Yedek dalı `claude/ajan-255-mb-2`, ucu `35ce8e5a1`.
- Geçmiş yılların kârı / zararı kuralı (S-255-21) kâhinde zaten doğruydu. Üçüncü yıl, zarar + kâr ve sonucu 0 olan yıl artık senaryoyla tutuluyor.
- İki susma yanıtla kapandı: alış silmede bakılan ay ve Mevcut Borç kartındaki faturanın KDV payı (0).
- Fiyatı olmayan ürünün devri kararın örneğiyle kuruldu (10 × 25 = 250 TL).
- 8 yeni elle senaryo, 4 birim testi, 8 yeni mutant var. Eski 304 senaryonun hiçbir sayısı değişmedi (BEKLENMEYEN 0).
- "Bekleme" bildirimin geldiğinde mutant koşusu zaten bitmişti (17:30 UTC). Durdurulan koşu yok, bildirimden sonra yeni koşu başlatmadım.

**Kanıt** (`docs/kanit/2026-12-24/mb-2-*`)

| Koşu (UTC / Europe/Istanbul) | Çıkış | Sayı |
|---|---|---|
| Öz test (0d72756d8) | 0 / 0 | 474 / 474, atlanan 0 |
| Yeni 8 mutant × 468 test (ec3b896) | 0 / 0 | 8 / 8 öldü, iki dilimde |
| B236b (çapası taşındı) | 0 / 0 | 1 / 1 öldü, iki dilimde |
| Eski kâhin (ff0b53021) × yeni testler | 1 (beklenen) | 12 test: 6 kırmızı, 6 yeşil |

- Mutant özeti: yakalanan 9, yaşayan 0, koşulmayan 0. 525 mutantta kopuk çapa 0.
- Öz testten sonra kâhin klasöründe yalnız `README.md` ve `mutasyon.py` değişti.
- **İlk geniş mutant koşusu BAŞARISIZDI (6 / 8).** `mutasyon.py` test sınıflarını elle listeliyor; yeni sınıf listede yoktu. Eklendi (bfc4963ed) ve yeniden koşuldu.
- **Eski kâhinde kırmızı:** s236, s237, s237d ve üç birim testi. Beşinde eski kâhin susuyordu; fiyatsız ürün testinde ise susmuyordu.
- **Zaten doğruydu:** s233, s234, s234t, s235, s238 ve gider türü testi.

**KULLANICIYA SORULMALI**

Kart fiyatı hiç olmayan ürüne aynı yıl iki farklı fiyattan faturasız giriş yapıldı: 10 halı 25 TL'den, sonra 10 halı 35 TL'den. Yıl sonunda 20 halı kaç TL ile devredilir?
- (A) Ağırlıklı ortalama, 600 TL (kitap §5.1). **Öneri:** tutarı girilmiş alış maliyettir.
- (B) Son girişin fiyatı, 700 TL (S-255-28'in sözü).
- (C) Uç durum böyle kalsın (BİLİNEN SINIR).

Bu durum için senaryo kurulmadı. Model bugün A'yı veriyor, bu kanıt sayılmaz.

**BAŞ MİMAR KARARI GEREKİYOR**

Boş gider türü: girdi hem "770.90" hem "kâhin değişmez" diyor. Kâhinde türü yazılmamış gider 770'e gider; bunu "ekranda dokunulmayan tür = Diğer Giderler" diye okudum. Gerçekten boş gönderilen tür dilde yok. Sınanması istenirse dile ayrı bir "boş" değeri eklenmeli.

**DEĞİŞEN ANAHTARLAR**

Yeni senaryolar s233, s234, s234t, s235, s236, s237, s237d, s238. Kalkan 0, değişen 0 (`mb-2-fark.txt`).

**SÜRÜCÜ İÇİN**
- Yeni işlem türü, rapor ya da red kodu yok. Türü yazılmamış gider alışında `diger` gönderilir.
- Eşler:
  - s237 ↔ s237d: yalnız `devir` farkı, devir günü 05.01.2027.
  - s234 ↔ s234t: 2026 ayrıca devredilmez.
- s233, s234 ve s238 üç, s234t iki devir ister.
- s235'te U3'ün kart fiyatı boş olmalı. 05.01.2027 girişi, 20.12.2026 girişinden önce yazılır. Program girişle karta fiyat yazıyorsa ürün bu sınıftan çıkar.
- s236'da A1 ve A2'nin silinmesi reddedilir (FATURA_SIL_KDV_MAHSUPLU), A3'ünki kabul edilir. Mahsup geri alınınca A1 de silinir.

**DERS 59 ve mutantlar**

Senaryo tablosu README bakım 24'te, mutant tablosu raporda. s235, ortalama ile son girişi ayırmaz (yukarıdaki soru). Yakaladığı üç yanlış için ayrı mutant yazılmadı.

**DOĞRULANMADI**

Hiçbir sayı programla karşılaştırılmadı (iş gereği).

**DENENMEYEN**
- TAM mutasyon: kalan 516 mutant bu modelle koşulmadı. `test:kahin-defter`, `test:surucu-muhasebe` ve tohum taraması da koşulmadı (ana oturumun).
- Dilde yok: boş gönderilen gider türü, kart fiyatının günden güne değişmesi, tutarı deftere yazılmayan fiyatlı giriş.
- Kâhin susuyor:
  - iptal ayı mahsuplu fatura (bilinen sınır)
  - e-SMM'de KDV payı
  - faturanın yalnız bir kısmını almış Mevcut Borç kartı
  - fiyatsız açılış stoğu
- İkinci devirden sonra Devri Yenile / Geri Al.

**Okuma beyanı**
- Program kodu, sürücü, iş listeleri ve `BILANCO.md` açılmadı.
- Üç kural kayması var:
  - Görev metni için verilen `git -C <ana depo>` komutu ortamca reddedildi; aynı nesneleri kendi ağacımdan okudum.
  - Girdinin §A ve §C1 – §C4 bölümlerinin yalnız başlıklarını gördüm, metinlerini okumadım.
  - `test/` klasörünün dosya adlarını gördüm.

Kendi klasörüm `/root/destek-ortam/mb-2` silindi, süren işim yok.

Rapor: `/home/user/ofis---y-netimi/.claude/worktrees/agent-a824d6fc658cc20e5/docs/devir/2.5.5-DEVAM/mb-2-rapor.md`
