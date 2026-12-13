"""KB-2b G3: eski (bakım 20, 974436858) ↔ yeni kâhin — bütün elle senaryolar (+ isteğe bağlı rastgele tohumlar); düz anahtar farkı."""
import sys, copy, json, importlib.util, os, traceback
ESKI, YENI = sys.argv[1], sys.argv[2]
mod = sys.argv[3] if len(sys.argv) > 3 else "elle"

def yukle(kok, ad):
    sys.path.insert(0, kok)
    for m in ("model", "senaryolar_elle", "uretici"):
        sys.modules.pop(m, None)
    import model, senaryolar_elle
    try:
        import uretici
    except Exception:
        uretici = None
    sys.path.pop(0)
    return model, senaryolar_elle, uretici

def duz(x, on="", out=None):
    out = {} if out is None else out
    if isinstance(x, dict):
        if not x:
            out[on] = {}
        for k, v in x.items():
            duz(v, f"{on}/{k}" if on else str(k), out)
    elif isinstance(x, list):
        if not x:
            out[on] = []
        for i, v in enumerate(x):
            duz(v, f"{on}/{i}", out)
    else:
        out[on] = x
    return out

def kos(M, E, s, tanim=True):
    x = dict(s)
    if tanim:
        x.update(copy.deepcopy(E.TANIM))
    out = {}
    for et in M.dal_etiketleri(x):
        try:
            r = M.kos(x, M.Kurallar.etiketten(et))
            r = {k: v for k, v in r.items() if k not in ("dil", "kurallar")}
            out[et] = duz(json.loads(json.dumps(r, default=str)))
        except AssertionError as e:
            out[et] = {"__SUS__": str(e)[:160]}
        except Exception as e:
            out[et] = {"__HATA__": type(e).__name__ + ": " + str(e)[:160]}
    return out

if mod == "rastgele":
    def hepsi(kok):
        M, E, U = yukle(kok, "")
        out = {}
        for t in range(1, 21):
            s = U.uret(t)
            out[f"t{t}"] = kos(M, E, s, tanim=False)
            out[f"t{t}-devirsiz"] = kos(M, E, U.devirsiz(s), tanim=False)
        return out
    re_all, ry_all = hepsi(ESKI), hepsi(YENI)
    degisen = 0
    for ad in re_all:
        for et in sorted(set(re_all[ad]) | set(ry_all[ad])):
            a, b = re_all[ad].get(et, {}), ry_all[ad].get(et, {})
            fark = sorted(k for k in set(a) | set(b) if a.get(k, "<YOK>") != b.get(k, "<YOK>"))
            print(f"{ad} [{et}] {'SUS' if '__SUS__' in b else ('HATA' if '__HATA__' in b else 'koştu')} (eski: {'SUS' if '__SUS__' in a else ('HATA' if '__HATA__' in a else 'koştu')}) fark {len(fark)}")
            if fark:
                degisen += 1
                for k in fark[:60]:
                    print(f"   {k}: {json.dumps(a.get(k,'<YOK>'),ensure_ascii=False)[:160]} -> {json.dumps(b.get(k,'<YOK>'),ensure_ascii=False)[:160]}")
    print(f"# rastgele {len(re_all)} koşu; değişen {degisen}")
    sys.exit(0)
Me, Ee, _ = yukle(ESKI, "eski")
eski_sen = {s["ad"]: s for s in Ee.SENARYOLAR}
res_e = {ad: kos(Me, Ee, s) for ad, s in eski_sen.items()}
My, Ey, _ = yukle(YENI, "yeni")
yeni_sen = {s["ad"]: s for s in Ey.SENARYOLAR}
ortak = [a for a in yeni_sen if a in eski_sen]
yeni_ad = [a for a in yeni_sen if a not in eski_sen]
degisen = 0
for ad in ortak:
    ry = kos(My, Ey, yeni_sen[ad])
    re_ = res_e[ad]
    for et in sorted(set(ry) | set(re_)):
        a, b = re_.get(et, {}), ry.get(et, {})
        fark = sorted(k for k in set(a) | set(b) if a.get(k, "<YOK>") != b.get(k, "<YOK>"))
        if fark:
            degisen += 1
            print(f"## {ad} [{et}] {len(fark)} anahtar")
            for k in fark[:400]:
                print(f"   {k}: {json.dumps(a.get(k,'<YOK>'),ensure_ascii=False)[:160]} -> {json.dumps(b.get(k,'<YOK>'),ensure_ascii=False)[:160]}")
print(f"# ortak {len(ortak)} senaryo; değişen (senaryo×dal) {degisen}; yeni senaryolar {len(yeni_ad)}: {yeni_ad}")
