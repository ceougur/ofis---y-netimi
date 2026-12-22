# iz-uygula.py <ağaç> — YALNIZ YENİDEN ÜRETİM KOPYASI: motora iz ekler (istek günlüğü + ilk 'yanlış ret'te durum dökümü + durma); programa dokunmaz.
import sys
A=sys.argv[1]
p=A+'/test/mutabakat/motor.mjs'; s=open(p,encoding='utf-8').read()
a='''    const data = response.data?.data ?? response.data;
    return { status: response.status, data, code:'''
assert s.count(a)==1
s=s.replace(a,'''    const data = response.data?.data ?? response.data;
    if (process.env.UD_IZ && method !== "GET") (await import("node:fs")).appendFileSync(process.env.UD_IZ, JSON.stringify({ op: report.operations, cur, lock, method, url, body, status: response.status, yanit: response.data }) + "\\n");
    return { status: response.status, data, code:''')
a='''      report.mismatches.push({ at: `işlem ${i + 1} (${kind}, ${cur})`, problems: [error.message] });
      log(`✗ işlem ${i + 1} ${kind}: ${error.message}`);
      if (!error.unexpected) throw error;'''
assert s.count(a)==1
s=s.replace(a,'''      report.mismatches.push({ at: `işlem ${i + 1} (${kind}, ${cur})`, problems: [error.message] });
      if (process.env.UD_IZ) {
        const fs = await import("node:fs");
        const son = fs.readFileSync(process.env.UD_IZ, "utf8").trim().split("\\n").map(x => JSON.parse(x)).slice(-3);
        const planId = (son.at(-1)?.url || "").match(/plans\\/(plan-[\\w-]+)/)?.[1] || "";
        const accId = son.at(-1)?.body?.accountId || (planId && M.plans.get(planId)?.accountId) || "";
        const acc = accId ? (await api("GET", `/api/workspace/accounts/${accId}`)).data : null;
        const kartlar = [];
        for (const [pid, pm] of M.plans) if (pm.accountId === accId) kartlar.push({ id: pid, program: (await api("GET", `/api/workspace/plans/${pid}`)).data, model: pm });
        const belgeler = [...M.invoices.values()].filter(x => x.accountId === accId);
        const faturalar = {};
        for (const x of belgeler) faturalar[x.id] = (await api("GET", `/api/workspace/invoices/${x.id}`)).data;
        fs.writeFileSync(process.env.UD_IZ + ".son.json", JSON.stringify({ op: i + 1, cur, lock, kilitler: report.locks, son, planId, accId, modelCari: (M.cari.get(accId) || 0) / 100, cari: acc, kartlar, belgeler, faturalar, planEntries: M.planEntries.filter(e => kartlar.some(k => k.id === e.planId)), entries: M.entries.filter(e => e.accountId === accId) }, null, 1));
        if (process.env.UD_DUR) { log(`✗ işlem ${i + 1} ${kind}: ${error.message}`); break; }
      }
      log(`✗ işlem ${i + 1} ${kind}: ${error.message}`);
      if (!error.unexpected) throw error;''')
open(p,'w',encoding='utf-8').write(s)
p=A+'/test/mutabakat/kos.mjs'; s=open(p,encoding='utf-8').read()
a='''  } finally {
    await server.close();'''
assert s.count(a)==1
s=s.replace(a,'''  } finally {
    if (process.env.UD_IZ && process.env.UD_VT) { const fs = await import("node:fs"); fs.cpSync(server.dataDir || server.dir || server.root, process.env.UD_VT, { recursive: true }); }
    await server.close();''')
open(p,'w',encoding='utf-8').write(s); print('iz eklendi')
