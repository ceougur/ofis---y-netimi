# 2.5.4 İKİNCİ kod dalgasının görev metinleri (22.12.2026; kullanıcı: "İlk 4 maddeyi ajanlara yaptırmaya başlamak için beklediğimiz bir husus mu var?" — D BM-254-DORT-IS).
# Çıktı: docs/devir/2.5.4-DEVAM/kod-<ad>-istem.txt ve hd-oh-istem.txt. Ortak bölüm ortak.py; işin kendisi <ad>-girdi.md. Kullanım: python3 -I dalga2-uret.py [ad …] (göndermeden önce okunur — ders 56)
import os, sys
B = os.path.dirname(os.path.abspath(__file__))
exec(open(f"{B}/ortak.py", encoding="utf-8").read())
NOT = f"{ANA}/{DEVAM}"  # iş emri ajanın taban ağacında YOK: ana ağaçtan yalnız okunur
HAZ = "/root/destek-ortam/254-hazirlik/dalga2"
SONRA = """- SONRAKİ SÜRÜME BIRAK (kullanıcı, AYNEN: "yapılan işlerde döngüye girmeyelim detaylara boğulup, programı yada kullanıcıyı etkileyemem hususları 2.5.1 sürümüne bırakalım"): programı ya da kullanıcının gördüğünü değiştirmeyen husus kovalanmaz; raporda 'SONRAKİ SÜRÜME' tek satır."""

def gozlem(ek=""):
    return f"""- BAĞIMSIZLIK: `/root/destek-ortam/254-hazirlik/`, `/root/destek-ortam/ana-yedek/` ve `claude/ajan-253-ana` / `claude/ajan-254-hd-*` / `claude/ajan-254-cz-*` dallarını AÇMA — kabul betikleri orada; ana oturum onları senin koduna karşı koşar. {ek or 'Tasarım ve çürütme notlarını da okuma: gereken her şey iş emrinde.'} İş emri eksik ya da çelişkiliyse uydurma: rapora 'İŞ EMRİ EKSİK' diye yaz, o maddeyi atla, kalanını bitir.
- ANA AĞAÇ `{ANA}` SALT OKUNUR: yalnız iş emrinin adını verdiği belgeler için aç; orada dosya yazma, `git add` / `commit` / `checkout` yapma. Kendi ağacından çıkma.
- DOSYA SINIRI: yalnız iş emrinin 10. bölümündeki dosyalar ve kendi yeni testlerin. Aynı anda başka paketler de yazılıyor; listede olmayan dosya zorunluysa en dar hâliyle değiştir ve raporun 'ALAN DIŞI' satırına yaz.
{SONRA}"""

def hazir(ad, taban):
    return hazirlik(ad, taban=taban).replace(f"Oku: `{DEVAM}/{ad}-girdi.md` (işinin tamamı orada).", f"Oku: `{NOT}/{ad}-girdi.md` (işinin tamamı orada; dosya senin ağacında yok, ana ağaçtan yalnız OKU).")

def yaz(dosya, s):
    open(f"{B}/{dosya}", "w", encoding="utf-8").write(s.strip() + "\n")

YOL = """## Yol
1. İş emrinin KABUL HÜCRELERİ'nden kalıcı testini ÖNCE yaz, bugünkü kodda KIRMIZI ve nedenini gör (ders 7, 38). 2. En dar kod. 3. Test yeşil (iki TZ), değişen alanın testleri, beklentisi değişen testler (ders 28). 4. Ekranı kullanıcı gibi baştan sona kullan, ekran görüntüsüne BAK. 5. Rapor."""

# --- d4: taksit kartının tahsilat formu
yaz("kod-d4-istem.txt", f"""Sen DestekOfis 2.5.4'te `d4` paketini YAZAN ajansın: taksit kartının tahsilat formu (önerilen tutar tek kaynaktan, 'Hangi Taksite' listesinde nedeni yazar, avans notu yalnız avansı söyler).
İşin tamamı iş emrinde. Kararlar verilmiştir; yeniden tartışılmaz, yeni özellik eklenmez. Para SAYISI değişmez: kartın kapama hesabına, borç sırasına ve göçe dokunmazsın.

{hazir('d4', 't254-d5p1')}

{YOL}

{kurallar('d4', taban='t254-d5p1', ana_yanit_dk=75)}
{gozlem()}

{rapor()}""")

# --- oh: Ödeme Hatırlatma
yaz("kod-oh-istem.txt", f"""Sen DestekOfis 2.5.4'te `oh` paketini YAZAN ajansın: Ödeme Hatırlatma (WhatsApp) yalnız gecikmiş taksiti değil, cari kartındaki Gecikmiş Borç'un tamamını okur; tedarikçiye, şüpheli alacağı olana ve ödeme sözü verene kendiliğinden gitmez, kullanıcı isterse "Yine de Ekle" der.
İşin tamamı iş emrinde. Kararlar verilmiştir; yeniden tartışılmaz, yeni özellik eklenmez. CLAUDE.md 'WHATSAPP' maddesindeki "KİME KAÇ KEZ" ilkesi bağlayıcı (kesin almadıysa sayılmaz; almış olabilirse elenir, tek yol onaylı Yine de Gönder; aldıysa aynı dönemde elenir; çıkmaz yok; taşınan / geri yüklenen veride aynı kurallar). Meta'ya istek YOK: var olan sahte servis. Yalnız uydurma numara (0500 …).

{hazir('oh', 't254-dalga1b')} İş emrinin KAYNAK SIRASI'nda adı geçen dört belgeyi okuyabilirsin (ana ağaçta; uzun satırlıdır, bölüm bölüm oku); başka tasarım notunu okuma.

{YOL}
ARA TESLİM (tek büyük commit yok): (a) tutar + vade + eleme sırası aynı commit'te; (b) "Yine de Ekle" + elle izi; (c) "Yine de Gönder", yeniden deneme, S23, S-W21-3; (d) elle (wa.me) metin; (e) ekran + ekran senaryosu. Her birinden sonra testleri yeşil gör, gönder.

{kurallar('oh', taban='t254-dalga1b', ana_yanit_dk=150)}
{gozlem("İş emrinin KAYNAK SIRASI'ndaki dört belge dışında tasarım / çürütme notu okuma.")}

{rapor()} Ayrıca KİME KAÇ KEZ TABLOSU: durum · önizleme · yeni iş · Yeniden Dene · Yine de Gönder · gönderim anı → gider / elenir + neden (her satırın testi).""")

# --- hd-oh: aynı kararlardan, kodu görmeden kabul betiği
yaz("hd-oh-istem.txt", f"""Sen DestekOfis 2.5.4'ün Ödeme Hatırlatma paketi (`oh`) için KABUL BETİĞİNİ yazıyorsun; program kodu YAZMAZSIN. Kodu aynı anda BAŞKA bir ajan yazıyor; onun kodunu, testini ve dalını (`claude/ajan-254-oh`, `{SP}/oh`, kendi çalışma ağacı) AÇMAZSIN. Betiğini ana oturum onun koduna karşı koşacak: beklenen sayı ayrı elden çıksın diye varsın (ders 5).

## KAYNAKLAR (çelişirse sıra bu; hepsi `{ANA}/` altında, yalnız OKU)
1. `{DEVAM}/oh-girdi.md` — iş emri (adlar, uçlar, alanlar burada SABİT; betiğin aynı adları kullanır) · 2. `docs/devir/C5C-ILKE-TASLAK.md` (kullanıcı onaylı kural; 0. bölümde N1–N30 "nasıl bozulur") · 3. `docs/devir/2.5.1-DEVAM/c5c2-kararlar.md` 1.1 · 4. `{DEVAM}/oh-curutme.md` (E1–E14) · 5. `{DEVAM}/oh-tasarim.md` (H1–H20). Satırlar uzundur, bölüm bölüm oku.
Bugünkü program (SALT OKUNUR): `{SP}/ana-yk/oh-taban` (etiket t254-dalga1b). API adlarını ve sahte servisi buradan öğren: `test/whatsapp-248-ortak.mjs` (startWa), `test/p1f-whatsapp-gecikmis-253.test.mjs`, `test/whatsapp-onizleme-olcek-248.test.mjs`, `test/helpers.mjs`; ekran örneği `test/e2e/senaryo-whatsapp-gonder-248.mjs`.

## TESLİM (hepsi `{HAZ}/oh/` içinde)
1. `kabul-kim.mjs` (kime gider / kim elenir, tutar ve vade; fatura, elle borç, taksit, avans, iade, tedarikçi, iki yönlü cari, vadesiz kalem, bugün vadesi dolan, şüpheli kısmi / tam / kapanmış, söz bugün / yarın / dün, silinmiş, pasif, opt-out), `kabul-elle.mjs` ("Yine de Ekle", sonradan gelen etiket, iki etiket birlikte, Yeniden Dene, Yine de Gönder, S23 / S22, S-W21-3, KVKK silmesi, yedekten dönüş),
   `kabul-metin.mjs` (wa.me metni, "N kalem", tedarikçi satırı, hazır metnin adı; elle ve otomatik aynı tutar), `kabul-ekran.mjs` (önizleme → Yine de Ekle → Gönder → Gönderimler → Yine de Gönder penceresi; 1366 ve 390 px). Gerekirse bölünür; HER dosya ≤ 100 saniye.
   - Program kökü `process.env.KOK`; sunucu o kökün kendi yardımcılarıyla açılır. Kod başka ağaçta da koşacak: yol gömme.
   - Her hücre bir satır: `<no> | <kısa ad> | beklenen … | görülen … | TUTTU` ya da `TUTMADI`. Hata fırlatan hücre öbürlerini durdurmaz (`HATA: …`). Son satır: `hücre N · tuttu A · tutmadı B · hata C`. Hepsi tuttuysa çıkış 0, yoksa 1. `--bugun`: betikteki `BUGUN_TUTMAZ` listesiyle karşılaştırır; birebir aynıysa 0, değilse farkı yazıp 1.
   - Tutar ve tarih KARARDAN ve ELLE hesaplanır, her olası yanlış yolda FARKLI çıkacak biçimde seçilir (ders 59); programın verdiği sayı beklenen yapılmaz. Saat sahte / göreli (ders 13). Gönderilen iletinin içeriği sahte servisin aldığı istekten okunur, ekrandan değil.
   - Her karar maddesine en az bir hücre; 'DEĞİŞMEZ' hücreler de olsun: Ekstre gönderimi (önizleme, dondurulmuş içerik, Yine de Gönder aynı PDF), Zaten Kuyrukta, Sonucu Belirsiz, Daha Önce Gönderildi, Meta şablonunun değişken sayısı ve sırası, para satırlarının ve cari sayılarının gönderimden önce / sonra aynı kalması.
2. Bugünkü programda KOŞ (`--bugun` çıkış 0): yeni davranışın hücreleri KIRMIZI ve nedeni doğru; 'değişmez'ler YEŞİL. Dişini göster: `{SP}/ana-yk/oh-taban`ın KENDİ klasöründeki kopyasında (`git -C {ANA} archive t254-dalga1b server client test package.json | tar -x -C {HAZ}/oh/kopya`) 2–3 küçük bozma, ilgili 'değişmez' hücresi kırmızı.
3. `oh-not.md` (≤ 40 satır): kaynaklar arasında ya da iş emrinin kendi içinde çelişen / eksik kalan yerler ve neyi seçtiğin (ana oturum bunları kodu yazana da duyurur, o yüzden ERKEN yaz: 20. dakikada ilk hâli); KULLANICIYA SORULMALI; DENENMEYEN; ders 59 tablosu.

## NASIL
- Betik koş: `bash {HAZ}/kos.sh oh <betik.mjs> [--bugun]` (ortamı ve sırayı kurar; çıktı `<betik>.out`; başka kök için başına `KOK=<yol>`). Sıra beklenebilir: Bash aracına `timeout: 600000` ver. Program kopyası `node_modules` ister: `ln -s {ANA}/node_modules <kopya>/node_modules`.
- KAYDET: her teslim parçasından sonra `bash {HAZ}/yedekle.sh oh` (kendi yedek dalın). Başka commit / push / dal / etiket YOK; depoya ve taban ağaca yazma.
- Yalnız uydurma veri (telefon 0500 ile başlar). Canlı servis (WhatsApp, Meta), müşteri verisi, anahtar dosyası YOK. npm test, e2e yığını, `npm ci`, `playwright install` YOK. Başkasının sürecini durdurma; joker desenle silme yok. İşin bitince `kopya` klasörünü tam yoluyla sil.
{SONRA}
- Verilmiş karar yeniden tartışılmaz. Kural eksikse uydurma: 'KULLANICIYA SORULMALI' (seçenekler + öneri + "Uç durum böyle kalsın").
- HEDEF SÜRE 60 dk. 80. dakikada bitmemişse elindekini teslim et, kalanı notta DENENMEYEN'e yaz. Arka plan işin sürerken rapor verme. Son iletin en çok 40 satır: dosyalar, hücre sayıları, bugünkü programda tutmayanlar, çelişkiler.""")
# --- yenile: Devri Yenile'nin iki gereksiz durağı + dört küçük eksik (D2)
yaz("kod-yenile-istem.txt", f"""Sen DestekOfis 2.5.4'te `yenile` paketini YAZAN ajansın: Devri Yenile'de (geçen yılı düzeltme oturumu) Bitir, taksitli faturaya iade girilince ve oturumda girilip silinen Ocak kaydında gereksiz yere durmaz; durması gereken yerde kaydın adıyla doğru nedeni yazar; oturumda geriye alınan Dönem Kilidi'ni kendisi geri koyar.
İşin tamamı iş emrinde. Kararlar verilmiştir; yeniden tartışılmaz, yeni özellik eklenmez. Bir durağı kaldırırken onun örttüğü sessiz yanlışı AYNI commit'te kapatırsın (iş emri 2 ve 3).

{hazir('yenile', 't254-birlesik4')}

{YOL}
ARA TESLİM: (a) iki durak + örttükleri + çıkış yolu (madde 1–3, 2b dahil; Y1–Y10, Y14, Y17–Y22); (b) iletiler (madde 4); (c) kilit ve küçükler (madde 5–7). Her birinden sonra testleri yeşil gör, gönder.

{kurallar('yenile', taban='t254-birlesik4', ana_yanit_dk=120)}
- {DEVIR_NEDEN}
{gozlem()}

{rapor()} Ayrıca İLETİ TABLOSU: durma nedeni · başlık · ne oldu · neden · ne yapmalı · nereye (önce → sonra).""")

# --- ikikart: iki taksit kartlı müşteride devirden sonra kartların payı (IK)
yaz("kod-ikikart-istem.txt", f"""Sen DestekOfis 2.5.4'te `ikikart` paketini YAZAN ajansın: birden çok taksit kartı olan müşteride, yıl sonu devrinden sonra her kartın ödenen / kalan taksitleri ve gecikmiş borç devirsiz dosyadakiyle aynı olur.
İşin tamamı iş emrinde; kök neden ve tasarım orada yazılıdır. Bu PARA ÇEKİRDEĞİDİR: devirsiz dosyada ve tek kartlı müşteride tek bir sayı değişmez. Yeni para kuralı yazılmaz; tasarım bir hücrede ikizi tutturmuyorsa uydurma, raporda nedeniyle yaz (devirli ↔ devirsiz farkı sayılarla). Kararlar yeniden tartışılmaz.

{hazir('ikikart', 't254-birlesik4')} Ana oturumun küçük örneği `{SP}/ana-yk/para254-tmp/ik/ikikart.mjs` ve denenmiş taslağı `{NOT}/ikikart-taslak.patch` (yalnız oku / kopyala; iş emri 4.6).

{YOL}

{kurallar('ikikart', taban='t254-birlesik4', ana_yanit_dk=90)}
{gozlem()}

{rapor()} Ayrıca TARAMA TABLOSU: tohum · müşteri sayısı · eski kodda farklı · yeni kodda farklı · GERİLEME (0 olmalı) · kalan farkların nedeni.""")
print("yazıldı: kod-d4, kod-oh, hd-oh, kod-yenile, kod-ikikart")
