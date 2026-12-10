# Birleşik düzeltme turu — K ajanı TASARIM NOTU (2.5.2)

Taban: `t252-s7-d` = c319431b4 (doğrulandı: `git log --oneline -1` → "sınama (yerel): 7. adım s7-d — çalışma dalı (ZIP + O2 testleri, belgeler) birleşti").
Yedek dalı: `claude/ajan-252-birlesik-k`. Ayrı taban kopyası (diskte): `/root/destek-ortam/birlesik-k/eski` (`git worktree add --detach … t252-s7-d`).

SÜREN KOŞU: kâhin cari + defter, yeni ağaç (3c03fec5b), UTC — başlangıç 18:47 UTC; kanıt /root/destek-ortam/birlesik-k/kanit → docs/kanit/2026-12-10/birlesik-k-kahin/

## 0. Tabanda yeniden üretim (iki TZ)

### 0 (a) S7-B1'in kırmızı alt testleri
Tabanda (ayrı kopya, `node --test test/s127-tek-kez-250.test.mjs test/banka-210-onarim.test.mjs test/t3hiz-esdegerlik-250.test.mjs`):
UTC 10 / 15 geçti, 5 başarısız, 0 iptal, 0 atlanan; İstanbul AYNI 10 / 15, 5 başarısız (kanıt `docs/kanit/2026-12-10/birlesik-k-0/birlesik-k-taban-s7b1-*.log`).
Beş kırmızının HEPSİ `party:accounts-at-lock` kaynaklı (iletiler AYNEN):
- banka-210 v2.0.26 / v2.0.25 (iki alt test): "onarımdan sonra kapıyı engelleyen sapma kalmamalı: [… {"code":"party:accounts-at-lock","name":"Kilit Günündeki Cari Bakiyeleri (Ana Defter = Cari Ekstresi)","ok":false,"count":1,"difference":5,"sample":["1 Onarım Müşterisi: defter -70 / cari ekstresi -75"] …}]" — listedeki öbür satırlar (ledger:snapshot, ledger:rule-diff, bank:event, pos:terminal, money:event) uyarı düzeyinde / kapıyı engellemeyen; kapıyı engelleyen tek satır yeni denetim.
- s127 vi: "yeni kuralla donan dönemde kural farkı yok · + [ 'party:accounts-at-lock' ] - []".
- s127 v: "Expected values to be strictly deep-equal: + [ 'party:accounts-at-lock' ] - []".
- t3hiz H3: "5 store dışı yazım: düzeltmeden önceki kodun hakemiyle farklı … + 'party:accounts-at-lock '" (sapma listesinde fazladan anahtar).
Sonuç: denetim çıkınca beşi de yeşile dönmeli (dosyalara dokunulmadan).

### 0 (b) d82 — TABANDA PROGRAM 2.5.1 İLE AYNI (BM-D82'nin öncülü tutmuyor)
Ölçüm (kâhin koşucusu, `--mutasyonsuz`, aynı koşucu `KAHIN_PROGRAM_KOKU` ile üç programa; iki TZ AYNI; kanıt `docs/kanit/2026-12-10/birlesik-k-0/d82-olcum/ozet.txt`):

| program | senaryo | SIP açık | TFP açık | P bakiye | SIR açık (iade kilit VARKEN) |
|---|---|---|---|---|---|
| s7-d (taban) | d82 aynen (P iadesi kilitsiz, kilit SONRA) | 0 | 0 | −350 | 300 |
| s7-d | kilit adımı yok (hiç kilit yok) | 0 | 0 | −350 | 0 |
| 6298aec5d (KTA-2 birleşiminden ÖNCE) | d82 aynen | **300** | 0 | −350 | 300 |
| 6298aec5d | hiç kilit yok | 0 | 0 | −350 | 0 |
| **v2.5.1** (gerçek kod) | d82 aynen | **0** | 0 | −350 | 300 |
| v2.5.1 | hiç kilit yok | 0 | 0 | −350 | 0 |

Okuma: kilitsizken yazılmış iade (P) tabanda **2.5.1 ile ve hiç kilit olmayan eşiyle AYNI** (SIP açık 0; bakiye −350 her yerde). KTA-2'den önceki 300, kilit kuralının (S-KLDK-2 = A) kilitsizken yazılmış iadeye de uygulanmasının yan ürünüydü — S-K4B3-2 = B ("kural yalnız iade kilit VARKEN yazıldıysa uygulansın (kilitsizken yazılan iade eskisi gibi …)") tam bunu kaldırdı. Kâhin hiç kilit olmayan eşte de SIP 300 bekliyor (fark `k1:fatura:SIP:acik` etiket AJAN, sınıf İNCELE — `s7d-kilitsiz.fark.json`); yani ayrışma kilitle ilgili değil, kâhinin iade belgesi / avans dağılımı kuralı ile programın (2.5.1'den beri) kapaması arasında.
Kök neden (KTA-2 birleşiminin satırı): `server/lib/obligation-queue.mjs` `returnBondGate` + `returnWrittenLocked` (3b1b39f6b, KTA-2 (a)) — işareti 0 olan (kilitsiz yazılmış) iadenin bağı `lockable: false` olur, kilit dalı (S-KLDK-2 = A) uygulanmaz; bu, kullanıcı kararının istediği davranış.
HÜKÜM: görev metnindeki (3) "2.5.1'deki gibi açık görünür (… iade belgesi 300 açık)" ölçümle tutmuyor — 2.5.1'de 0. 'Düzeltme' (SIP 300) 2.5.1'den ve kilitsiz eşinden AYRILAN yeni bir kapama kuralı olur (ders 43) → KODLANMADI; rapor 'BAŞ MİMAR KARARI GEREKİYOR' + 'KULLANICIYA SORULMALI' (öneri: program kalsın; d82'nin 3 yapım kaydı kâhin tarafı bilinen fark, kâhin bakımı 2.5.3).

### 0 (c) S-KTA2-1
Tabanda `test/kta2-d81-iade-bag-252.test.mjs` (beklentisi S-KTA2-1 = B'ye göre değişmiş hâli, ders 28 / 51) UTC 15 / 18, İstanbul 15 / 18 — 3 kırmızı, beklenen nedenle (birim: işaretsiz satış iadesinde `writeLock '2026-12-31'` geldi, `{lockable:false}` beklendi; v2.5.1 iki testi: tabanda `yeni` = KURAL `{kart:[60000,60000,0], skf:60000, skf2:0, gecikmis:0}`, beklenen 2.5.1'deki gibi `{kart:[60000,30000,30000], skf:30000, skf2:30000, gecikmis:30000}`). Yeni kodda 18 / 18 iki TZ (kanıt `birlesik-k-1/`).
Düzeltme: `returnBondGate` — işaret 1 → kural; işaret 0 → kural dışı; işaret yok + satış iadesi → kural dışı (S-KTA2-1 = B); işaret yok + alış iadesi → kilit geçmişi (karar dışı, bugünkü gibi; BİLİNEN SINIR).

### 0 (d) GİRDİ (K) — dk-s7 (b): devirli = devirsiz
Araştırma betiği `docs/kanit/2026-12-10/birlesik-k-2/devirli-iade/devirli-iade.mjs` (saat AKAR; ilk sabit saatli koşu kilit ile iadeyi aynı ana yazdığı için geçersiz sayıldı). Üç iade (kilitten önce arşive düşen faturaya — W1_S; kilitsizken yazılmış — W2_T_d81; kilit VARKEN yazılmış — W2_U_d79) × devirli / devirsiz × taban / yeni × UTC / İstanbul: dört koşunun dördünde `farkli = []` — devirli sonuç devirsizle AYNI (kart kalanı, SKF2 açık, cari bakiye, gecikmiş). Devirli dosyada arşivdeki faturaya yazılan iadede işaret `null` (D ajanının yolu); işaretsiz satış iadesi artık kural dışı olduğu için sayı devirsizle aynı çıkıyor.

## NASIL BOZULUR listesi
1. İşaretsiz satış iadesi yine kilit geçmişinden okunur (S-KTA2-1 geri döner) → birim + v2.5.1 iki testi (m2, m4).
2. İşaret 1 olan iade kural dışı kalır → kilit4b3 / 4b4 / d81 tablo (m3).
3. İşaret 0 olan iade kurala girer → d81 tablo (m1).
4. Girdi SQL'i satış iadesinin işaretini okumaz → işaretli satış iadesi kural dışı (m6).
5. Alış iadesi de kural dışı yapılır → birim (m7).
6. Denetim çıkarılırken öbür denetim satırı / önbellek anahtarı bozulur → S7-B1 üç dosya + ders 60 on dosya + Mutabakat okuyan komşular.
7. Devirli dosyada iade sayısı devirsizden ayrışır → 0 (d) araştırması.

## DERS 59 planı
Her beklenen sayı yanlış yolların her birinde farklı: ESKI_GIBI (kart [60000,30000,30000], SKF2 30000, gecikmiş 30000) ↔ KURAL (kart [60000,60000,0], SKF2 0, gecikmiş 0) — "işaretsiz satış iadesine kural" yolu (taban kodu) KURAL verir, "işaretli iadeye kural yok" yolu işaretli testte ESKI_GIBI verir; bakiye iki yolda da 60000 olduğu için tek başına ayırt edici sayılmadı. Hangi yanlış kod bu testi geçerdi: işareti hiç okumayıp yalnız `kind`e bakan kod v2.5.1 testlerini geçer ama işaretli satış iadesi testlerinde (kilit4b3 / 4b4) kırmızı (m5 / m6 öldü).
