D="/root/destek-ortam/254-hazirlik/dalga1/"
import shutil
shutil.copy(D+"waresim/kabul-ekran3.mjs",D+"goz-a/waresim-kabul-ekran3.once.mjs"); shutil.copy(D+"ekran/ekran-girdi.md",D+"goz-a/ekran-girdi.once.md")
def d(f, ciftler):
    t=open(D+f,encoding="utf-8").read()
    for a,b in ciftler:
        assert t.count(a)==1,(f,t.count(a),a[:60]); t=t.replace(a,b)
    open(D+f,"w",encoding="utf-8").write(t)
d("waresim/waresim-girdi.md",[
 (" d) `tab` = `HOF.tabOfKey(kart anahtarı)`."," d) `tab` = kartın sekmesinin ASIL adı: `HOF.data.rows`'taki satırın `__hofSheet`'i, yoksa `__sheet`'i (`HOF.tabOfKey` GÖRÜNEN adı verir; onunla saklanırsa sekmenin adı kalemle değişince aynı tablonun işaretleri kaybolur)."),
 ("| 16 | Hücre düzelt, FİYAT → \"Satış Fiyatı\", KAT ekle, EMLAK TİPİ sil |","| 16 | Hücre düzelt, FİYAT → \"Satış Fiyatı\", KAT ekle, EMLAK TİPİ sil, sekmenin adını değiştir |"),
 ("KAT işaretsiz; silinen yok | görünen adla saklayan |","KAT işaretsiz; silinen yok; üç işaret durur | sütunu ya da sekmeyi görünen adla saklayan |"),
])
d("waresim/kabul-ekran3.mjs",[
 ('after: "FİYAT", name: "KAT" })).status];','after: "FİYAT", name: "KAT" })).status, (await admin.post("/api/workspace/tabs/rename", { tab: SEKME, name: "PORTFÖY" })).status];'),
 ('"düzeltilen hücre, yeni ad, yeni / silinen / boş sütun"','"düzeltilen hücre, yeni ad, yeni / silinen / boş sütun, adı değişen sekme"'),
 ('EMLAK TİPİ listede yok", async','EMLAK TİPİ listede yok; sekme PORTFÖY olunca işaretler durur", async'),
])
d("ekran/ekran-girdi.md",[
 ("workspace:303-333 `actions.task()` formu;","workspace:303-330 `actions.task()` formu (331'de `whatsapp()` başlar, o `waresim` paketinin);"),
])
