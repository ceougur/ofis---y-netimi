# Sürücü bakımı 10f: (1) 31 Aralık'ta kapanmış faturaya bağlı tahsilat / ödeme yeni yılda ekrandan fatura seçmeden girilir (red sayılmaz); modele göre AÇIK fatura listede yoksa ayrı fark (LISTEDE_YOK).
D='/root/destek-ortam/ana-yk/kahin-255/test/bagimsiz/muhasebe-surucu/'
def yaz(ad, degisim):
    t=open(D+ad,encoding='utf-8').read()
    for a,b in degisim:
        assert t.count(a)==1,(ad,t.count(a),a[:100]); t=t.replace(a,b)
    open(D+ad,'w',encoding='utf-8').write(t)
yaz('program.mjs',[
 ('const uygulanmadi = (is, neden) =>',
  '// SÜRÜCÜ BAKIMI 10f: o olayda "Kapatılacak Fatura" listesinde bulunmayan (devredilmiş dosyada 31 Aralık\'ta kapanmış) fatura; olay kaydına `fatura_listede_yok` yazılır.\n'
  'let listedeYok = "";\n'
  'const uygulanmadi = (is, neden) =>'),
 ('      const bag = v.fatura && ids.olay[v.fatura] ? await bagKimligi(v.fatura, v.cari, giris ? "sale" : "purchase") : "";\n'
  '      if (bag === null) return { durum: "red", status: "ekran", kod: "devir-kalem-yok", ileti: `${v.fatura} "Kapatılacak Fatura" listesinde yok (devredilmiş ve kapanmış; istek gönderilmedi)`, yol: "ekran ön koşulu" };\n',
  '      // SÜRÜCÜ BAKIMI 10f: 31 Aralık\'ta kapanmış fatura yeni yılda listede çıkmaz; kullanıcı fatura seçmeden girer (\'Önce en eski borcu kapat\'). Modele göre o gün AÇIK olan bir fatura\n'
  '      // listede yoksa karşılaştırıcı bunu ayrı fark yazar (redler: LISTEDE_YOK).\n'
  '      const bag = v.fatura && ids.olay[v.fatura] ? await bagKimligi(v.fatura, v.cari, giris ? "sale" : "purchase") : "";\n'
  '      if (bag === null) listedeYok = v.fatura;\n'),
 ('      r = await uygula(o, no);\n','      r = await uygula(o, no);\n      if (listedeYok) {\n        r.fatura_listede_yok = listedeYok;\n        listedeYok = "";\n      }\n')])
yaz('karsilastir.py',[
 ('redler = []\nfor i, o in enumerate(olaylar, start=1):\n    x = padim.get(str(i), {})\n',
  'def kahin_acik_kalan(i, o):\n'
  '    """SÜRÜCÜ BAKIMI 10f: modelin o olaydan HEMEN ÖNCEKİ Açık Faturalar\'ında bu faturanın kalanı (kuruş; listede yoksa 0)."""\n'
  '    s2 = json.loads(json.dumps(S))\n'
  '    s2["olaylar"] = s2["olaylar"][: i - 1] + [{"tur": "rapor", "rapor": "acik_faturalar", "ad": "_liste", "cari": o["cari"], "tarih": o["tarih"]}]\n'
  '    return sum(x["kalan"] for x in M.Model(s2, DAL).kos()["raporlar"]["_liste"] if x["fatura"] == o["fatura"])\n\n\n'
  'redler = []\nfor i, o in enumerate(olaylar, start=1):\n    x = padim.get(str(i), {})\n'
  '    if x.get("fatura_listede_yok"):   # SÜRÜCÜ BAKIMI 10f\n'
  '        kalan_ = kahin_acik_kalan(i, o)\n'
  '        if kalan_:\n'
  '            redler.append({"no": i, "tur": o["tur"], "id": o.get("id", ""), "kahin": {"kod": "", "neden": f"{o[\'fatura\']} o gün açık, kalanı {kalan_} kuruş"},\n'
  '                           "program": {"status": "ekran", "kod": "devir-kalem-yok", "ileti": f"{o[\'fatura\']} \\"Kapatılacak Fatura\\" listesinde yok; işlem fatura seçmeden girildi"}, "sonuc": "LISTEDE_YOK"})\n')])
print('tamam')
