import json,sys
for d in sys.argv[1:]:
    y=json.load(open(d+'/yeni.json')); o=json.load(open(d+'/onceki.json'))
    for k in ('ilk','yeniden','subat'):
        f=[no for no in y[k] if json.dumps(y[k][no])!=json.dumps(o[k][no])]; print(d,k,f)
