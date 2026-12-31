exec(open('yama14.py').read().split("rep('server/app.mjs'")[0])
f='server/routes/plans.mjs'
rep(f,'function regrowForDebt(user, accountId, cuts, note) {\n    const ids = [];','function regrowForDebt(user, accountId, cuts, note, recut = null) {\n    const ids = [];\n    const trims = [];')
rep(f,'''      trimCovers(accountId, user, note, { keep: others, limit: amount });
    }
    return ids;''','''      trims.push({ keep: others, limit: amount });
    }
    if (recut) ids.push(...recut());
    for (const options of trims) trimCovers(accountId, user, note, options);
    return ids;''')
# stok ve fatura: geri al → (büyüt → yeniden kes → kırp)
s=open('kopya/server/routes/stock.mjs',encoding='utf8').read()
a=s.index("    const undone = [...moves].reverse()"); b=s.index("  function syncAccount(user, item, moveId,")
s=s[:a]+'''    const undone = [...moves].reverse().filter(move => undoReturnCuts(user, move.id, "Borç geri yüklendi").length);
    return action(() => undone.reverse().flatMap(move => {
      const item = store.get("SELECT id, name, unit FROM stock_items WHERE id = ?", move.itemId) || { name: "", unit: "" };
      return trimReturn(user, move.id, accountId, accountNote(item, move)).map(plan => plan.id);
    }));
  }
'''+s[b:]
open('kopya/server/routes/stock.mjs','w',encoding='utf8').write(s)
f='server/routes/invoices.mjs'
s=open('kopya/'+f,encoding='utf8').read()
a=s.index("    for (const id of action()) touched.plans.add(id);"); b=s.index("  // Kesimi kesin reddedecek e-Belge")
s=s[:a]+'''    return action(() => {
      for (const row of rows) {
        const cuts = {};
        const items = {};
        for (const [planId, cut] of Object.entries(parseJson(row.paymentJson, {}).coverCuts || {})) {
          const log = [];
          const done = plans().shrinkPlan(user, planId, Number(cut) || 0, "Borç geri yüklendi", { log });
          if (done > 0) [cuts[planId], items[planId]] = [done, log];
        }
        store.run("UPDATE invoices SET payment_json = json_set(payment_json, '$.coverCuts', json(?), '$.coverCutItems', json(?)) WHERE id = ?", JSON.stringify(cuts), JSON.stringify(items), row.id);
      }
      return [...touched.plans];
    });
  }
'''+s[b:]
open('kopya/'+f,'w',encoding='utf8').write(s)
rep('server/routes/accounts.mjs','''          const regrow = () => plans()?.regrowForDebt?.(user, account.id, payload.cards, "Borç Yaz geri yüklendi") || [];''','''          const regrow = recut => plans()?.regrowForDebt?.(user, account.id, payload.cards, "Borç Yaz geri yüklendi", recut) || [];''')
rep('server/routes/accounts.mjs','''          const all = () => (invoiceModule()?.recutReturns ? invoiceModule().recutReturns(user, account.id, since, regrow) : regrow());
          cards = stock()?.recutReturns ? stock().recutReturns(user, account.id, since, all) : all();''','''          cards = stock().recutReturns(user, account.id, since, recutStock => invoiceModule().recutReturns(user, account.id, since, recutInvoices => regrow(() => [...recutInvoices(), ...recutStock()])));''')
