# S7-B1: incele.mjs JSON'larının özeti (dört bakiye + başarısız denetimler + taban günlüğü). Kullanım: python3 -I ozet.py <json...>
import json, sys
for p in sys.argv[1:]:
    d = json.load(open(p, encoding="utf-8"))
    print(f"== {p.split('/')[-1]} · TZ {d.get('tz')} · kilit {d.get('lock')} · kapsam {d.get('coverage')} · cari {d.get('cariSayisi')} · farklı {d.get('farkliSayisi')} · cari toplam(kilit) {d.get('cariToplamKilit')} · AnaDefter cari toplam(kilit) {d.get('anaDefterCariToplamKilit')}")
    print(f"   Hesap 120 (kilit günü): {d.get('hesap120')}")
    fl = (d.get('mutabakat') or {}).get('failures', [])
    print("   Başarısız: " + "; ".join(f"{f['code']}[sev={f.get('severity')},notice={f.get('notice')},count={f.get('count')},gate={f.get('gateCount')},fark={f.get('difference')}]" for f in fl))
    if 'testinEngelleyenListesi' in d: print(f"   Testin 'engelleyen' süzgeci: {d['testinEngelleyenListesi']}")
    for r in d.get('farkli', []):
        print(f"   FARK {r.get('ref')} {r.get('ad')}: AnaDefter {r.get('anaDefter')} (SQL {r.get('anaDefterSql')}) · cari ekstresi {r.get('cariEkstresi')} · fark {r.get('fark')} · Cari Mizanı {r.get('cariMizani')}")
        de = {(x['entry'], x['account']): x for x in r.get('defterSatirlari', [])}
        cl = {}
        for x in r.get('cariSatirlari', []):
            cl.setdefault(x['id'], []).append(x)
        for k, x in de.items():
            print(f"      defter(≤kilit) {x['date']} {x['entry']} {x['account']} {x['net']}")
        for x in r.get('cariSatirlari', []):
            if x['date'] <= d['lock']: print(f"      cari(≤kilit)   {x['date']} {x['id']} {x['kind']} B{x['debit']} A{x['credit']} {x['desc'][:50]}")
    for l in d.get('integrityLog', []):
        if l['action'] in ('baseline', 'scan'): print(f"   LOG {l['action']} {l['at']} {l['codes']}")
