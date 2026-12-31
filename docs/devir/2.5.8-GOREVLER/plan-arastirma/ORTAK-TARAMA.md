# 2.5.8 eksik taraması — ortak yönerge (31.12.2026)

Kullanıcı (AYNEN): "İş listesinde eksik olmadığını tüm işin planlandığını teyit et". Amaç: eski listelerde açık kalmış, sonraki sürüme bırakılmış ya da "bilinen sınır" diye yazılmış HER kalemi bulup 2.5.8'in iş listesiyle karşılaştırmak.
Yalnız OKUMA: depoya, dala, ürün koduna dokunulmaz; commit / push yok. Yazdığınız dosyalar yalnız `/tmp/claude-0/s/464153500745/scratchpad/plan258/tarama/` içindedir.

Karşılaştırılacak liste: `docs/devir/2.5.8-IS-LISTESI.md` (işler 1–21, TEST DÜZENİ, YAPILMAYAN TESTLER). Zincir: 2.5.4 listesi B.2 → 2.5.5 listesi B → 2.5.6 listesi §4 (TAM LİSTE) → 2.5.7 listesi → 2.5.8 listesi. Bir kalem sonraki listelerin
birinde kapandıysa kapanmış sayılır; ama "kapandı" sözü kanıt değildir: nerede kapandığını (karar numarası + dosya:satır, test dosyası ya da kod satırı) gösterin.

Her kalem için bir satır:
- kaynak (dosya:satır) · kalem (günlük işten, en çok 200 karakter) · tür (sayı / ekran / ileti / yetki / hız / test / belge / dış servis / kural) · sayı yanlışı mı (evet / hayır)
- işaret, yalnız şu beşten biri:
  - `N. iş` (2.5.8 listesindeki numara) 
  - `DIŞARIDA: <karar no ya da kullanıcı sözü> (dosya:satır)` — kullanıcı kararıyla ya da kuralla yapılmayan
  - `KAPANDI: <kanıt>`
  - `YENİ ADAY` — açık, 2.5.8 listesinde yok, dışarıda olduğuna dair karar da yok
  - `BELİRSİZ: <neye bakılmalı>`
Kurallar:
- Kullanıcı kararı olmayan bir "bilinen sınır" karar sayılmaz: sayı yanlışıysa YENİ ADAY'dır (SAYI KURALI), yalnız görünüm / uç durumsa yine YENİ ADAY yazılır, "düşük" diye not edilir. "2.5.3 ve öncesiyle / 2.5.4 ile devredilmiş dosya" bulguları
  DEVİR BİLGİSİ kararıyla dışarıdadır (CLAUDE.md).
- Aynı kalem birden çok yerde geçiyorsa tek satır, bütün kaynakları yazılır.
- Uzun satırlı belgelerde düzenli ifadeli grep takılabilir: python ile satır satır okuyun. Belgeleri atlayarak değil, bölüm bölüm okuyun; okumadığınız bölümü "OKUNMADI" diye yazın.
- Kod okuyarak "bugün hâlâ var mı" sorusunu yanıtlayabildiğiniz kalemde yanıtlayın (dosya:satır); koşmanız gerekirse tek node süreciyle küçük betik serbesttir (kendi klasörünüzde; `HUKUK_LICENSE_URL=http://127.0.0.1:9`).
Çıktı: `<ad>.md` (bütün satırlar, kapananlar dahil) + istenen biçimde özet (yalnız kapanmamış ve dışarıda olmayanlar tek tek; kapanan ve dışarıda olanların sayısı).
