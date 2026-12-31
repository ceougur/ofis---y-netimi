# Ana oturumun kabul araçları (2.5.8)

Bir paket geldiğinde sırayla (BASLA.md bölüm 4). Veri kopyaları ve çıktılar yalnız ana oturumun not klasöründe durur, depoya girmez.

| Ne sorulur | Araç |
|---|---|
| Paket yalnız kendi işine mi dokunmuş, yeni testleri eski kodda beklenen nedenle kırmızı mı | `python3 -I paket-denet.py <ad>` (adımlar: fark, yeni, eski, temizle) |
| Komşu testler yeşil mi | `bash komsu.sh <kök> komsu-<ad>.txt [TZ]` |
| Kararla değişmeyen bir sayı değişti mi | `bash tara.sh <kök> <ad>` → `python3 -I tara-fark.py icerik <taban257-0.json,taban257-1.json> <ad-0.json,ad-1.json>` |
| Devirden sonra (yeni yıl ve arşiv) sayı değişti mi | `node devret.mjs <kök> <"hazir" kopyası> --hazir` → `bash tara.sh <kök> <ad> <klasör> --gun 2027-01-15` ve aynısı `--arsiv 2026` ile → `tara-fark.py icerik … --devir` |
| Yavaşladı mı | `bash sure.sh <eski kök> <yeni kök> <ad>` (özel kilit; ajanlar beklerken) |

- Taban 2.5.7'nin gerçek kodudur (KANIT KURALI 2). Her fark bir karar numarasına bağlanır; bağlanmayan fark ya hatadır ya da kullanıcıya sorulur.
- Veri: 100 binlik ölçüm verisinin şema 70'e geçmiş kopyası (`goc`); `hazir` = aynısının devre hazır hâli (taslak yok, KDV mahsupları yazılı). Sayıların yanında karşılaştırılan yanıt sayısı da yazılır (ders 62).
- Koşan `.sh` dosyası düzenlenmez (bash dosyayı parça parça okur).

## Dar kontrol metni
`python3 -I dar/metin.py <paket> <eski ağaç> <yeni ağaç> <taban commit> <uç commit>` → `dar/<paket>.md`. Soruları, örnekleri ve kullanıcının yanıtını 2.5.8-SORULAR.md'den aynen alır; ortak kurallar `dar/ORTAK.md`. Ajan yalnız bu ikisini, prensip belgesinin §3'ünü ve farkı görür.
Baş mimar yorumu varsa önce `dar/yorum-<paket>.md` yazılır. Paketler: whatsapp, devir, devir-sayi, kart-a, kart-b, kart-c, teklif (sunucu + ekran); öbürleri sırası gelince tabloya eklenir.
- `kart/` (31.12.2026): kısmen bölünmüş kartın rastgele ikiz denemesi. `fuzz-ikiz.mjs <ağaç> <tohum> <adet> [işlemler]` (K: kısmen bölünmüş, T: tamamı bölünmüş ikizi; beklenen: açık kartların Kalan toplamı = bakiye, Gecikmiş ikizinkiyle aynı) · `iz.mjs <ağaç> <K|T> "<dizi>"` tek müşteriyi adım adım yazar · `b1.mjs`, `b1-iade.mjs` bulgu 15'in sekiz düzeni.
