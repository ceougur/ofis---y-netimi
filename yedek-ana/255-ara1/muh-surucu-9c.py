# Muhasebe sürücüsü bakım 9, üçüncü bölüm: kapsam denetiminin bilgi eşlemesi ve dört açıklanmış sınıf
import sys, json
A=sys.argv[1]; K=f"{A}/test/bagimsiz/muhasebe-surucu/"
def ac(p): return open(K+p,encoding="utf-8").read()
def yaz(p,s): open(K+p,"w",encoding="utf-8").write(s)
s=ac("mali_karsilastir.py"); e='''        req |= {("bil_bilgi", str(c)) for c in k.get("bilgi") or []}'''; assert s.count(e)==1
yaz("mali_karsilastir.py", s.replace(e,'''        req |= {("bil_bilgi", BILGI.get(_kd_kanon(str(c)), str(c))) for c in k.get("bilgi") or []}'''))
m=ac("siniflama.json")
eski=[x for x in m.split("\n") if '"kod": "U-C6ON-BE-KDV-MAHSUPSUZ-AY"' in x]; assert len(eski)==1
yeni=[]
def ekle(**k): yeni.append("  "+json.dumps(k,ensure_ascii=False)+",")
for sen,rap in (("s01-satis-tahsilat-nakit","bil"),("s02-ihracat-tevkifat","bil"),("s04-gider-yansitma-stopaj-devir","bil"),("s06-esmm-gelen-smm","bil"),("s220-b23-iptal-pesinli-ve-tahsilatli","bil2")):
    ekle(kod=f"K-255-BITEN-AY-SON-GUN/{sen.split('-')[0]}",kapsam="rapor",senaryo=sen,rapor=rap,alan="bil_bilgi",anahtar="biten-ay-mahsupsuz",sinif="K",kimlik="KÂHİN BAKIMINA GİRDİ (2.5.6): ayın son günü",
         aciklama="2.5.5 (24.12.2026): tablonun günü ayın SON GÜNÜ. Program o ayı bitmiş sayar ve mahsupsuz olduğunu yazar (ayın mahsup fişi de ay sonu tarihlidir); kâhin ayın sonu < tablo günü ister. Yalnız bilgi satırı: Durum ve sayılar aynı.")
for al in ("deg_deger","deg_miktar","deg_birim","deg_toplam"):
    ekle(kod=f"O-255-DEGERLEME-UCU/{al}",kapsam="rapor",senaryo="s221-b23-iptal-stoklu",rapor="d2",alan=al,sinif="OLCULEMEDI",kimlik="TASARIM fatura-1 §3.8",
         aciklama="2.5.5: iptal edilmiş stoklu belgenin iptal gününe kadarki malı yalnız Gelir Tablosu ve Bilanço'nun okumasında sayılır (s221 gt2 / gt3 / gty / bil3 kâhinle AYNI). `stock-valuation` okuma ucunun ekranı yok; bugünkü stok hareketlerini okur.")
ekle(kod="O-255-SUPHELI-KART-TAKSITI/s237",kapsam="rapor",senaryo="s237-b24-mevcut-borc-karti-kdv-payi-devirli",alan="kart_acik_taksitler",sinif="OLCULEMEDI",kimlik="EŞLEME (şüpheli pay)",
     aciklama="2.5.5: tamamı şüpheliye alınmış borcun taksiti. Devir planının taksit satırı kartın KENDİ kalanıdır (şüpheli payı dahil, devredilmemiş dosyanın kartıyla aynı); şüpheli tutar ayrı `supheli` satırında ve kâhinle AYNI. Kâhin taksiti şüpheli pay düşülmüş verir (açık taksit yok).")
yeni_m=m.replace(eski[0],"\n".join(yeni)); json.loads(yeni_m); yaz("siniflama.json",yeni_m); print("tamam", len(yeni))
