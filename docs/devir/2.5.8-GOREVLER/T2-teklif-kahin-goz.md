# 2.5.8 / TEKLİF KÂHİNİ — ikinci göz ve düzeltme (ikisi de kodu görmez)

Neden var: programla karşılaştırılacak modelin kendisi yanlışsa doğru program "hatalı" görünür ya da hata gözden kaçar. Bu yüzden model, aynı kural metninden ayrıca yazılmış küçük bir ikinci modelle dizi dizi karşılaştırılır.
OKUYABİLECEĞİNİZ METİNLER: `docs/devir/2.5.8-GOREVLER/T2-teklif-kahin-girdi.md` (tek kural metni), `T2-teklif-kahin.md` (modelin görev metni), bu dosya ve `test/bagimsiz/siparis/` klasörü (aşağıdaki sırayla).
OKUMAYIN: `server/**`, `client/**`, `bulut/**`, öbür testler, öbür plan, iş listesi ve soru belgeleri, başka ajanların dalları ve raporları. Kural metninde yoksa ya da iki türlü okunuyorsa UYDURMAYIN: SORU yazın.

## Bölüm 1 — İKİNCİ GÖZ (dal `ajan-258-teklif-kahin-goz`)
1. Önce yalnız kural metnini ve `OLAYLAR.md`'yi okuyun. `model.py`, `oz-test.py` ve `KARARLAR.md`'yi 3. adıma kadar AÇMAYIN.
2. Kendi küçük modelinizi yazın: `docs/devir/2.5.8-DEVAM/teklif-kahin/ikinci_model.py` (aynı olay biçimi, aynı çıktı). Sonra `uretici.py`'yi yalnız çalıştırarak en az 5 tohum × 1.000 dizi üretin, elle yazılmış senaryoları da ekleyin; iki modelin çıktısını HER olaydan sonra karşılaştırın (`karsilastir.py`, aynı klasör).
3. Her farkı en kısa diziye indirin; kural metnindeki satırını yazın; hükmünüzü verin: MODEL HATASI · İKİNCİ MODELİN HATASI (kendiniz düzeltip yeniden koşun) · METİN İKİ TÜRLÜ OKUNUYOR (SORU). Bu adımda `model.py`'yi açabilirsiniz.
4. KÖR NOKTA SAYIMI: kural metnindeki her madde için üreticinin o durumu kaç kez ürettiğini sayın (tablo: kural · dizi sayısı · olay sayısı). Hiç üretilmeyen ya da 5.000 dizide 20'den az çıkan kural kör noktadır.
5. SUSULAN SAYIMI: modelin beklenen vermediği adımların sayısı ve nedeni.
6. "Hangi yanlış program bu senaryolardan geçerdi?" sorusunu en az beş yanlışla yanıtlayın (ders 59): yanlışı modelin bir kopyasında yapın, senaryolar yakalıyor mu koşun; yakalanmayanı yazın.
Model dosyalarını DEĞİŞTİRMEZSİNİZ; yalnız kendi klasörünüze yazarsınız. Rapor: `docs/devir/2.5.8-DEVAM/teklif-kahin/IKINCI-GOZ.md` (komut, tohum, ham sonuç; en çok 80 satır).

## Bölüm 2 — DÜZELTME (dal `ajan-258-teklif-kahin-duzelt`, yalnız ikinci göz hata ya da kör nokta bulduysa)
0. NETLEŞTİRMELER (31.12.2026 12.00): kural metninin güncel hâlindeki bölüm 8 (N1–N24) modelin bütün sorularını yanıtlar; bu, modelin TEK toplu bakımıdır. Önce dalınıza güncel metni alın: `git fetch -q origin claude/epic-thompson-w0lc2l && git checkout FETCH_HEAD -- docs/devir/2.5.8-GOREVLER/T2-teklif-kahin-girdi.md docs/devir/2.5.8-GOREVLER/T2-teklif-kahin-goz.md` ve commit edin (metni siz DEĞİŞTİRMEZSİNİZ).
   - Her N maddesi hem `model.py`'ye hem ikinci modele (`ikinci_model.py`) işlenir; ikisi birbirinden kopyalanmaz, her biri metinden yazılır. Her N maddesine en az bir elle senaryo (metindeki örnekler dahil). Yeni red sınıfları `OLAYLAR.md` §3 tablosuna girer.
   - Üretici artık şunları da üretir: aynı gün birden çok borç / fatura ve bekleyen avans (N21), ilk vadesi fatura günü olan ve ayın 29–31'ine düşen taksit (N13, N16), 100'e bölünmeyen taksit payı (N15), yalnız tarihi değişen fatura (N12, N18), tamamlanmış siparişin artırılması (N4), iptal edilmiş faturaya ve iadeli faturaya dokunma (N11), kapalı siparişin taslağı (N7), taksitsiz faturanın sonradan taksitlenmesi (N17). `numara_tarih_sirasi` yüzünden reddedilen taslakta üretici yarı yarıya taslağın tarihini bugüne çeker ve yeniden kaydeder.
   - Öncelikli elle senaryolar: ikinci taksitli faturada kapora bir daha düşmez (y04) · yalnız toplam değişince düşen avans yeniden bulunur (y21) · taksit aralığı (y12) · vadeli taksitsiz faturanın sırası (y18) · kapalı sipariş silinip geri gelince kapalı kalır (y09).
   - Bitince `sus` sayısı ve nedeni yeniden yazılır; kapsam dışı olanlar (iadeli carinin parası, yenilemede miktar artışı) dışında susulan yer kalmamalı.
1. İkinci gözün raporunu okuyun; her MODEL HATASI'nı kural metnindeki satırla karşılaştırıp kendiniz doğrulayın (ikinci göz de yanılabilir), sonra `model.py`'de düzeltin; her düzeltme için bir elle senaryo ekleyin (düzeltmesiz modelde kırmızı).
2. Kör noktalar için `uretici.py`'yi genişletin, yakalanmayan yanlışlar için senaryo ekleyin.
3. `oz-test.py`, `karsilastir.py` (5 tohum × 1.000) ve `kor_nokta.py` yeniden koşar: fark 0. Kalan fark varsa SORU'dur, sayısı yazılır.
4. `KARARLAR.md` ve `OLAYLAR.md` güncellenir.

## Ortak
Tek süreç, yalnız Python 3 (ağır koşu yok) · yanıt ve belgeler Türkçe · commit yalnız kendi yollarınızla (`git add <yol>`), sonunda `Co-Authored-By: Claude <noreply@anthropic.com>` ve `Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og` · model adı yazılmaz · `pkill`, joker silme, `git stash`, zorla gönderme yok · her commit'ten sonra kendi yedek dalınıza gönderin (`claude/<dal adınız>`; düzeltme ayrıca `claude/ajan-258-teklif-kahin`'e gönderir) · kendi arka plan işiniz sürerken bitirmeyin.
KULLANICI KURALI (AYNEN): "yapılan işlerde döngüye girmeyelim detaylara boğulup, programı yada kullanıcıyı etkileyemem hususları 2.5.1 sürümüne bırakalım" → modelin iç düzeni, biçem ve hız gibi sonucu değiştirmeyen konular için tur açılmaz; raporda "SONRAKİ SÜRÜME" diye bir satır yeter.
