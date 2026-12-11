# son-mm1 — tasarım notu (MM-1 + UX-13; S-MS-1 = A)

Taban: `t252-b2` (04fa11d18). Ajan: son-mm1, yedek dalı `claude/ajan-252-son-mm1`.

## 1. Tabanda yeniden üretim ve ölçüm (iki TZ)

Komut (eski kopya `/root/destek-ortam/son-mm1/eski-b2`, `git worktree add --detach … t252-b2`):

```
TZ=<UTC|Europe/Istanbul> HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=… \
  bash /root/destek-ortam/yuk-kilit.sh node tools/kanit.mjs kos son-mm1-taban-<tz> -- \
  node --test --test-reporter=tap test/mm1-yeniden.test.mjs test/son-mm1-taban-olcum.test.mjs
```

Kanıt: `docs/kanit/2026-12-11/son-mm1-taban-{UTC,Europe-Istanbul}.{log,json,out}`; ölçüm testinin kaynağı
`docs/kanit/2026-12-11/son-mm1-taban-olcum.test.mjs.txt` (depoya test olarak girmez). İki TZ: çıkış 1, tests 4 / pass 3 /
fail 1 / cancelled 0; tek kırmızı ana oturumun yeniden üretim testindeki 'Verileriniz değişmedi' iddiası (ileti bu cümleyi
taşıyor — MM-1'in kendisi). Kimlikler normalleştirilince iki TZ'nin ölçüm satırları AYNI.

Ölçülen taban davranışı (001 ve 002 aynı):

| Soru | Tabanda |
|---|---|
| Bitir ön denetimde durunca iş | `state: stopped`, `asama: kopya`, oturum adresi yok |
| Oturuma girilen düzeltme (28.12 alış faturası) | kaybolur: eski oturum adresi 404 (`devir-renew-missing`), yeni Yenile oturumunda fatura 0, arşivde 0 |
| Çalışma klasörü (`devir-calisma/devir-…`) | durmadan sonra SİLİNİR |
| Bakım kipi | kapanır (`active: []`) |
| `devirIsi` kilidi | bırakılır (yeni Yenile hemen 200 + `oturum`) |
| Arşiv satırının `yenile` durumu | `{mumkun: true, durum: "hazir"}` |
| Durma nedenleri | 2 öğe: özet `on-denetim` ("1 neden var") + `kdv-mahsup-sonrasi-degisti` |
| Başlıktaki sayı (`nedenlerHtml` → `list.length`) | **2** — özet metni **1** der (UX-13) |
| İletinin cümleleri | özet: 'devir başlatılmadı, yedek de alınmadı', "Ön İzleme'yi yeniden başlatın", 'devri yeniden onaylayın', 'Verileriniz değişmedi.'; neden satırı: "Yıl Sonu Devri'ne dönüp Ön İzleme'yi yeniden başlatın.", 'Verileriniz değişmedi.' |
| Olağan devir (ön izleme durdurur, uygula 409) | özet nedenlerin İÇİNDE DEĞİL (`nedenler` 1 öğe) → o ekranda sayı tutarlı. Özet + nedenler birleşik dizi olağan devirde yalnız kopyada ön denetim yolunda (devir.mjs, uygulama işinin `nedenler`'i) — aynı `nedenlerHtml` ile gösterilir, aynı UX-13 hatası orada da olur |

Koddan (okunarak; değişmeyecek):

- Yenile iş parçacığı (`devir-worker.mjs` runRenewDry) oturum dosyasını (`yenile-kaynak.sqlite`) SALT OKUNUR açar; yeni yılın
  bağlantısı onu `ATTACH` ile yalnız okur. Ön denetim durdurması iş parçacığında `stop("on-denetim", {iletiler})`. Yeni kodda
  oturum dosyasının mantıksal özeti Bitir öncesi / durma sonrası testte karşılaştırılır (yazılıyorsa DUR → baş mimar).
- İş parçacığı çıktıları (`arsiv.sqlite`, `yeni-yil.sqlite`, `yenile-yeni-yil.sqlite` …) `VACUUM INTO` ile yazılır; hedef varsa
  başarısız olur → oturum açık kalırsa ikinci Bitir'den önce çıktılar temizlenmeli (taban ve oturum dosyası hariç).
- Durma kodlarının aşaması: iş parçacığı koşusu sırasında (TAKAS ÖNCESİ) — `on-denetim`, `degismez`, `yenile-denetim`,
  `disk-dolu`, `yazim-reddedildi`, `kesinti` (süre aşımı / iş parçacığı çıkışı), `RENEW_STOP` kodları (k-sonrasi, cakisma,
  tasinan-kalem, iki-yerde, fis-ters, mutabakat, sema-farki), beklenmeyen hata. TAKAS AŞAMASINDA — `renewSwap` /
  `renewSwapRoot` içinden: `takas-kesildi`, `bekleyen-hazirlik`, `kilitli-dosya` (`renewTakasKod`).

## 2. Tasarım kararları (netleştirme 1–6)

1. **Takas öncesi durma → oturum yeniden açılır** (`runRenew`): `st.takas` bayrağı takas çağrısından hemen önce kurulur. Catch'te
   `!st.takas && !st.swapped` ve taban + oturum dosyası yerindeyse: iş parçacığı çıktıları silinir (taban ve oturum dosyası
   KALIR), nedenler yazılır, canlı özeti okunur, `state = "oturum"`, `asama = "oturum"`, `finishedAt = ""`, süre TAM süreyle
   yeniden (`expiresAt` + zamanlayıcı; testte `yenileSure` kancası), bakım kipi ve `devirIsi` SÜRER (finally bunları atlar).
   Arşiv satırının `yenile.durum`'u iş `oturum` olduğu için `suruyor`a döner (mevcut `renewStatusOf`). Dosyalar yoksa (beklenmez)
   bugünkü kapanış yolu.
2. **Takas aşamasında durma**: bugünkü güvenli geri dönüş AYNEN (oturum kapanır, klasör silinir, bakım kapanır); yalnız ileti
   `takas` bağlamıyla dürüst: düzeltmeler yeni yıla aktarılamadı, canlı ve arşiv değişmedi, oturum kapandı, Devri Yenile'yi
   yeniden başlatıp düzeltmeleri yeniden girin.
3. **Bitir başında** `nedenler`, `uyarilar`, `cakisma`, `sonuc` temizlenir (önceki durma nedenleri karışmaz); `cancelRenew`
   nedenleri tek iletiyle DEĞİŞTİRİR (oturum açıkken birikmiş durma nedenleri Vazgeç / süre aşımı ekranına taşınmaz).
4. **İleti** (`iletiler.mjs`): yeni `devirYenileDurmaIletisi(kod, ayrinti)` — iş parçacığı kökenli kodlar için Yenile metni;
   ön denetim özeti (`ozet: true`) dört alanı netleştirme 3'teki gibi; neden satırları `yenileOturumundaNeden` ile yeniden
   kurulur: RESTART adımı (tam eşitlik) 'Düzeltme oturumunda Bitir'e yeniden basın' olur, 'Verileriniz değişmedi' güvencesi
   'Canlı veriniz ve arşiv değişmedi; düzeltme oturumunuz açık, girdiğiniz düzeltmeler duruyor' olur; kalan alanlar AYNEN.
   `RENEW_STOP` kodları için `devirYenileIletisi(kod, {oturumAcik: true})`; kodlar (`yenile:<key>`) değişmez. Olağan devrin
   iletileri değişmez. Hedef 'Yönetim › Yıl Sonu Devri › Düzeltme Oturumuna Dön' yerel sabit (`DEVIR_TARGETS`'a eklenmez).
5. **RESTART seçimi** (`preflight.mjs`): ön denetim iletileri `plan-worker.mjs` → `devirPreflight` içinde üretilir;
   `plan-worker.mjs` dosya sınırı DIŞINDA, bağlamı oraya iletmek mümkün değil. Bu yüzden `preflight.mjs` yalnız RESTART sabitini ve
   Yenile karşılığını dışa verir (`yenileAdimi(step)`: RESTART — noktalı hâli dahil — tam eşitse Yenile adımı, değilse adım
   AYNEN); dönüşüm Yenile durma iletisi kurulurken uygulanır. Ön denetimin koşulları / kodları / sayıları değişmez. 'Dondurma
   bitince Ön İzleme'yi yeniden başlatın' ve 'Düzeltmeden sonra Ön İzleme'yi yeniden başlatın' RESTART değildir — görev
   'YALNIZ RESTART' dediği için değişmez (raporda SONRAKİ SÜRÜME).
6. **UX-13** (`hof-devir.js` `nedenlerHtml`): özet öğe (`ozet === true` ya da kod `on-denetim`) sayılmaz, listenin üstünde
   sırasız gösterilir; başlık sayısı = gerçek neden sayısı = özet metnindeki sayı. Olağan devrin kopyada ön denetim yolu da
   aynı bileşenden geçtiği için orada da düzelir.
7. **Ekran**: iş `oturum` ve `nedenler` doluysa Yenile kartı durma ekranı: 'Devri Yenileme Durdu', açık oturum cümlesi,
   nedenler, `Düzeltme Oturumuna Dön` (Git ile aynı sınıf / yer, aynı adres), Bitir, Vazgeç, Duruma Dön.
8. **Durmadan sonra oturum açıkken yeniden başlatma**: bugünkü davranış AYNEN (işler bellekte; yeniden başlatma bekleyen
   hazırlığı geri alır) — test edilir, raporlanır.

## 3. Nasıl bozulur? (testler buradan)

- Çalışma klasörü durmada silinir (m1) → düzeltme kaybolur.
- İş `stopped` kalır (m2) → oturum adresi 404.
- Süre yeniden başlamaz (m3) → durmadan hemen sonra 'sure-doldu'.
- Yenile iletisi devrin cümlesine döner (m4) → 'Ön İzleme', 'devir başlatılmadı', yalın 'Verileriniz değişmedi'.
- Başlık özet satırını sayar (m5) → '2' / '1 neden'.
- Takas aşaması da oturumu açık bırakır (m6) → yarım takastan sonra oturum.
- İkinci Bitir: önceki koşunun çıktıları `VACUUM INTO`'yu düşürür; nedenler birikir; ikinci durmada eski neden kalır.
- Vazgeç / süre aşımı durmadan sonra: bakım kapanmaz, klasör kalır, `devirIsi` kalır.
- Oturum dosyası iş parçacığında yazılır (özet farkı).
- 002 (kök dışı şirket) yolu ayrı (`renewSwap`) — iki şirkette ayrı test.

## 4. Ders 59 — ayırt edici veri

Düzeltme: oturumda Aralık mahsubu Geri Al + 28.12 alış faturası (KDV 100,00) + yeniden mahsup. Beklenen yeni yıl açılışları
(KDV / 191 / cari) düzeltmesiz yılınkinden FARKLI çıkar (100,00 TL KDV ve tedarikçinin 600,00 TL borcu) — düzeltme kaybolursa
eşin açılışlarıyla tutmaz; düzeltme iki kez uygulanırsa (birikmiş çıktı) 200,00 / 1.200,00 olur, yine tutmaz. Beklenti
programın KENDİ devriyle (düzeltmenin devirden ÖNCE girildiği eş) üretilir (d4c3 kâhin deseni).
