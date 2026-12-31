import sys
K=sys.argv[1]
def d(f,a,b,n=1):
    s=open(K+f,encoding='utf-8').read(); assert s.count(a)==n,(f,a[:60],s.count(a)); open(K+f,'w',encoding='utf-8').write(s.replace(a,b))
d('/client/assets/hof-overview.js','''      const t = extra.open?.totals;
''','''      // Geçen yıldan devreden açık faturanın listede satırı yoktur (belge arşivde); toplamı "carried" ile gelir.
      const carried = extra.open?.carried || { count: 0, open: 0, overdue: 0 };
      const t = extra.open?.totals && { open: extra.open.totals.open + carried.open, overdue: extra.open.totals.overdue + carried.overdue };
      const openCount = (extra.open?.total || 0) + carried.count;
''')
d('/client/assets/hof-overview.js','''`${extra.open.total ? "Açık satış faturası"''','''`${openCount ? "Açık satış faturası"''')
d('/client/assets/hof-overview.js','''Ödenmemiş ${count(extra.open.total)} satış''','''Ödenmemiş ${count(openCount)} satış''')
d('/client/assets/hof-overview.js','''(taksitli faturalar dahil).`''','''(taksitli${carried.count ? " ve geçen yıldan devreden" : ""} faturalar dahil).`''')
d('/client/assets/hof-invoices.js','''${tile("Açık Bakiye", t.open, t.open > 0 ? "is-receivable" : "")}${tile("Vadesi Geçmiş", t.overdue, t.overdue > 0 ? "is-payable" : "")}</div>`''','''${tile("Açık Bakiye", t.open + carried.open, t.open + carried.open > 0 ? "is-receivable" : "")}${tile("Vadesi Geçmiş", t.overdue + carried.overdue, t.overdue + carried.overdue > 0 ? "is-payable" : "")}</div>${carried.count ? `<p class="hof-rep-note">Açık Bakiye'nin ${esc(money(carried.open))} tutarı geçen yıldan devreden ${carried.count.toLocaleString("tr-TR")} faturanındır; bu faturalar listede yer almaz, dökümü <button type="button" class="hof-link-button" data-act="carried">Açık Faturalar</button> raporundadır.</p>` : ""}`''')
d('/client/assets/hof-invoices.js','''    const tile = (label, value, tone = "", note = "")''','''    const carried = data?.carried || { count: 0, open: 0, overdue: 0 };
    const tile = (label, value, tone = "", note = "")''')
d('/client/assets/hof-invoices.js','''    if (act === "new") return showPick("", view.account);''','''    if (act === "carried") return HOF.reports?.open("acik-faturalar");
    if (act === "new") return showPick("", view.account);''')
