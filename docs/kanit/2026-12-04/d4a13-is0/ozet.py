import json,sys,glob,os
for f in sorted(glob.glob(os.path.join(sys.argv[1],'p3-*.json'))):
    d=json.load(open(f))
    print('##',os.path.basename(f),'pinned',d.get('pinnedOld'),'mut',d['mutabakat']['ok'])
    for to in ['2026-06-30','2026-11-30','2026-12-31']:
        r=d[to]; c=r['cariMizani']; h=r['hesap120_127']
        print('  ',to,'Cari',[x for x in (c[0] if c else [])][-3:],'|120',[x[-3:] for x in h])
    print('   ekstre',[row[:5] for row in d['ekstre30Kasim']['rows']])
