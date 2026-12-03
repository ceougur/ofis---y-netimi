"""Ç6-ÖN: VAR OLAN karşılaştırma satırları (mali olmayan) taban ↔ yeni fark.json'da birebir mi. Kullanım: fark_gerileme.py <taban klasör> <yeni klasör>
Mali satırlar (gt_ / bil_ / deg_ / mali_ / *_yanit) ve raporun 'mali_eslesme' / 'ozet' alanı dışarıda; ozet mali satırlar çıkarılarak yeniden sayılır."""
import json, sys, glob, os, collections

T, Y = sys.argv[1], sys.argv[2]
MALI = ("gt_", "bil_", "deg_", "mali_")


def mali(x):
    return str(x.get("alan", "")).startswith(MALI)


def norm_rapor(r):
    r = dict(r)
    r.pop("mali_eslesme", None)
    r.pop("ozet", None)
    r["satirlar"] = [x for x in r.get("satirlar") or [] if not mali(x)]
    return r


top = ayni = 0
farkli = []
sinif_t = collections.Counter()
sinif_y = collections.Counter()
for f in sorted(glob.glob(os.path.join(Y, "*.fark.json"))):
    ad = os.path.basename(f)
    tf = os.path.join(T, ad)
    top += 1
    if not os.path.exists(tf):
        farkli.append(f"{ad}: TABANDA YOK")
        continue
    a = json.load(open(tf, encoding="utf-8"))
    b = json.load(open(f, encoding="utf-8"))
    for d, c in ((a, sinif_t), (b, sinif_y)):
        for r in (d.get("raporlar") or {}).values():
            for x in r.get("satirlar") or []:
                if not mali(x):
                    c[x.get("sinif")] += 1
    ra = {k: norm_rapor(v) for k, v in (a.get("raporlar") or {}).items()}
    rb = {k: norm_rapor(v) for k, v in (b.get("raporlar") or {}).items()}
    oa = {k: v for k, v in a.items() if k != "raporlar"}
    ob = {k: v for k, v in b.items() if k != "raporlar"}
    fk = []
    if json.dumps(oa, sort_keys=True, ensure_ascii=False) != json.dumps(ob, sort_keys=True, ensure_ascii=False):
        for k in sorted(set(oa) | set(ob)):
            if json.dumps(oa.get(k), sort_keys=True, ensure_ascii=False) != json.dumps(ob.get(k), sort_keys=True, ensure_ascii=False):
                fk.append(f"kök/{k}: {json.dumps(oa.get(k), ensure_ascii=False)[:160]} → {json.dumps(ob.get(k), ensure_ascii=False)[:160]}")
    for k in sorted(set(ra) | set(rb)):
        if json.dumps(ra.get(k), sort_keys=True, ensure_ascii=False) != json.dumps(rb.get(k), sort_keys=True, ensure_ascii=False):
            sa = {(x["alan"], str(x["anahtar"])): x for x in (ra.get(k) or {}).get("satirlar") or []}
            sb = {(x["alan"], str(x["anahtar"])): x for x in (rb.get(k) or {}).get("satirlar") or []}
            for kk in sorted(set(sa) | set(sb)):
                if json.dumps(sa.get(kk), sort_keys=True, ensure_ascii=False) != json.dumps(sb.get(kk), sort_keys=True, ensure_ascii=False):
                    xa, xb = sa.get(kk) or {}, sb.get(kk) or {}
                    fk.append(f"{k} {kk[0]}:{kk[1]} program {json.dumps(xa.get('program'), ensure_ascii=False)[:60]}→{json.dumps(xb.get('program'), ensure_ascii=False)[:60]} kâhin {json.dumps(xa.get('kahin'), ensure_ascii=False)[:60]}→{json.dumps(xb.get('kahin'), ensure_ascii=False)[:60]} sınıf {xa.get('sinif')}→{xb.get('sinif')}")
            if not any(x.startswith(k + " ") for x in fk):
                diffkeys = [z for z in set((ra.get(k) or {})) | set((rb.get(k) or {})) if json.dumps((ra.get(k) or {}).get(z), sort_keys=True) != json.dumps((rb.get(k) or {}).get(z), sort_keys=True)]
                fk.append(f"{k}: rapor alanları farklı {sorted(diffkeys)}")
    if fk:
        farkli.append(f"{ad}: {len(fk)} FARK — " + " | ".join(fk[:8]))
    else:
        ayni += 1
print(f"VAR OLAN KARŞILAŞTIRMA GERİLEMESİ (mali satırlar dışarıda): {top} senaryo, BİREBİR {ayni}, FARKLI {top - ayni}")
print("SINIF (mali dışı) taban", dict(sinif_t))
print("SINIF (mali dışı) yeni ", dict(sinif_y))
for x in farkli:
    print("  " + x)
