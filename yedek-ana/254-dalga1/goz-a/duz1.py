D="/root/destek-ortam/254-hazirlik/dalga1/tablo/"
def d(f, ciftler):
    t=open(D+f,encoding="utf-8").read()
    for a,b in ciftler:
        assert t.count(a)==1,(f,t.count(a),a[:60]); t=t.replace(a,b)
    open(D+f,"w",encoding="utf-8").write(t)
d("tablo-girdi.md",[
 ("İki taraflı tablo T: ALICI'nın adları SATICI'dan ayrı, SATICI'da tekrar var.","İki taraflı tablo T (TARİH, ALICI, SATICI, VADE, TUTAR; 4 satır): iki sütun eşit dolu, ALICI'nın adları SATICI'dan ayrı, HER İKİ sütunda da tekrar eden ad YOK (SATICI'da tekrar olursa ALICI tekillikle zaten kazanır, hata bugünkü kodda üretilemez)."),
 ("satırda hiç geçmeyen sütun da boş gösterilir;","satırda hiç geçmeyen sütun da boş gösterilir, satırda olup `hofC.order`'da olmayan sütun SONA eklenir (dolu sütun hiçbir yolda görünmez olmaz; CSV düğmesi de bu listeyi yazar);"),
 ("`+` / `00` ile başlayan, 90 olmayan, toplam 8–15 haneli numara","`+` / `00` ile başlayan, hemen ardından 1–9 gelen (ülke kodu 0 ile başlamaz: `+0500 111 22 33` Türk numarasıdır, bugünkü sonuç kalır), 90 olmayan, ülke koduyla toplam 8–15 haneli numara"),
 ("Hemen önünde rakam, virgül, nokta ya da iki nokta olan `00` ülke kodu DEĞİLDİR","Hemen önünde rakam ya da rakam + virgül / nokta / iki nokta olan `00` ülke kodu DEĞİLDİR; `Tel:0049 …` ülke kodudur"),
 ("| Türk numarasının on yazılışı (0'lı, 0'sız, bitişik, +90, 0090, 90, parantez, tire, nokta), önünde `1.250,00` | hep 905001112233 | \",00\"ı ülke kodu sanan |","| Türk numarasının on bir yazılışı (0'lı, 0'sız, bitişik, +90, 0090, 90, parantez, tire, nokta, `+0500 …`), önünde `1.250,00` | hep 905001112233 | \",00\"ı ya da `+0`'ı ülke kodu sanan |"),
 ("+44 7500 123456 | 4915123456789 · 15051234567 · 4915123456789 · 447500123456 | |","+44 7500 123456 · Tel:0049 1512 3456789 | 4915123456789 · 15051234567 · 4915123456789 · 447500123456 · 4915123456789 | her iki noktadan sonraki `00`'ı atlayan |"),
 ("- Görüntüsü değişen ekranlar: `k04","- Google Sheets'e bağlı, dosya no'su ve kişisi olmayan tabloda kayıt adı yazılmış satır Sheets'te değişirse eşitleme yöneticinin onayını bekler.\n- SÜRÜM NOTU (kılavuza değil): boş alanlı kayıtla bozulmuş sütun sırası, güncellemeden sonraki ilk açılışta Excel'deki sırasına döner.\n- Görüntüsü değişen ekranlar: `k04"),
])
d("kabul-ekran-2.mjs",[
 ('["+44 7500 123456", "447500123456"]]','["+44 7500 123456", "447500123456"], ["Tel:0049 1512 3456789", "4915123456789"]]'),
 ('"0500.111.22.33"]','"0500.111.22.33", "+0500 111 22 33"]'),
 ("Türk numarasının on yazılışı","Türk numarasının on bir yazılışı"),
])
