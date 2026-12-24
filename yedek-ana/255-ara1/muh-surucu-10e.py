# Sürücü bakımı 10e: (1) Finansman Gideri türü programdan okunur (2.5.5'te var → 'finance' gönderilir, eski dönüşüm yalnız türü tanımayan sürümde); (2) arşiv bilançosunda 590 / 591 farkı 153'ün kalemsiz iade farkına KURUŞU KURUŞUNA eşitse aynı sınır.
D='/root/destek-ortam/ana-yk/kahin-255/test/bagimsiz/muhasebe-surucu/'
def yaz(ad, degisim):
    t=open(D+ad,encoding='utf-8').read()
    for a,b in degisim:
        assert t.count(a)==1,(ad,t.count(a),a[:90]); t=t.replace(a,b)
    open(D+ad,'w',encoding='utf-8').write(t)
yaz('program.mjs',[
 ('const program = { senaryo: s.ad,',
  '// SÜRÜCÜ BAKIMI 10e: Finansman Gideri türü (780) 2.5.5\'te geldi (S-MMI-4 = A); tür programın kendi listesinden okunur — tanımayan sürümde eskisi gibi türsüz gönderilir ve karşılaştırıcı 770 bekler.\n'
  'const FINANSMAN_VAR = Boolean((await import(pathToFileURL(path.join(PROGRAM, "server", "lib", "invoice-math.mjs")).href)).EXPENSES?.finance);\n'
  'const program = { finansman: FINANSMAN_VAR, senaryo: s.ad,'),
 ('satis: "marketing", finansman: "", demirbas: "asset" }','satis: "marketing", finansman: FINANSMAN_VAR ? "finance" : "", demirbas: "asset", diger: "other" }')])
yaz('karsilastir.py',[
 ('        elif h == "780" and tur in ("alis_faturasi", "alis_iade_faturasi") and v.get("gider_turu") == "finansman":',
  '        # SÜRÜCÜ BAKIMI 10e: tür 2.5.5\'te programda (S-MMI-4 = A) → dönüşüm yalnız türü tanımayan sürümde.\n'
  '        elif h == "780" and tur in ("alis_faturasi", "alis_iade_faturasi") and v.get("gider_turu") == "finansman" and not P.get("finansman"):'),
 ('    s2, fin = MK.finansman_yok(S)\n','    s2, fin = (json.loads(json.dumps(S)), 0) if P.get("finansman") else MK.finansman_yok(S)   # SÜRÜCÜ BAKIMI 10e\n'),
 ('    # İkinci geçiş: türev satırlar (kalem / toplam / hesaplanmış Dönem Net Kârı)',
  '    # SÜRÜCÜ BAKIMI 10e: arşiv bilançosunda kapanış fişi yazılıdır, dönem sonucu 590 / 591\'de HESAP satırıdır; farkı 153\'ün kalemsiz iade farkına kuruşu kuruşuna eşitse aynı sınırdır.\n'
  '    d153 = [x["program"] - x["kahin"] for x in out if x["alan"] == "bil_hesap" and str(x["anahtar"]).endswith("|153") and x["sinif"] == "OLCULEMEDI" and None not in (x["program"], x["kahin"])]\n'
  '    for x in out:\n'
  '        if d153 and x["sinif"] == "SINIFLANMADI" and x["alan"] == "bil_hesap" and str(x["anahtar"]).split("|")[-1] in ("590", "591") and None not in (x["program"], x["kahin"]) and x["program"] - x["kahin"] == sum(d153):\n'
  '            x["sinif"], x["aciklama"] = "OLCULEMEDI", f"{MK.IADE_ACIKLAMA}; arşivde dönem sonucu yazılıdır, farkı 153\'ün farkına ({sum(d153)} kuruş) birebir eşit"\n'
  '    # İkinci geçiş: türev satırlar (kalem / toplam / hesaplanmış Dönem Net Kârı)')])
print('tamam')
