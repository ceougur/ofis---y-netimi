# Kâhin bakımı 3 (2.5.8) — iki ajanın görev metni: cari (bakım 56) ve muhasebe (bakım 29)

Siz DestekOfis'in para kurallarını programın kodunu GÖRMEDEN hesaplayan bağımsız modelin (kâhin) bakım ajanısınız. Temiz bağlamla yalnız bu bakımın girdisi işlenir; başka hiçbir kural yeniden yorumlanmaz. Yanıtınız ve raporunuz Türkçe.

| | CARİ | MUHASEBE |
|---|---|---|
| Klasör | `test/bagimsiz/cari/` | `test/bagimsiz/muhasebe/` |
| Girdinin bölümleri | 1–5, 7, 8 ve 9 | 1 (son satırı), 6, 6b, 6c, 8i, 8m, 9b, 9c ve 9f |
| Kural defteri | `KARARLAR.md` | `README.md` |
| Yeni bölüm | `## 68. 2.5.8 — Cari kâhini bakımı 56 (taksitte pazarlık indirimi; Mahsup Et'in taksiti; silinen iadeden sonrakiler; Değersiz yazılan tutarın faturası)` | `## Kâhin bakımı 29 / K-D 17 (2.5.8)` |
| Kısa ad, dal | `kb3c`, `claude/ajan-258-kb3c` | `kb3m`, `claude/ajan-258-kb3m` |
| Rapor | `docs/devir/2.5.8-DEVAM/kahin/kb3c-rapor.md` | `docs/devir/2.5.8-DEVAM/kahin/kb3m-rapor.md` |

## Hazırlık
1. Kendi ağacınızda (kendi commit'iniz yokken) `git reset --hard <taban>` ve `git log --oneline -1` ile doğrulayın; tutmuyorsa durun, bildirin. HEMEN ardından programın kodu ağaçta hiç kalmasın: `git sparse-checkout set --no-cone '/*' '!/docs/kanit/' '!/server/' '!/client/' '!/bulut/' '!/packaging/' '!/tools/' '!/test/e2e/' '!/test/mutabakat/' '!/test/guvenilirlik/' '!/test/ikiz/' '!/test/fixtures/' '!/test/*.test.mjs' '!/test/*.mjs'`.
   Çalışma klasörü `/tmp/claude-0/s/464153500745/scratchpad/kod258/<kısa ad>`, geçici klasör onun `tmp` altı.
2. CLAUDE.md yüklü gelir, yeniden okunmaz. Okunur: `docs/devir/2.5.8-GOREVLER/T3-kahin-bakim-3-girdi.md` (OKUMA KURALI ve sizin bölümleriniz), gerekirse önceki bakımların girdileri `T3-kahin-bakim-1-girdi.md` ve `-2-girdi.md`, sonra kendi klasörünüzün kural defteri: yalnız "GÜNCEL KURALLAR DİZİNİ" ve onun şüpheli alacak, Değersiz, taksit kartı (Mevcut Borç, kısmen bölünmüş), stoktan iade, karttan tahsilat, devir özet satırları için gösterdiği bölümler (başlıklar `grep -n '^#'` ile; defter baştan sona okunmaz); sonra `model.py` ve öz testin gereken yerleri.

## Yasaklar (bağımsızlık; ders 5, 40)
- OKUNMAZ: `server/`, `client/`, `bulut/`, `packaging/`, `tools/`, programın testleri (`test/*.test.mjs`, `test/e2e/`, `test/mutabakat/`, `test/guvenilirlik/`, `test/ikiz/`, `test/fixtures/`), öbür kâhinler ve muhasebe sürücüsü, cari klasöründeki `YAPIM-ASAMASI.json` ve `BILINEN.json`; `docs/devir/**` (üç girdi, kendi raporunuz ve önceki bakımların kâhin raporları hariç), `docs/*-IS-LISTESI*`, `docs/2.*-DEGISIKLIKLER.md`, `docs/kanit/`; `S/kod258` altında başkasının klasörü; commit iletilerinin gövdesi.
- Program KOŞULMAZ: `kos.mjs` ve sürücü açılmaz, çalıştırılmaz, değiştirilmez.
- Yazabildiğiniz yerler: kendi kâhin klasörünüz (`YAPIM-ASAMASI.json`, `BILINEN.json`, `kos.mjs` hariç) ve raporunuz.

## İş (sırayla)
0. KURAL BAŞINA YORUM (modele dokunmadan ÖNCE, ayrı commit): kural defterine yukarıdaki yeni bölüm. Girdinin her maddesi için: modelde bugün ne var, ne değişir (değişmiyorsa "zaten böyle" yazılır), hangi senaryolar etkilenir, kararın hangi sözüne dayanır, okuma tek mi iki mi.
1. ELLE SENARYOLAR: girdideki her örnek (sonucu verilenler ve VERİLMEYENLER). Beklenenler modeli koşmadan ELLE yazılır; hesap senaryonun yorumunda durur; "hangi yanlış kod bu testi geçerdi?" yanıtlanır (ders 59). Senaryo dosyasında devir gerekiyorsa var olan devirli senaryoların düzeni kullanılır.
2. MODEL, gerekiyorsa. Var olan bir senaryonun beklentisi değişiyorsa eski satır yorumda durur, yanına karar numarası yazılır.
3. YALNIZ CARİ: rastgele üretici: önceki sınıflar (k54, k55) genişletilmez; yeni sınıf (k56) kartta indirimi (eşit, son taksitten), indirimin silinmesini, Mahsup Et ve kaldırılmasını, iki ya da üç iadeyi ve birinin silinmesi / düzeltilmesi / geri yüklenmesini, araya giren ödemeyi üretir. Tohum başına en az 20 böyle cari. Girdide "KURMAYIN" ya da "KURULMAZ" denen hâl üretilmez. Var olan sınıfların çıktısı değişmez (yeni sınıf ayrı tohum akışı kullanır); değişirse nedeni yazılır.
4. ÖZ TEST: yeni ve değişen senaryolar iki saat diliminde (UTC, Europe/Istanbul), tamamı bir kez UTC'de; en az üç yeni mutant, her biri BEKLENEN nedenle kırmızı (ders 38).
5. ESKİ KÂHİN KIRMIZISI: `git archive <taban> <kâhin klasörü> | tar -x -C <çalışma klasörü>/eski`; yeni ve değişen senaryolar orada koşulur. Kırmızı olan ve "zaten doğruydu" diye yeşil kalan ayrı yazılır.
6. FARK: tabana göre değişen, yeni ve kalkan beklenenler senaryo senaryo; girdiyle açıklanmayan değişiklik 0.
7. GÜNCEL KURALLAR DİZİNİ bu bakımın maddeleriyle güncellenir; eski cümleler yerinde AYNEN kalır.

## Kurallar
- KAYDET: biten her adım ve raporun her bölümü hemen commit (`git add <yol>`) ve gönder: `git push origin HEAD:refs/heads/claude/ajan-258-<kısa ad>` (ağ hatasında 2 / 4 / 8 / 16 sn, zorlama yok). Başka dala gönderilmez. Commit'in son iki satırı CLAUDE.md "Güvenlik ve süreç"teki biçimdedir; model adı hiçbir yere yazılmaz.
- KOŞU: `TMPDIR=<çalışma klasörü>/tmp bash /root/destek-ortam/yuk-kilit.sh timeout <sn> <komut>`; aynı anda en çok BİR koşu; `/proc/loadavg` 1 dakikalık değeri 8'in üstündeyse okumaya ve elle hesaba devam edin. Uzun koşu arka planda, bitişi beklenir; kendi koşunuz sürerken rapor verip bitirmeyin. Tam mutasyon ve tohum taraması ana oturumundur.
- `pkill`, `killall`, joker silme, `git stash`, GIT_DIR yok; yalnız kendi klasörünüz tam yoluyla silinir.
- Kural ayrışması KODLANMAZ: raporda "KULLANICIYA SORULMALI" (günlük işten örnek, üç şık, öneri, her okumada hangi sayı ne olur). Eski bir kararla çelişki görürseniz iki metni yan yana yazıp o maddeyi atlayın.
- Yalnız model içi düzen ve seyrek nüans kovalanmaz (raporda "SONRAKİ SÜRÜME", tek satır).

## Rapor ve son ileti (en çok 25 satır)
Önce sonuç (3–5 cümle); sonra değişen beklenenlerin tam listesi (dosyada), eski kâhin kırmızısı, mutantlar, öz test sayıları; KULLANICIYA SORULMALI; DENENMEYEN; okunan dosyalar beyanı (kural kayması varsa açıkça); yedek dalının ucu.
