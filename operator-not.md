# operator — not (2.5.4 ilk dalga hazırlığı)
**Sonuç:** iş emri ve iki kabul betiği hazır; bugünkü site kodunda (a5ca5b4) `--bugun` ikisinde de çıkış 0.
- `kabul-api.mjs`: 30 hücre (27 kırmızı: kural dosyası yok; 3 değişmez yeşil). `kabul-ekran.mjs`: 41 hücre (30 kırmızı, 11 değişmez yeşil); süre her çıktıda "koşu süresi" satırında (sıra beklemesi hariç).
- Yardımcı dosyalar: `ortak-kabul.mjs`, `taklit-uc.mjs` (web/ + güvenlik başlığı + taklit uç), `veri.mjs`, `oku-sinama.mjs`, `say.py`. Betikler bunlarla AYNI klasörde koşar; `KOK` = site deposunun kökü.
- Beklenen sayılar elle yazıldı, `say.py` ile ayrı dilde karardan sayıldı: ekran verisinin sayıları aynı çıktı.

## Diş (kopya: site deposunun a5ca5b4 arşivi; `boz.sh`, çıktı `boz-*.out`)
- 56 günden eski bütün bitmiş denemeleri gizle → D17, D15 kırmızı.
- Aranacaklardan telefonsuz herkesi ele → D12 kırmızı.
- 'Geçmiş'te her türü birleştir → D10 kırmızı.
- `supabase/lisans.sql`'e bir satır ekle → D1 kırmızı.

## Kaynaklar arasında çelişen yerler ve seçilen
1. Tarif "kaç gün sürdüğü" ↔ KESİN KURAL 3 "N kez" → N kez.
2. Tarif "gürültü ekrandan kalkar" ↔ OM-3 kararı "'Hareketler' sekmesi son 2 ay" → 'Geçmiş' süzülmez, yalnız gruplanır.
3. "2 aydan eski" ↔ "30.12'de kalkar" (30 Ekim bitişi) → 2 ayın DOLDUĞU gün kalkar (31 Aralık → 28 Şubat).
4. Görev metni "sitede test yok" ↔ depoda `test/` klasöründe 7 test dosyası var (ekranı okuyan yok) → yeni test oraya, aynı düzende.
5. `git archive`: genel madde program deposunu, paket metni site deposunu diyor → site deposu.

## BAŞ MİMAR KARARI GEREKİYOR (iş emrine öneri A işlendi)
1. 2 ay sınırına dayanan satırdaki sayı: A yalnız son 2 ayın kayıtları ("10 kez · 2 aydan uzun süredir", açılınca 10 satır) · B bütün kayıtlar (20 kez; açılınca 2 aydan eskiler de görünür).
2. KVKK silmesinin kendi notu operatör notu sayılır mı: A sayılmaz, ofis gizlenir · B sayılır, listede kalır.
3. 'Geçmiş'te 2 aydan eski uyarılar: A tek satır olarak durur · B onlar da kalkar.
4. Tam kurulum koduyla aramada sekme süzgeci: A bütün ofisler için kalkar · B yalnız gizlenen ofisler için.
5. Kapsam dışı bulgu: Özet'teki Altyapı çubukları yüzdeden bağımsız hep DOLU çiziliyor (`admin:258` satır içi `style="width"`, güvenlik başlığı engelliyor; taklit uçla ölçüldü: %10 → 338,7 / 338,7 px). A bu pakete küçük ek · B sonraki sürüm (öneri; yeni kapsam olduğu için iş emrine YAZILMADI).

## KULLANICIYA SORULMALI
Yok. Teslimde SÖYLENECEK: silinmiş lisansın kaydı 2 ay sonra ekranda görünmez; süren uyarı ilk gününün sırasında kaldığı için Özet'in 12 satırından düşebilir ('Hareketler'de durur).

## SONRAKİ SÜRÜME
- Lisans uzatmadaki `addMonths` ay sonunda taşıyor (koddan okundu: 31 Ocak + 1 ay → 3 Mart). 'Geçmiş' penceresindeki ofis adı düğmesi bugün de ölü.

## DENENMEYEN
- Yeni davranışın hücreleri YEŞİL görülmedi: program kodu yazmam yasak, deneme uygulaması da yazmadım. Yalnız ekran okuyucuları, iş emrindeki örnek işaretlemeyle sınandı (`oku-sinama.mjs`, çıkış 0). İlk yeşil koşuda kırmızı kalan hücrede önce beklenen ↔ iş emri okunmalı.
- Canlı kayıt sayısı, 1.000 kayıtlık yanıtın canlı süresi, site deposunun kendi testleri, koyu tema, Firefox / Safari. Ekran görüntüsüne bakılmadı.
