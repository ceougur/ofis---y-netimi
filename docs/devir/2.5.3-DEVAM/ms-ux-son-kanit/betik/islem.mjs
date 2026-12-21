export const Q = (c='001') => `hofCompany=sirket-${c}`;
export function mk(api, co='001') {
  const P = (p) => `/api/workspace/${p}${p.includes('?')?'&':'?'}${Q(co)}`;
  const ok = (r, ne) => { if (r.s >= 300 || r.b?.ok === false) { console.log('HATA', ne, r.s, JSON.stringify(r.b).slice(0,600)); } return r; };
  const line = (name, net, vat=20, qty=1) => ({ itemId:'', name, code:'', description:'', serialNo:'', lotNo:'', unit:'Adet', qty:String(qty), unitPrice:String(net), discountRate:'0', vatRate:String(vat), withholdingCode:'', exemptionCode:'', expenseCode:'', originLineId:'' });
  const pay = (rest='open', inst) => ({ cash: [], cheques: [], endorse: [], rest, dueDate: '', installments: inst || { count: '3', firstDue: '', everyMonths: '1' } });
  const o = {
    P, ok, line,
    async cari(name, type='customer', registeredOn='2026-01-02') { const r = ok(await api('POST', P('accounts'), { name, type, registeredOn }), 'cari '+name); return r.b.data.id; },
    async fatura({ kind='sale', scenario='service_sale', acc, date, lines, rest='open', inst, number='', vatPeriod='', cash=[] }) {
      const body = { kind, scenario, accountId: acc, originalId:'', issueDate: date, issueTime:'10:00', profile:'KAGIT', currency:'TRY', rate:'', pricesIncludeVat:false, discountRate:'0', number, paperNo:'', orderNo:'', orderDate:'', despatchNo:'', despatchDate:'', vatPeriod, note:'', lines, payment: { ...pay(rest, inst), cash } };
      const r = ok(await api('POST', P('invoices'), body), 'fatura ' + date); return r.b?.data;
    },
    async iade({ inv, date, qtyFrac=1, lines, kind='sale_return' }) {
      const d = (await api('GET', P('invoices/' + inv.id))).b.data; const iv = d.invoice || d;
      const ls = lines || iv.lines.map(l => ({ ...line(l.name, l.unitPrice, l.vatRate, l.qty*qtyFrac), originLineId: l.id }));
      const body = { kind, scenario: kind, accountId: iv.accountId, originalId: iv.id, issueDate: date, issueTime:'11:00', profile:'KAGIT', currency:'TRY', rate:'', pricesIncludeVat:false, discountRate:'0', number:'', paperNo:'', returnRef:'', orderNo:'', orderDate:'', despatchNo:'', despatchDate:'', note:'', lines: ls, payment: pay('open') };
      const r = ok(await api('POST', P('invoices'), body), 'iade ' + date); return r.b?.data;
    },
    async tahsil(acc, amount, date, method='cash') { return ok(await api('POST', P(`accounts/${acc}/entries`), { amount:String(amount), method, date, note:'', kind:'in', refundOf:'' }), 'tahsil'); },
    async odeme(acc, amount, date, method='cash') { return ok(await api('POST', P(`accounts/${acc}/entries`), { amount:String(amount), method, date, note:'', kind:'out', refundOf:'' }), 'odeme'); },
    async borcYaz(acc, amount, date) { return ok(await api('POST', P(`accounts/${acc}/entries`), { amount:String(amount), date, dueDate:'', expectedDate:'', note:'', kind:'debt' }), 'borc'); },
    async plan(acc, name, total, count, firstDue, registeredOn='2026-12-01') { const r = ok(await api('POST', P('plans'), { name, refNo:'', registeredOn, phone:'', total:String(total), note:'', caseKey:'', caseSource:'', caseTitle:'', accountId: acc, groupId:'', groupName:'', subgroupId:'', subgroupName:'', coversBalance:true, mode:'auto', count:String(count), firstDue }), 'plan'); return r.b?.data; },
    async kartTahsil(planId, amount, date, itemId='') { return ok(await api('POST', P(`plans/${planId}/entries`), { amount:String(amount), date, method:'cash', itemId, note:'', kind:'in' }), 'kartTahsil'); },
    async kilit(d) { return ok(await api('PUT', `/api/admin/period-lock?${Q(co)}`, { lockedUntil: d }), 'kilit'); },
    async planlar() { return (await api('GET', P('plans'))).b.data.plans; },
    async cariler() { return (await api('GET', P('accounts'))).b.data.accounts; },
  };
  return o;
}
