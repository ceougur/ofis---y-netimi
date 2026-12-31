exec(open('yama14.py').read().split("rep('server/app.mjs'")[0])
rep('server/routes/accounts.mjs','''          cards = stock()?.recutReturns ? stock().recutReturns(user, account.id, item.deleted_at || "", regrow) : regrow();''','''          const since = item.deleted_at || "";
          const all = () => (invoiceModule()?.recutReturns ? invoiceModule().recutReturns(user, account.id, since, regrow) : regrow());
          cards = stock()?.recutReturns ? stock().recutReturns(user, account.id, since, all) : all();''')
f='server/routes/invoices.mjs'
rep(f,'''  // Kesimi kesin reddedecek e-Belge sorunları''','''  // 2.5.8: since'ten sonra yazılmış iade faturalarının kapsayan karttan kestiği tutar geri konur, action yapılır, aynı tutar bugünkü kesme sırasıyla (vadesi en önce gelen açık taksitten) yeniden kesilir.
  function recutReturns(user, accountId, since, action) {
    const touched = { plans: new Set() };
    const rows = store.all("SELECT id, payment_json AS paymentJson FROM invoices WHERE account_id = ? AND +kind = 'sale_return' AND +status = 'issued' AND created_at > ? AND payment_json LIKE '%coverCuts%' ORDER BY rowid", accountId, since);
    for (const row of [...rows].reverse()) restoreCuts(user, row, touched, "Borç geri yüklendi");
    for (const id of action()) touched.plans.add(id);
    for (const row of rows) {
      const payment = parseJson(row.paymentJson, {});
      const cuts = {};
      const items = {};
      for (const [planId, cut] of Object.entries(payment.coverCuts || {})) {
        const log = [];
        const done = plans().shrinkPlan(user, planId, Number(cut) || 0, "Borç geri yüklendi", { log });
        if (done > 0) [cuts[planId], items[planId]] = [done, log];
      }
      store.run("UPDATE invoices SET payment_json = json_set(payment_json, '$.coverCuts', json(?), '$.coverCutItems', json(?)) WHERE id = ?", JSON.stringify(cuts), JSON.stringify(items), row.id);
    }
    return [...touched.plans];
  }
  // Kesimi kesin reddedecek e-Belge sorunları''')
rep(f,'return { pendingCoverCuts,','return { recutReturns, pendingCoverCuts,')
