# Sürücü bakımı 10h: devirden sonra ilk kez kullanılan banka hesabının açılış günü; arşiv Mizan'ında miktarsız iadenin stok değeri; bakım 26 devirli senaryolarının sınıfları; s174a'nın sınıfı.
import json
D='/root/destek-ortam/ana-yk/kahin-255/test/bagimsiz/muhasebe-surucu/'
def yaz(ad, degisim):
    t=open(D+ad,encoding='utf-8').read()
    for a,b in degisim:
        assert t.count(a)==1,(ad,t.count(a),a[:100]); t=t.replace(a,b)
    open(D+ad,'w',encoding='utf-8').write(t)
yaz('program.mjs',[('''const tanimGunu = () => (program.kilit && ilkTarih <= program.kilit ? ertesiGun(program.kilit) : ilkTarih);
''','''// SÜRÜCÜ BAKIMI 10h (gp13v): devirden SONRA ilk kez kullanılan hesap da öyle: devredilmiş yıla hesap açılmaz, açılış günü yeni yılın ilk günüdür.
const tanimGunu = () => {
  const kapali = [program.kilit, program.yeni_yil?.at(-1)?.K].filter(Boolean).sort().at(-1);
  return kapali && ilkTarih <= kapali ? ertesiGun(kapali) : ilkTarih;
};
''')])
yaz('karsilastir.py',[('''        # öz denetim: kâhinin KENDİ mizanı (beklenen dosya, dal A) — yalnız dal A ve devirsiz senaryoda birebir beklenir
''','''        # SÜRÜCÜ BAKIMI 10h: arşiv Mizan'ında dönem sonu stok fişi; kalemsiz iadenin değeri karşılaştırılamaz (mali_karsilastir IADE_ACIKLAMA). Yalnız 153 ile dönem sonucu (590 / 591) aynı tutarla ayrışıyorsa.
        kalan = [x for x in out["satirlar"] if x["sinif"] == "SINIFLANMADI"]
        farki = {x["anahtar"]: x["program"] - x["kahin"] for x in kalan if x["alan"] == "ana" and x["anahtar"] in ("153", "590", "591")}
        if kalan and len(farki) == len(kalan) and farki.get("153") and not sum(farki.values()) and MK.kalemsiz_iade_var(r, P, o["son"]):
            for x in kalan:
                x["sinif"], x["aciklama"] = "OLCULEMEDI", MK.IADE_ACIKLAMA
        # öz denetim: kâhinin KENDİ mizanı (beklenen dosya, dal A) — yalnız dal A ve devirsiz senaryoda birebir beklenir
''')])
s=open(D+'siniflama.json',encoding='utf-8').read(); d=json.loads(s); n0=len(d['kurallar'])
# s174a: uç durum; devirden sonraki satırlar aynı, yalnız ön izlemenin taksit dağılımı farklı
eski='"sinif": "P", "kimlik": "P-ADAY (devir planı K sonrası kilitsiz iade)", "aciklama": "P (aday — kök neden yazıldı, devirli etki DOĞRULANMADI: program devri uygulamıyor): '
n=s.count(eski); assert n==16,n
s=s.replace(eski,'"sinif": "R", "kimlik": "UÇ DURUM (ön izlemenin taksit dağılımı)", "aciklama": "devirden SONRAKİ bütün satırlar aynı (sürücü bakımı 10); yalnız ön izlemede K\'den sonra yazılmış kilitsiz iadenin taksitlere dağılımı farklı, toplam aynı. Kök neden: ')
yeni=[]
for sen,ay in (("gp12-b25-gider-alinan-para-devirli","05.11.2026"),("gp15v-b26-gider-s95-tahsilat-devirli","03.09.2026")):
    for alan in ("acik_kalem","acik_kalem_turu","cari_net","ekstre_toplam","ekstre_acik_kalem_sayisi","ekstre_satirlar","ekstre_aciklama"):
        yeni.append({"kod":f"R-ALACAK-YAZ-KALEMI/{sen.split('-')[0]}/{alan}","kapsam":"rapor","senaryo":sen,"alan":alan,"anahtar":"D1","sinif":"R","kimlik":"MODELİN SUNUMU (sonraki kâhin bakımı)","aciklama":f"devirde açık Alacak Yaz ({ay}): program kendi kalemiyle taşır (EK-1 M2 A değişmezi: açık kalem listesi devirli = devirsiz); model avansla birlikte toplam satırda taşır. Toplam, yeni yılın ödemesi, gideri ve bakiyesi aynı"})
yeni.append({"kod":"R-S-255-38/gp13v/fatura","kapsam":"rapor","senaryo":"gp13v-b26-gider-yil-siniri-devirli","alan":"fatura","sinif":"R","kimlik":"SORU S-255-38","aciklama":"geçen yıldan karşı yönlü iki açık belge devirden sonra Açık Faturalar'da yalnız aradaki farkla durur; bakiye doğru (kullanıcıya soruldu: 2.5.6'da / şimdi)"})
i=s.rindex(']'); g=s[:i].rstrip(); assert g.endswith('}')
s2=g+',\n'+',\n'.join('  '+json.dumps(k,ensure_ascii=False) for k in yeni)+'\n '+s[i:]
d2=json.loads(s2); assert len(d2['kurallar'])==n0+len(yeni)
open(D+'siniflama.json','w',encoding='utf-8').write(s2); print('kural',n0,'→',len(d2['kurallar']))
# --- düzeltme: arşiv Mizan'ı devirden SONRAKİ raporların yolunda karşılaştırılıyor (yeni_yil_raporu); kural oraya taşındı ---
