# Sürücü bakımı 10g: bakım 25'in yeni bilgi satırı, ayın son gününde BUGÜN alınan tablo, kaynaksız POS iadesinin üst sınırı, kalan uç durum sınıfları.
import json
D='/root/destek-ortam/ana-yk/kahin-255/test/bagimsiz/muhasebe-surucu/'
def yaz(ad, degisim):
    t=open(D+ad,encoding='utf-8').read()
    for a,b in degisim:
        assert t.count(a)==1,(ad,t.count(a),a[:100]); t=t.replace(a,b)
    open(D+ad,'w',encoding='utf-8').write(t)
yaz('mali_karsilastir.py',[('BILGI = {"KDV_MAHSUBU_YAPILMAMIS": "biten-ay-mahsupsuz"}','BILGI = {"KDV_MAHSUBU_YAPILMAMIS": "biten-ay-mahsupsuz", "KURAL_FARKI_DUZELTILDI": "kural-farki-duzeltildi"}   # ikincisi SÜRÜCÜ BAKIMI 10g (kâhin bakımı 25 İ25-3)')])
yaz('karsilastir.py',[('    # İkinci geçiş: türev satırlar (kalem / toplam / hesaplanmış Dönem Net Kârı)',
 '''    # SÜRÜCÜ BAKIMI 10g: tablo ayın son gününde, O GÜN alınmışsa ay henüz bitmemiştir; program "Biten Ay Mahsupsuz" bilgisini ertesi günden başlayarak yazar. Kâhinin dilinde "bugün" yoktur.
    for x in out:
        if x["sinif"] == "SINIFLANMADI" and x["alan"] == "bil_bilgi" and x["anahtar"] == "biten-ay-mahsupsuz" and x["program"] == "yok" and x["kahin"] == "var" and r.get("saat") == m.get("date"):
            x["sinif"], x["kimlik"], x["aciklama"] = "R", ["TABLO BUGÜNÜN (ay bugün bitiyor)"], f"tablo günü = bugün ({m.get('date')}): ay ertesi gün biter; yalnız bilgi satırı, sayı aynı"
    # İkinci geçiş: türev satırlar (kalem / toplam / hesaplanmış Dönem Net Kârı)''')])
yaz('program.mjs',[('''      if (!sale && program.yeni_yil && v.cari && (asilOlay?.tarih || "9999") <= program.yeni_yil.at(-1).K) {
''','''      if (!sale && program.yeni_yil && v.cari && (asilOlay?.tarih || "9999") <= program.yeni_yil.at(-1).K) {
        // SÜRÜCÜ BAKIMI 10g: bu yolda program satışı görmez, üst sınırı denetleyemez (BİLİNEN SINIR; banka satışı aşan iadeyi kabul etmez). Aşan iade programa GÖNDERİLMEZ ve modele de verilmez.
        const oncekiler = s.olaylar.slice(0, no - 1).filter(x => x.tur === "pos_iade" && x.tahsilat === v.tahsilat && ids.olay[x.id]).reduce((sum, x) => sum + x.tutar, 0);
        if (oncekiler + v.tutar > asilOlay.tutar) return uygulanmadi("POS iadesinin üst sınırı (Kaynaksız yol)", `geçen yıl bankaya geçmiş satış (${asilOlay.tutar}) yeni yılda dosyada yok; ${oncekiler} + ${v.tutar} kuruş satışı aşıyor`);
''')])
s=open(D+'siniflama.json',encoding='utf-8').read(); d=json.loads(s); n0=len(d['kurallar'])
yeni=[
 {"kod":"R-POS-KAYNAKSIZ-SINIR","kapsam":"olay","alan":"pos_iade","anahtar":"*","sinif":"R","kimlik":"BİLİNEN SINIR (Kaynaksız POS iadesi)","aciklama":"geçen yıl bankaya geçmiş POS satışı devredilmiş dosyada yoktur; iadesi Kaynaksız (Eski Satış) yoluyla girilir, program üst sınırı denetleyemez. Aşan iade programa gönderilmedi, modele verilmedi; öbür satırlar tam karşılaştırılır"},
 {"kod":"OLC-S229-YEDEKTEN-KILIT","kapsam":"red","senaryo":"s229-b23-kural-farki-tablolarda","alan":"donem_kilidi_ac","anahtar":"11","sinif":"OLCULEMEDI","aciklama":"olay `yedekten`: kilit yokken geçerli Kural Farkı Düzeltme Fişi yalnız eski sürüm verisinde olur; program fiş varken Kilidi Kaldır'ı reddeder (S-KLDK-1 = A)"},
 {"kod":"R-S48-EKSI-STOK-1-OCAK","kapsam":"rapor","senaryo":"s48-m5-eksi-stok-devri","rapor":"bil0101","alan":"bil_kd","anahtar":"SATISLARIN_MALIYETI_TAHMINI","sinif":"R","kimlik":"SONRAKİ SÜRÜM (fazladan bilgi satırı)","aciklama":"eksi miktarla devreden üründe 1 Ocak günlü Bilanço 'Eksi Stok'un yanında 'Satışların Maliyeti Tahminidir' nedenini de yazar; yılda henüz satış yok, sayılar aynı"},
]
for alan in ("fatura","gecikmis","ekstre_satirlar","acik_kalem","acik_kalem_turu"):
    yeni.append({"kod":f"R-S160Y-KILIT-ILERI-GERI-ILERI/{alan}","kapsam":"rapor","senaryo":"s160y-b25-kilit-geri-sonra-ileri","alan":alan,"sinif":"R","kimlik":"UÇ DURUM (2.5.6'da sorulur)","aciklama":"kilit 31.03 → 31.12 → 30.06 → 31.12: geri alınmış kilit yeniden ileri alınınca bağın sınırı ilk kilit gününe döner (program 280,00) ya da dönmez (model 408,00; bakım 25'in yorumu (ii), kararın sözü değil). Bakiye aynı; dört şart"})
for sen in ("s214a-b22-devir-acik-fatura-fatura-gorunumu-devirli","s239-b25-acik-faturalar-borc-alacak-yaz-devirli"):
    for alan in ("fatura","gecikmis"):
        yeni.append({"kod":f"R-S-255-38/{sen.split('-')[0]}/{alan}","kapsam":"rapor","senaryo":sen,"alan":alan,"sinif":"R","kimlik":"SORU S-255-38","aciklama":"geçen yıldan karşı yönlü iki açık belge devirden sonra Açık Faturalar'da yalnız aradaki farkla durur; bakiye doğru (kullanıcıya soruldu: 2.5.6'da / şimdi)"})
yeni.append({"kod":"R-S-255-38/s214a/red","kapsam":"red","senaryo":"s214a-b22-devir-acik-fatura-fatura-gorunumu-devirli","alan":"mahsup","sinif":"R","kimlik":"SORU S-255-38","aciklama":"karşı fatura devirden sonra Mahsup Et listesinde yok (S-255-38 ailesi)"})
i=s.rindex(']'); g=s[:i].rstrip()
assert g.endswith('}')
s2=g+',\n'+',\n'.join('  '+json.dumps(k,ensure_ascii=False) for k in yeni)+'\n '+s[i:]
d2=json.loads(s2); assert len(d2['kurallar'])==n0+len(yeni)
open(D+'siniflama.json','w',encoding='utf-8').write(s2); print('kural',n0,'→',len(d2['kurallar']))
