# gider-hakem-255.json'daki beklenenler programı GÖRMEDEN yazılmış cari modelinden (test/bagimsiz/cari/model.py) gelir. Bu betik dosyayı modelle yeniden karşılaştırır; --yaz beklenenleri yeniler.
# Kullanım: python3 -I test/fixtures/gider-hakem-255.py [--yaz]
import importlib.util, json, os, sys
from datetime import date, timedelta

B = os.path.dirname(os.path.abspath(__file__))
YOL = os.path.join(B, "gider-hakem-255.json")
sys.dont_write_bytecode = True
s = importlib.util.spec_from_file_location("model", os.path.join(B, "..", "bagimsiz", "cari", "model.py"))
M = importlib.util.module_from_spec(s)
s.loader.exec_module(M)
g = lambda n: (date(2026, 8, 1) + timedelta(days=n)).isoformat()
TUR = {"S": "satis", "A": "alis", "B": "borc", "C": "alacak"}


def hesapla(olay):
    """olay: [[gün, tür, bin TL, (iadede satışın sırası)]…] → (giderler, bakiye) TL; model susarsa None."""
    adim = [dict(id="z", islem="cari_ac", ad="X", isim="Hakem", tarih="2026-07-01", tur="diger")]
    isaretli = []
    for i, (gun, tur, n, *ref) in enumerate(olay):
        d = g(gun)
        if tur in "SA":
            adim.append(dict(id=f"f{i}", islem="fatura", ad=f"F{i}", cari="X", tur=TUR[tur], tutar=str(n * 1000), adet=n, tarih=d))
        elif tur == "I":
            adim.append(dict(id=f"i{i}", islem="iade", ad=f"R{i}", fatura=f"F{ref[0]}", adet=n, tarih=d))
        elif tur in "BC":
            adim.append(dict(id=f"b{i}", islem=TUR[tur], cari="X", tutar=str(n * 1000), tarih=d))
        elif tur == "T":
            adim.append(dict(id=f"t{i}", islem="tahsilat", cari="X", tutar=str(n * 1000), tarih=d))
        else:  # O işaretsiz, G baştan işaretli, M sonradan işaretli ödeme
            adim.append(dict(id=f"o{i}", islem="odeme", cari="X", tutar=str(n * 1000), tarih=d, **({"gider": True} if tur == "G" else {})))
            if tur == "M":
                adim.append(dict(id=f"y{i}", islem="odeme_duzenle", odeme=f"o{i}", gider=True))
            if tur != "O":
                isaretli.append((i, n))
    m = M.Model(dict(dil="destekofis-cari/3", ad="hakem", bugun="2026-12-20", adimlar=adim), 0, "2.5.0")
    m.kos()
    if m.sus_dkm:
        return None
    return [n * 1000 - (m.odemeler[f"o{i}"].get("acik") or 0) // 100 for i, n in isaretli], m.bakiye("X") // 100


if __name__ == "__main__":
    veri = json.load(open(YOL, encoding="utf-8"))
    fark = 0
    for x in veri["diziler"]:
        r = hesapla(x["olay"])
        if r is None or list(r) != [x["gider"], x["bakiye"]]:
            fark += 1
            if "--yaz" in sys.argv and r is not None:
                x["gider"], x["bakiye"] = r
            else:
                print("FARK", x, r)
    if "--yaz" in sys.argv:
        satir = ",\n".join("  " + json.dumps(x, ensure_ascii=False, separators=(",", ":")) for x in veri["diziler"])
        open(YOL, "w", encoding="utf-8", newline="\n").write('{ "diziler": [\n' + satir + "\n] }\n")
    print(len(veri["diziler"]), "dizi, fark", fark)
    sys.exit(1 if fark and "--yaz" not in sys.argv else 0)
