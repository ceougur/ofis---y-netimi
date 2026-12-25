import sys,re
for f in sys.argv[1:]:
    s=open(f,encoding='utf8').read()
    a="  const bag = WEIGHTS.flatMap(([k, w]) => Array(w).fill(k));"
    assert s.count(a)==1
    s=s.replace(a,"""  const EK = JSON.parse(process.env.DK_AGIRLIK || "{}");
  const IZIN = ["satis","iade","cari","kart","fatura-satis","fatura-iptal","fatura-iade","taksit-tahsil","kart-kapat"];
  const bag = WEIGHTS.filter(([k]) => IZIN.includes(k) || k.startsWith("supheli-")).flatMap(([k, w]) => Array(EK[k] ?? w).fill(k));""")
    a='const customers = accounts.filter(a => a.type === "customer");'
    assert s.count(a)==1
    s=s.replace(a,'const customers = accounts.filter(a => a.type === "customer").slice(0, Number(process.env.DK_MUSTERI || 3));')
    a='      if (coverSettled(rows)) for (const row of rows) row.p.total += row.back;'
    if a in s:
        s=s.replace(a,'      globalThis.DK ??= { cok: 0, benim: 0, ayni: 0, ret: 0 }; globalThis.DK.cok++; if (rows.every(r => r.back === 0)) globalThis.DK.ayni++; else if (coverSettled(rows)) { globalThis.DK.benim++; (globalThis.DK.satir ??= []).push(rows.map(r => [r.cut, r.back])); } else { globalThis.DK.ret++; (globalThis.DK.retler ??= []).push(rows.map(r => [r.cut, r.back])); }\n'+a)
    open(f,'w',encoding='utf8').write(s)
