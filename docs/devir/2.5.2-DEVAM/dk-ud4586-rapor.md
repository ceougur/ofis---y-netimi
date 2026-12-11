# dk-ud4586 — UD #4586 düzeltme turunun TEK dar kontrolü (TASLAK — sürüyor)

İncelenen: e8f58a955 (taban t252-ud4586-taban = 93335e958; ara b506d2bd0). Betikler ve ham çıktılar: docs/kanit/2026-12-11/dk-ud4586/.

SÜREN KOŞU: yok (11.12 ~11:40 UTC). İlk iki tur sonda: devirsiz 24 + 13 kurgu, devirli 18 kurgu × (yeni / b506 / taban), TZ=UTC.

## Ara sonuç
- Devirsiz: B, B2, B3 türü, K2, zincir kilit, kilidin ileri alınması, iki iade (iki sıra), karma (kilitsiz + kilitli) iade, 1 ve 12 taksit, peşin + kart, kilitli dönemde kısmen bağsız ödenmiş taksit, kilitten sonra kart tahsilatı (iadeden önce / sonra), geri ödemeli iade, iptal (DELETE), yeniden açılış — yeni kodda kurala uygun; Ödenen + Kalan = Toplam her yerde; Mutabakat Testi yeşil.
- Devirli: yukarıdakilerin 18 kurgusunda devirli = devirsiz (kart, taksit satırları, bakiye, gecikmiş, Alacak Yaşlandırma satırı); yeniden açılışta aynı.
- Kilit kaldırılınca (KS39 ara hâli) kart yeniden eşitlenmiyor — taban K2'de AYNI desen (önceden var sınıfı); yeni kod B2'de açığı aşan kısma genişletiyor (gecikmiş: kural düşünce 2.5.1 / kilitsiz iade 700, taban 400, yeni 100). Sınıflama sürüyor.
