# Cari sürücüsünün BİLİNEN listesi, 2.5.5 birleşik ağacı (ana oturum, 24.12.2026): kapanan kayıtlar çıkar, açıklanmış dört sınıf nedeniyle girer.
# Kullanım: python3 -I bilinen-255.py <kahin ağacı> <fark klasörlerinin joker yolu>
import json, sys, glob, re, collections
A, J = sys.argv[1], sys.argv[2]
yol = f"{A}/test/bagimsiz/cari/BILINEN.json"
metin = open(yol, encoding="utf-8").read(); d = json.loads(metin)
fark = {}
for f in glob.glob(f"{J}/*.fark.json"):
    s = f.split("/")[-1][: -len(".fark.json")]; fark[s] = json.load(open(f, encoding="utf-8"))
# d44: ilk koşuda sürücü onay sorusunu (S-MMI-7) yanıtlamıyordu; düzeltilen sürücünün koşusu okunur (0 fark)
yeni = json.load(open("/root/destek-ortam/ana-yk/ek-tmp/cari-d44/d44-c5-s155-s158.fark.json", encoding="utf-8")); assert yeni["toplam"] == 286 and not yeni["farklar"]
fark["d44-c5-s155-s158"] = yeni
kapali = set()
for f in glob.glob(J + ".txt"):
    sen = None
    for s in open(f, encoding="utf-8", errors="replace"):
        m = re.match(r"^([a-z0-9][\w\-çğıöşü]*): (\d+)/(\d+) tuttu", s)
        if m: sen = m.group(1); continue
        m = re.match(r"^\s+✗ \[BİLİNEN KAPANDI[^\]]*\] (.+?): program ", s)
        if m: kapali.add((sen, m.group(1)))
once = len(d["kayitlar"])
kal = [k for k in d["kayitlar"] if (k["senaryo"], k["anahtar"]) not in kapali]
cikan = once - len(kal); assert cikan == len(kapali), (cikan, len(kapali))
ORTAK = "2.5.5 BİRLEŞİM 24.12.2026 (ana oturum; aday fd4c21a56 / kâhin 96011c850)"
SINIF = [
 (r"^k49-11-", "Ödeme Hatırlatma anahtarları (sürücü okumuyor, 2.5.6)", "Kâhin beklentisi DOĞRU; sürücü Ödeme Hatırlatma ekranını okumuyor (program 'okunamadı'). Davranış programda gizli kabul testleriyle ve test/odeme-hatirlatma testleriyle sınandı."),
 (r"^k49-(08|09|10)-", "Yeni Borç kartının maddesi (kâhin 2.5.6)", "Kâhin beklentisi EKSİK: model 'Yeni Borç' kartının B 120 / A 600 maddesini yazmıyor; program 600 TL'yi yazıyor (doğru). Kartın taksitleri, Kalan ve avans payı modelle aynı."),
 (r"^gp0[57]-", "Kurulamayan kurgu (kâhin 2.5.6)", "Kurgu programda oluşamaz: Şüpheli Alacak yalnız müşteri carisinde açılır, Gider Ödemesi yalnız tedarikçi / diğer carisindedir ve şüpheli kaydı olan carinin türü değiştirilemez. Senaryo kâhinde yeniden kurulur."),
 (r"^k51-05-", "Kısmen kapanmış Mevcut Borç kartı geri yüklenmez (bilinen sınır, 2.5.6)", "Kâhin beklentisi DOĞRU; program silinen kartı geri yüklemez ve nedenini yazar. 2.5.4'te de aynı; borç ve Kasa doğru, kalan borca yeni kart açılır. Sürüm belgesinin bilinen sınırlarında yazılı."),
]
ek = []
for s in sorted(fark):
    for x in fark[s]["farklar"]:
        if x.get("sinif") == "BİLİNEN KAPANDI" or (s, x["anahtar"]) in kapali or "KAPANDI" in str(x.get("etiket", "")) + str(x.get("sinif", "")): continue
        for r, paket, neden in SINIF:
            if re.match(r, s): break
        else:
            sys.exit(f"SINIFSIZ FARK: {s} {x['anahtar']}")
        ek.append({"senaryo": s, "anahtar": x["anahtar"], "kural": "2.5.0", "paket": paket, "kaynak": ORTAK, "beklenen": x["beklenen"], "program": x["program"], "kahinKurali": x["kural"], "neden": neden,
                   "dogrulama": "Ana oturum koşusu (UTC, altı parça, 24.12.2026): fark yeniden üretildi, nedeni koddan ve ekrandan okundu; D BM-255-KAHIN-SURUCU ve BM-255-KART-GERI-YUKLE."})
var = {(k["senaryo"], k["anahtar"]) for k in kal}
assert not [e for e in ek if (e["senaryo"], e["anahtar"]) in var]
d["kayitlar"] = kal + ek
d["aciklama"] += (" · 2.5.5 BİRLEŞİMİ (24.12.2026; ana oturum): Gider Ödemesi sürücüye bağlandı, " + str(cikan) + " kayıt kapandı ve çıktı; dört sınıf girdi (" + str(len(ek)) +
  " kayıt): k49-11 Ödeme Hatırlatma anahtarları (sürücü okumuyor), k49-08…-10 'Yeni Borç' kartının maddesi (kâhin beklentisi EKSİK), gp05 / gp07 programda kurulamayan kurgu (kâhin senaryosu değişecek), k51-05 kısmen kapanmış Mevcut Borç kartının geri yüklenmemesi (bilinen sınır).")
gir = 1 if metin.startswith('{\n "') else 2
open(yol, "w", encoding="utf-8").write(json.dumps(d, ensure_ascii=False, indent=gir) + ("\n" if metin.endswith("\n") else ""))
print("önce", once, "· çıkan", cikan, "· giren", len(ek), "· sonra", len(d["kayitlar"]), dict(collections.Counter(e["paket"] for e in ek)))
