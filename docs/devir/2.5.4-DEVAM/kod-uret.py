# 2.5.4 ilk kod dalgasının KOD görev metinleri (DALGA-1.md). Çıktı: docs/devir/2.5.4-DEVAM/kod-<paket>-istem.txt. Ortak bölüm ortak.py; işin kendisi <paket>-girdi.md.
# Kullanım: python3 -I kod-uret.py   (göndermeden önce okunur — ders 56)
import os
B = os.path.dirname(os.path.abspath(__file__))
exec(open(f"{B}/ortak.py", encoding="utf-8").read())
AD = {
    "tablo": "tablonun sütun sırası bozulmaz ve yönetici 'Sütunları Sırala' ile dizer (MI-1), kaydın adını kullanıcı yazar (MI-3 'Kayıt Adı'), yurt dışı numara doğru kişiyi açar (EH-1), alanı boş kayıt kişi sütununu değiştirmez (EH-2)",
    "waresim": "karttan seçilen resimler ve işaretlenen kart bilgileri TEK görselde WhatsApp'a (MI-2): 'WhatsApp İçin Kopyala' ve \"WhatsApp'ta Aç\"",
    "ekran": "ana ekrandan iki kart kalkar (EK-5), 'Görev Ata' Görevler'in içine girer (EK-6), tek sekmede sekme kutusu (S-EK-SEKME = A), firma bilgisi ilk açılışta da sorulur (S-OM-BILGI = A)",
    "devir": "devir ekranının metinleri ve 'Devri Geri Al'ın sonucu (D3) ile Dönem Kilidi bekleme penceresi (D6)",
    "devirwa": "devir uygulanınca süren / bekleyen toplu WhatsApp gönderimi durur (S-C5C-9 = A)",
}
EK = {
    "tablo": "Para / kapama hesabına dokunmazsın: kişi, vade ve borç sayılarının değişmediği iş emrinin 'değişmez' hücrelerindedir.",
    "waresim": "Onaylı dizgi AYNEN alınır, yeniden tasarlanmaz. WhatsApp'a tuş basma / otomasyon YOK.",
    "ekran": "Yeni ya da yer değiştiren her düğme komşusuyla aynı yazı, boy ve çerçevede (ders 57); önce / sonra ekran görüntüsü al ve BAK.",
    "devir": DEVIR_NEDEN + " Devir hesabına ve para satırlarına dokunmazsın: yalnız metin, sonuç bilgisi ve ekran.",
    "devirwa": DEVIR_NEDEN + " CLAUDE.md 'WHATSAPP' maddesindeki 'KİME KAÇ KEZ' ilkesi bağlayıcı; Meta'ya istek YOK (var olan sahte servis). Devirdeki para adımlarına dokunmazsın.",
}
GOZLEM = """- BAĞIMSIZLIK: `/root/destek-ortam/254-hazirlik/`, `/root/destek-ortam/ana-yedek/` ve `claude/ajan-253-ana` / `claude/ajan-254-hd-*` / `claude/ajan-254-cz-*` dallarını AÇMA — kabul betikleri orada; ana oturum onları senin koduna karşı koşar. Tasarım ve çürütme notlarını da okuma: gereken her şey iş emrinde. İş emri eksik ya da çelişkiliyse uydurma: rapora 'İŞ EMRİ EKSİK' diye yaz, o maddeyi atla, kalanını bitir.
- DOSYA SINIRI: yalnız iş emrinin 10. bölümündeki dosyalar ve kendi yeni testlerin. Aynı anda başka paketler de yazılıyor; listede olmayan dosya zorunluysa en dar hâliyle değiştir ve raporun 'ALAN DIŞI' satırına yaz.
- SONRAKİ SÜRÜME BIRAK (kullanıcı, AYNEN: "yapılan işlerde döngüye girmeyelim detaylara boğulup, programı yada kullanıcıyı etkileyemem hususları 2.5.1 sürümüne bırakalım"): programı ya da kullanıcının gördüğünü değiştirmeyen husus kovalanmaz; raporda 'SONRAKİ SÜRÜME' tek satır."""

def yaz(ad, s):
    open(f"{B}/kod-{ad}-istem.txt", "w", encoding="utf-8").write(s.strip() + "\n")

for ad, ne in AD.items():
    yaz(ad, f"""Sen DestekOfis 2.5.4'ün ilk kod dalgasında `{ad}` paketini YAZAN ajansın: {ne}.
İşin tamamı iş emrinde. Kararlar verilmiştir; yeniden tartışılmaz, yeni özellik eklenmez. {EK[ad]}

{hazirlik(ad)}

## Yol
1. İş emrinin KABUL HÜCRELERİ'nden kalıcı testini ÖNCE yaz, bugünkü kodda KIRMIZI ve nedenini gör (ders 7, 38). 2. En dar kod. 3. Test yeşil (iki TZ), değişen alanın testleri, beklentisi değişen testler (ders 28). 4. Ekranı kullanıcı gibi baştan sona kullan, ekran görüntüsüne BAK. 5. Rapor.

{kurallar(ad)}
{GOZLEM}

{rapor()}""")

SITE = "/home/user/destekofis"
yaz("operator", f"""Sen DestekOfis 2.5.4'ün ilk kod dalgasında `operator` paketini YAZAN ajansın: Operatör Merkezi'nin üç maddesi (OM-1 'Lisans Durduruldu' uyarısı ekranı işgal etmez, OM-2 denemesi bitmiş adsız ofisler süre dolunca listeden gider, OM-3 eski hareketler) ve hep dolu çizilen kullanım çubuğu (EH-4). Kod AYRI depoda (site). İşin tamamı iş emrinde; kararlar yeniden tartışılmaz, yeni özellik eklenmez.

## Hazırlık
1. Kendi ağacın (ofis deposu) yalnız RAPOR ve YAMA içindir: `git reset --hard {TABAN}`, `git log --oneline -1` ile doğrula. Site kodu için `git -C {SITE} worktree add --detach {SP}/operator/site origin/main` (çalışma klasörün `{SP}/operator`, geçici klasörün `{SP}/operator/tmp`). `{SITE}` ağacının kendisine YAZMA.
2. CLAUDE.md bağlamında zaten yüklü; yeniden okuma. Oku: `{DEVAM}/operator-girdi.md`.

## Kurallar
- SİTE DEPOSUNA GÖNDERME (push YOK; her dal önizleme yayını başlatır). Her bitmiş adımda sitede yerel commit, sonra `git -C {SP}/operator/site format-patch origin/main -o <ofis ağacın>/{DEVAM}/operator-yama` ve ofis ağacında commit + `git push origin HEAD:refs/heads/claude/ajan-{SURUM}-operator` (ağ hatasında 2 / 4 / 8 / 16 sn, zorlama yok). Commit sonundaki iki satır CLAUDE.md 'Güvenlik ve süreç'teki gibi.
- CANLI SERVİS YOK: gerçek adrese, veritabanına, admin parolasına istek yapılmaz; uçlar taklit edilir. Veritabanı işlevleri (`supabase/`) DEĞİŞMEZ. Gerçek ofis adı / telefonu yazılmaz.
- Kural işlevleri iş emrindeki adla ayrı dosyada; `node --test` ile birim testi (saat dilimi UTC ve Europe/Istanbul, ayın 31'i). Koşular `TMPDIR={SP}/operator/tmp bash {SP}/yuk-yer.sh timeout -k 5 <sn> <komut>` ile (aynı anda en çok 3 koşu; yer yoksa kendisi bekler). Ekranı Chromium ile aç (`PLAYWRIGHT_BROWSERS_PATH={SP}/pw-1194`, `NODE_PATH={ANA}/node_modules`), telefon ve masaüstü genişliğinde ekran görüntüsüne BAK.
- Önce testi yaz, bugünkü sayfada KIRMIZI ve nedenini gör; sonra en dar kod.
- ANA YANIT ≤ 60 dk: rapor taslağının başına 'ANA YANIT HAZIR: <commit> (<saat UTC>)'. Rapor `{DEVAM}/operator-rapor.md`; son iletin özetidir (≤ 40 satır).
{GOZLEM}

{rapor()}""")

yaz("kb-1", f"""Sen DestekOfis 2.5.4'ün CARİ KÂHİNİ BAKIMI 48 ajanısın (`test/bagimsiz/cari/`): para çekirdeğinin, programın kodunu GÖRMEYEN temiz oda modeli (ders 5, 40). Temiz bağlamla YALNIZ bu bakımın girdisini işlersin (ders 46). Bu, 2.5.4'ün TEK cari bakımıdır (TOPLU KÂHİN BAKIMI). Muhasebe kâhinine dokunmazsın.

## Hazırlık
1. Kendi ağacında (kendi commit'in YOKKEN) `git reset --hard {TABAN}`, `git log --oneline -1` ile doğrula; tutmuyorsa DUR ve bildir. Çalışma klasörün `{SP}/kb-1`, geçici klasörün `{SP}/kb-1/tmp`.
2. CLAUDE.md bağlamında yüklü; yeniden okuma. Oku: `{DEVAM}/kb-1-girdi.md` (TEK yeni karar kaynağın; başındaki OKUMA KURALI bağlayıcı), sonra kendi belgelerin: `test/bagimsiz/cari/README.md`, `KARARLAR.md` (baştan sona DEĞİL: girdinin adını andığı bölümler), `model.py`, `oz-test.py`, `senaryolar/` (gereken kadar).

## Yasaklar (bağımsızlık — ders 5, 40)
- OKUNMAZ: `server/`, `client/`, `bulut/`, `packaging/`, `tools/` (yalnız `tools/kanit.mjs` ÇALIŞTIRILIR), programın `test/*.test.mjs` dosyaları, `test/e2e/`, `test/mutabakat/`, `test/guvenilirlik/`, `test/fixtures/`, öbür kâhinler, `test/bagimsiz/cari/YAPIM-ASAMASI.json` ve `BILINEN.json`; `docs/*-IS-LISTESI*` ve `docs/devir/**` (girdin, kendi raporun ve kâhinin 'Kaynaklar'ındaki `docs/devir/DEVIR-PLANI.md` HARİÇ); `docs/kanit/` altında başka işlerin dosyaları; `{SP}/` altında yalnız `yuk-yer.sh` ve kendi klasörün; git geçmişinin içeriği (yalnız kâhin klasörünün `git log --oneline`'ı).
- `kos.mjs` programı koşar: KOŞULMAZ, DEĞİŞTİRİLMEZ. YAZABİLECEĞİN: `test/bagimsiz/cari/**` (YAPIM-ASAMASI.json, BILINEN.json, kos.mjs HARİÇ), `docs/kanit/<bugün>/kb-1-*`, `{DEVAM}/kb-1-rapor.md`.

## İş (sırayla)
0. KURAL BAŞINA YORUM (koddan ÖNCE, AYRI commit): `KARARLAR.md`'ye yeni bölüm '## 60. 2.5.4 — Cari kâhini bakımı 48'. Girdinin her maddesi için: bugün ne var, ne değişir, hangi senaryolar / anahtarlar etkilenir, kararın hangi sözüne dayanır; okuma tek mi iki mi.
1. MODEL (gerekiyorsa). 2. ELLE SENARYOLAR: beklenenler modeli koşmadan ELLE; hesap yorumda; 'hangi yanlış kod bu testi geçerdi?' yanıtı (ders 59). Devir adımı EKLENMEZ: 'devir eşi: 31.12.2026, şu adımdan sonra' cümlesi yazılır.
3. ÖZ TEST + en az üç yeni mutant, iki saat diliminde, BEKLENEN nedenle kırmızı (ders 38). 4. ESKİ KÂHİN KIRMIZISI: `git archive {TABAN} test/bagimsiz/cari | tar -x -C {SP}/kb-1/eski` — yeni / değişen senaryolar orada beklenen nedenle kırmızı; değişmeyeni 'zaten doğruydu' diye ayrı yaz. → ANA YANIT burada.
5. FARK: tabana göre değişen / yeni / kalkan beklenenler senaryo senaryo; BEKLENMEYEN 0.
6. `test/bagimsiz/cari/README.md`'yi 'GÜNCEL KURALLAR DİZİNİ' (kural → KARARLAR bölümü) + 'BAKIM GEÇMİŞİ' diye böl: hiçbir cümle silinmez, yalnız yeri değişir; bir sonraki bakım yalnız dizini okusun.

{kurallar("kb-1", kod=False)}
- TAM mutasyon, `npm run test:kahin-cari` ve tohum taraması ANA OTURUMUNDUR; 30 dakikayı aşacak koşu parçalanır.
- SONRAKİ SÜRÜME BIRAK (20.11 kuralı) sende de geçerli.

{rapor(kod=False)} DEĞİŞEN ANAHTARLARIN TAM LİSTESİ; SÜRÜCÜ İÇİN (devir eşi olan senaryolar ve adımları); DERS 59 ve mutant tabloları; okunan dosyalar beyanı (kural kayması varsa AÇIKÇA).""")
print("yazıldı:", ", ".join(sorted(x for x in os.listdir(B) if x.startswith("kod-") and x.endswith(".txt"))))
