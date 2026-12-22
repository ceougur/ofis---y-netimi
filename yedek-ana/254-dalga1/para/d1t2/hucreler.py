# Ocak tahsilatı hücreleri: ad -> (adımlar, elle beklenen). Beklenen: 'sonra' okumasında bakiye, 128 (şüpheli kalan), 120 (= bakiye - 128), açık faturalar {ad: kalan}. TL.
import json, sys
def F(ad, t, gun, vade, pesin=0): return dict(c='C0', gun=gun, tur='fatura', ad=ad, qty=t // 100, vade=vade, pesin=pesin)
def T(t, gun, hedef=''): return dict(c='C0', gun=gun, tur='tahsilat', t=t, hedef=hedef)
def S(oran, gun='2026-12-20'): return dict(c='C0', gun=gun, tur='supheli', oran=oran)
def B(t, gun, vade=''): return dict(c='C0', gun=gun, tur='borc', t=t, vade=vade)
def I(hedef, t, gun): return dict(c='C0', gun=gun, tur='iade', hedef=hedef, qty=t // 100)
def A(t, gun, ad='A0'): return dict(c='C0', gun=gun, tur='alis', qty=t // 100, ad=ad)
def M(hedef, t, gun, alis): return dict(c='C0', gun=gun, tur='mahsup', hedef=hedef, t=t, alis=alis)
def C(t, gun, hedef): return dict(c='C0', gun=gun, tur='cek', t=t, hedef=hedef, vade='2027-04-01')
def H(t, gun, hedef): return dict(c='C0', gun=gun, tur='havale', t=t, hedef=hedef)
X = F('F0', 900, '2026-08-11', '2026-12-28'); Y = F('F1', 600, '2026-08-26', '2027-03-01')
ARALIK = T(500, '2026-12-02')
taban = [X, Y, ARALIK]
O3, O4 = '2027-01-03', '2027-01-04'
h = {}
# --- YÜKSEK-1 ailesi
h['N1'] = (taban + [S(1), T(500, O3, 'F0')], dict(bakiye=500, s=500, acik={'F1': 500}))
h['N2'] = (taban + [S(0.5), T(500, O3, 'F0')], dict(bakiye=500, s=0, acik={'F1': 500}))
h['N4'] = ([X, Y, A(300, '2026-10-16'), S(1), T(700, O3, 'F0')], dict(bakiye=500, s=500, acik={'F1': 500}))
h['N6'] = (taban + [T(500, O3, 'F0')], dict(bakiye=500, s=0, acik={'F1': 500}))
h['N7'] = (taban + [S(1), T(500, O3, 'F0'), T(300, '2027-01-08', 'F1')], dict(bakiye=200, s=200, acik={'F1': 200}))
h['Q1'] = (taban + [S(1), T(400, O3, 'F0')], dict(bakiye=600, s=600, acik={'F1': 600}))
h['Q3'] = (taban + [S(1), T(500, O3, 'F0'), T(100, O4, 'F1')], dict(bakiye=400, s=400, acik={'F1': 400}))
h['Q4'] = ([X, Y, S(1), T(500, '2026-12-24'), T(500, O3, 'F0')], dict(bakiye=500, s=500, acik={'F1': 500}))
h['K1'] = (taban + [S(1), T(300, O3, 'F0'), T(300, O4, 'F0')], dict(bakiye=400, s=400, acik={'F1': 400}))
h['K2'] = (taban + [S(0.4), T(300, O3, 'F0'), T(300, O4, 'F0')], dict(bakiye=400, s=0, acik={'F1': 400}))
h['K3'] = (taban + [S(1), T(500, O3, 'F0'), T(300, O4, 'F0')], dict(bakiye=200, s=200, acik={'F1': 200}))
h['K4'] = (taban + [S(1), T(200, '2027-01-02'), T(500, O3, 'F0')], dict(bakiye=300, s=300, acik={'F1': 300}))
h['K5'] = ([X, S(1), T(1000, O3, 'F0')], dict(bakiye=-100, s=0, acik={}))
h['K6'] = ([X, Y, S(1), T(1000, O3, 'F0')], dict(bakiye=500, s=600, acik={'F1': 500}))
h['K7'] = (taban + [S(0.2), T(500, O3, 'F0')], dict(bakiye=500, s=0, acik={'F1': 500}))
h['K8'] = (taban + [S(1), I('F0', 200, O3), T(300, O4, 'F0')], dict(bakiye=500, s=500, acik={'F1': 500}))
h['K9'] = (taban + [S(1), A(200, O3, 'A1'), M('F0', 200, O4, 'A1'), T(300, O4, 'F0')], dict(bakiye=500, s=None, acik=None))
h['KC'] = (taban + [S(1), C(500, O3, 'F0')], dict(bakiye=500, s=500, acik={'F1': 500}))
h['KH'] = (taban + [S(1), H(500, O3, 'F0')], dict(bakiye=500, s=500, acik={'F1': 500}))
h['K0'] = (taban + [S(0.6), S(1, '2026-12-22'), T(500, O3, 'F0')], dict(bakiye=500, s=500, acik={'F1': 500}))
# --- ORTA-1 ailesi (faturasız borcun ileri vadesi)
G = F('F0', 500, '2026-08-18', '2026-10-01', 300); G0 = F('F0', 500, '2026-08-18', '2026-10-01')
BY = B(900, '2026-06-08', '2027-02-01')
h['P1'] = ([G, BY, S(1), I('F0', 100, '2027-01-10'), T(700, '2027-01-12')], dict(bakiye=300, s=None, acik={}))
h['P2'] = ([G0, BY, S(1), I('F0', 100, '2027-01-10'), T(700, '2027-01-12')], dict(bakiye=600, s=None, acik={}))
h['P3'] = ([G, BY, S(1), T(700, '2027-01-12')], dict(bakiye=400, s=400, acik={}))
h['P5'] = ([G, BY, T(700, '2027-01-12')], dict(bakiye=400, s=0, acik={}))
h['P6'] = ([G, BY, S(0.5), T(300, '2027-01-12')], dict(bakiye=800, s=200, acik={}))
h['P7'] = ([G, BY, S(1)], dict(bakiye=1100, s=1100, acik={'F0': 200}))
if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'tsv':
        for ad in (sys.argv[2:] or h): print(ad + '\t' + json.dumps(h[ad][0], separators=(',', ':')))
    elif len(sys.argv) > 1 and sys.argv[1] == 'toplu': # hepsi tek şirkette: Ci = i'inci hücre
        adlar = [ad for ad in (sys.argv[2:] or h)]
        print(json.dumps([dict(x, c=f'C{i}') for i, ad in enumerate(adlar) for x in h[ad][0]], separators=(',', ':')))
    elif len(sys.argv) > 1 and sys.argv[1] == 'say': print(len(sys.argv[2:] or h))
    else: print(len(h), 'hücre')
