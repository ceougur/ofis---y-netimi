K='kopya/'
def rep(f,a,b,n=1):
    p=K+f; s=open(p,encoding='utf8',newline='').read(); assert s.count(a)==n,(f,s.count(a),a[:60]); open(p,'w',encoding='utf8',newline='').write(s.replace(a,b))
rep('server/app.mjs','context.accounts = registerAccountRoutes(router, { ...context, plans:','context.accounts = registerAccountRoutes(router, { ...context, stock: () => context.stock, plans:')
rep('server/routes/accounts.mjs','plans = () => null, cheques = () => null, invoices = () => null, bankModule = () => null, doubtful','plans = () => null, stock = () => null, cheques = () => null, invoices = () => null, bankModule = () => null, doubtful')
rep('server/routes/accounts.mjs','''        if (payload.kind === "debt" && payload.cards) cards = plans()?.regrowForDebt?.(user, account.id, payload.cards, "Borç Yaz geri yüklendi") || [];''','''        if (payload.kind === "debt" && payload.cards) {
          // 2.5.8: silme ile geri yükleme arasında girilen stok iadesinin kestiği taksitler, borç hiç silinmemiş gibi yeniden kesilir.
          const regrow = () => plans()?.regrowForDebt?.(user, account.id, payload.cards, "Borç Yaz geri yüklendi") || [];
          cards = stock()?.recutReturns ? stock().recutReturns(user, account.id, item.deleted_at || "", regrow) : regrow();
        }''')
rep('server/routes/stock.mjs','''  function syncAccount(user, item, moveId,''','''  // since'ten sonra yazılmış, kartı kesmiş stok iadelerinin kesimi geri alınır, action yapılır, iadeler yazım sırasıyla kartı yeniden keser (Düzelt'teki undoReturnCuts → trimReturn ile aynı yol).
  function recutReturns(user, accountId, since, action) {
    const moves = store.all("SELECT m.id, m.item_id AS itemId, m.kind, m.qty, m.unit_price AS unitPrice, m.amount, m.reason, m.note FROM stock_moves m WHERE m.account_id = ? AND m.kind = 'in' AND m.reason = 'return' AND m.pay = 'account' AND m.created_at > ? ORDER BY m.created_at, m.rowid", accountId, since);
    const undone = [...moves].reverse().filter(move => undoReturnCuts(user, move.id, "Borç geri yüklendi").length);
    const cards = new Set(action());
    for (const move of undone.reverse()) {
      const item = store.get("SELECT id, name, unit FROM stock_items WHERE id = ?", move.itemId) || { name: "", unit: "" };
      for (const plan of trimReturn(user, move.id, accountId, accountNote(item, move))) cards.add(plan.id);
    }
    return [...cards];
  }
  function syncAccount(user, item, moveId,''')
rep('server/routes/stock.mjs','return { alerts, deletedList,','return { alerts, recutReturns, deletedList,')
