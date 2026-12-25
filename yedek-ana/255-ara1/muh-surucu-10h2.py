D='/root/destek-ortam/ana-yk/kahin-255/test/bagimsiz/muhasebe-surucu/karsilastir.py'
t=open(D,encoding='utf-8').read()
a=t.index("        # SÜRÜCÜ BAKIMI 10h: arşiv Mizan'ında dönem sonu stok fişi;"); b=t.index("        # öz denetim: kâhinin KENDİ mizanı (beklenen dosya, dal A)",a)
t=t[:a]+t[b:]
e='''        out["satirlar"] = yeni_yil_raporu(o, r, kah, ad) or []
'''
assert t.count(e)==1
t=t.replace(e,e+'''        # SÜRÜCÜ BAKIMI 10h: arşiv Mizan'ında dönem sonu stok fişi; kalemsiz iadenin değeri karşılaştırılamaz (mali_karsilastir IADE_ACIKLAMA). Yalnız 153 ile dönem sonucu (590 / 591) aynı tutarla ayrışıyorsa.
        kalan = [x for x in out["satirlar"] if x["sinif"] == "SINIFLANMADI"]
        farki = {x["anahtar"]: x["program"] - x["kahin"] for x in kalan if x["alan"] == "ana" and x["anahtar"] in ("153", "590", "591")}
        if o["rapor"] == "mizan" and kalan and len(farki) == len(kalan) and farki.get("153") and not sum(farki.values()) and MK.kalemsiz_iade_var(r, P, o["son"]):
            for x in kalan:
                x["sinif"], x["aciklama"] = "OLCULEMEDI", MK.IADE_ACIKLAMA
''')
open(D,'w',encoding='utf-8').write(t); print('taşındı')
