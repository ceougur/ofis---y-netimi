D="/root/destek-ortam/254-hazirlik/dalga1/"
def d(f, ciftler):
    t=open(D+f,encoding="utf-8").read()
    for a,b in ciftler:
        assert t.count(a)==1,(f,t.count(a),a[:60]); t=t.replace(a,b)
    open(D+f,"w",encoding="utf-8").write(t)
d("tablo/tablo-girdi.md",[
 ("- Beklentisi değişmesi gereken var olan test BULUNMADI. Kırmızı çıkan test değiştirilmez;","- Beklentisi K4'ten değişen TEK var olan adım: `test/e2e/run.mjs:455` Yeni Kayıt formunun alan sayısı 8 → 9 (en üstteki 'Kayıt Adı' kutusu); aynı adımda ilk kutunun 'Kayıt Adı' olduğu da okunur. Başka kırmızı çıkan test değiştirilmez;"),
 ("öbür alanlar görünen sırayla. Alan sunucuya `name` adıyla gider.","öbür alanlar görünen sırayla ve bugünkü `c0, c1, …` adlarıyla (sütunun sırası; e2e adımları bu adlarla yazıyor), Kayıt Adı kutusu ayrı adla (`recordName`). Değer sunucuya `sources/columns` yanıtındaki `name` sütun adıyla gider."),
 ("yeni `test/e2e","yeni `test/e2e") if False else ("YENİ `test/sutun-sirasi-kayit-adi-254.test.mjs`, YENİ `test/e2e/senaryo-sutun-sirasi-254.mjs`, `package.json`","YENİ `test/sutun-sirasi-kayit-adi-254.test.mjs`, YENİ `test/e2e/senaryo-sutun-sirasi-254.mjs`, `test/e2e/run.mjs` (yalnız 455; dosyayı `ekran` paketi de değiştirir), `package.json`"),
])
