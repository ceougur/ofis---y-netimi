D="/root/destek-ortam/254-hazirlik/dalga1/"
def d(f, ciftler):
    t=open(D+f,encoding="utf-8").read()
    for a,b in ciftler:
        assert t.count(a)==1,(f,t.count(a),a[:60]); t=t.replace(a,b)
    open(D+f,"w",encoding="utf-8").write(t)
import shutil
shutil.copy(D+"waresim/waresim-girdi.md",D+"goz-a/waresim-girdi.once.md"); shutil.copy(D+"ekran/kabul-ekran-sekme.mjs",D+"goz-a/ekran-kabul-ekran-sekme.once.mjs")
d("waresim/waresim-girdi.md",[
 ("(ölçü, punto, renk aynen; 'yazı' seçeneğiyle ilgili hiçbir şey alınmaz). Satıra tek başına sığmayan boşluksuz uzun değer (ör. bağlantı) harften bölünür, sağdan taşmaz: bilgi yoksa `ekran = 1.9`;","(ölçü, punto, renk aynen; 'yazı' seçeneğiyle ilgili hiçbir şey alınmaz). Dizgiye verilenler: bilgi yoksa `ekran = 1.9`;"),
 ("Zemin beyaz; bilgi bölümü en altta.","Zemin beyaz; bilgi bölümü en altta. `sar`'a tek ek (BAŞ MİMAR KARARI GEREKİYOR, öneri yazıldı): satıra tek başına sığmayan boşluksuz uzun değer (ör. bağlantı) harften bölünür, sağdan taşmaz."),
 ("Bugünkü `extractPhones` değişmez ve burada kullanılmaz.","`extractPhones` bu pakette değişmez ve burada kullanılmaz (yurt dışı düzeltmesi `tablo` paketinde, aynı dosyada; o paket önce birleşmişse gövdesi farklı görünür, dokunma)."),
])
d("ekran/kabul-ekran-sekme.mjs",[
 ("const n = await p.locator(`${TOP} .hof-record-grid .hof-field`).count(); await p.locator(`${TOP} .hof-record-grid input`).first().fill(\"RENAULT\");",
  "const alan = p.locator(`${TOP} .hof-record-grid .hof-field`).filter({ hasNotText: \"Kayıt Adı\" }); /* 'Kayıt Adı' kutusu tablo paketinindir, sekmenin kolonu sayılmaz */ const n = await alan.count(); await alan.first().locator(\"input\").fill(\"RENAULT\");"),
])
