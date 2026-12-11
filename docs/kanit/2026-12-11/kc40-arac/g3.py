# kc40 G3: taban kâhin (t252-ud4586e-son kopyası) ↔ bakım 40 kâhini; tabanın BÜTÜN elle senaryoları × kural (2.5.0, 2.4.9) + üretici (s1, ux18, m2, c5c, m28) tohum 1–10 × 120.
# Her fark sınıflanır; sınıfa girmeyen = BEKLENMEYEN (çıkış 1). Kullanım: python3 -I -B g3.py <eski cari klasörü> <yeni cari klasörü>
import json, os, sys, subprocess, importlib.util, collections
ESKI, YENI = sys.argv[1], sys.argv[2]
def yukle_model(d, ad):
    sp = importlib.util.spec_from_file_location(ad, os.path.join(d, "model.py")); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); return m
ME, MY = yukle_model(ESKI, "model_eski"), yukle_model(YENI, "model_yeni")
def kos(M, s, kural):
    m = M.Model(json.loads(json.dumps(s)), 0, kural); r = m.kos()
    return {k: v["b"] for k, v in r["denetimler"].items()}, list(r["belirsiz"]), m
isler = []
sd = os.path.join(ESKI, "senaryolar")
for f in sorted(os.listdir(sd)):
    if f.endswith(".json"):
        s = json.load(open(os.path.join(sd, f), encoding="utf-8"))
        if s.get("dil") == ME.DIL:
            isler.append((f.replace(".json", ""), s))
for tur in ("s1", "ux18", "m2", "c5c", "m28"):
    for t in range(1, 11):
        out = subprocess.run([sys.executable, "-I", os.path.join(ESKI, "uretici.py"), "--tur", tur, "--tohum", str(t), "--islem", "120"], capture_output=True, check=True, text=True).stdout
        isler.append(("rastgele-%s-%d" % (tur, t), json.loads(out)))
ELLE_DEGISEN = {"d71-c5c-mahsup-kilit-komsular", "d80-c5c-s-kldk-2-kilit-kalkinca-sus", "d82-c5c-fazla-odeme-taksitli-fatura-iadesi"}
BEL_SINIF = ("Y35-13", "S-KLDK-2", "Y23-6 (ii)", "C13.4 (11)", "Ç7b", "BİLİNEN SINIF", "1.6 ADAYI", "§52")
say = collections.Counter(); beklenmeyen = []; dokum = []
for kural in ("2.5.0", "2.4.9"):
    for ad, s in isler:
        try:
            de, be, _ = kos(ME, s, kural)
        except SystemExit as e:
            de, be = {"__RET__": str(e)}, []
        try:
            dy, by, my = kos(MY, s, kural)
        except SystemExit as e:
            dy, by, my = {"__RET__": str(e)}, [], None
        say["koşu"] += 1
        fk = sorted(k for k in set(de) | set(dy) if de.get(k, "YOK") != dy.get(k, "YOK"))
        fb = sorted(set(be) ^ set(by))
        if not fk and not fb:
            continue
        say["farklı koşu"] += 1
        tak = {a["ad"] for a in s["adimlar"] if a["islem"] == "fatura" and a.get("taksit")}
        iadeli = {a["fatura"] for a in s["adimlar"] if a["islem"] == "iade"} & tak
        iz = getattr(my, "_iz15", {}) if my else {}
        sahip = {}
        for a in s["adimlar"]:
            if a["islem"] in ("fatura", "kart_ac") and a.get("ad"):
                sahip[a["ad"]] = a.get("cari")
        for a in s["adimlar"]:
            if a["islem"] == "iade" and a.get("ad"):
                sahip[a["ad"]] = sahip.get(a.get("fatura"))
        import re as _re
        sus_cari = set()
        for b in be:
            if any(x in b for x in ("Y35-13", "S-KLDK-2", "C13.4 (11)", "Ç7b")):
                sus_cari |= set(_re.findall(r"cari (\S+?)[ :,]", b + " "))
        def sahibi(p):
            if len(p) >= 3 and p[1] == "cari": return p[2]
            if len(p) >= 4 and p[1] == "kart" and p[2] == "fatura": return sahip.get(p[3])
            if len(p) >= 3 and p[1] in ("fatura", "kart"): return sahip.get(p[2])
            return None
        for k in fk:
            p = k.split(":")
            sinif = None
            if kural != "2.5.0":
                sinif = None
            elif ad in ELLE_DEGISEN:
                sinif = "elle tablosu değişen senaryo (d71 / d80 / d82 — Y40-2 / Y40-3 / Y40-1 (b))"
            elif len(p) >= 4 and p[1] == "kart" and p[2] == "fatura" and p[3] in iadeli and k not in de:
                sinif = "iadesi olan taksitli faturanın kendi kartı görünür (iadeIz; değer yeni değil)"
            elif len(p) >= 4 and p[1] == "fatura" and p[2] in iadeli and k not in de and dy.get(k) == 0 and p[-1] in ("gosterilen", "kartta"):
                sinif = "Y40-1 (b): iadesi olan taksitli faturada kendi açık 0 → gösterilen / kartta 0"
            elif sahibi(p) and "kc40" in iz.get(sahibi(p), set()):
                sinif = "Y40-3 / Y40-4 kilit adımı kurallı cari (iz kc40)"
            elif sahibi(p) and sahibi(p) in sus_cari:
                sinif = "tabanda SUS olan cari değerle (Y35-13 (b) / (c), C13.4 (11) Ç7b kalktı)"
            if sinif is None:
                beklenmeyen.append("%s %s %s: eski %s · yeni %s" % (kural, ad, k, de.get(k, "YOK"), dy.get(k, "YOK")))
                sinif = "BEKLENMEYEN"
            say[sinif] += 1
            dokum.append("%s\t%s\t%s\t%s\t%s\t%s" % (kural, ad, k, json.dumps(de.get(k, "YOK"), ensure_ascii=False), json.dumps(dy.get(k, "YOK"), ensure_ascii=False), sinif))
        for b in fb:
            yon = "eski" if b in be else "yeni"
            sinif = "belirsiz (bakım 40 sınıfı)" if kural == "2.5.0" and any(x in b for x in BEL_SINIF) else None
            if sinif is None:
                # kural 2.5.0'da elle tablosu değişen senaryonun belirsiz farkı da sınıflıdır
                sinif = "belirsiz (d71 / d80 / d82)" if kural == "2.5.0" and ad in ELLE_DEGISEN else "BEKLENMEYEN"
            if sinif == "BEKLENMEYEN":
                beklenmeyen.append("%s %s belirsiz (%s): %s" % (kural, ad, yon, b[:200]))
            say[sinif] += 1
            dokum.append("%s\t%s\tbelirsiz-%s\t%s\t\t%s" % (kural, ad, yon, b[:300].replace("\t", " "), sinif))
print("G3 — koşu %d, farklı koşu %d" % (say["koşu"], say["farklı koşu"]))
for k, v in sorted(say.items()):
    if k not in ("koşu", "farklı koşu"):
        print("  %s: %d" % (k, v))
print("DÖKÜM (kural, senaryo, anahtar, eski, yeni, sınıf):")
for d in dokum: print("  " + d)
print("BEKLENMEYEN %d" % len(beklenmeyen))
for b in beklenmeyen[:60]: print("  ! " + b)
print("# tests %d\n# pass %d\n# fail %d" % (say["koşu"], say["koşu"] - len({(x.split(" ")[0], x.split(" ")[1]) for x in beklenmeyen}), len({(x.split(" ")[0], x.split(" ")[1]) for x in beklenmeyen})))
sys.exit(1 if beklenmeyen else 0)
