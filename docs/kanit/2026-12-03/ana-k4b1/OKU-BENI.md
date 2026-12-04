# KİLİT TUR 4b-1 — ana oturumun yeniden koşusu (AKIŞ; ders 16: ajan raporu kanıt değil)

- Yeni kod: `t252-k4b1-uc` (273454fe4) · eski kod: `t252-k4b1-taban` (ff173dc6d) — ikisi ayrı `git worktree` kopyasında (/dev/shm, etiketten yeniden kurulur).
- Betik: `betik/kosb.sh.txt` (parçalar T / TE / KM / E / EE / EK / MT / MR, iki saat dilimi); EE parçası `betik/kosb-ek.sh.txt` ile yeniden koşuldu
  (ilk EE-U koşusunda eski kopyada yardımcı veri dosyası yoktu → ERR_MODULE_NOT_FOUND; GEÇERSİZ diye ADIMLAR'da yazılı).
- Sonuçlar `ADIMLAR.txt` (her parçanın `tools/kanit.mjs kos` satırı); ham çıktılar `konsol/`, kanıt aracı kayıtları `kanit-araci/`.
- Ekran yürüyüşü: `EKRAN-YURUYUSU.md` (görüntüler `ekran-yeni-U/` — ana oturum baktı; mantık boşluğu yok).
- Hız: `olcum/hiz-1.txt` (ABBA; her koşu taze kopya; 100 bin temiz veri + 2.5.1'in gerçek koduyla üretilmiş bir / iki fişli veri; her koşunun başında 1 dk yük < 2 — geçerli).
  Medyanlar (eski / yeni, ms): 100 bin kilit kartı 2,6–2,6 / 2,7–1,6, Kural Farkı ön izleme 2,4–2,5 / 2,3–1,5; bir fiş kart 2,5–2,0 / 2,2–2,1, ön izleme 5,8–4,4 / 4,6–4,9,
  ret 3,0–2,7 / 3,1–2,5; iki fiş kart 1,7–1,9 / 2,3–2,7, ön izleme 3,7–3,9 / 4,8–6,8, ret 2,0–2,2 / 2,6–3,3. Hüküm: 100 bin veride fark yok; iki fişli küçük
  veride yeni kod 1–3 ms fazla (adım planının hesabı; mutlak süre birkaç ms) — kötüleşme sayılmadı (iş listesi D BM-K4B1-2).
