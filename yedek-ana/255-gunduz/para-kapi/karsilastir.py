import json, sys, os
S = sys.argv[1]
e, y = (json.load(open(f'{S}/{a}.json', encoding='utf-8')) for a in ('eski', 'yeni'))
print('ölçüm (ms; ilk / orta)            eski            yeni            fark(ilk)')
for k in list(e['olcum']) + [k for k in y['olcum'] if k not in e['olcum']]:
    p, q = e['olcum'].get(k), y['olcum'].get(k)
    if not p or not q: print(f'  {k:28s} eski {p} yeni {q}'); continue
    print(f"  {k:28s} {p['ilk']:>7} / {p['orta']:<7} {q['ilk']:>7} / {q['orta']:<7} {q['ilk'] - p['ilk']:+d} · döngü {p['dongu']} → {q['dongu']}")
a = y['olcum']['devirli-cariListesi']['ilk'] - e['olcum']['devirli-cariListesi']['ilk']
de, dy = e['dosya']['canli'], y['dosya']['canli']
print(f"(a) devirden sonraki İLK Cari Listesi farkı {a:+d} ms → {'TUTTU' if a < 1000 else 'TUTMADI'} (sınır 1.000 ms)")
print(f"(b) yeni yıl dosyası {de / 1e6:.2f} MB → {dy / 1e6:.2f} MB (%{(dy / de - 1) * 100:.2f}) → {'TUTTU' if dy <= de * 1.10 else 'TUTMADI'} (sınır %10) · günlük {e['dosya']['wal']} → {y['dosya']['wal']}")
print(f"(c) devir ön izleme + uygulama {(e['olcum']['devir-onIzleme']['ilk'] + e['olcum']['devir-uygula']['ilk']) / 1000:.1f} sn → {(y['olcum']['devir-onIzleme']['ilk'] + y['olcum']['devir-uygula']['ilk']) / 1000:.1f} sn")
print('geçmiş', y.get('gecmis'))
def fark(p, q, ad):
    alan = {}
    for i in set(p) | set(q):
        if i not in p or i not in q: alan.setdefault('cari yok', []).append(i); continue
        for f in p[i]:
            if f != 'ad' and p[i][f] != q[i].get(f): alan.setdefault(f, []).append((p[i]['ad'], p[i][f], q[i].get(f)))
    print(f"{ad}: {len(p)} / {len(q)} cari · " + (', '.join(f'{f} {len(v)} (ör. {v[:3]})' for f, v in alan.items()) or 'FARK YOK'))
fark(e['cari']['once'], y['cari']['once'], 'devredilmemiş: eski ↔ yeni')
fark(e['cari']['once'], e['cari']['sonra'], 'eski: devredilmemiş ↔ devirli')
fark(y['cari']['once'], y['cari']['sonra'], 'yeni: devredilmemiş ↔ devirli')
fark(e['cari']['sonra'], y['cari']['sonra'], 'devirli: eski ↔ yeni')
print('yük', e['yukBasta'], '→', e['yukSonda'], '|', y['yukBasta'], '→', y['yukSonda'])
