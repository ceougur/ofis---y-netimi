import json, sys
for f in sys.argv[1:]:
    d = json.load(open(f))
    print("==", f)
    for k in ["lock", "devirsizIade", "devirsizDuzenle", "devirsizKirmizi", "devir", "devirNeden", "devirSonrasiKirmizi", "devirliIade", "devirliDuzenle", "devirliKirmizi", "esit", "hata"]:
        if k in d:
            print(" ", k, json.dumps(d[k], ensure_ascii=False)[:900])
    for side in ["devirsiz", "devirli"]:
        if side in d:
            for key, val in d[side].items():
                print(f"  {side}.{key}", json.dumps(val, ensure_ascii=False)[:500])
