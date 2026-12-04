"""Dar kontrol KC-35+SE2 (b2): cari koşucunun 'ilk GÖ adımından sonraki her fark GÖ' süpürmesi bir GÖ-dışı farkı saklıyor mu?
GÖ adımları (koşucunun goMu ölçütüyle) çıkarılmış senaryoda kâhin modeli koşulur; yapım aşaması listesindeki her GÖ kaydının PROGRAM değeri
GÖ'süz kâhinin değeriyle karşılaştırılır. GÖ'süz kâhinle de uyuşmayan kayıt = GÖ'den bağımsız fark (süpürmenin sakladığı aday).
kullanım: python3 -I go-suz.py <kök> <yapım listesi> <ham çıktı klasörü (koşucu --cikti)>"""
import json, subprocess, sys, os, tempfile

kok, liste, ham = sys.argv[1:4]
Y = json.load(open(liste))["kayitlar"]
SEN = os.path.join(kok, "test/bagimsiz/cari/senaryolar")


def go_mu(a, go_ids):
    if a.get("islem") == "odeme" and a.get("gider") is True:
        return True
    if a.get("islem") in ("odeme_duzenle", "karsiligini_yaz"):
        return True
    if a.get("islem") in ("hareket_sil", "hareket_duzenle", "hareket_geri_yukle"):
        h = str(a.get("hareket", ""))
        return h.endswith(":k") or h in go_ids
    return False


senaryolar = sorted({r["senaryo"] for r in Y if r["paket"] == "Gider Ödemesi (GÖ)"})
toplam = sapma = 0
for ad in senaryolar:
    s = json.load(open(os.path.join(SEN, ad + ".json")))
    go_ids, kalan = set(), []
    for a in s["adimlar"]:
        if go_mu(a, go_ids):
            go_ids.add(str(a.get("id")))
            continue
        kalan.append(a)
    s2 = dict(s, adimlar=kalan, ad=ad + "-gosuz")
    fd, yol = tempfile.mkstemp(suffix=".json", dir=os.environ.get("TMPDIR", "/dev/shm"))
    with os.fdopen(fd, "w") as f:
        json.dump(s2, f, ensure_ascii=False)
    out = subprocess.run(["python3", "-I", os.path.join(kok, "test/bagimsiz/cari/model.py"), yol, "--mutasyon", "0", "--kural", "2.5.0"], capture_output=True, text=True)
    os.unlink(yol)
    if out.returncode:
        print(ad, "MODEL HATASI", out.stderr[-500:])
        continue
    den = json.loads(out.stdout)["denetimler"]
    for r in Y:
        if r["senaryo"] != ad or r["paket"] != "Gider Ödemesi (GÖ)":
            continue
        toplam += 1
        k = r["anahtar"]
        p = r["program"]
        g = den.get(k, {}).get("b", "<yazılmadı>") if isinstance(den.get(k), dict) else den.get(k, "<yazılmadı>")
        ok = (g == p)
        # GÖ'süz kâhin yazmıyorsa: GÖ adımının kendi anahtarı ya da programda olmayan hareketin okunamadı'sı beklenir
        if not ok and g == "<yazılmadı>":
            idp = k.split(":")
            ok = (idp[0] == "adim" and idp[1] in go_ids) or p in ("okunamadı",) or any(x in go_ids for x in idp)
        # Y35-7 etiketi: yalnız label farkı (G8)
        if not ok and isinstance(g, dict) and isinstance(p, dict):
            ok = {**g, "label": ""} == {**p, "label": ""}
            etiket = ok
        if not ok:
            sapma += 1
            print("SAPMA", ad, k, "program", json.dumps(p, ensure_ascii=False)[:150], "| GÖ'süz kâhin", json.dumps(g, ensure_ascii=False)[:150])
print("GÖ kaydı", toplam, "· GÖ'süz kâhinle açıklanamayan", sapma)
