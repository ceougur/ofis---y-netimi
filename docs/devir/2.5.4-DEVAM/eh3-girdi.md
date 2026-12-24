# 2.5.4 EH-3 — sunucunun telefon numarası kuralı (ANA OTURUM yapar)

Eski hata (2.5.2'de de var; ana oturum üretti): toplu WhatsApp gönderimi `+53 5001 1122` gibi bir yurt dışı numarayı başka birinin Türk numarası sayar; `+47`, `+45`, `+51`, `+56` numaralarını geçersiz bulur.

## 1 Dayanak
- Plan §7a madde 6 (K1): "SABİT HAT VE YURT DIŞI NUMARA ELENMEZ (Meta karar verir)"; geçersiz = numara yok ya da uzunluk / ülke kodu tutmuyor.
- "KİME KAÇ KEZ" ilkesi DEĞİŞMEZ: yalnız numaranın okunuşu düzelir; eleme, bekletme ve yeniden deneme kuralları aynı kalır.
- Kural `tablo` (madde 23) ve `waresim` (§3.10) paketleriyle AYNIDIR.

## 2 Yer
`server/lib/whatsapp/alici.mjs` `waNumber` (`e164Of` onu kullanır). Çağıranlar: elle toplu gönderim listesi, bağlantı denemesi, otomatik gönderim kuyruğu.

## 3 Yapılacak
1. Hücredeki ilk numara bölümünde rakamlardan önce `+` ya da `00` varsa ve hemen ardından 1–9 geliyorsa ülke kodludur. 90 ile başlıyorsa bugünkü yol.
2. `+` / `00`'dan sonra TAM on hane varsa, 5 ile başlıyorsa ve ilk rakam öbeği iki hane DEĞİLSE (`+500 111 22 33`, `+5001112233`, `00500 111 22 33`) bu, 90'ı unutulmuş Türk cebidir: bugünkü sonuç kalır (905001112233). İlk öbeği iki haneyse (`+53 5001 1122`, Küba) ülke kodudur (5350011122).
3. Öbürü: toplam 8–15 hane → geçerli, rakamları olduğu gibi; değilse geçersiz ("Numara biçimi tanınmadı").
4. `+` / `00` olmayan her yazılış bugünkü sonuçla birebir (başında + olmayan 11–15 haneli yabancı numara dahil).

## 4 Kabul (`eh3/kabul.mjs`; ana yedekte)
| Yazı | Sonuç |
|---|---|
| `+53 5001 1122` | 5350011122 |
| `+47 912 34 567` · `+45 20 12 34 56` · `+51 987 654 321` · `+56 9 8765 4321` · `0047 912 34 567` | rakamları, geçerli |
| `+500 111 22 33` · `+5001112233` · `00500 111 22 33` · `+0500 111 22 33` · `+90 …` · `0090 …` · 0'lı, 0'sız, bitişik, parantezli | 905001112233 |
| `+49 1512 3456789` · `4915123456789` · `+1 (505) 123-4567` | bugünkü gibi |
| sabit hat · eksik hane · boş · `+12 345` · 16 hane | geçersiz; nedeni bugünkü gibi |
| Elle gönderim listesi ve otomatik kuyruk (sahte Meta) | `+53 …`'lü cari +5350011122'ye gider; 905350011122'ye hiçbir istek çıkmaz |

## 5 Bozulabilecekler
`+500 …` yazılmış Türk numarasını Küba'ya göndermek (yeni gerileme olurdu) · `+0500 …` · iki numaralı hücrede ikincinin `+`'sını birinciye saymak (`0500 … / +49 …`) · daha önce geçersiz diye elenen kişinin sonraki dönemde gönderilmesi (istenen) · bağlantı denemesinin yabancı numarayla da çalışması.
