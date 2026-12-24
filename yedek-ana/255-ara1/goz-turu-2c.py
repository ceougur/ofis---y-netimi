p='/root/destek-ortam/ana-yk/aday9-255/test/gider-alinan-para-255.test.mjs'; t=open(p,encoding='utf-8').read()
a='''  it("15 — kısmen tahsil edilmiş satışın tamamı iade alındı'''
assert t.count(a)==1
t=t.replace(a,'''  it("14b — 50.000 alınmış caride de birbirini kapatmış eski kayıtlar açık borç sayılmaz: 3.000 ödeme gider, borcumuz 50.000 kalır", async () => {
    await ikiYol("A14b", async id => {
      await go.borc(id, 5000, "2026-10-01");
      await go.alacak(id, 5000, "2026-10-03");
      await go.yaz(id, { kind: "in", amount: 50000, date: "2026-10-05" });
      esit(await must("open-payable", go.api.get(`${ACC}/${id}/open-payable?date=2026-10-16`)), { date: "2026-10-16", open: 0, received: 50000 });
    }, 3000, { gider: 3000, kalan: 50000, bakiye: -50000 });
  });
'''+a)
open(p,'w',encoding='utf-8').write(t); print('tamam')

# 24.12.2026 23:20: 14b beklentisi S95 = A ile yeniden yazıldı (açık 5.000, alınandan 45.000; 8.000 ödeme → gider 3.000). Son hâli testin kendisinde.
