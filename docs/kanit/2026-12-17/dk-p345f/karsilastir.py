# dk-p345f — matris çıktılarını karşılaştırır: python3 -I karsilastir.py <önek>  (out/<önek>-{f,d,e}-{utc,ist}.json)
import json, sys
O = "/root/destek-ortam/dk-p345f/out/"
on = sys.argv[1]
R = {(v, z): json.load(open(f"{O}{on}-{v}-{z}.json")) for v in "fde" for z in ("utc", "ist")}
for z in ("utc", "ist"):
    for v in "fde":
        r = R[(v, z)]
        print(f"[{v} {z}] fark27: {sorted(r['fark27'])}  fark28: {sorted(r.get('fark28', {}))}  devir2: {r.get('devir2', {}).get('durum')}  ozet27: {'aynı' if r['ozet27'] is None else 'FARK'}  mizan27: {'aynı' if r['mizan27'] is None else 'FARK'}  ozet28: {r.get('ozet28') if r.get('ozet28') == 'aynı' else 'FARK'}  mizan28: {r.get('mizan28') if r.get('mizan28') == 'aynı' else 'FARK'}  degismez: {sorted(r['degismez27'])}")
# hücre hücre: f ile d / e, devirli ve devirsiz taraf (2027) ve 2028
def hucre(r, side, kod): return json.dumps(r["hucre27"][side]["hucre"][kod], sort_keys=True)
for z in ("utc", "ist"):
    f, d, e = R[("f", z)], R[("d", z)], R[("e", z)]
    kodlar = list(f["hucre27"]["devirli"]["hucre"])
    for kod in kodlar:
        fd = hucre(f, "devirli", kod) == hucre(d, "devirli", kod)
        fe = hucre(f, "devirli", kod) == hucre(e, "devirli", kod)
        ds = hucre(f, "devirsiz", kod) == hucre(d, "devirsiz", kod) == hucre(e, "devirsiz", kod)
        h28 = lambda r: json.dumps(r.get("hucre28", {}).get(kod), sort_keys=True)
        f28d, f28e = h28(f) == h28(d), h28(f) == h28(e)
        lg = json.dumps(f["log"]["devirli"].get(kod)) == json.dumps(d["log"]["devirli"].get(kod)) == json.dumps(e["log"]["devirli"].get(kod)) and json.dumps(f["log"]["devirsiz"].get(kod)) == json.dumps(f["log"]["devirli"].get(kod))
        print(f"{z} {kod}: f=d {fd} f=e {fe} | 2028 f=d {f28d} f=e {f28e} | devirsiz üç kod aynı {ds} | log aynı {lg} | fark27 f/d/e {kod in f['fark27']}/{kod in d['fark27']}/{kod in e['fark27']} | fark28 f/d/e {kod in f.get('fark28',{})}/{kod in d.get('fark28',{})}/{kod in e.get('fark28',{})}")
# TZ eşitliği
for v in "fde":
    a, b = R[(v, "utc")], R[(v, "ist")]
    print(v, "utc=ist fark27", json.dumps(a["fark27"], sort_keys=True) == json.dumps(b["fark27"], sort_keys=True), "fark28", json.dumps(a.get("fark28"), sort_keys=True) == json.dumps(b.get("fark28"), sort_keys=True))
